import React, { useState, useRef } from 'react';
import {
  Zap,
  User,
  KeyRound,
  Crown,
  Settings,
  CheckCircle2,
  Upload,
  Smile,
  ArrowRight,
  AlertTriangle,
  Wifi,
  WifiOff,
  Globe,
} from 'lucide-react';
import { PRESET_AVATARS } from '../data/arenaConfig';
import { sound } from '../utils/sound';

export default function HomeScreen({
  defaultPin,
  serverOnline,
  onlineError,
  playerProfile,
  setPlayerProfile,
  onJoinRoom,
  onQuickHost,
  onOpenCustomHost,
}) {
  const [pin, setPin] = useState(defaultPin || '795166');
  const [authTab, setAuthTab] = useState('quick'); // 'quick' | 'guest'
  const [editingQuick, setEditingQuick] = useState(false);
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const fileRef = useRef(null);

  const isPinValid = /^\d{6}$/.test(pin.trim());
  const isNameValid = playerProfile.name.trim().length >= 2;
  const canJoin = isPinValid && isNameValid;

  const handlePinChange = (e) => {
    const cleaned = e.target.value.replace(/\D/g, '').slice(0, 6);
    setPin(cleaned);
  };

  const handleUploadAvatar = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setPlayerProfile((p) => ({ ...p, avatarImg: reader.result }));
    };
    reader.readAsDataURL(file);
  };

  const handleSavePhone = () => {
    sound.click();
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1800);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!canJoin) return;
    sound.click();
    onJoinRoom(pin.trim(), authTab === 'guest');
  };

  const currentAvatar = PRESET_AVATARS.find((a) => a.id === playerProfile.avatarId) || PRESET_AVATARS[0];

  return (
    <div className="home-wrapper">
      {/* Online Status Pill */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          marginBottom: 14,
          flexWrap: 'wrap',
          justifyContent: 'center',
        }}
      >
        <span className={`badge ${serverOnline ? 'badge-emerald' : 'badge-orange'}`} style={{ padding: '5px 12px', fontSize: '0.75rem' }}>
          {serverOnline ? <Wifi size={13} /> : <WifiOff size={13} />}
          {serverOnline ? 'Multiplayer Online (WebSocket Sẵn Sàng)' : 'Chế độ Offline (Chơi đơn cục bộ)'}
        </span>
        <span className="badge badge-cyan" style={{ padding: '5px 12px', fontSize: '0.75rem' }}>
          <Globe size={13} /> happyvivu.game.com
        </span>
      </div>

      <div className="glass-panel-orange join-card">
        {/* Happy Vivu Brand Logo */}
        <div className="brand-logo-wrap">
          <img
            src="/assets/happy-vivu-logo.png"
            alt="Happy Vivu"
            className="brand-logo-img"
          />
          <h1 className="brand-title">Đấu Trường Happy Vivu</h1>
          <p className="brand-subtitle">Đấu trường trí tuệ loại trực tiếp • Nhiều người chơi Online</p>
        </div>

        {onlineError && (
          <div
            style={{
              background: 'rgba(244, 63, 94, 0.16)',
              border: '1px solid rgba(244, 63, 94, 0.5)',
              color: '#fecdd3',
              borderRadius: 10,
              padding: '9px 12px',
              fontSize: '0.78rem',
              marginBottom: 12,
              lineHeight: 1.4,
            }}
          >
            {onlineError}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {/* 6-Digit PIN */}
          <div className="pin-box-wrap">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <label className="field-label" style={{ marginBottom: 0 }}>
                MÃ PIN PHÒNG (6 SỐ)
              </label>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                style={{ padding: '2px 9px', fontSize: '0.7rem' }}
                onClick={() => {
                  sound.click();
                  setPin(defaultPin || '795166');
                }}
              >
                Phòng trực tiếp ({defaultPin || '795166'})
              </button>
            </div>
            <input
              type="text"
              inputMode="numeric"
              className="pin-input-big"
              placeholder="000000"
              value={pin}
              onChange={handlePinChange}
              maxLength={6}
              aria-label="Mã PIN phòng 6 số"
            />
          </div>

          {/* Auth Tabs */}
          <div className="mode-tabs">
            <button
              type="button"
              className={`mode-tab ${authTab === 'quick' ? 'active' : ''}`}
              onClick={() => {
                sound.click();
                setAuthTab('quick');
              }}
            >
              <Zap size={15} color="#ff8a3d" />
              Đăng nhập nhanh
            </button>
            <button
              type="button"
              className={`mode-tab ${authTab === 'guest' ? 'active' : ''}`}
              onClick={() => {
                sound.click();
                setAuthTab('guest');
              }}
            >
              <User size={15} color="#7dd3fc" />
              Tài khoản Khách
            </button>
          </div>

          {authTab === 'quick' ? (
            <div className="profile-card-mini">
              <div style={{ display: 'flex', alignItems: 'center', gap: 11, marginBottom: 10 }}>
                <div
                  className="avatar-dot"
                  style={{
                    width: 42,
                    height: 42,
                    fontSize: '1.15rem',
                    background: currentAvatar.bg,
                    border: '2px solid rgba(255, 138, 61, 0.7)',
                  }}
                >
                  {playerProfile.avatarImg ? (
                    <img
                      src={playerProfile.avatarImg}
                      alt="avatar"
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  ) : (
                    currentAvatar.label
                  )}
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  {editingQuick ? (
                    <input
                      className="hv-input"
                      style={{ padding: '6px 10px', fontSize: '0.84rem' }}
                      value={playerProfile.name}
                      onChange={(e) => setPlayerProfile((p) => ({ ...p, name: e.target.value }))}
                      placeholder="Nhập biệt danh..."
                      autoFocus
                    />
                  ) : (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: '0.92rem' }}>{playerProfile.name}</strong>
                      <span className="badge badge-emerald-solid" style={{ fontSize: '0.65rem', padding: '2px 7px' }}>
                        <CheckCircle2 size={11} /> Thành viên Vivu
                      </span>
                    </div>
                  )}
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: 2 }}>
                    {playerProfile.email}
                  </div>
                </div>

                <button
                  type="button"
                  className="btn btn-navy btn-sm"
                  onClick={() => {
                    sound.click();
                    setEditingQuick((v) => !v);
                  }}
                >
                  {editingQuick ? 'Xong' : 'Đổi'}
                </button>
              </div>

              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  className="hv-input"
                  style={{ padding: '8px 12px', fontSize: '0.82rem' }}
                  placeholder="Số điện thoại / Zalo (nhận thưởng)"
                  value={playerProfile.phone}
                  onChange={(e) => setPlayerProfile((p) => ({ ...p, phone: e.target.value }))}
                />
                <button type="button" className="btn btn-navy btn-sm" onClick={handleSavePhone}>
                  {savedNotice ? 'Đã lưu ✓' : 'Lưu'}
                </button>
              </div>
            </div>
          ) : (
            <div style={{ marginBottom: 14 }}>
              <div className="guest-warning">
                <div style={{ display: 'flex', gap: 7, alignItems: 'flex-start' }}>
                  <AlertTriangle size={15} style={{ flexShrink: 0, marginTop: 1 }} />
                  <span>
                    <strong>Tài khoản khách:</strong> Thông tin tự nhập không được xác thực. Nếu phòng đấu tắt tính năng cho phép khách, bạn sẽ không thể tham gia.
                  </span>
                </div>
              </div>

              <div style={{ marginBottom: 10 }}>
                <label className="field-label">TÊN HIỂN THỊ (NICKNAME) *</label>
                <input
                  className="hv-input"
                  placeholder="Nhập biệt danh thi đấu..."
                  value={playerProfile.name}
                  onChange={(e) => setPlayerProfile((p) => ({ ...p, name: e.target.value }))}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 10 }}>
                <div>
                  <label className="field-label">EMAIL NHẬN GIẢI *</label>
                  <input
                    className="hv-input"
                    placeholder="email@example.com"
                    value={playerProfile.email}
                    onChange={(e) => setPlayerProfile((p) => ({ ...p, email: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="field-label">SỐ ĐIỆN THOẠI / ZALO *</label>
                  <input
                    className="hv-input"
                    placeholder="0912345678"
                    value={playerProfile.phone}
                    onChange={(e) => setPlayerProfile((p) => ({ ...p, phone: e.target.value }))}
                  />
                </div>
              </div>

              <div>
                <label className="field-label">ẢNH ĐẠI DIỆN</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div
                    className="avatar-dot"
                    style={{
                      width: 38,
                      height: 38,
                      fontSize: '1.1rem',
                      background: currentAvatar.bg,
                      border: '2px solid #34d399',
                    }}
                  >
                    {playerProfile.avatarImg ? (
                      <img
                        src={playerProfile.avatarImg}
                        alt="avatar"
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    ) : (
                      currentAvatar.label
                    )}
                  </div>
                  <button
                    type="button"
                    className="btn btn-navy btn-sm"
                    onClick={() => {
                      sound.click();
                      setShowAvatarPicker((v) => !v);
                    }}
                  >
                    <Smile size={14} /> Chọn Avatar
                  </button>
                  <button
                    type="button"
                    className="btn btn-cyan btn-sm"
                    onClick={() => fileRef.current?.click()}
                  >
                    <Upload size={14} /> Tải ảnh
                  </button>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={handleUploadAvatar}
                  />
                </div>

                {showAvatarPicker && (
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: 7,
                      marginTop: 9,
                      padding: 9,
                      borderRadius: 10,
                      background: 'rgba(5,12,27,0.85)',
                      border: '1px solid rgba(110,155,225,0.2)',
                    }}
                  >
                    {PRESET_AVATARS.map((av) => (
                      <button
                        key={av.id}
                        type="button"
                        onClick={() => {
                          sound.click();
                          setPlayerProfile((p) => ({ ...p, avatarId: av.id, avatarImg: null }));
                          setShowAvatarPicker(false);
                        }}
                        style={{
                          width: 36,
                          height: 36,
                          borderRadius: '50%',
                          background: av.bg,
                          border:
                            playerProfile.avatarId === av.id && !playerProfile.avatarImg
                              ? '2px solid #fff'
                              : '2px solid transparent',
                          fontSize: '1.05rem',
                          cursor: 'pointer',
                        }}
                      >
                        {av.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Join Button */}
          <button
            type="submit"
            className="btn btn-orange"
            style={{ width: '100%', padding: '13px 18px', fontSize: '0.98rem' }}
            disabled={!canJoin}
          >
            Tham gia đấu trường
            <ArrowRight size={18} />
          </button>

          <div
            style={{
              textAlign: 'center',
              fontSize: '0.75rem',
              color: isPinValid ? '#6ee7b7' : 'var(--text-muted)',
              marginTop: 9,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 5,
            }}
          >
            <KeyRound size={13} color={isPinValid ? '#34d399' : '#fbbf24'} />
            {isPinValid
              ? `Sẵn sàng tham gia phòng #${pin}`
              : 'Vui lòng nhập đúng 6 số mã PIN phòng'}
          </div>
        </form>

        {/* Host Section */}
        <div className="host-divider">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              fontSize: '0.72rem',
              fontWeight: 800,
              color: '#ff9c59',
              letterSpacing: '0.06em',
              marginBottom: 10,
            }}
          >
            <Crown size={14} color="#fbbf24" />
            QUYỀN QUẢN TRỊ / HOST ĐẤU TRƯỜNG
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <button
              type="button"
              className="btn btn-emerald btn-pill"
              onClick={() => {
                sound.click();
                onQuickHost();
              }}
            >
              <Zap size={15} /> Tạo phòng nhanh
            </button>
            <button
              type="button"
              className="btn btn-cyan btn-pill"
              onClick={() => {
                sound.click();
                onOpenCustomHost();
              }}
            >
              <Settings size={15} /> Phòng tùy chọn
            </button>
          </div>
        </div>
      </div>

      <div style={{ marginTop: 14, fontSize: '0.74rem', color: 'var(--text-muted)', textAlign: 'center' }}>
        Đấu Trường Happy Vivu — Vui Chu Du • happyvivu.game.com
      </div>
    </div>
  );
}
