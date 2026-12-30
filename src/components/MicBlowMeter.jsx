import React, { useEffect, useRef, useState } from 'react';

export default function MicBlowMeter({ onBlowTrigger, litCount }) {
  const [micEnabled, setMicEnabled] = useState(false);
  const [micStatus, setMicStatus] = useState('off');
  const [level, setLevel] = useState(0);
  const [holdingBlow, setHoldingBlow] = useState(false);

  const audioCtxRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(0);
  const holdTimerRef = useRef(0);
  const sustainedRef = useRef(0);
  const noiseFloorRef = useRef(0.04);

  useEffect(() => {
    if (!micEnabled) {
      setMicStatus('off');
      setLevel(0);
      return;
    }

    let active = true;

    async function startMic() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setMicStatus('unavailable');
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;

        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        const ctx = new AudioCtx();
        audioCtxRef.current = ctx;

        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);

        const data = new Uint8Array(analyser.frequencyBinCount);
        setMicStatus('listening');

        const sample = () => {
          if (!active) return;
          analyser.getByteFrequencyData(data);
          // Focus on low-mid airflow frequencies
          let sum = 0;
          const bins = Math.min(24, data.length);
          for (let i = 0; i < bins; i++) {
            sum += data[i];
          }
          const avg = sum / (bins * 255);
          // Gentle adaptive noise floor
          noiseFloorRef.current = noiseFloorRef.current * 0.99 + Math.min(avg, 0.15) * 0.01;
          const threshold = Math.max(0.14, noiseFloorRef.current * 2.2);
          const normalized = Math.min(1, avg / 0.38);
          setLevel(normalized);

          if (avg > threshold) {
            sustainedRef.current += 1;
            if (sustainedRef.current > 10) {
              sustainedRef.current = 0;
              onBlowTrigger?.('mic');
            }
          } else {
            sustainedRef.current = Math.max(0, sustainedRef.current - 1);
          }

          rafRef.current = requestAnimationFrame(sample);
        };

        rafRef.current = requestAnimationFrame(sample);
      } catch {
        if (active) setMicStatus('denied');
      }
    }

    startMic();

    return () => {
      active = false;
      cancelAnimationFrame(rafRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, [micEnabled, onBlowTrigger]);

  function startHoldBlow() {
    setHoldingBlow(true);
    setLevel(0.95);
    holdTimerRef.current = window.setTimeout(() => {
      onBlowTrigger?.('button');
    }, 320);
  }

  function stopHoldBlow() {
    setHoldingBlow(false);
    clearTimeout(holdTimerRef.current);
    if (!micEnabled) setLevel(0);
  }

  useEffect(() => {
    return () => clearTimeout(holdTimerRef.current);
  }, []);

  return (
    <div className="panel-card">
      <div className="panel-header">
        <span>BLOW METER</span>
        <span className="akari-status-pill">
          lit: {litCount} | mic: {micStatus}
        </span>
      </div>

      <div className="blow-meter-track" aria-label="Blow intensity">
        <div
          className="blow-meter-fill"
          style={{ width: `${Math.round((holdingBlow ? 1 : level) * 100)}%` }}
        />
      </div>

      <div className="blow-actions">
        <button
          type="button"
          className={`akari-btn ${micEnabled ? 'is-active' : ''}`}
          onClick={() => setMicEnabled((v) => !v)}
        >
          {micEnabled ? 'Mic: ON' : 'Mic: OFF'}
        </button>

        <button
          type="button"
          className="akari-btn is-primary"
          onMouseDown={startHoldBlow}
          onMouseUp={stopHoldBlow}
          onMouseLeave={stopHoldBlow}
          onTouchStart={startHoldBlow}
          onTouchEnd={stopHoldBlow}
        >
          [BLOW] (Hold)
        </button>
      </div>
    </div>
  );
}
