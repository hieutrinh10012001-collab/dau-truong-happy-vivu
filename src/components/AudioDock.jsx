import React from 'react';
import { Volume2, VolumeX } from 'lucide-react';

export default function AudioDock({ muted, volume, onToggleMute, onVolumeChange }) {
  return (
    <div className="audio-dock" aria-label="Điều khiển âm thanh">
      <button
        type="button"
        onClick={onToggleMute}
        style={{
          background: 'transparent',
          border: 'none',
          color: muted ? '#94a3b8' : '#ff8a3d',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
        }}
        title={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
      >
        {muted ? <VolumeX size={17} /> : <Volume2 size={17} />}
      </button>
      <input
        type="range"
        min={0}
        max={1}
        step={0.05}
        value={muted ? 0 : volume}
        onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
        style={{
          width: 78,
          accentColor: '#ff6b1a',
          cursor: 'pointer',
        }}
      />
      <span className="mono" style={{ fontSize: '0.7rem', color: 'var(--text-muted)', minWidth: 28 }}>
        {muted ? 'OFF' : `${Math.round(volume * 100)}%`}
      </span>
    </div>
  );
}
