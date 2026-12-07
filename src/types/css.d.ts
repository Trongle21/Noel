/**
 * Khai báo kiểu cho các file CSS/SCSS được import với mục đích side-effect.
 *
 * Vì sao cần?
 * Next.js chỉ khai báo sẵn cho `*.module.css` (CSS Modules), nhưng không
 * khai báo cho file CSS thường. Khi TypeScript bật tuỳ chọn
 * `noUncheckedSideEffectImports`, dòng:
 *
 *     import "./globals.css";
 *
 * sẽ báo lỗi TS2307 "Cannot find module './globals.css' or its corresponding
 * type declarations" vì không tìm thấy khai báo kiểu nào khớp.
 *
 * Khai báo wildcard bên dưới giải quyết vấn đề đó. Lưu ý: khi có cả
 * `*.css` và `*.module.css`, TypeScript sẽ ưu tiên khai báo cụ thể hơn,
 * nên CSS Modules vẫn hoạt động bình thường.
 */

declare module "*.css";
declare module "*.scss";
declare module "*.sass";
declare module "*.less";
