import React, { useState } from 'react';
import { X, Settings, Sparkles } from 'lucide-react';
import { sound } from '../utils/sound';

export default function CustomRoomModal({ initialSettings, onClose, onCreate, mode = 'create' }) {
  const [settings, setSettings] = useState({
    allowGuests: true,
    ...initialSettings,
  });

  const toggle = (key) => {
    sound.click();
    setSettings((s) => ({ ...s, [key]: !s[key] }));
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="glass-panel-orange modal-box" style={{ width: 'min(640px, 95vw)', maxWidth: 640 }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Settings size={18} color="#ff8a3d" />
            <h2 style={{ fontSize: '1.1rem', fontWeight: 900, color: '#ff9c59' }}>
              Tùy Chỉnh 6 Trò Chơi & Phòng Đấu — Happy Vivu
            </h2>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* General Room Settings */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
            <div>
              <label className="field-label">BOT AI HỖ TRỢ (PHÒNG 100 NGƯỜI)</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 6 }}>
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
                    style={{ fontSize: '0.72rem', padding: '6px 6px' }}
                    onClick={() => setSettings((s) => ({ ...s, botCount: opt.n, maxPlayers: 100 }))}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="field-label">THỜI GIAN MỖI VÒNG & KHÁCH</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6, marginBottom: 6 }}>
                {[180, 300, 480].map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    className={`btn btn-sm ${settings.roundDuration === sec ? 'btn-orange' : 'btn-navy'}`}
                    style={{ fontSize: '0.72rem', padding: '6px 4px' }}
                    onClick={() => setSettings((s) => ({ ...s, roundDuration: sec }))}
                  >
                    {Math.round(sec / 60)}p
                  </button>
                ))}
              </div>
              <button
                type="button"
                className={`btn btn-sm ${settings.allowGuests ? 'btn-emerald' : 'btn-rose'}`}
                style={{ width: '100%', fontSize: '0.72rem', padding: '6px' }}
                onClick={() => toggle('allowGuests')}
              >
                {settings.allowGuests ? 'Tài khoản Khách: ĐANG BẬT' : 'Chỉ Google (Tắt Khách)'}
              </button>
            </div>
          </div>

          <hr style={{ border: 'none', borderTop: '1px solid rgba(255,138,61,0.22)' }} />

          {/* Trò 1: Lật thẻ 4x4 */}
          <div>
            <label className="field-label" style={{ color: '#ffb067' }}>
              TRÒ 1: LẬT THẺ — LƯỚI MẶC ĐỊNH 4×4
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {[
                { pairs: 8, label: '4×4 (8 cặp — Mặc định)' },
                { pairs: 10, label: '5×4 (10 cặp — Mở rộng)' },
              ].map((opt) => (
                <button
                  key={opt.pairs}
                  type="button"
                  className={`btn btn-sm ${(settings.memory1Pairs || 8) === opt.pairs ? 'btn-orange' : 'btn-navy'}`}
                  onClick={() => setSettings((s) => ({ ...s, memory1Pairs: opt.pairs }))}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Trò 2: Bi màu 98 */}
          <div>
            <label className="field-label" style={{ color: '#ffb067' }}>
              TRÒ 2: BI MÀU 98 — ĐIỂM MỤC TIÊU & SỐ MÀU BI
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6, marginBottom: 6 }}>
              {[100, 200, 250, 350].map((pts) => (
                <button
                  key={pts}
                  type="button"
                  className={`btn btn-sm ${(settings.lines98Target || 250) === pts ? 'btn-orange' : 'btn-navy'}`}
                  onClick={() => setSettings((s) => ({ ...s, lines98Target: pts }))}
                >
                  {pts} điểm
                </button>
              ))}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
              {[5, 6, 7].map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`btn btn-sm ${(settings.lines98Colors || 7) === c ? 'btn-cyan' : 'btn-navy'}`}
                  onClick={() => setSettings((s) => ({ ...s, lines98Colors: c }))}
                >
                  {c} màu bi {c === 7 ? '(Chuẩn)' : ''}
                </button>
              ))}
            </div>
          </div>

          {/* Trò 3: Lật thẻ cao cấp */}
          <div>
            <label className="field-label" style={{ color: '#ffb067' }}>
              TRÒ 3: LẬT THẺ CAO CẤP — KÍCH THƯỚC BẢNG THẺ
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
              {[
                { pairs: 12, label: '6×4 (12 cặp)' },
                { pairs: 18, label: '6×6 (18 cặp)' },
                { pairs: 20, label: '8×5 (20 cặp — Mặc định)' },
              ].map((opt) => (
                <button
                  key={opt.pairs}
                  type="button"
                  className={`btn btn-sm ${(settings.memory2Pairs || 20) === opt.pairs ? 'btn-orange' : 'btn-navy'}`}
                  onClick={() => setSettings((s) => ({ ...s, memory2Pairs: opt.pairs }))}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Trò 4: Nối hình */}
          <div>
            <label className="field-label" style={{ color: '#ffb067' }}>
              TRÒ 4: NỐI HÌNH — LƯỚI & HIỆU ỨNG RƠI XUỐNG
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6, marginBottom: 6 }}>
              {[
                { key: '8x6', label: '8×6 (24 cặp)' },
                { key: '10x7', label: '10×7 (35 cặp)' },
                { key: '12x8', label: '12×8 (48 cặp — Mặc định)' },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  className={`btn btn-sm ${(settings.onetSize || '12x8') === opt.key ? 'btn-orange' : 'btn-navy'}`}
                  onClick={() => setSettings((s) => ({ ...s, onetSize: opt.key }))}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
              <button
                type="button"
                className={`btn btn-sm ${settings.onetGravity !== false ? 'btn-cyan' : 'btn-navy'}`}
                onClick={() => setSettings((s) => ({ ...s, onetGravity: true }))}
              >
                Chế độ: Rơi xuống (Mặc định)
              </button>
              <button
                type="button"
                className={`btn btn-sm ${settings.onetGravity === false ? 'btn-cyan' : 'btn-navy'}`}
                onClick={() => setSettings((s) => ({ ...s, onetGravity: false }))}
              >
                Chế độ: Cố định
              </button>
            </div>
          </div>

          {/* Trò 5: Đào vàng Happy Vivu */}
          <div>
            <label className="field-label" style={{ color: '#ffb067' }}>
              TRÒ 5: ĐÀO VÀNG HAPPY VIVU — MỤC TIÊU & VẬT PHẨM ĐẶC BIỆT
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6, marginBottom: 6 }}>
              {[800, 1200, 1800].map((val) => (
                <button
                  key={val}
                  type="button"
                  className={`btn btn-sm ${(settings.goldTarget || 1200) === val ? 'btn-orange' : 'btn-navy'}`}
                  onClick={() => setSettings((s) => ({ ...s, goldTarget: val }))}
                >
                  Mục tiêu ${val}
                </button>
              ))}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
              <button
                type="button"
                className={`btn btn-sm ${settings.goldDiamonds !== false ? 'btn-emerald' : 'btn-ghost'}`}
                onClick={() => toggle('goldDiamonds')}
              >
                💎 Kim cương: {settings.goldDiamonds !== false ? 'BẬT' : 'TẮT'}
              </button>
              <button
                type="button"
                className={`btn btn-sm ${settings.goldPigs !== false ? 'btn-emerald' : 'btn-ghost'}`}
                onClick={() => toggle('goldPigs')}
              >
                🐷 Lợn chạy: {settings.goldPigs !== false ? 'BẬT' : 'TẮT'}
              </button>
              <button
                type="button"
                className={`btn btn-sm ${settings.goldTnt !== false ? 'btn-emerald' : 'btn-ghost'}`}
                onClick={() => toggle('goldTnt')}
              >
                🧨 Thuốc nổ: {settings.goldTnt !== false ? 'BẬT' : 'TẮT'}
              </button>
            </div>
          </div>

          {/* Trò 6: Ghép tranh */}
          <div>
            <label className="field-label" style={{ color: '#ffb067' }}>
              TRÒ 6: GHÉP TRANH NHÂN SỰ HAPPY VIVU — LƯỚI MẢNH GHÉP
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {[
                { size: 8, label: '8×8 (64 mảnh — Tiêu chuẩn)' },
                { size: 10, label: '10×10 (100 mảnh — Siêu khó)' },
              ].map((opt) => (
                <button
                  key={opt.size}
                  type="button"
                  className={`btn btn-sm ${(settings.jigsawGrid || 8) === opt.size ? 'btn-orange' : 'btn-navy'}`}
                  onClick={() => setSettings((s) => ({ ...s, jigsawGrid: opt.size }))}
                >
                  {opt.label}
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
            <Sparkles size={16} /> {mode === 'save' ? 'Lưu tùy chọn' : 'Mở Host Command Center'}
          </button>
        </div>
      </div>
    </div>
  );
}
