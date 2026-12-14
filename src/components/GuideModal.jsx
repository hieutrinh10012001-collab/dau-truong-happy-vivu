import React from 'react';
import { X, BookOpen } from 'lucide-react';
import { ROUNDS_CONFIG } from '../data/arenaConfig';

export default function GuideModal({ onClose }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="glass-panel-orange modal-box" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <BookOpen size={18} color="#ff8a3d" />
            <h2 style={{ fontSize: '1.08rem', fontWeight: 900, color: '#ff9c59' }}>
              Luật Chơi 6 Vòng — Đấu Trường Happy Vivu
            </h2>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: 14, lineHeight: 1.5 }}>
          Tối đa <strong>100 thí sinh</strong> tranh tài tốc độ &amp; trí tuệ qua <strong>6 vòng đấu loại trực tiếp</strong> (Top 70 → Top 50 → Top 30 → Top 15 → Top 10 → Top 5) để ghi danh trên <strong>Bục Vinh Quang Chung Cuộc</strong>!
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {ROUNDS_CONFIG.map((r) => (
            <div
              key={r.id}
              style={{
                padding: '11px 13px',
                borderRadius: 12,
                background: 'rgba(6, 15, 34, 0.8)',
                border: '1px solid rgba(110,155,225,0.18)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ color: '#ffb067', fontSize: '0.9rem' }}>
                  Vòng {r.id}: {r.name}
                </strong>
                <span className="badge badge-cyan">{r.tier}</span>
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                {r.shortDesc}
              </div>
            </div>
          ))}
        </div>

        <div style={{ marginTop: 18, textAlign: 'right' }}>
          <button className="btn btn-orange btn-sm" onClick={onClose}>
            Đã hiểu!
          </button>
        </div>
      </div>
    </div>
  );
}
