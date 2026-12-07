# 🎁 Món quà Giáng Sinh 2026

Một website quà tặng Giáng Sinh cho người yêu — phong cách lãng mạn, huyền ảo.
Cây thông Noel 3D, tuyết rơi, đồng hồ đếm ngược, lời chúc dạng phong thư.

## 🚀 Chạy dự án

```bash
npm install
npm run dev
```

Mở [http://localhost:3000](http://localhost:3000).

Để người yêu mở trên điện thoại qua cùng Wi-Fi, dùng địa chỉ Network hiện trong
terminal (ví dụ `http://192.168.1.13:3000`).

### Chế độ kiểm tra nhanh

Thêm `?debug=1` vào cuối URL để giả lập đã tới giờ Noel — đồng hồ đếm về 0
và lời chúc tự mở, không phải chờ tới 25/12.

```
http://localhost:3000/?debug=1
```

### Mật khẩu mở lời chúc sớm

Mặc định là `iumonhim`. Chỉ có **hash SHA-256** được lưu trong mã nguồn
(`src/config/site.ts`), không có chuỗi gốc.

## ✍️ CÁC FILE BẠN CẦN CHỈNH

| Cần sửa | File | Biến |
| --- | --- | --- |
| Tên người yêu | `src/config/site.ts` | `partnerName` |
| Tên của bạn | `src/config/site.ts` | `senderName` |
| Lời chúc | `src/config/site.ts` | `greetingMessage` |
| Ngày đích | `src/config/site.ts` | `targetDate` |
| Ngày kỷ niệm | `src/config/site.ts` | `startDate` |
| Nhạc nền | `src/config/site.ts` | `musicSrc`, `musicVolume` |
| Mật khẩu | `src/config/site.ts` | `passwordHash` |
| Thông điệp sai mật khẩu | `src/config/site.ts` | `wrongPasswordMessage` |

### 1. Tên & lời chúc

Mở `src/config/site.ts` và sửa:

```ts
export const partnerName = "TÊN NGƯỜI YÊU";
export const senderName = "TÊN CỦA TÔI";

export const greetingMessage = `Gửi ${partnerName},

... lời chúc của bạn ở đây ...

Yêu em, ${senderName}.`;
```

`greetingMessage` hỗ trợ xuống dòng bằng `\n`. Có thể dùng `${partnerName}`
và `${senderName}` bên trong chuỗi.

### 2. Ngày đích & ngày kỷ niệm

```ts
// Múi giờ Việt Nam (+07:00)
export const targetDate = "2026-12-25T00:00:00+07:00";

// Để trống "" nếu không muốn hiện số ngày bên nhau
export const startDate = "2023-05-20T00:00:00+07:00";
```

Khi có `startDate`, thẻ lời chúc sẽ hiện dòng
*"Chúng ta đã bên nhau X ngày"* ở dưới nội dung.

### 3. Nhạc nền

Đặt file mp3 vào `public/music/christmas.mp3`.

- Tên file **phải** là `christmas.mp3` (khớp với `musicSrc`).
- Nếu chưa có file, website vẫn chạy bình thường, chỉ không có nhạc — không báo lỗi.
- Âm lượng mặc định 0.5, đổi ở `musicVolume`.
- Muốn đổi tên file, sửa `musicSrc` cho khớp.

### 4. Đổi mật khẩu

`passwordHash` phải là SHA-256 (hex 64 ký tự) của mật khẩu mới.
Tạo hash bằng PowerShell:

```powershell
$h = [System.Security.Cryptography.SHA256]::Create()
$b = [System.Text.Encoding]::UTF8.GetBytes("mat-khau-moi")
($h.ComputeHash($b) | ForEach-Object { $_.ToString("x2") }) -join ''
```

Dán kết quả vào `passwordHash`.

> Ghi chú kỹ thuật: hash được so sánh bằng hàm SHA-256 thuần JS
> (`src/utils/sha256.ts`) thay vì `crypto.subtle`, vì `crypto.subtle` chỉ hoạt
> động trên `https`/`localhost` — khi người yêu mở bằng IP mạng nội bộ
> (`http://192.168.x.x`) thì `crypto.subtle` sẽ là `undefined`.

## 🧩 Cấu trúc mã nguồn

```
src/
├── config/
│   ├── site.ts              # ← CẤU HÌNH TẬP TRUNG (sửa ở đây)
│   └── theme.ts             # Theme Ant Design (dark tùy chỉnh)
├── hooks/
│   ├── useCountdown.ts      # Đồng hồ đếm ngược + số ngày bên nhau
│   └── useDeviceTier.ts     # Dò máy yếu / WebGL khả dụng
├── utils/
│   └── sha256.ts            # SHA-256 thuần JS + so sánh an toàn
├── components/
│   ├── Providers.tsx        # ConfigProvider của Ant Design
│   ├── WelcomeScreen.tsx    # Màn hình chào "Gửi {partnerName}"
│   ├── Countdown.tsx        # Đồng hồ đếm ngược (kính mờ, số lật)
│   ├── PasswordGate.tsx     # Ô nhập mật khẩu
│   ├── GreetingCard.tsx     # Thẻ lời chúc + typewriter + pháo hoa
│   ├── MusicPlayer.tsx      # Nhạc nền + nút bật/tắt
│   ├── CssSnow.tsx          # Tuyết CSS (bản dự phòng)
│   ├── TreeFallback.tsx     # Cây SVG (bản dự phòng khi không có WebGL)
│   ├── ChristmasTree3DWrapper.tsx  # Bọc dynamic + fallback
│   └── three/
│       ├── ChristmasTree3D.tsx   # Canvas + khung cảnh
│       ├── ChristmasTree.tsx     # Cây (tầng nón, sao, đèn, châu, quà)
│       ├── SnowParticles.tsx     # Hạt tuyết rơi
│       └── NightSky.tsx         # Bầu trời đêm + sao
└── app/
    ├── layout.tsx           # Font (Dancing Script + Be Vietnam Pro)
    ├── page.tsx             # Điều phối luồng
    └── globals.css          # Bảng màu + tiện ích
```

## 🎨 Bảng màu

| Màu | Mã | Dùng cho |
| --- | --- | --- |
| Xanh đêm | `#0b1026` | Nền |
| Xanh rêu thông | `#1f5c45` | Lá cây |
| Đỏ rượu | `#7b1e2b` | Chữ trên thẻ giấy |
| Vàng ánh kim | `#f5c451` | Đèn, sao, nút |
| Trắng tuyết | `#f4f7ff` | Chữ trên nền tối |

Định nghĩa tại `src/app/globals.css` (biến `--night`, `--pine`, `--wine`, `--gold`, `--snow`).

## ⚙️ Tối ưu & thiết bị yếu

- Tự phát hiện máy yếu (`useDeviceTier`): giảm hạt tuyết 800 → 300, tắt Bloom,
  giảm số bóng đèn và quả châu.
- `dpr` giới hạn `[1, 2]`.
- Giải phóng tài nguyên GPU khi đóng trang (`DisposeOnUnmount`).
- Tôn trọng `prefers-reduced-motion`: dừng xoay cây, dừng tuyết rơi, hiện lời
  chúc dạng đầy đủ thay vì đánh máy.
- Nếu WebGL không khả dụng → tự dùng cây SVG + tuyết CSS.

## 🚀 Deploy

```bash
npm run build
npm run start
```

Hoặc đẩy lên Vercel / Netlify — không cần cấu hình thêm gì.

> Nhớ thêm file `public/music/christmas.mp3` vào trước khi deploy.
