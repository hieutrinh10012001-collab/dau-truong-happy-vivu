import React, { useState } from 'react';
import { X, Settings, Sparkles } from 'lucide-react';
import { sound } from '../utils/sound';

export default function CustomRoomModal({ initialSettings, onClose, onCreate }) {
  const [settings, setSettings] = useState({
    allowGuests: true,
    ...initialSettings,
  });

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="glass-panel-orange modal-box" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Settings size={18} color="#ff8a3d" />
            <h2 style={{ fontSize: '1.08rem', fontWeight: 900 }}>Tạo Phòng Tùy Chọn — Happy Vivu</h2>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <label className="field-label">BOT AI HỖ TRỢ (BÊN CẠNH NGƯỜI CHƠI THẬT ONLINE)</label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
              {[
                { n: 0, label: '0 Bot (Người thật)' },
                { n: 20, label: '+20 Bot' },
                { n: 50, label: '+50 Bot' },
                { n: 99, label: '+99 Bot' },
              ].map((opt) => (
                <button
                  key={opt.n}
                  type="button"
                  className={`btn btn-sm ${settings.botCount === opt.n ? 'btn-orange' : 'btn-navy'}`}
                  style={{ fontSize: '0.73rem', padding: '7px 6px' }}
                  onClick={() => setSettings((s) => ({ ...s, botCount: opt.n, maxPlayers: 100 }))}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="field-label">QUYỀN THAM GIA TÀI KHOẢN KHÁCH</label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <button
                type="button"
                className={`btn btn-sm ${settings.allowGuests ? 'btn-emerald' : 'btn-navy'}`}
                onClick={() => setSettings((s) => ({ ...s, allowGuests: true }))}
              >
                Cho phép Khách vào phòng
              </button>
              <button
                type="button"
                className={`btn btn-sm ${!settings.allowGuests ? 'btn-rose' : 'btn-navy'}`}
                onClick={() => setSettings((s) => ({ ...s, allowGuests: false }))}
              >
                Chỉ thành viên Đăng nhập nhanh
              </button>
            </div>
          </div>

          <div>
            <label className="field-label">VÒNG 1 (MEMORY MATCH) — BẢNG THẺ</label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {[
                { pairs: 12, label: '6×4 (12 cặp — Nhanh)' },
                { pairs: 20, label: '8×5 (20 cặp — Chuẩn giải đấu)' },
              ].map((opt) => (
                <button
                  key={opt.pairs}
                  type="button"
                  className={`btn btn-sm ${settings.memoryPairs === opt.pairs ? 'btn-orange' : 'btn-navy'}`}
                  onClick={() => setSettings((s) => ({ ...s, memoryPairs: opt.pairs }))}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="field-label">VÒNG 2 (CYBER LIQUID TUBES) — CHẾ ĐỘ ỐNG</label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
              {[
                { mode: 8, label: '8 ống (1 trống)' },
                { mode: 10, label: '10 ống (2 trống)' },
                { mode: 12, label: '12 ống (2 trống)' },
              ].map((opt) => (
                <button
                  key={opt.mode}
                  type="button"
                  className={`btn btn-sm ${(settings.tubeMode || 10) === opt.mode ? 'btn-orange' : 'btn-navy'}`}
                  style={{ fontSize: '0.73rem', padding: '7px 6px' }}
                  onClick={() => setSettings((s) => ({ ...s, tubeMode: opt.mode }))}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="field-label">VÒNG 3 (TETRIS SPRINT) — SỐ HÀNG MỤC TIÊU</label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
              {[10, 15, 40].map((lines) => (
                <button
                  key={lines}
                  type="button"
                  className={`btn btn-sm ${settings.tetrisTarget === lines ? 'btn-orange' : 'btn-navy'}`}
                  onClick={() => setSettings((s) => ({ ...s, tetrisTarget: lines }))}
                >
                  {lines} Lines
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="field-label">VÒNG 5 (JIGSAW SHIFT) — LƯỚI MẢNH GHÉP</label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {[
                { size: 8, label: '8×8 (64 mảnh — Tiêu chuẩn)' },
                { size: 10, label: '10×10 (100 mảnh — Siêu khó)' },
              ].map((opt) => (
                <button
                  key={opt.size}
                  type="button"
                  className={`btn btn-sm ${settings.jigsawGrid === opt.size ? 'btn-orange' : 'btn-navy'}`}
                  onClick={() => setSettings((s) => ({ ...s, jigsawGrid: opt.size }))}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="field-label">THỜI GIAN MỖI VÒNG (GIÂY)</label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
              {[180, 300, 480].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  className={`btn btn-sm ${settings.roundDuration === sec ? 'btn-orange' : 'btn-navy'}`}
                  onClick={() => setSettings((s) => ({ ...s, roundDuration: sec }))}
                >
                  {sec}s ({Math.round(sec / 60)} phút)
                </button>
              ))}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 22 }}>
          <button className="btn btn-ghost" onClick={onClose}>
            Hủy
          </button>
          <button
            className="btn btn-orange"
            onClick={() => {
              sound.click();
              onCreate(settings);
            }}
          >
            <Sparkles size={16} /> Mở Host Command Center
          </button>
        </div>
      </div>
    </div>
  );
}
