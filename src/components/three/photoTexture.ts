import * as THREE from "three";

/** Một ảnh treo trên cây */
export interface PhotoItem {
  /** Danh sách đường dẫn thử lần lượt (để chấp nhận .jpg/.png/.webp...) */
  srcs: string[];
  /** Dòng chữ viết tay ở mép dưới ảnh Polaroid (tùy chọn) */
  caption?: string;
}

/** Ảnh người dùng vừa bấm vào (src = null nếu ảnh chưa có) */
export interface SelectedPhoto {
  src: string | null;
  caption: string;
}

/** Font chữ viết tay cho lời nhắn dưới ảnh (có font dự phòng) */
const CAPTION_FONT =
  '"Dancing Script", "Segoe Script", "Bradley Hand", cursive';

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Không tải được ${src}`));
    img.src = src;
  });
}

/** Thử lần lượt từng đường dẫn, trả về ảnh đầu tiên tải được (hoặc null) */
export async function loadFirstImage(
  srcs: string[],
): Promise<HTMLImageElement | null> {
  // Chờ font chữ viết tay tải xong để lời nhắn vẽ đúng font
  try {
    await document.fonts.ready;
  } catch {
    /* bỏ qua */
  }
  for (const src of srcs) {
    try {
      return await loadImage(src);
    } catch {
      /* thử đường dẫn tiếp theo */
    }
  }
  return null;
}

/**
 * Vẽ một tấm ảnh Polaroid lên canvas:
 * viền trắng kem, ảnh cắt vuông ở giữa, lời nhắn viết tay bên dưới.
 * Không có ảnh (img = null) thì vẽ khung giữ chỗ hình trái tim.
 * Vẽ ở kích thước nhỏ (width) nên ảnh gốc nặng cũng không tốn bộ nhớ GPU.
 */
export function drawPolaroid(
  img: HTMLImageElement | null,
  caption: string | undefined,
  width: number,
): HTMLCanvasElement {
  const w = width;
  const h = Math.round(width * 1.2);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  // Nền thẻ
  ctx.fillStyle = "#fffaf0";
  ctx.fillRect(0, 0, w, h);

  const pad = Math.round(w * 0.065);
  const size = w - pad * 2;

  if (img) {
    // Cắt vuông ở giữa; ảnh dọc thì lệch lên trên một chút để giữ khuôn mặt
    const s = Math.min(img.width, img.height);
    const sx = (img.width - s) / 2;
    const sy = (img.height - s) * 0.35;
    ctx.drawImage(img, sx, sy, s, s, pad, pad, size, size);
  } else {
    // Khung giữ chỗ khi chưa có ảnh
    const g = ctx.createLinearGradient(pad, pad, pad + size, pad + size);
    g.addColorStop(0, "#27355f");
    g.addColorStop(1, "#4d2c52");
    ctx.fillStyle = g;
    ctx.fillRect(pad, pad, size, size);
    ctx.fillStyle = "#ff9db0";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `${Math.round(size * 0.4)}px sans-serif`;
    ctx.fillText("♥", pad + size / 2, pad + size / 2);
  }

  // Viền mảnh quanh ô ảnh
  ctx.strokeStyle = "rgba(0,0,0,0.14)";
  ctx.lineWidth = 2;
  ctx.strokeRect(pad, pad, size, size);

  // Lời nhắn viết tay
  const text = (caption ?? "").trim();
  if (text) {
    let fs = Math.round(w * 0.085);
    ctx.font = `${fs}px ${CAPTION_FONT}`;
    while (ctx.measureText(text).width > size && fs > 12) {
      fs -= 1;
      ctx.font = `${fs}px ${CAPTION_FONT}`;
    }
    ctx.fillStyle = "#3a2f2a";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, w / 2, pad + size + (h - pad - size) / 2);
  }

  return canvas;
}

export function makePolaroidTexture(
  canvas: HTMLCanvasElement,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
