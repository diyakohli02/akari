import React, { useEffect, useState } from 'react';

const PRESET_COLORS = [
  '#ff8fab',
  '#72efdd',
  '#ffd166',
  '#b8b8ff',
  '#80ed99',
  '#ffafcc',
  '#90e0ef',
  '#f4a261'
];

export default function WishModal({ wish, isOpen, onClose, onSave }) {
  const [author, setAuthor] = useState('');
  const [message, setMessage] = useState('');
  const [color, setColor] = useState('#ffd166');

  useEffect(() => {
    if (wish) {
      setAuthor(wish.author || '');
      setMessage(wish.message || '');
      setColor(wish.color || '#ffd166');
    }
  }, [wish]);

  if (!isOpen || !wish) return null;

  function handleSubmit(e) {
    e.preventDefault();
    onSave?.({
      slot: wish.slot,
      author: author.trim() || 'friend',
      message: message.trim() || 'Happy Birthday!',
      color
    });
    onClose?.();
  }

  return (
    <div className="akari-modal-backdrop" role="dialog" aria-modal="true" aria-label="Edit Wish">
      <form className="akari-modal" onSubmit={handleSubmit}>
        <div className="panel-header">
          <span>EDIT WISH // SLOT #{wish.slot}</span>
          <button type="button" className="akari-btn" onClick={onClose}>
            x
          </button>
        </div>

        <label className="akari-field">
          <span>From</span>
          <input
            className="akari-input"
            type="text"
            maxLength={32}
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            placeholder="Your name"
          />
        </label>

        <label className="akari-field">
          <span>Wish Message</span>
          <textarea
            className="akari-textarea"
            maxLength={220}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Write a birthday wish..."
          />
        </label>

        <div className="akari-field">
          <span>Candle Color</span>
          <div className="blow-actions">
            {PRESET_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                className={`akari-btn ${color === c ? 'is-active' : ''}`}
                onClick={() => setColor(c)}
                style={{ padding: '4px 8px' }}
                aria-label={`Select color ${c}`}
              >
                <span className="tray-dot" style={{ backgroundColor: c }} />
              </button>
            ))}
          </div>
        </div>

        <div className="akari-modal-footer">
          <button type="button" className="akari-btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="akari-btn is-primary">
            Save Wish
          </button>
        </div>
      </form>
    </div>
  );
}
