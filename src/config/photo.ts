/**
 * Ảnh treo trên cây thông.
 *
 * CÁCH DÙNG:
 * 1. Tạo thư mục  public/photos  trong dự án Next.js.
 * 2. Bỏ ảnh vào đó, đặt tên theo số thứ tự: 1.jpg, 2.jpg, 3.jpg ... 10.jpg
 *    (đuôi .jpg / .jpeg / .png / .webp đều được, mỗi ảnh một đuôi tùy ý).
 * 3. Sửa lời nhắn ở PHOTO_CAPTIONS bên dưới (để "" nếu không muốn ghi gì).
 *
 * Thiếu ảnh nào thì cây vẫn hiện khung Polaroid hình trái tim ở vị trí đó.
 */

/** Số ảnh treo trên cây (nên 8–12, nhiều hơn sẽ chen nhau) */
export const PHOTO_COUNT = 10;

/** Thư mục chứa ảnh, tính từ thư mục public */
export const PHOTO_DIR = "/photos";

/**
 * Các đuôi file sẽ thử theo thứ tự.
 * Nếu toàn bộ ảnh cùng một đuôi, chỉ để đúng đuôi đó (ví dụ ["jpg"])
 * để trình duyệt không phải thử thêm các đuôi khác.
 */
export const PHOTO_EXTS = ["jpg", "jpeg", "png", "webp"];

/** Lời nhắn viết tay dưới từng ảnh, theo đúng thứ tự 1, 2, 3... */
export const PHOTO_CAPTIONS: string[] = [
  "Oh my good",
  "Vua đầu bếp",
  "Hello cưng",
  "Chán đời JQK",
  "Choán em cao",
  "King of the bed",
  "Trung bình ny tôi khi ốm",
  "Nữ tướng",
  "So hot hot",
  "Legend",
];

/** Danh sách ảnh đưa vào cảnh 3D */
export const PHOTOS = Array.from({ length: PHOTO_COUNT }, (_, i) => ({
  srcs: PHOTO_EXTS.map((ext) => `${PHOTO_DIR}/${i + 1}.${ext}`),
  caption: PHOTO_CAPTIONS[i] ?? "",
}));
