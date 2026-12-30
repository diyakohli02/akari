import React, { useEffect, useRef, useState } from 'react';

export default function CameraLayer({ enabled, onVideoReady, onStatusChange }) {
  const videoRef = useRef(null);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    let active = true;
    let stream = null;

    async function startCamera() {
      if (!enabled) {
        if (videoRef.current) {
          videoRef.current.srcObject = null;
        }
        onVideoReady?.(null);
        onStatusChange?.('off');
        setErrorMsg('');
        return;
      }

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setErrorMsg('Camera API unavailable in this browser.');
        onStatusChange?.('unavailable');
        return;
      }

      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: 'user',
            width: { ideal: 1280 },
            height: { ideal: 720 }
          },
          audio: false
        });

        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
          onVideoReady?.(videoRef.current);
        }
        setErrorMsg('');
        onStatusChange?.('active');
      } catch (err) {
        if (!active) return;
        const msg =
          err?.name === 'NotAllowedError'
            ? 'Camera permission denied — using dark studio mode.'
            : 'Camera unavailable — using dark studio mode.';
        setErrorMsg(msg);
        onVideoReady?.(null);
        onStatusChange?.('denied');
      }
    }

    startCamera();

    return () => {
      active = false;
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
    };
  }, [enabled, onVideoReady, onStatusChange]);

  return (
    <>
      <div className="camera-layer" aria-hidden="true">
        <video
          ref={videoRef}
          className={`camera-video ${!enabled || errorMsg ? 'is-hidden' : ''}`}
          playsInline
          muted
        />
        <div className="camera-vignette" />
      </div>
      {enabled && errorMsg && (
        <div className="camera-fallback-badge" role="status">
          {errorMsg}
        </div>
      )}
    </>
  );
}
