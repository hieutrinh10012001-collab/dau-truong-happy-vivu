export const ROUNDS_CONFIG = [
  {
    id: 1,
    key: 'memory1',
    name: 'Lật Thẻ 4×4',
    musicTrack: 'round1',
    tier: 'Khởi Động',
    shortDesc: 'Lật mở và ghép đúng toàn bộ các cặp thẻ biểu tượng trên lưới 4×4.',
    introControls: 'Chạm trực tiếp vào từng thẻ để lật mở. Ghi nhớ vị trí và ghép đúng toàn bộ cặp thẻ nhanh nhất!',
    defaultQuota: 50,
    duration: 300,
    accent: '#ff8a3d',
    controls: [
      { title: 'Lật mở thẻ', hint: 'Chạm trực tiếp vào thẻ biểu tượng' },
      { title: 'Quy tắc ghép đôi', hint: 'Lật 2 thẻ giống nhau để mở khóa' },
      { title: 'Tốc độ khởi động', hint: 'Hoàn thành nhanh nhất để vào Top 50' },
    ],
  },
  {
    id: 2,
    key: 'game2048',
    name: '2048',
    musicTrack: 'round2',
    tier: 'Chiến Binh',
    shortDesc: 'Trượt và gộp các ô số giống nhau để tạo thành ô mục tiêu 2048 nhanh nhất.',
    introControls: 'Điện thoại: Vuốt ← ↑ → ↓ trực tiếp trên bảng. Máy tính: Dùng phím mũi tên hoặc WASD để gộp số đạt ô mục tiêu!',
    defaultQuota: 25,
    duration: 420,
    accent: '#ff8a3d',
    controls: [
      { title: 'Cảm ứng (Điện thoại)', hint: 'Vuốt ← ↑ → ↓ trực tiếp trên bảng số' },
      { title: 'Bàn phím (Máy tính)', hint: 'Phím mũi tên hoặc W A S D' },
      { title: 'Mục tiêu vòng 2', hint: 'Gộp đạt ô mục tiêu nhanh nhất để vào Top 25' },
    ],
  },
  {
    id: 3,
    key: 'tetris',
    name: 'Tetris Sprint',
    musicTrack: 'round3',
    tier: 'Chiến Binh',
    shortDesc: 'Xếp gạch xóa đủ số hàng mục tiêu nhanh nhất.',
    introControls: 'Điện thoại: Chạm bảng để xoay, vuốt ←/→ di chuyển, vuốt ↓ nhanh thả cứng, vuốt ↑ Hold. Máy tính: ←/→, ↑ xoay, Space thả cứng!',
    defaultQuota: 15,
    duration: 300,
    accent: '#34d399',
    controls: [
      { title: 'Cảm ứng (Điện thoại)', hint: 'Chạm: Xoay · Vuốt ←/→: Di chuyển' },
      { title: 'Thả cứng & Hold', hint: 'Vuốt ↓ nhanh / Space · Vuốt ↑ / C' },
      { title: 'Mục tiêu vòng 3', hint: 'Xóa đủ số hàng mục tiêu để vào Top 15' },
    ],
  },
  {
    id: 4,
    key: 'onet',
    name: 'Nối Hình',
    musicTrack: 'round4',
    tier: 'Chiến Binh',
    shortDesc: 'Nối 2 ô giống nhau bằng tối đa 3 đoạn thẳng để dọn sạch bảng.',
    introControls: 'Chạm lần lượt 2 ô có biểu tượng giống nhau sao cho đường nối gãy tối đa 2 góc (3 đoạn thẳng) để ăn cặp!',
    defaultQuota: 10,
    duration: 420,
    accent: '#fbbf24',
    controls: [
      { title: 'Chọn & Nối cặp', hint: 'Chạm ô 1 → Chạm ô 2 giống nhau' },
      { title: 'Luật 3 đoạn thẳng', hint: 'Đường nối không bị chắn, tối đa 2 góc gãy' },
      { title: 'Tự đảo bảng', hint: 'Dùng nút Gợi ý hoặc Đảo bảng khi bí' },
    ],
  },
  {
    id: 5,
    key: 'goldminer',
    name: 'Đào Vàng Happy Vivu',
    musicTrack: 'round5',
    tier: 'Siêu Đấu Sĩ',
    shortDesc: 'Thả móc câu kéo vàng, kim cương, túi bí ẩn để đạt đủ điểm mục tiêu nhanh nhất.',
    introControls: 'Nhấn ↓, Space hoặc chạm màn hình để thả móc câu. Nhấn ↑ / phím E (hoặc nút Thuốc nổ) để phá đá đang kéo!',
    defaultQuota: 5,
    duration: 300,
    accent: '#ff6b1a',
    controls: [
      { title: 'Thả móc câu', hint: 'Chạm màn hình / Space / phím ↓' },
      { title: 'Ném thuốc nổ phá đá', hint: 'Phím ↑ / E hoặc nút 🧨 Thuốc nổ' },
      { title: 'Săn điểm thưởng', hint: 'Ưu tiên Kim cương, Vàng to & Lợn chạy' },
    ],
  },
  {
    id: 6,
    key: 'jigsaw',
    name: 'Ghép Tranh',
    musicTrack: 'round6',
    tier: 'Chung Kết',
    shortDesc: 'Ghép các mảnh theo khớp nối cạnh để hoàn thiện bức ảnh nhân sự Happy Vivu.',
    introControls: 'Kéo thả mảnh tự do trong khung tranh (hoặc chạm chọn rồi chạm khung). Khi ghép đúng, các mảnh sẽ tự hít khớp thành cụm!',
    defaultQuota: 3,
    duration: 420,
    accent: '#ff6b1a',
    controls: [
      { title: 'Kéo đặt mảnh', hint: 'Chạm giữ & kéo vào khung tranh' },
      { title: 'Chạm chọn & đặt', hint: 'Chạm chọn mảnh → Chạm khung đích' },
      { title: 'Tiện ích hỗ trợ', hint: 'Dùng thanh công cụ dưới màn hình' },
    ],
  },
];

