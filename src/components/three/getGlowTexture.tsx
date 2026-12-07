import * as THREE from "three";

/**
 * Các texture vẽ bằng canvas, dùng chung cho nhiều hiệu ứng.
 * Cache ở mức module để không tạo lại mỗi lần render.
 * Chỉ gọi trong component client (cần `document`).
 */

let glowTexture: THREE.CanvasTexture | null = null;
let flareTexture: THREE.CanvasTexture | null = null;

function createCanvas(size: number) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  return canvas;
}

/** Quầng sáng tròn mềm: tâm sáng, mờ dần ra rìa */
export function getGlowTexture(): THREE.CanvasTexture {
  if (glowTexture) return glowTexture;
  const size = 128;
  const canvas = createCanvas(size);
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const g = ctx.createRadialGradient(
      size / 2,
      size / 2,
      0,
      size / 2,
      size / 2,
      size / 2,
    );
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.16, "rgba(255,255,255,0.6)");
    g.addColorStop(0.45, "rgba(255,255,255,0.14)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  glowTexture = new THREE.CanvasTexture(canvas);
  glowTexture.colorSpace = THREE.SRGBColorSpace;
  return glowTexture;
}

/** Tia lóe hình thập tự (như ánh sao lấp lánh qua ống kính) */
export function getFlareTexture(): THREE.CanvasTexture {
  if (flareTexture) return flareTexture;
  const size = 256;
  const canvas = createCanvas(size);
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.globalCompositeOperation = "lighter";

    // Một tia: dải sáng mảnh, mờ dần về hai đầu
    const streak = (angle: number, length: number, thickness: number) => {
      ctx.save();
      ctx.translate(size / 2, size / 2);
      ctx.rotate(angle);
      const g = ctx.createLinearGradient(-length / 2, 0, length / 2, 0);
      g.addColorStop(0, "rgba(255,255,255,0)");
      g.addColorStop(0.5, "rgba(255,255,255,1)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(-length / 2, -thickness / 2, length, thickness);
      ctx.restore();
    };

    streak(0, size, 3);
    streak(Math.PI / 2, size, 3);
    streak(Math.PI / 4, size * 0.6, 2);
    streak(-Math.PI / 4, size * 0.6, 2);

    // Lõi sáng ở giữa
    const core = ctx.createRadialGradient(
      size / 2,
      size / 2,
      0,
      size / 2,
      size / 2,
      size * 0.14,
    );
    core.addColorStop(0, "rgba(255,255,255,1)");
    core.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = core;
    ctx.fillRect(0, 0, size, size);
  }
  flareTexture = new THREE.CanvasTexture(canvas);
  flareTexture.colorSpace = THREE.SRGBColorSpace;
  return flareTexture;
}
