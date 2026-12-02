# Hướng dẫn triển khai website Đấu Trường Happy Vivu (Online WebSocket)

## 1. Chạy ngay trên máy hoặc mạng LAN (Nhiều người chơi thật)
```powershell
cd C:\Users\Admin1\.gemini\antigravity\scratch\dau-truong-happy-vivu
npm.cmd run build
npm.cmd run start
```
- Website & máy chủ WebSocket sẽ chạy đồng thời tại: `http://localhost:3001`
- Người chơi cùng mạng Wi-Fi/LAN có thể truy cập trực tiếp bằng địa chỉ IP máy bạn (ví dụ `http://192.168.x.x:3001`) để vào chung phòng bằng mã PIN 6 số!

## 2. Đưa lên Internet miễn phí / chuyên nghiệp (Render, Railway, VPS)
### Cách A: Deploy lên Render.com (Hỗ trợ WebSocket gốc)
1. Đẩy thư mục dự án lên GitHub.
2. Vào [Render.com](https://render.com) → **New +** → **Blueprint** (Render sẽ tự đọc file `render.yaml`).
3. Sau ~2 phút, bạn có ngay link HTTPS hỗ trợ WebSocket cho hàng trăm người chơi cùng lúc.
4. Vào mục **Settings → Custom Domains** để gắn tên miền riêng.

### Cách B: Deploy lên VPS (Ubuntu + Nginx + SSL)
1. Cài Node.js 20+ (hoặc chạy bằng `docker build -t happy-vivu . && docker run -p 3001:3001 happy-vivu`).
2. Copy file `nginx.happyvivu.conf` vào `/etc/nginx/sites-available/happyvivu.game.com` và bật SSL miễn phí bằng `certbot --nginx -d happyvivu.game.com`.

## 3. Lưu ý quan trọng về tên miền `happyvivu.game.com`
- `happyvivu.game.com` là tên miền phụ (subdomain) thuộc tên miền gốc `game.com` (hiện thuộc bên thứ ba). Để tên miền public hoạt động trên Internet, bạn cần quyền quản trị DNS của tên miền gốc (ví dụ sở hữu `happyvivu.com` → tạo `game.happyvivu.com`, hoặc đăng ký `happyvivugame.com`).
- Khi đã có quyền quản trị DNS, chỉ cần trỏ bản ghi **A** (về IP VPS) hoặc **CNAME** (về Render/Railway) là website hoạt động chính thức với HTTPS + WebSocket.