export const DEFAULT_GAME_SETTINGS = {
  botCount: 0,
  maxPlayers: 100,
  roundDuration: 300,
  allowGuests: true,
  // Trò 1: Lật thẻ mặc định 4x4 (8 cặp)
  memory1Pairs: 8,
  // Trò 2: 2048
  g2048Target: 2048,
  g2048Grid: 4,
  // Trò 3: Tetris Sprint (mặc định 15 hàng)
  tetrisTarget: 15,
  // Trò 4: Nối hình mặc định 12x8 (48 cặp) + Rơi xuống
  onetSize: '12x8', // '8x6' | '10x7' | '12x8'
  onetGravity: true,
  // Trò 5: Đào vàng Happy Vivu
  goldTarget: 1200,
  goldDiamonds: true,
  goldPigs: true,
  goldTnt: true,
  // Trò 6: Ghép tranh giữ nguyên 8x8 / 10x10
  jigsawGrid: 8,
};

export const PRESET_AVATARS = [
  { id: 'av1', label: '✈️', bg: 'linear-gradient(135deg, #ff6b1a, #ea580c)' },
  { id: 'av2', label: '🔥', bg: 'linear-gradient(135deg, #f59e0b, #dc2626)' },
  { id: 'av3', label: '🧭', bg: 'linear-gradient(135deg, #0ea5e9, #1d4ed8)' },
  { id: 'av4', label: '🏝️', bg: 'linear-gradient(135deg, #10b981, #047857)' },
  { id: 'av5', label: '🚀', bg: 'linear-gradient(135deg, #8b5cf6, #4f46e5)' },
  { id: 'av6', label: '👑', bg: 'linear-gradient(135deg, #fbbf24, #d97706)' },
  { id: 'av7', label: '⚡', bg: 'linear-gradient(135deg, #06b6d4, #0284c7)' },
  { id: 'av8', label: '🦁', bg: 'linear-gradient(135deg, #fb7185, #e11d48)' },
];

const BOT_FIRST_NAMES = [
  'Anh Khoa Nguyễn', 'Trường Bùi Văn', 'Thái Hồ Phương', 'Triệu Sơn D.I.Y', 'Merasilm',
  'Vinh Kacer', 'Toàn Châu', 'Hà Nguyễn', 'Kenti', 'Huyền La', 'Hoàng Trần', 'Minh Sang',
  'Lâm Nguyễn', 'Thái Hòa Đỗ', 'Hùng Nguyễn Thanh', 'Minh Đức', 'Hoàng Nguyễn Việt',
  'JayKy Trương', 'Nhật Anh Lê Công', 'Duyên Cam', 'Sving', 'Huy Nguyễn', 'Duy Phương',
  'Quy Van', 'Lê Minh Thuận', 'GMH_Aker', 'Phạm Hồng Cường', 'Tuấn Nguyễn Thái',
  'Nguyễn Quang Tuấn', 'Kati', 'Sơn Thiên', 'Yim Elwood', 'Lan Nhi', 'Vũ Minh',
  'Ngọc Hoàng', 'Bùi Thị Hương Giang', 'Thùy Linh Hoàng', 'Ngọc Thảo', 'Hải Đăng Nguyễn',
  'Phương Thảo Trần Thị', 'Khôi Nguyễn Hữu', 'Đức Nguyễn', 'Quân Hoàng', 'Huế Hồng',
  'Bảo Nguyên', 'Hoàn Bùi', 'Lâm Tùng', 'Nam Lê Hoài', 'Lê Quế', 'Kiên Nguyễn',
];

const AVATAR_COLORS = [
  '#ff6b1a', '#0ea5e9', '#10b981', '#8b5cf6', '#f59e0b',
  '#ec4899', '#06b6d4', '#ef4444', '#6366f1', '#14b8a6',
];

export function generateBotRoster(count = 20) {
  const bots = [];
  for (let i = 0; i < count; i++) {
    const baseName = BOT_FIRST_NAMES[i % BOT_FIRST_NAMES.length];
    const suffix = i >= BOT_FIRST_NAMES.length ? ` ${Math.floor(i / BOT_FIRST_NAMES.length) + 1}` : '';
    const name = `${baseName}${suffix}`;
    const initials = name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join('');
    bots.push({
      id: `bot-${i + 1}`,
      slot: i + 2,
      name,
      initials: initials || 'HV',
      color: AVATAR_COLORS[i % AVATAR_COLORS.length],
      isBot: true,
      alive: true,
      banned: false,
      status: 'playing',
      progress: 0,
      roundTime: null,
      totalTime: 0,
      roundsCleared: 0,
      skill: 0.45 + Math.random() * 0.95,
    });
  }
  return bots;
}

export function generatePin() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export function getRoundQuota(roundIndex) {
  const r = ROUNDS_CONFIG[roundIndex] || ROUNDS_CONFIG[0];
  return r.defaultQuota;
}

export function formatClock(sec) {
  const s = Math.max(0, Math.floor(sec));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}
