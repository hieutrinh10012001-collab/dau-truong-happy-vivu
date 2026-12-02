import React from 'react';
import { Volume2, VolumeX, Music, Sun, Moon } from 'lucide-react';

export default function AudioDock({
  muted,
  volume,
  musicEnabled,
  lightMode,
  onToggleMute,
  onVolumeChange,
  onToggleMusic,
  onToggleLightMode,
}) {
  return (
    <div className="audio-dock" aria-label="Điều khiển âm thanh, nhạc nền và giao diện">
      {/* Master Mute + Volume Slider */}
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
          width: 72,
          accentColor: '#ff6b1a',
          cursor: 'pointer',
        }}
        aria-label="Âm lượng"
      />

      <span className="dock-divider" />

      {/* Puzzle Background Music Toggle */}
      <button
        type="button"
        className={`dock-chip-btn ${musicEnabled && !muted ? 'active-music' : ''}`}
        onClick={onToggleMusic}
        title={musicEnabled ? 'Tắt nhạc nền Puzzle' : 'Bật nhạc nền Puzzle'}
        aria-label="Bật/tắt nhạc nền Puzzle"
      >
        <Music size={14} />
        <span>{musicEnabled && !muted ? 'Nhạc nền' : 'Tắt nhạc'}</span>
      </button>

      <span className="dock-divider" />

      {/* Light / Dark Theme Toggle */}
      <button
        type="button"
        className={`dock-chip-btn ${lightMode ? 'active-light' : ''}`}
        onClick={onToggleLightMode}
        title={lightMode ? 'Chuyển sang nền tối Cam-Navy' : 'Bật nền sáng'}
        aria-label={lightMode ? 'Tắt nền sáng' : 'Bật nền sáng'}
      >
        {lightMode ? <Moon size={14} /> : <Sun size={14} />}
        <span>{lightMode ? 'Nền tối' : 'Nền sáng'}</span>
      </button>
    </div>
  );
}
