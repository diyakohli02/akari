import React, { useEffect, useRef, useState } from 'react';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';

export default function HandTracker({
  enabled,
  videoElement,
  onHandMove,
  onPinchStart,
  onPinchEnd,
  onWaveBlow
}) {
  const [status, setStatus] = useState('idle');
  const prevPinchRef = useRef(false);
  const lastXRef = useRef(null);
  const waveEnergyRef = useRef(0);
  const waveCooldownRef = useRef(0);

  useEffect(() => {
    if (!enabled || !videoElement) {
      setStatus(enabled ? 'waiting-camera' : 'off');
      return;
    }

    let active = true;
    let handLandmarker = null;
    let rafId = 0;

    async function init() {
      try {
        setStatus('loading-model');
        const vision = await FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm'
        );
        if (!active) return;

        handLandmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath:
              'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
            delegate: 'GPU'
          },
          runningMode: 'VIDEO',
          numHands: 1
        });

        if (!active) {
          handLandmarker.close();
          return;
        }

        setStatus('tracking');

        const detect = () => {
          if (!active) return;
          if (videoElement.readyState >= 2) {
            const now = performance.now();
            const res = handLandmarker.detectForVideo(videoElement, now);
            const hand = res?.landmarks?.[0];

            if (hand && hand.length >= 9) {
              const thumb = hand[4];
              const index = hand[8];
              // Mirror X to match mirrored camera
              const nx = 1 - (thumb.x + index.x) / 2;
              const ny = (thumb.y + index.y) / 2;
              const dist = Math.hypot(thumb.x - index.x, thumb.y - index.y);
              const isPinching = dist < 0.055;

              onHandMove?.({ x: nx, y: ny, pinching: isPinching });

              if (isPinching && !prevPinchRef.current) {
                onPinchStart?.({ x: nx, y: ny });
              } else if (!isPinching && prevPinchRef.current) {
                onPinchEnd?.({ x: nx, y: ny });
              }
              prevPinchRef.current = isPinching;

              // Hand-wave fallback for blowing candles
              if (lastXRef.current !== null) {
                const dx = Math.abs(nx - lastXRef.current);
                waveEnergyRef.current = waveEnergyRef.current * 0.85 + dx;
                if (waveEnergyRef.current > 0.24 && now - waveCooldownRef.current > 1200) {
                  waveCooldownRef.current = now;
                  waveEnergyRef.current = 0;
                  onWaveBlow?.();
                }
              }
              lastXRef.current = nx;
            } else {
              onHandMove?.(null);
              prevPinchRef.current = false;
              lastXRef.current = null;
            }
          }
          rafId = requestAnimationFrame(detect);
        };

        rafId = requestAnimationFrame(detect);
      } catch {
        if (active) {
          setStatus('fallback-only');
        }
      }
    }

    init();

    return () => {
      active = false;
      cancelAnimationFrame(rafId);
      if (handLandmarker) {
        try {
          handLandmarker.close();
        } catch {
          // Ignore close errors
        }
      }
      onHandMove?.(null);
    };
  }, [enabled, videoElement, onHandMove, onPinchStart, onPinchEnd, onWaveBlow]);

  return (
    <span className="akari-status-pill" title="Hand Tracking Status">
      hand: {status}
    </span>
  );
}
