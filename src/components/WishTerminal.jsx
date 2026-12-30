import React, { useEffect, useState } from 'react';

export default function WishTerminal({
  wishes,
  slotCount,
  activeSlot,
  onSelectSlot,
  onEditWish,
  onShareUrl,
  onImportText,
  onResetWishes
}) {
  const visibleWishes = wishes.slice(0, slotCount);
  const currentWish = visibleWishes.find((w) => w.slot === activeSlot) || visibleWishes[0];
  const [typedText, setTypedText] = useState('');
  const [shareFeedback, setShareFeedback] = useState('');
  const [copyFeedback, setCopyFeedback] = useState('');
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [pasteText, setPasteText] = useState('');

  useEffect(() => {
    const full = currentWish?.message || '';
    setTypedText('');
    if (!full) return;

    let idx = 0;
    const timer = window.setInterval(() => {
      idx += 1;
      setTypedText(full.slice(0, idx));
      if (idx >= full.length) {
        clearInterval(timer);
      }
    }, 22);

    return () => clearInterval(timer);
  }, [currentWish?.slot, currentWish?.message]);

  async function handleShareClick() {
    const ok = await onShareUrl?.();
    setShareFeedback(ok ? 'Link Copied!' : 'URL updated');
    window.setTimeout(() => setShareFeedback(''), 1800);
  }

  async function handleCopyAllText() {
    const text = visibleWishes.map((w) => `${w.author}: ${w.message}`).join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopyFeedback('Copied!');
    } catch {
      setCopyFeedback('Done');
    }
    window.setTimeout(() => setCopyFeedback(''), 1800);
  }

  function handleApplyPaste() {
    if (pasteText.trim()) {
      onImportText?.(pasteText);
      setPasteText('');
      setShowPasteBox(false);
    }
  }

  return (
    <div className="panel-card wish-terminal">
      <div className="panel-header">
        <span>WISH TERMINAL</span>
        <button
          type="button"
          className="akari-btn"
          onClick={() => onEditWish?.(currentWish)}
        >
          Edit #{currentWish?.slot}
        </button>
      </div>

      <div className="wish-typewriter-box" aria-live="polite">
        <div className="wish-meta">
          slot #{currentWish?.slot} // from: {currentWish?.author}
        </div>
        <div className="wish-body">
          {typedText}
          <span className="wish-cursor" aria-hidden="true" />
        </div>
      </div>

      <div className="wish-list">
        {visibleWishes.map((w) => (
          <div
            key={w.slot}
            className={`wish-list-item ${w.slot === activeSlot ? 'is-active' : ''}`}
            onClick={() => onSelectSlot?.(w.slot)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') onSelectSlot?.(w.slot);
            }}
          >
            <span>
              <span
                className="tray-dot"
                style={{ backgroundColor: w.color, marginRight: 6 }}
              />
              #{w.slot} {w.author}
            </span>
            <span style={{ color: 'var(--text-muted)' }}>
              {w.message.slice(0, 22)}{w.message.length > 22 ? '...' : ''}
            </span>
          </div>
        ))}
      </div>

      {showPasteBox && (
        <div className="akari-field">
          <textarea
            className="akari-textarea"
            placeholder={'Paste wishes (one per line):\nPriya: Happy Birthday!\nAarav: Have a great year!'}
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            style={{ minHeight: 72 }}
          />
          <div className="blow-actions">
            <button type="button" className="akari-btn is-primary" onClick={handleApplyPaste}>
              Apply Wishes
            </button>
            <button type="button" className="akari-btn" onClick={() => setShowPasteBox(false)}>
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="blow-actions">
        <button type="button" className="akari-btn is-primary" onClick={handleShareClick}>
          {shareFeedback || 'Share Link'}
        </button>
        <button type="button" className="akari-btn" onClick={handleCopyAllText}>
          {copyFeedback || 'Copy Text'}
        </button>
        <button
          type="button"
          className="akari-btn"
          onClick={() => setShowPasteBox((v) => !v)}
        >
          Paste Wishes
        </button>
        <button
          type="button"
          className="akari-btn"
          onClick={onResetWishes}
        >
          Reset
        </button>
      </div>
    </div>
  );
}
