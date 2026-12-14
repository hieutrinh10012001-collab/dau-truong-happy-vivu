import React from 'react';
import { Volume2, VolumeX, Music, Sun, Moon } from 'lucide-react';

export default function AudioDock({
  muted,
  volume,
  musicEnabled,
  trackLabel = 'Menu',
  lightMode,
  onToggleMute,
  onVolumeChange,
  onToggleMusic,
  onToggleLightMode,
}) {
  return (
    <div className="audio-dock" aria-label="Điều khiển âm thanh, nhạc nền và giao diện">
      <button
        type="button"
        className="dock-icon-btn"
        onClick={onToggleMute}
        style={{ color: muted ? 'var(--text-muted)' : '#ff8a3d' }}
        title={muted ? 'Bật âm thanh' : 'Tắt tiếng tất cả'}
        aria-label={muted ? 'Bật âm thanh' : 'Tắt tiếng'}
      >
        {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
      </button>

      <input
        type="range"
        min={0}
        max={1}
        step={0.05}
        value={muted ? 0 : volume}
        onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
        style={{
          width: 56,
          accentColor: '#ff6b1a',
          cursor: 'pointer',
        }}
        aria-label="Âm lượng"
      />

      <span className="dock-divider" />

      <button
        type="button"
        className={`dock-chip-btn ${musicEnabled && !muted ? 'active-music' : ''}`}
        style={{ padding: '6px 8px', minWidth: 32, justifyContent: 'center' }}
        onClick={onToggleMusic}
        title={musicEnabled && !muted ? `Đang phát nhạc: ${trackLabel} — Nhấn để tắt` : 'Bật nhạc nền'}
        aria-label="Bật/tắt nhạc nền"
      >
        <Music size={15} />
      </button>

      <span className="dock-divider" />

      <button
        type="button"
        className={`dock-chip-btn ${lightMode ? 'active-light' : ''}`}
        style={{ padding: '6px 8px', minWidth: 32, justifyContent: 'center' }}
        onClick={onToggleLightMode}
        title={lightMode ? 'Chuyển sang nền tối Cam-Navy' : 'Bật nền sáng'}
        aria-label={lightMode ? 'Tắt nền sáng' : 'Bật nền sáng'}
      >
        {lightMode ? <Moon size={15} /> : <Sun size={15} />}
      </button>
    </div>
  );
}
