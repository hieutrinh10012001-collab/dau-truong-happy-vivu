export const ROUNDS_CONFIG = [
  {
    id: 1,
    key: 'jigsaw',
    name: 'Jigsaw Shift',
    tier: 'Chiến Binh',
    shortDesc: 'Ghép các mảnh theo khớp nối cạnh để hoàn thiện bức ảnh.',
    introControls: 'Kéo thả mảnh (hoặc chạm chọn mảnh rồi chạm ô đích). Dùng nút Xem ảnh mẫu nếu cần hỗ trợ.',
    defaultQuota: 50,
    duration: 300,
    accent: '#ff6b1a',
    controls: [
      { title: 'Kéo đặt mảnh', hint: 'Chạm giữ & kéo vào khung tranh' },
      { title: 'Chạm chọn & đặt', hint: 'Chạm chọn mảnh → Chạm ô đích' },
      { title: 'Xoay mảnh / Tiện ích', hint: 'Dùng thanh công cụ dưới màn hình' },
    ],
  },
  {
    id: 2,
    key: 'tubes',
    name: 'Cyber Liquid Tubes',
    tier: 'Chiến Binh',
    shortDesc: 'Rót phân loại chất lỏng để mỗi ống chỉ chứa 1 màu đồng nhất.',
    introControls: 'Chạm chọn ống nguồn rồi chạm ống đích để rót các tầng cùng màu. Có thể dùng Hoàn tác hoặc Làm lại.',
    defaultQuota: 25,
    duration: 300,
    accent: '#38bdf8',
    controls: [
      { title: 'Chọn & Rót nước', hint: 'Chạm ống nguồn → Chạm ống đích' },
      { title: 'Quy tắc rót', hint: 'Cùng màu trên cùng hoặc ống trống' },
      { title: 'Chơi lại từ đầu', hint: 'Dùng nút Hoàn tác / Làm lại' },
    ],
  },
  {
    id: 3,
    key: 'tetris',
    name: 'Tetris Sprint',
    tier: 'Chiến Binh',
    shortDesc: 'Xếp gạch xóa đủ số hàng mục tiêu nhanh nhất.',
    introControls: 'Phím ← → (hoặc A/D) di chuyển, ↑/W xoay gạch, ↓ thả nhanh, Space thả cứng ngay, phím C giữ gạch (Hold).',
    defaultQuota: 15,
    duration: 300,
    accent: '#fbbf24',
    controls: [
      { title: 'Di chuyển ngang', hint: 'Phím ← → hoặc A / D' },
      { title: 'Xoay gạch / Hold', hint: 'Phím ↑ / W xoay • C giữ gạch' },
      { title: 'Thả nhanh / Cứng', hint: 'Phím ↓ thả nhanh • Space thả cứng' },
    ],
  },
  {
    id: 4,
    key: 'unblock',
    name: 'Unblock Matrix',
    tier: 'Chiến Binh',
    shortDesc: 'Trượt các khối chắn đường để đưa Khối Cam-Đỏ thoát ra cửa phải.',
    introControls: 'Chạm giữ và kéo từng khối dọc/ngang theo chiều của khối để mở đường cho Khối Cam-Đỏ (▶) ra cửa EXIT.',
    defaultQuota: 10,
    duration: 300,
    accent: '#f43f5e',
    controls: [
      { title: 'Trượt khối', hint: 'Chạm giữ & kéo theo chiều khối' },
      { title: 'Đích thoát EXIT', hint: 'Đưa khối có biểu tượng ▶ ra cửa phải' },
      { title: 'Chơi lại từ đầu', hint: 'Dùng nút Hoàn tác hoặc Làm lại' },
    ],
  },
  {
    id: 5,
    key: 'memory',
    name: 'Memory Match',
    tier: 'Chiến Binh',
    shortDesc: 'Lật mở và ghép đúng toàn bộ các cặp thẻ biểu tượng.',
    introControls: 'Chạm trực tiếp vào từng thẻ để lật mở. Ghi nhớ vị trí và ghép đúng 2 thẻ biểu tượng giống nhau nhanh nhất.',
    defaultQuota: 5,
    duration: 300,
    accent: '#34d399',
    controls: [
      { title: 'Lật mở thẻ', hint: 'Chạm trực tiếp vào thẻ biểu tượng' },
      { title: 'Quy tắc ghép đôi', hint: 'Lật 2 thẻ giống nhau để mở khóa' },
      { title: 'Tốc độ chung cuộc', hint: 'Hoàn thành nhanh nhất để vô địch' },
    ],
  },
];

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
  'Nguyễn Quốc Bảo', 'Nhung Vũ', 'Nguyễn Việt Anh', 'Hà Công Sinh', 'Thuật Nguyễn',
  'Gia Huy Nguyễn', 'Tùng Phạm', 'Miêu Nè', 'Luân Huỳnh', 'Đức Mạnh', 'Ánh Linh',
];

const AVATAR_COLORS = [
  '#ff6b1a', '#0ea5e9', '#10b981', '#8b5cf6', '#f59e0b',
  '#ec4899', '#06b6d4', '#ef4444', '#6366f1', '#14b8a6',
];

export function generateBotRoster(count = 199) {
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
      status: 'playing', // 'playing' | 'done' | 'eliminated' | 'offline'
      progress: 0,
      roundTime: null,
      totalTime: 0,
      roundsCleared: 0,
      skill: 0.45 + Math.random() * 0.95, // speed factor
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
