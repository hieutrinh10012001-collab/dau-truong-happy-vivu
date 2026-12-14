import React, { useState, useRef, useEffect } from 'react';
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
  LogOut,
} from 'lucide-react';
import { PRESET_AVATARS } from '../data/arenaConfig';
import { sound } from '../utils/sound';

function GoogleGIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#FFC107"
        d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z"
      />
      <path
        fill="#FF3D00"
        d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238A11.91 11.91 0 0 1 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z"
      />
      <path
        fill="#1976D2"
        d="M43.611 20.083H42V20H24v8h11.303a12.04 12.04 0 0 1-4.087 5.571l.003-.002 6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z"
      />
    </svg>
  );
}

export default function HomeScreen({
  isAdminPage = false,
  initialUrlPin,
  onlineError,
  googleClientId,
  googleUser,
  onGoogleLoginSuccess,
  onGoogleSignOut,
  playerProfile,
  setPlayerProfile,
  roomSettings,
  onJoinRoom,
  onQuickHost,
  onOpenCustomHost,
  onOpenGameOptions,
}) {
  const [pin, setPin] = useState(initialUrlPin || '');
  const [authTab, setAuthTab] = useState('quick'); // 'quick' | 'guest'
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [googleError, setGoogleError] = useState('');
  const fileRef = useRef(null);

  useEffect(() => {
    if (initialUrlPin) {
      setPin(initialUrlPin);
    }
  }, [initialUrlPin]);

  const isPinValid = /^\d{6}$/.test(pin.trim());
  const isQuickReady = Boolean(googleUser?.googleVerified);
  const isGuestReady = playerProfile.name.trim().length >= 2;
  const canJoin = isPinValid && (authTab === 'quick' ? isQuickReady : isGuestReady);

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
    try {
      localStorage.setItem('hv_player_phone', playerProfile.phone || '');
    } catch {
      // ignore
    }
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1800);
  };

  const handleGoogleAuthClick = () => {
    sound.click();
    setGoogleError('');

    const clientId = googleClientId || import.meta.env.VITE_GOOGLE_CLIENT_ID || '';
    if (!clientId) {
      setGoogleError(
        'Chưa cấu hình GOOGLE_CLIENT_ID trên máy chủ. Quản trị viên hãy thêm biến môi trường GOOGLE_CLIENT_ID trong Render → Settings → Environment để kích hoạt đăng nhập Google.'
      );
      return;
    }

    if (!window.google?.accounts?.oauth2) {
      setGoogleError('Đang tải dịch vụ Google Sign-In, vui lòng thử lại sau 2 giây.');
      return;
    }

    setGoogleLoading(true);
    try {
      const tokenClient = window.google.accounts.oauth2.initTokenClient({
        client_id: clientId,
        scope: 'openid email profile',
        prompt: 'select_account',
        callback: async (tokenResponse) => {
          if (tokenResponse?.error || !tokenResponse?.access_token) {
            setGoogleLoading(false);
            if (tokenResponse?.error !== 'access_denied') {
              setGoogleError('Đăng nhập Google đã bị hủy hoặc không thành công.');
            }
            return;
          }

          try {
            // Verify token with backend (falls back to direct Google userinfo if offline)
            let user = null;
            try {
              const res = await fetch('/api/auth/google', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ accessToken: tokenResponse.access_token }),
              });
              if (res.ok) {
                const json = await res.json();
                if (json?.ok && json.user) user = json.user;
              }
            } catch {
              // fallback below
            }

            if (!user) {
              const gRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
                headers: { Authorization: `Bearer ${tokenResponse.access_token}` },
              });
              if (gRes.ok) {
                const gData = await gRes.json();
                user = {
                  name: gData.name || gData.email?.split('@')[0] || 'Google User',
                  email: gData.email || '',
                  picture: gData.picture || null,
                  googleVerified: true,
                };
              }
            }

            if (user) {
              sound.snap();
              onGoogleLoginSuccess(user);
            } else {
              setGoogleError('Không thể lấy thông tin tài khoản Google.');
            }
          } catch {
            setGoogleError('Lỗi khi xác thực tài khoản Google.');
          } finally {
            setGoogleLoading(false);
          }
        },
        error_callback: () => {
          setGoogleLoading(false);
        },
      });

      tokenClient.requestAccessToken({ prompt: 'select_account' });
    } catch {
      setGoogleLoading(false);
      setGoogleError('Không thể mở cửa sổ đăng nhập Google.');
    }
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
      <div className="glass-panel-orange join-card">
        {/* Happy Vivu Brand Logo */}
        <div className="brand-logo-wrap">
          <img
            src="/assets/happy-vivu-logo.png"
            alt="Happy Vivu"
            className="brand-logo-img"
          />
          <h1 className="brand-title">Đấu Trường Happy Vivu</h1>
          <p className="brand-subtitle" style={{ color: '#ffb067', fontWeight: 700 }}>
            Đấu trường trí tuệ sinh tồn 6 vòng • Vui Chu Du
          </p>
        </div>

        {(onlineError || googleError) && (
          <div
            style={{
              background: 'rgba(244, 63, 94, 0.16)',
              border: '1px solid rgba(244, 63, 94, 0.5)',
              color: '#fecdd3',
              borderRadius: 10,
              padding: '9px 12px',
              fontSize: '0.78rem',
              marginBottom: 12,
              lineHeight: 1.45,
            }}
          >
            {onlineError || googleError}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {/* 6-Digit PIN (no hardcoded room shortcut; user must type PIN from Host) */}
          <div className="pin-box-wrap">
            <label className="field-label">MÃ PIN PHÒNG (6 SỐ)</label>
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
              {googleUser?.googleVerified ? (
                <>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 11, marginBottom: 10 }}>
                    <div
                      className="avatar-dot"
                      style={{
                        width: 44,
                        height: 44,
                        fontSize: '1.1rem',
                        background: currentAvatar.bg,
                        border: '2px solid rgba(132, 204, 22, 0.75)',
                      }}
                    >
                      {googleUser.picture ? (
                        <img
                          src={googleUser.picture}
                          alt={googleUser.name}
                          referrerPolicy="no-referrer"
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      ) : (
                        googleUser.name?.slice(0, 2).toUpperCase() || 'G'
                      )}
                    </div>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <strong
                          style={{
                            fontSize: '0.92rem',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {googleUser.name}
                        </strong>
                        <span className="badge badge-emerald-solid" style={{ fontSize: '0.65rem', padding: '2px 7px' }}>
                          <CheckCircle2 size={11} /> Đã xác thực Google
                        </span>
                      </div>
                      <div
                        style={{
                          fontSize: '0.74rem',
                          color: 'var(--text-muted)',
                          marginTop: 2,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {googleUser.email}
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: 5 }}>
                      <button
                        type="button"
                        className="btn btn-navy btn-sm"
                        onClick={handleGoogleAuthClick}
                        disabled={googleLoading}
                        title="Đổi tài khoản Google khác"
                      >
                        Đổi
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        style={{ padding: '6px 8px' }}
                        onClick={() => {
                          sound.click();
                          onGoogleSignOut();
                        }}
                        title="Đăng xuất Google"
                      >
                        <LogOut size={13} />
                      </button>
                    </div>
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
                </>
              ) : (
                <div style={{ textAlign: 'center', padding: '6px 4px' }}>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: 10 }}>
                    Đăng nhập bằng tài khoản Google để xác thực tên, email và ảnh đại diện thi đấu
                  </div>
                  <button
                    type="button"
                    onClick={handleGoogleAuthClick}
                    disabled={googleLoading}
                    style={{
                      width: '100%',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 10,
                      padding: '11px 16px',
                      borderRadius: 10,
                      border: '1px solid rgba(255, 255, 255, 0.22)',
                      background: '#ffffff',
                      color: '#0f172a',
                      fontFamily: 'inherit',
                      fontWeight: 800,
                      fontSize: '0.88rem',
                      cursor: googleLoading ? 'wait' : 'pointer',
                      boxShadow: '0 4px 14px rgba(0, 0, 0, 0.3)',
                      transition: 'transform 0.15s ease',
                    }}
                  >
                    <GoogleGIcon />
                    {googleLoading ? 'Đang kết nối Google...' : 'Đăng nhập bằng tài khoản Google'}
                  </button>
                </div>
              )}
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
              fontWeight: 700,
              color: 'var(--text-muted)',
              marginTop: 10,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
            }}
          >
            <KeyRound size={13} color="#fbbf24" />
            VUI LÒNG NHẬP ĐÚNG SỐ PIN PHÒNG
          </div>
        </form>

        {/* Host Section — ONLY visible on Admin Page (/admin) */}
        {isAdminPage && (
          <div className="host-divider">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 6,
                fontSize: '0.72rem',
                fontWeight: 800,
                color: '#ff9c59',
                letterSpacing: '0.06em',
                marginBottom: 10,
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Crown size={14} color="#fbbf24" />
                QUYỀN QUẢN TRỊ / HOST ĐẤU TRƯỜNG
              </span>
              <a
                href="/"
                target="_blank"
                rel="noreferrer"
                style={{
                  color: '#7dd3fc',
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  textDecoration: 'none',
                }}
              >
                Trang Người Chơi ↗
              </a>
            </div>
            {/* Quick 6-Game Options Strip right in Main Menu */}
            {roomSettings && (
              <div
                style={{
                  marginBottom: 11,
                  padding: '10px 11px',
                  borderRadius: 12,
                  background: 'rgba(255, 107, 26, 0.08)',
                  border: '1px solid rgba(255, 125, 45, 0.4)',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    marginBottom: 7,
                  }}
                >
                  <span style={{ fontSize: '0.72rem', fontWeight: 900, color: '#ffb067', letterSpacing: '0.04em' }}>
                    ⚙️ TÙY CHỌN 6 TRÒ CHƠI
                  </span>
                  {onOpenGameOptions && (
                    <button
                      type="button"
                      className="btn btn-orange btn-sm"
                      style={{ padding: '3px 9px', fontSize: '0.68rem' }}
                      onClick={() => {
                        sound.click();
                        onOpenGameOptions();
                      }}
                    >
                      <Settings size={11} /> Chỉnh sửa
                    </button>
                  )}
                </div>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                    gap: 5,
                    fontSize: '0.68rem',
                    color: 'var(--text-secondary)',
                  }}
                >
                  <div style={{ padding: '4px 7px', borderRadius: 7, background: 'rgba(6, 15, 34, 0.58)', border: '1px solid rgba(255, 138, 61, 0.22)' }}>
                    <strong style={{ color: '#ff9c59' }}>1. Lật Thẻ:</strong>{' '}
                    {roomSettings.memory1Pairs === 10 ? '5×4' : roomSettings.memory1Pairs === 12 ? '6×4' : '4×4'}
                  </div>
                  <div style={{ padding: '4px 7px', borderRadius: 7, background: 'rgba(6, 15, 34, 0.58)', border: '1px solid rgba(255, 138, 61, 0.22)' }}>
                    <strong style={{ color: '#ff9c59' }}>2. Bi 98:</strong>{' '}
                    {roomSettings.lines98Target || 250}đ · {roomSettings.lines98Colors || 7} màu
                  </div>
                  <div style={{ padding: '4px 7px', borderRadius: 7, background: 'rgba(6, 15, 34, 0.58)', border: '1px solid rgba(255, 138, 61, 0.22)' }}>
                    <strong style={{ color: '#ff9c59' }}>3. Lật Thẻ Pro:</strong>{' '}
                    {roomSettings.memory2Pairs === 12 ? '6×4' : roomSettings.memory2Pairs === 18 ? '6×6' : '8×5'}
                  </div>
                  <div style={{ padding: '4px 7px', borderRadius: 7, background: 'rgba(6, 15, 34, 0.58)', border: '1px solid rgba(255, 138, 61, 0.22)' }}>
                    <strong style={{ color: '#ff9c59' }}>4. Nối Hình:</strong>{' '}
                    {roomSettings.onetSize || '12x8'} · {roomSettings.onetGravity !== false ? 'Rơi' : 'Cố định'}
                  </div>
                  <div style={{ padding: '4px 7px', borderRadius: 7, background: 'rgba(6, 15, 34, 0.58)', border: '1px solid rgba(255, 138, 61, 0.22)' }}>
                    <strong style={{ color: '#ff9c59' }}>5. Đào Vàng:</strong>{' '}
                    {roomSettings.goldDiamonds !== false ? '💎' : ''}
                    {roomSettings.goldPigs !== false ? '🐷' : ''}
                    {roomSettings.goldTnt !== false ? '🧨' : ''}
                    {roomSettings.goldDiamonds === false && roomSettings.goldPigs === false && roomSettings.goldTnt === false
                      ? 'Cơ bản'
                      : ''}
                  </div>
                  <div style={{ padding: '4px 7px', borderRadius: 7, background: 'rgba(6, 15, 34, 0.58)', border: '1px solid rgba(255, 138, 61, 0.22)' }}>
                    <strong style={{ color: '#ff9c59' }}>6. Ghép Tranh:</strong>{' '}
                    {roomSettings.jigsawGrid || 8}×{roomSettings.jigsawGrid || 8}
                  </div>
                </div>
              </div>
            )}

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
                className="btn btn-orange btn-pill"
                onClick={() => {
                  sound.click();
                  onOpenCustomHost();
                }}
              >
                <Settings size={15} /> Phòng tùy chọn
              </button>
            </div>
          </div>
        )}
      </div>

      <div style={{ marginTop: 14, fontSize: '0.74rem', color: 'var(--text-muted)', textAlign: 'center' }}>
        Đấu Trường Happy Vivu — Vui Chu Du
      </div>
    </div>
  );
}
