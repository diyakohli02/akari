# akari // birthday cake ar

**Live Demo:** https://akari-0g6e.onrender.com

**akari** (*Japanese for "light" / "warm glow"*) is a zero-env, front-camera AR pixel-art Birthday Cake experience built with React, Vite, HTML5 Canvas, Web Audio API, and MediaPipe Hands.

## How It Works (For Friends & Birthday Person)

1. **Relay Wish Link**:
   - **Friend 1** opens https://akari-0g6e.onrender.com, clicks `Edit #1`, enters their name, wish, and candle color, then clicks `Share Link` (`#wishes=...`).
   - **Friend 2** opens that link (with Friend 1's wish already loaded), adds theirs to `Edit #2`, and shares the new link with **Friend 3** — up to 8 candles.
   - *(Optional)* You can also copy/paste plain `Name: Message` lines using `Copy Text` and `Paste Wishes`.
2. **Birthday Celebration**:
   - The birthday person opens the final link, sees themselves on camera behind the 3-tier pixel-art cake, and clicks any candle to read each wish in the **Wish Terminal**.
   - **Blow out the candles** using:
     - **Microphone**: Toggle `Mic: ON` and blow steadily toward your mic.
     - **Hand Wave**: Wave your hand side-to-side in front of the camera (`Pinch: ON`).
     - **Button**: Press and hold `[BLOW] (Hold)`.

## Tech Stack (Zero-Env)

- **Rendering**: React + Vite + HTML5 Canvas pixel-art renderer (`imageSmoothingEnabled = false`) with animated 3-frame flames, floating fireflies, rising smoke, and confetti.
- **Audio**: Web Audio API (`AudioContext` + `AnalyserNode`) with adaptive noise-floor thresholding.
- **Hand Tracking**: `@mediapipe/tasks-vision` (`HandLandmarker`) for thumb-index pinch-to-place and wave-to-blow, with mouse/touch fallbacks.
- **Persistence**: `#wishes=` URL hash -> `localStorage` (`akari_wishes_v2`) -> empty default slots.

## Local Quick Start

```bash
npm install && npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173`).
