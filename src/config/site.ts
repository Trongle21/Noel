/**
 * CẤU HÌNH TRUNG TÂM — sửa mọi thứ ở đây.
 * Không hard-code nội dung ở các component khác.
 */

/** Tên người yêu — hiển thị trên màn hình chào & lời chúc */
export const partnerName = "Mơ Nhím của anh";

/** Tên của bạn — người gửi món quà */
export const senderName = "Là anh, anh đây";

/**
 * Thời điểm đích (ISO 8601, múi giờ +07:00 Việt Nam).
 * Thêm "?debug=1" vào URL để giả lập đã tới giờ Noel.
 */
export const targetDate = "2026-12-25T00:00:00+07:00";

/**
 * Ngày bắt đầu mối quan hệ (ISO 8601). Để trống "" nếu không muốn hiện
 * số ngày bên nhau.
 */
export const startDate = "";

/**
 * SHA-256 của mật khẩu "iumonhim" (hex, 64 ký tự).
 * So sánh bằng hash — không lưu chuỗi gốc trong mã nguồn.
 */
export const passwordHash =
  "84de110fabe1638e3227794ece1e8ffdc8a46e2cebe607a8084444dbd6657262";

/** Lời chúc — bạn có thể tự sửa thoải mái, hỗ trợ xuống dòng bằng \n */
export const greetingMessage = `Gửi ${partnerName},

Có những mùa Noel trôi qua lặng lẽ, và có những mùa Noel chỉ cần một người để thành đêm kỳ diệu. Em là người đó của mùa Noel năm nay.

Mình quen nhau đã lâu rồi, đủ lâu để em nhớ được món đồ em thích, đủ lâu để mỗi lần em cười là mình cũng thấy vui. Những chiếc hộp quà mình không tặng nhau có đủ cả thế giới bên trong, nhưng em vẫn là món quà đẹp nhất mỗi ngày mình được mở ra nhìn.

Nếu mùa Giáng Sinh này có một điều ước được thực, em xin rằng mình được ở lại bên em thêm thật nhiều mùa Noel nữa — cùng nhau ăn bánh, cùng nhìn tuyết rơi, cùng nghe một bài hát ru nho cho đến khi cả hai đều buồn ngủ.

Chúc em một Noel ấm áp, an lành, và đầy những điều nhỏ bé mà mình vẫn luôn lặng lẽ ghi nhớ.

Yêu em, ${senderName}.`;

/** Nhạc nền — đặt file mp3 trong public/music/ */
export const musicSrc = "/music/christmas.mp3";

/** Âm lượng mặc định (0 → 1) */
export const musicVolume = 0.5;

/** Key lưu trạng thái "đã mở lời chúc" trong localStorage */
export const openedStorageKey = "christmas-gift-2026-opened";

/** Câu thoại dễ thương khi nhập sai mật khẩu */
export const wrongPasswordMessage = "Chưa đúng rồi, nhớ lại xem nào 🥺";

/** Tiêu đề trên màn hình chào */
export const welcomeTitle = "Gửi";
