# akari // ascii cake ar

A zero-env, front-camera AR ASCII Birthday Cake experience built with React, Vite, HTML5 Canvas, Web Audio API, and MediaPipe Hands.

## Quick Start

```bash
npm install && npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173`).

## Browser Permissions & Fallbacks

- **Camera (`getUserMedia`)**: Used for the mirrored front-camera AR background and MediaPipe Hands pinch-to-place + wave-to-blow. If denied or unavailable, `akari` falls back to dark studio mode with full mouse/touch drag-and-click candle placement.
- **Microphone (`AudioContext` + `AnalyserNode`)**: Optional; toggle `Mic: ON` in the Blow Meter to blow out candles with your breath. You can also wave your hand in front of the camera or hold the `[BLOW]` button.
- **Zero-Env Persistence**: Wishes are saved in `localStorage` (`akari_wishes_v1`), shareable via `#wishes=` URL hashes, and exportable/importable as JSON.
