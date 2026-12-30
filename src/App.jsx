import React, { useCallback, useEffect, useState } from 'react';
import CameraLayer from './components/CameraLayer';
import AsciiCakeCanvas, { getSlotNormalizedPositions } from './components/AsciiCakeCanvas';
import HandTracker from './components/HandTracker';
import MicBlowMeter from './components/MicBlowMeter';
import WishTerminal from './components/WishTerminal';
import WishModal from './components/WishModal';
import {
  encodeWishesToHash,
  exportWishesJson,
  importWishesJson,
  loadInitialWishes,
  MAX_SLOTS,
  saveWishesToStorage
} from './utils/wishCodec';

export default function App() {
  const [wishes, setWishes] = useState(() => loadInitialWishes());
  const [slotCount, setSlotCount] = useState(5);
  const [placedSlots, setPlacedSlots] = useState(() => new Set([1, 2, 3, 4, 5]));
  const [litSlots, setLitSlots] = useState(() => new Set([1, 2, 3, 4, 5]));
  const [activeSlot, setActiveSlot] = useState(1);
  const [selectedTraySlot, setSelectedTraySlot] = useState(null);
  const [celebrating, setCelebrating] = useState(false);

  const [cameraEnabled, setCameraEnabled] = useState(true);
  const [handEnabled, setHandEnabled] = useState(true);
  const [videoElement, setVideoElement] = useState(null);
  const [cameraStatus, setCameraStatus] = useState('off');
  const [handCursor, setHandCursor] = useState(null);
  const [editingWish, setEditingWish] = useState(null);

  // Persist wishes to localStorage
  useEffect(() => {
    saveWishesToStorage(wishes);
  }, [wishes]);

  const placeCandle = useCallback((slot) => {
    if (slot < 1 || slot > slotCount) return;
    setPlacedSlots((prev) => {
      const next = new Set(prev);
      next.add(slot);
      return next;
    });
    setLitSlots((prev) => {
      const next = new Set(prev);
      next.add(slot);
      return next;
    });
    setActiveSlot(slot);
    setCelebrating(false);
  }, [slotCount]);

  const handleSlotClick = useCallback(
    (slot) => {
      if (selectedTraySlot !== null) {
        placeCandle(selectedTraySlot);
        setSelectedTraySlot(null);
        return;
      }
      if (!placedSlots.has(slot)) {
        placeCandle(slot);
      } else {
        setActiveSlot(slot);
      }
    },
    [selectedTraySlot, placedSlots, placeCandle]
  );

  const handleBlowTrigger = useCallback(() => {
    setLitSlots((prev) => {
      if (prev.size === 0) return prev;
      setCelebrating(true);
      return new Set();
    });
  }, []);

  const handleRelightAll = useCallback(() => {
    setLitSlots(new Set(placedSlots));
    setCelebrating(false);
  }, [placedSlots]);

  const handlePlaceAll = useCallback(() => {
    const all = new Set();
    for (let s = 1; s <= slotCount; s++) all.add(s);
    setPlacedSlots(all);
    setLitSlots(new Set(all));
    setCelebrating(false);
  }, [slotCount]);

  // HandTracker pinch-to-place
  const handlePinchStart = useCallback(
    (pos) => {
      if (pos.y > 0.72) {
        // Pick next unplaced candle from tray
        for (let s = 1; s <= slotCount; s++) {
          if (!placedSlots.has(s)) {
            setSelectedTraySlot(s);
            return;
          }
        }
      }
    },
    [slotCount, placedSlots]
  );

  const handlePinchEnd = useCallback(
    (pos) => {
      const positions = getSlotNormalizedPositions(slotCount);
      let nearest = null;
      let minDist = Infinity;
      for (const p of positions) {
        const d = Math.abs(p.x - pos.x);
        if (d < minDist) {
          minDist = d;
          nearest = p;
        }
      }
      if (nearest && minDist < 0.09) {
        const targetSlot = selectedTraySlot ?? nearest.slot;
        placeCandle(targetSlot);
      }
      setSelectedTraySlot(null);
    },
    [slotCount, selectedTraySlot, placeCandle]
  );

  const handleSaveWish = useCallback((updated) => {
    setWishes((prev) => prev.map((w) => (w.slot === updated.slot ? updated : w)));
  }, []);

  const handleShareUrl = useCallback(async () => {
    const hash = encodeWishesToHash(wishes);
    if (!hash) return false;
    window.history.replaceState(null, '', hash);
    try {
      await navigator.clipboard.writeText(window.location.href);
      return true;
    } catch {
      return false;
    }
  }, [wishes]);

  const handleExportJson = useCallback(() => {
    const blob = new Blob([exportWishesJson(wishes)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'akari-wishes.json';
    a.click();
    URL.revokeObjectURL(url);
  }, [wishes]);

  const handleImportText = useCallback((plainText) => {
    const lines = plainText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return;

    setWishes((prev) => {
      const next = [...prev];
      lines.slice(0, MAX_SLOTS).forEach((line, idx) => {
        const sep = line.indexOf(':');
        const author = sep > 0 ? line.slice(0, sep).trim().slice(0, 32) : `friend ${idx + 1}`;
        const message = sep > 0 ? line.slice(sep + 1).trim().slice(0, 220) : line.slice(0, 220);
        if (next[idx]) {
          next[idx] = {
            ...next[idx],
            author: author || next[idx].author,
            message: message || next[idx].message
          };
        }
      });
      return next;
    });
  }, []);

  const visibleLitCount = Array.from(litSlots).filter(
    (s) => s <= slotCount && placedSlots.has(s)
  ).length;

  return (
    <div className="akari-app">
      <CameraLayer
        enabled={cameraEnabled}
        onVideoReady={setVideoElement}
        onStatusChange={setCameraStatus}
      />

      <header className="akari-header">
        <div className="akari-brand">
          <span className="akari-title">akari // birthday cake ar</span>
          <span className="akari-status-pill">cam: {cameraStatus}</span>
          <HandTracker
            enabled={handEnabled && cameraEnabled}
            videoElement={videoElement}
            onHandMove={setHandCursor}
            onPinchStart={handlePinchStart}
            onPinchEnd={handlePinchEnd}
            onWaveBlow={handleBlowTrigger}
          />
        </div>

        <div className="akari-controls-row">
          <div className="slot-selector" aria-label="Candle slot count">
            <span className="slot-selector-label">candles</span>
            <button
              type="button"
              className="akari-btn slot-num-btn"
              onClick={() => setSlotCount((c) => Math.max(1, c - 1))}
              disabled={slotCount <= 1}
              aria-label="Decrease candle slots"
            >
              -
            </button>
            {Array.from({ length: MAX_SLOTS }, (_, idx) => idx + 1).map((n) => (
              <button
                key={n}
                type="button"
                className={`akari-btn slot-num-btn ${slotCount === n ? 'is-active' : ''}`}
                onClick={() => setSlotCount(n)}
              >
                {n}
              </button>
            ))}
            <button
              type="button"
              className="akari-btn slot-num-btn"
              onClick={() => setSlotCount((c) => Math.min(MAX_SLOTS, c + 1))}
              disabled={slotCount >= MAX_SLOTS}
              aria-label="Increase candle slots"
            >
              +
            </button>
          </div>

          <button
            type="button"
            className={`akari-btn ${cameraEnabled ? 'is-active' : ''}`}
            onClick={() => setCameraEnabled((v) => !v)}
          >
            {cameraEnabled ? 'Cam: ON' : 'Cam: OFF'}
          </button>

          <button
            type="button"
            className={`akari-btn ${handEnabled ? 'is-active' : ''}`}
            onClick={() => setHandEnabled((v) => !v)}
          >
            {handEnabled ? 'Pinch: ON' : 'Pinch: OFF'}
          </button>

          <button type="button" className="akari-btn" onClick={handlePlaceAll}>
            Place All
          </button>
          <button type="button" className="akari-btn is-primary" onClick={handleRelightAll}>
            Re-light
          </button>
        </div>
      </header>

      <main className="akari-stage">
        <section
          className="cake-viewport"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const slot = Number(e.dataTransfer.getData('text/plain'));
            if (slot >= 1 && slot <= slotCount) {
              placeCandle(slot);
            }
          }}
        >
          <AsciiCakeCanvas
            slotCount={slotCount}
            wishes={wishes}
            placedSlots={placedSlots}
            litSlots={litSlots}
            activeSlot={activeSlot}
            celebrating={celebrating}
            onSlotClick={handleSlotClick}
          />

          {handCursor && (
            <div
              className={`hand-cursor-overlay ${handCursor.pinching ? 'is-pinching' : ''}`}
              style={{
                left: `${handCursor.x * 100}%`,
                top: `${handCursor.y * 100}%`
              }}
            />
          )}

          <div className="candle-tray" aria-label="Candle tray">
            <span className="tray-label">tray (drag / click):</span>
            {wishes.slice(0, slotCount).map((w) => {
              const isPlaced = placedSlots.has(w.slot);
              const isSelected = selectedTraySlot === w.slot;
              return (
                <button
                  key={w.slot}
                  type="button"
                  draggable
                  onDragStart={(e) => e.dataTransfer.setData('text/plain', String(w.slot))}
                  onClick={() => {
                    if (!isPlaced) {
                      placeCandle(w.slot);
                    } else {
                      setActiveSlot(w.slot);
                    }
                  }}
                  className={`tray-candle-chip ${isPlaced ? 'is-placed' : ''} ${
                    isSelected ? 'is-selected' : ''
                  }`}
                >
                  <span className="tray-dot" style={{ backgroundColor: w.color }} />
                  #{w.slot} {w.author}
                </button>
              );
            })}
          </div>
        </section>

        <aside className="akari-sidebar">
          <MicBlowMeter onBlowTrigger={handleBlowTrigger} litCount={visibleLitCount} />
          <WishTerminal
            wishes={wishes}
            slotCount={slotCount}
            activeSlot={activeSlot}
            onSelectSlot={setActiveSlot}
            onEditWish={setEditingWish}
            onShareUrl={handleShareUrl}
            onImportText={handleImportText}
          />
        </aside>
      </main>

      <WishModal
        wish={editingWish}
        isOpen={Boolean(editingWish)}
        onClose={() => setEditingWish(null)}
        onSave={handleSaveWish}
      />
    </div>
  );
}
