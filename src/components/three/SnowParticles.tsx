"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface Props {
  /** Số hạt tuyết (chạy trên GPU nên có thể để cao: ~1500 desktop, ~500 mobile) */
  count: number;
  lowPower: boolean;
  /** Người dùng yêu cầu giảm chuyển động -> tuyết đứng yên */
  reduceMotion?: boolean;
}

/** Vùng tuyết rơi (đơn vị thế giới 3D) */
const AREA_X = 18;
const AREA_Y = 11;
const AREA_Z = 12.5;
/** Mặt đất nơi bông tuyết "tan" đi */
const FLOOR_Y = -1.3;
/** Lệch vùng rơi về phía sau để không có bông to sát camera */
const Z_OFFSET = -2.8;

/**
 * Vertex shader: toàn bộ chuyển động (rơi, lắc, vòng lại) tính trên GPU,
 * CPU không phải cập nhật từng hạt mỗi khung hình.
 * aSeed = (tốc độ rơi, pha lắc, kích thước)
 */
const VERT = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uHeight;
  uniform float uFloor;
  uniform float uSizeScale;
  attribute vec3 aSeed;
  varying float vAlpha;

  void main() {
    vec3 p = position;

    // Rơi xuống rồi quay vòng lên đỉnh
    float y = mod(p.y - uFloor - uTime * aSeed.x, uHeight);
    float k = y / uHeight;
    p.y = y + uFloor;

    // Lắc nhẹ theo gió: dao động riêng từng hạt + gió chung đổi chiều chậm
    float ph = aSeed.y * 6.2831853;
    p.x += sin(uTime * 0.55 + ph) * 0.35 + sin(uTime * 0.17) * 0.9 * (1.0 - k);
    p.z += cos(uTime * 0.45 + ph * 1.3) * 0.28;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;

    float dist = max(-mv.z, 0.1);
    float size = aSeed.z * uSizeScale * uPixelRatio * (42.0 / dist);
    gl_PointSize = clamp(size, 1.5 * uPixelRatio, 30.0 * uPixelRatio);

    // Hạt to ở gần mờ hơn -> cảm giác bokeh / chiều sâu
    float bokeh = mix(1.0, 0.5, smoothstep(1.4, 2.4, aSeed.z));
    // Hạt ở xa mờ dần
    float depthFade = 1.0 - smoothstep(8.0, 34.0, dist);
    // Mờ dần khi chạm đất và khi ở sát đỉnh vùng rơi
    float landFade = smoothstep(0.0, 0.35, y) * (1.0 - smoothstep(0.88, 1.0, k));
    // Lấp lánh nhẹ
    float sparkle = 0.72 + 0.28 * sin(uTime * 2.4 + ph * 7.0);

    vAlpha = bokeh * depthFade * landFade * sparkle;
  }
`;

const FRAG = /* glsl */ `
  varying float vAlpha;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = pow(clamp(1.0 - d * 2.0, 0.0, 1.0), 1.6) * vAlpha;
    if (a < 0.01) discard;
    gl_FragColor = vec4(vec3(0.92, 0.96, 1.0), a);
  }
`;

/**
 * Tuyết rơi nhiều lớp: hạt nhỏ ở xa, hạt to mờ ở gần.
 * Cộng sáng (additive) nên khi bật Bloom, bông tuyết có quầng sáng mềm.
 */
export function SnowParticles({
  count,
  lowPower,
  reduceMotion = false,
}: Props) {
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const timeRef = useRef(0);

  const { positions, seeds } = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * AREA_X;
      positions[i * 3 + 1] = FLOOR_Y + Math.random() * AREA_Y;
      positions[i * 3 + 2] = (Math.random() - 0.5) * AREA_Z + Z_OFFSET;
      seeds[i * 3] = 0.35 + Math.random() * 0.75; // tốc độ rơi
      seeds[i * 3 + 1] = Math.random(); // pha lắc
      // Phần lớn hạt nhỏ, một số ít hạt to
      seeds[i * 3 + 2] = 0.6 + Math.pow(Math.random(), 2.2) * 2.0;
    }
    return { positions, seeds };
  }, [count]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      uHeight: { value: AREA_Y },
      uFloor: { value: FLOOR_Y },
      uSizeScale: { value: lowPower ? 0.85 : 1 },
    }),
    [lowPower],
  );

  useFrame((_, delta) => {
    const mat = matRef.current;
    if (!mat || reduceMotion) return;
    // Giới hạn delta để tuyết không nhảy vọt khi tab quay lại
    timeRef.current += Math.min(delta, 0.05);
    mat.uniforms.uTime.value = timeRef.current;
  });

  return (
    <points frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
          count={count}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-aSeed"
          args={[seeds, 3]}
          count={count}
          itemSize={3}
        />
      </bufferGeometry>
      <shaderMaterial
        ref={matRef}
        uniforms={uniforms}
        vertexShader={VERT}
        fragmentShader={FRAG}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}
