"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  drawPolaroid,
  loadFirstImage,
  makePolaroidTexture,
  type PhotoItem,
  type SelectedPhoto,
} from "./photoTexture";
import { getFlareTexture, getGlowTexture } from "./getGlowTexture";

interface Props {
  lowPower: boolean;
  /** Ảnh treo trên cây (khoảng 8–12 ảnh là đẹp) */
  photos?: PhotoItem[];
  /** Gọi khi người dùng bấm vào một tấm ảnh */
  onPhotoClick?: (photo: SelectedPhoto) => void;
  /** Gọi khi con trỏ vào/ra khỏi một tấm ảnh (để làm cây xoay chậm lại) */
  onPhotoHover?: (hovering: boolean) => void;
}

/* ------------------------------------------------------------------ */
/* Hình học chung của cây                                              */
/* ------------------------------------------------------------------ */

/** Số tầng hình nón của cây */
const LAYERS = 5;
/** Bán kính gốc tầng dưới cùng */
const BASE_RADIUS = 1.55;
/** Chiều cao mỗi tầng */
const LAYER_HEIGHT = 1.05;
const TAU = Math.PI * 2;

/** Thông số một tầng: bán kính đáy, chiều cao, độ cao đáy */
function tierParams(i: number) {
  return {
    radius: BASE_RADIUS * (1 - i * 0.16),
    height: LAYER_HEIGHT * (1 + i * 0.06),
    y: i * LAYER_HEIGHT * 0.72,
  };
}

const TIERS = Array.from({ length: LAYERS }, (_, i) => tierParams(i));
/** Độ cao đỉnh cây (chóp tầng trên cùng) */
const APEX_Y = TIERS[LAYERS - 1].y + TIERS[LAYERS - 1].height;

/** Trọng số theo diện tích bề mặt để rải điểm đều giữa các tầng */
const TIER_WEIGHTS = TIERS.map(
  (t) => t.radius * Math.hypot(t.radius, t.height),
);
const WEIGHT_SUM = TIER_WEIGHTS.reduce((a, b) => a + b, 0);

function pickTier(rand: () => number) {
  let r = rand() * WEIGHT_SUM;
  for (let i = 0; i < LAYERS; i++) {
    r -= TIER_WEIGHTS[i];
    if (r <= 0) return i;
  }
  return LAYERS - 1;
}

/** Điểm trên mặt nón của tầng i. t: 0 = chóp, 1 = đáy. */
function surfacePoint(
  i: number,
  t: number,
  angle: number,
  push = 1,
): [number, number, number] {
  const tp = TIERS[i];
  const r = tp.radius * t * push;
  return [Math.cos(angle) * r, tp.y + tp.height * (1 - t), Math.sin(angle) * r];
}

/** Bán kính "vỏ" ngoài của cây tại độ cao y (để dải sáng ôm quanh cây) */
function envelopeRadius(y: number) {
  return BASE_RADIUS * (1 - y / APEX_Y) * 1.08 + 0.07;
}

/** Hàm băm ngẫu nhiên có seed — cho kết quả giống nhau giữa các lần render */
function seededRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

/** Nhiễu giả ngẫu nhiên theo tọa độ (cùng tọa độ -> cùng giá trị, nên đường nối không bị nứt) */
function hash3(x: number, y: number, z: number) {
  const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453;
  return s - Math.floor(s);
}

/* ------------------------------------------------------------------ */
/* Tầng lá                                                             */
/* ------------------------------------------------------------------ */

/**
 * Hình nón có vành rũ xuống thành từng thùy (như cành thông thật) + nhiễu nhẹ.
 * Dùng flatShading nên các mặt nhỏ tạo cảm giác từng cụm lá.
 */
function buildTierGeometry(radius: number, height: number, seed: number) {
  const geo = new THREE.ConeGeometry(radius, height, 30, 6, false);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const lobes = 11 + Math.floor(seed) * 2;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const r = Math.hypot(v.x, v.z);
    if (r < 1e-5) continue; // chóp và tâm đáy giữ nguyên

    const t = (height / 2 - v.y) / height; // 0 = chóp, 1 = đáy
    const ang = Math.atan2(v.z, v.x);
    const lobe = 0.5 + 0.5 * Math.sin(ang * lobes + seed);
    const noise = hash3(v.x * 3.1 + seed, v.y * 5.7, v.z * 2.3) - 0.5;
    const tt = t * t;

    // Vành xòe ra và rũ xuống ở các thùy, càng gần đáy càng mạnh
    const scale = 1 + tt * 0.14 * lobe + noise * 0.07 * t;
    v.x *= scale;
    v.z *= scale;
    v.y -= tt * 0.16 * lobe * (r / radius) + noise * 0.05 * t;
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

function TreeLayer({ index, color }: { index: number; color: THREE.Color }) {
  const { radius, height, y } = TIERS[index];
  const geometry = useMemo(
    () => buildTierGeometry(radius, height, index * 1.7 + 0.3),
    [radius, height, index],
  );

  return (
    <mesh geometry={geometry} position={[0, y + height / 2, 0]}>
      <meshStandardMaterial
        color={color}
        roughness={0.9}
        metalness={0.02}
        flatShading
        emissive={color}
        emissiveIntensity={0.08}
      />
    </mesh>
  );
}

/**
 * Hàng nghìn "cành kim" nhỏ cắm trên mặt cây (InstancedMesh = 1 draw call).
 * Chúng làm bóng cây mềm, xù như thông thật; vài cành phủ tuyết trắng.
 */
function Needles({ lowPower }: { lowPower: boolean }) {
  const count = lowPower ? 900 : 2600;
  const ref = useRef<THREE.InstancedMesh>(null);

  const geometry = useMemo(() => {
    const g = new THREE.ConeGeometry(0.045, 0.62, 4, 1);
    g.translate(0, 0.31, 0); // đáy nằm ở gốc, mũi hướng +Y
    return g;
  }, []);

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;

    const rand = seededRandom(777);
    const dummy = new THREE.Object3D();
    const up = new THREE.Vector3(0, 1, 0);
    const dir = new THREE.Vector3();
    const color = new THREE.Color();
    const greens = ["#0f3a2a", "#14472f", "#1b5a3a", "#0d2f25", "#23684a"];

    for (let i = 0; i < count; i++) {
      const idx = pickTier(rand);
      const tp = TIERS[idx];
      const t = 0.18 + Math.sqrt(rand()) * 0.82;
      const ang = rand() * TAU;
      const r = tp.radius * t;

      dummy.position.set(
        Math.cos(ang) * r,
        tp.y + tp.height * (1 - t),
        Math.sin(ang) * r,
      );
      // Cành chĩa ra ngoài và rũ nhẹ xuống
      dir
        .set(
          Math.cos(ang) * 0.9,
          -0.38 + (rand() - 0.5) * 0.3,
          Math.sin(ang) * 0.9,
        )
        .normalize();
      dummy.quaternion.setFromUnitVectors(up, dir);

      const s =
        (0.55 + rand() * 0.7) * (0.55 + 0.45 * (tp.radius / BASE_RADIUS));
      dummy.scale.set(s, s * (0.8 + rand() * 0.6), s);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);

      if (rand() < 0.06)
        color.set("#e6eeff"); // cành phủ tuyết
      else color.set(greens[Math.floor(rand() * greens.length)]);
      mesh.setColorAt(i, color);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [count]);

  return (
    <instancedMesh
      ref={ref}
      args={[geometry, undefined, count]}
      frustumCulled={false}
    >
      <meshStandardMaterial roughness={0.9} metalness={0} />
    </instancedMesh>
  );
}

/** Thân cây màu nâu */
function Trunk() {
  return (
    <mesh position={[0, 0.22, 0]}>
      <cylinderGeometry args={[0.16, 0.22, 0.55, 10]} />
      <meshStandardMaterial color="#4a3524" roughness={0.95} />
    </mesh>
  );
}

/* ------------------------------------------------------------------ */
/* Đèn nhỏ li ti nhấp nháy (một draw call, twinkle chạy trên GPU)      */
/* ------------------------------------------------------------------ */

/** aColor = màu bóng, aSeed = (pha nhấp nháy, kích thước) */
const LIGHT_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uScale;
  attribute vec3 aColor;
  attribute vec2 aSeed;
  varying vec3 vColor;
  varying float vTw;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    float speed = 1.2 + aSeed.x * 2.2;
    float s = 0.5 + 0.5 * sin(uTime * speed + aSeed.x * 18.8496);
    float tw = 0.3 + 0.7 * s * s;
    vTw = tw;
    vColor = aColor;
    gl_PointSize = aSeed.y * uPixelRatio * uScale * (0.7 + 0.5 * tw) / max(-mv.z, 0.1);
  }
`;

const LIGHT_FRAG = /* glsl */ `
  varying vec3 vColor;
  varying float vTw;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float halo = pow(clamp(1.0 - d * 2.0, 0.0, 1.0), 2.2);
    float core = smoothstep(0.16, 0.0, d);
    vec3 col = mix(vColor, vec3(1.0), core * 0.85) * (1.0 + core * 1.5);
    float a = (halo * 0.9 + core) * vTw;
    gl_FragColor = vec4(col * 2.0, a);
  }
`;

function FairyLights({ lowPower }: { lowPower: boolean }) {
  const count = lowPower ? 170 : 420;
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const { positions, colors, seeds } = useMemo(() => {
    const rand = seededRandom(20261225);
    const palette = ["#fff1c9", "#ffcf6b", "#ffcf6b", "#ff7a5a", "#9fd8ff"].map(
      (h) => new THREE.Color(h),
    );
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const seeds = new Float32Array(count * 2);

    for (let i = 0; i < count; i++) {
      const tier = pickTier(rand);
      const t = 0.3 + Math.sqrt(rand()) * 0.62;
      const p = surfacePoint(tier, t, rand() * TAU, 1.1);
      positions.set(p, i * 3);

      const c = palette[Math.floor(rand() * palette.length)];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;

      seeds[i * 2] = rand();
      seeds[i * 2 + 1] = 1.1 + rand() * 1.6;
    }
    return { positions, colors, seeds };
  }, [count]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      uScale: { value: lowPower ? 22 : 28 },
    }),
    [lowPower],
  );

  useFrame((state) => {
    if (matRef.current) {
      matRef.current.uniforms.uTime.value = state.clock.elapsedTime;
    }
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
          attach="attributes-aColor"
          args={[colors, 3]}
          count={count}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-aSeed"
          args={[seeds, 2]}
          count={count}
          itemSize={2}
        />
      </bufferGeometry>
      <shaderMaterial
        ref={matRef}
        uniforms={uniforms}
        vertexShader={LIGHT_VERT}
        fragmentShader={LIGHT_FRAG}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

/* ------------------------------------------------------------------ */
/* Dải sáng xoắn ốc quanh cây                                          */
/* ------------------------------------------------------------------ */

class HelixCurve extends THREE.Curve<THREE.Vector3> {
  turns: number;
  phase: number;
  extra: number;

  constructor(turns: number, phase: number, extra: number) {
    super();
    this.turns = turns;
    this.phase = phase;
    this.extra = extra;
  }

  getPoint(t: number, target = new THREE.Vector3()) {
    const y0 = 0.28;
    const y1 = APEX_Y - 0.32;
    const y = y0 + t * (y1 - y0);
    const r = envelopeRadius(y) + this.extra;
    const a = t * this.turns * TAU + this.phase;
    return target.set(Math.cos(a) * r, y, Math.sin(a) * r);
  }
}

/** Hai dải sáng đan xen: vàng ấm và xanh băng, hơi thở sáng chậm */
function GlowRibbons({ lowPower }: { lowPower: boolean }) {
  const defs = useMemo(
    () => [
      { color: "#ffd27a", phase: 0, turns: 4.2, extra: 0.03, radius: 0.022 },
      { color: "#8ecbff", phase: Math.PI, turns: 4.2, extra: 0, radius: 0.016 },
    ],
    [],
  );
  const base = useMemo(() => defs.map((d) => new THREE.Color(d.color)), [defs]);
  const geos = useMemo(
    () =>
      defs.map(
        (d) =>
          new THREE.TubeGeometry(
            new HelixCurve(d.turns, d.phase, d.extra),
            lowPower ? 260 : 520,
            d.radius,
            6,
            false,
          ),
      ),
    [defs, lowPower],
  );
  const mats = useRef<(THREE.MeshBasicMaterial | null)[]>([]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    mats.current.forEach((m, i) => {
      if (!m) return;
      // Nhân > 1 để vượt ngưỡng Bloom -> dải sáng phát quầng
      m.color
        .copy(base[i])
        .multiplyScalar(1.8 + 0.5 * Math.sin(t * 1.4 + i * 1.7));
    });
  });

  return (
    <group>
      {geos.map((g, i) => (
        <mesh key={i} geometry={g}>
          <meshBasicMaterial
            ref={(m) => {
              mats.current[i] = m;
            }}
            color={defs[i].color}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Ngôi sao trên đỉnh                                                  */
/* ------------------------------------------------------------------ */

function TopStar({ lowPower }: { lowPower: boolean }) {
  const spinRef = useRef<THREE.Group>(null);
  const flareMat = useRef<THREE.SpriteMaterial>(null);
  const glow = useMemo(() => getGlowTexture(), []);
  const flare = useMemo(() => getFlareTexture(), []);

  // Ngôi sao 5 cánh đùn khối, vát cạnh nên bắt sáng đẹp
  const geometry = useMemo(() => {
    const shape = new THREE.Shape();
    const spikes = 5;
    const outer = 0.4;
    const inner = 0.18;
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? outer : inner;
      const a = (i / (spikes * 2)) * TAU + Math.PI / 2;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.035,
      bevelSize: 0.03,
      bevelSegments: 2,
    });
    geo.center();
    return geo;
  }, []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (spinRef.current) {
      spinRef.current.rotation.y = t * 0.8;
      spinRef.current.scale.setScalar(1 + Math.sin(t * 2.2) * 0.06);
    }
    if (flareMat.current) flareMat.current.rotation = t * 0.12;
  });

  return (
    <group position={[0, APEX_Y + 0.3, 0]}>
      <group ref={spinRef}>
        <mesh geometry={geometry}>
          <meshStandardMaterial
            color="#ffe9a8"
            emissive="#ffcf5a"
            emissiveIntensity={lowPower ? 2.2 : 3}
            roughness={0.3}
            metalness={0.6}
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* Quầng sáng + tia lóe thập tự luôn hướng về camera */}
      <sprite scale={[2.6, 2.6, 1]}>
        <spriteMaterial
          map={glow}
          color="#ffcf6b"
          transparent
          opacity={0.8}
          depthTest={false}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
          fog={false}
        />
      </sprite>
      <sprite scale={[lowPower ? 2.4 : 3.6, lowPower ? 2.4 : 3.6, 1]}>
        <spriteMaterial
          ref={flareMat}
          map={flare}
          color="#fff1c2"
          transparent
          opacity={0.65}
          depthTest={false}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
          fog={false}
        />
      </sprite>
      <pointLight intensity={9} color="#ffd97a" distance={7} decay={2} />
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Quả châu                                                            */
/* ------------------------------------------------------------------ */

/** Quả châu bóng loáng, đung đưa rất nhẹ như treo trên cành */
function Ornaments({ lowPower }: { lowPower: boolean }) {
  const count = lowPower ? 14 : 26;
  const groupRefs = useRef<(THREE.Group | null)[]>([]);

  const ballGeo = useMemo(() => new THREE.SphereGeometry(1, 28, 20), []);
  const capGeo = useMemo(
    () => new THREE.CylinderGeometry(0.26, 0.3, 0.3, 10),
    [],
  );
  const capMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#d9b44a",
        metalness: 0.9,
        roughness: 0.3,
      }),
    [],
  );

  const mats = useMemo(
    () =>
      ["#d62839", "#f5c451", "#e8eef8", "#7a1230", "#2f7fb5", "#3aa6b9"].map(
        (c) =>
          new THREE.MeshPhysicalMaterial({
            color: c,
            metalness: 0.65,
            roughness: 0.16,
            clearcoat: 1,
            clearcoatRoughness: 0.08,
            emissive: c,
            emissiveIntensity: 0.14,
          }),
      ),
    [],
  );

  const items = useMemo(() => {
    const rand = seededRandom(1225);
    const list: {
      pos: [number, number, number];
      r: number;
      ci: number;
      phase: number;
    }[] = [];
    for (let k = 0; k < count; k++) {
      const tier = k % LAYERS;
      const tp = TIERS[tier];
      const t = 0.55 + rand() * 0.4;
      // Góc vàng (golden angle) giúp quả châu rải đều, không dồn cụm
      const ang = k * 2.39996 + rand() * 0.4;
      const p = surfacePoint(tier, t, ang, 1.04);
      list.push({
        pos: [p[0], p[1] - 0.02, p[2]],
        r: (0.07 + rand() * 0.045) * (0.8 + 0.5 * (tp.radius / BASE_RADIUS)),
        ci: Math.floor(rand() * mats.length),
        phase: rand() * TAU,
      });
    }
    return list;
  }, [count, mats]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    groupRefs.current.forEach((g, i) => {
      if (!g) return;
      const ph = items[i].phase;
      g.rotation.z = Math.sin(t * 1.1 + ph) * 0.05;
      g.rotation.x = Math.cos(t * 0.9 + ph * 1.3) * 0.04;
    });
  });

  return (
    <group>
      {items.map((o, i) => (
        <group
          key={i}
          position={o.pos}
          ref={(g) => {
            groupRefs.current[i] = g;
          }}
        >
          <mesh
            geometry={ballGeo}
            material={mats[o.ci]}
            position={[0, -o.r, 0]}
            scale={o.r}
          />
          <mesh
            geometry={capGeo}
            material={capMat}
            position={[0, o.r * 0.12, 0]}
            scale={o.r}
          />
        </group>
      ))}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Hộp quà                                                             */
/* ------------------------------------------------------------------ */

function Gifts() {
  const boxes = useMemo(
    () => [
      {
        pos: [-0.85, 0.12, 0.42] as [number, number, number],
        size: [0.46, 0.34, 0.42] as [number, number, number],
        color: "#7b1e2b",
        rot: 0.35,
      },
      {
        pos: [0.78, 0.1, 0.5] as [number, number, number],
        size: [0.4, 0.3, 0.38] as [number, number, number],
        color: "#1f5c45",
        rot: -0.3,
      },
      {
        pos: [0.1, 0.09, 0.78] as [number, number, number],
        size: [0.34, 0.26, 0.32] as [number, number, number],
        color: "#c9a227",
        rot: 0.15,
      },
      {
        pos: [-0.32, 0.08, -0.62] as [number, number, number],
        size: [0.32, 0.24, 0.3] as [number, number, number],
        color: "#b03a2e",
        rot: -0.5,
      },
    ],
    [],
  );

  const ribbonMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#f5d27a",
        emissive: "#f5c451",
        emissiveIntensity: 0.35,
        roughness: 0.35,
        metalness: 0.5,
      }),
    [],
  );

  return (
    <group>
      {boxes.map((b, i) => (
        <group key={i} position={b.pos} rotation={[0, b.rot, 0]}>
          <mesh>
            <boxGeometry args={b.size} />
            <meshStandardMaterial
              color={b.color}
              roughness={0.55}
              metalness={0.15}
            />
          </mesh>

          {/* Hai dải ruy băng chữ thập quấn quanh hộp */}
          <mesh material={ribbonMat}>
            <boxGeometry
              args={[b.size[0] * 1.02, b.size[1] * 1.02, b.size[2] * 0.2]}
            />
          </mesh>
          <mesh material={ribbonMat}>
            <boxGeometry
              args={[b.size[0] * 0.2, b.size[1] * 1.02, b.size[2] * 1.02]}
            />
          </mesh>

          {/* Nơ: hai vòng cánh + nút thắt */}
          <group position={[0, b.size[1] / 2 + 0.03, 0]}>
            <mesh
              material={ribbonMat}
              rotation={[0, 0, 0.9]}
              position={[-0.05, 0.03, 0]}
            >
              <torusGeometry args={[0.055, 0.022, 8, 16]} />
            </mesh>
            <mesh
              material={ribbonMat}
              rotation={[0, 0, -0.9]}
              position={[0.05, 0.03, 0]}
            >
              <torusGeometry args={[0.055, 0.022, 8, 16]} />
            </mesh>
            <mesh material={ribbonMat}>
              <sphereGeometry args={[0.032, 10, 10]} />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Ảnh Polaroid treo trên cây                                          */
/* ------------------------------------------------------------------ */

interface FrameProps {
  item: PhotoItem;
  /** Điểm treo (trên vành tầng lá) */
  pos: [number, number, number];
  /** Góc quanh trục cây, để tấm ảnh quay mặt ra ngoài */
  angle: number;
  scale: number;
  phase: number;
  /** Độ rộng texture (px): nhỏ hơn trên máy yếu để nhẹ bộ nhớ */
  texWidth: number;
  onSelect?: (photo: SelectedPhoto) => void;
  onHover?: (hovering: boolean) => void;
}

/** Một tấm ảnh: hiện khung trái tim ngay, thay bằng ảnh thật khi tải xong */
function PhotoFrame({
  item,
  pos,
  angle,
  scale,
  phase,
  texWidth,
  onSelect,
  onHover,
}: FrameProps) {
  const swingRef = useRef<THREE.Group>(null);
  const cardRef = useRef<THREE.Mesh>(null);
  const hoverRef = useRef(false);
  /** Đường dẫn ảnh thật sau khi tải xong (null nếu chưa có ảnh) */
  const srcRef = useRef<string | null>(null);

  const [tex, setTex] = useState<THREE.CanvasTexture>(() =>
    makePolaroidTexture(drawPolaroid(null, item.caption, texWidth)),
  );
  const texRef = useRef(tex);

  // Tải ảnh thật, vẽ lại thành Polaroid rồi thay texture giữ chỗ
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const img = await loadFirstImage(item.srcs);
      if (cancelled || !img) return;
      srcRef.current = img.src;
      const next = makePolaroidTexture(
        drawPolaroid(img, item.caption, texWidth),
      );
      const old = texRef.current;
      texRef.current = next;
      setTex(next);
      old.dispose();
    })();
    return () => {
      cancelled = true;
    };
  }, [item, texWidth]);

  // Giải phóng texture khi gỡ cây, trả con trỏ chuột về bình thường
  useEffect(() => {
    return () => {
      texRef.current.dispose();
      document.body.style.cursor = "";
    };
  }, []);

  // Đung đưa nhẹ quanh điểm treo
  useFrame((state) => {
    const g = swingRef.current;
    if (!g) return;
    const t = state.clock.elapsedTime;
    g.rotation.z = Math.sin(t * 0.9 + phase) * 0.06;
    g.rotation.x = Math.cos(t * 0.7 + phase * 1.4) * 0.04;

    // Rê chuột vào thì tấm ảnh phóng to nhẹ để báo là bấm được
    const card = cardRef.current;
    if (card) {
      const target = hoverRef.current ? 1.1 : 1;
      card.scale.setScalar(THREE.MathUtils.lerp(card.scale.x, target, 0.18));
    }
  });

  const w = 0.36 * scale;
  const h = w * 1.2;
  const string = 0.12 * scale;

  return (
    // local +Z hướng ra ngoài cây, nên mặt ảnh luôn quay ra phía người xem
    <group position={pos} rotation-y={Math.PI / 2 - angle}>
      <group ref={swingRef}>
        {/* Dây treo vàng */}
        <mesh position={[0, -string / 2, 0.02]}>
          <cylinderGeometry args={[0.004, 0.004, string, 5]} />
          <meshStandardMaterial
            color="#d9b44a"
            metalness={0.9}
            roughness={0.3}
          />
        </mesh>
        {/* Kẹp vàng */}
        <mesh position={[0, -string, 0.03]}>
          <sphereGeometry args={[0.02 * scale + 0.006, 10, 10]} />
          <meshStandardMaterial
            color="#e6c25a"
            metalness={0.9}
            roughness={0.25}
          />
        </mesh>
        {/* Tấm ảnh: mặt trước (+Z) có ảnh, các mặt còn lại là bìa kem */}
        <mesh
          ref={cardRef}
          position={[0, -string - h / 2, 0.04]}
          onClick={(e) => {
            e.stopPropagation();
            onSelect?.({ src: srcRef.current, caption: item.caption ?? "" });
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            hoverRef.current = true;
            document.body.style.cursor = "pointer";
            onHover?.(true);
          }}
          onPointerOut={() => {
            hoverRef.current = false;
            document.body.style.cursor = "";
            onHover?.(false);
          }}
        >
          <boxGeometry args={[w, h, 0.012]} />
          <meshStandardMaterial
            attach="material-0"
            color="#fff3da"
            emissive="#fff3da"
            emissiveIntensity={0.25}
          />
          <meshStandardMaterial
            attach="material-1"
            color="#fff3da"
            emissive="#fff3da"
            emissiveIntensity={0.25}
          />
          <meshStandardMaterial
            attach="material-2"
            color="#fff3da"
            emissive="#fff3da"
            emissiveIntensity={0.25}
          />
          <meshStandardMaterial
            attach="material-3"
            color="#fff3da"
            emissive="#fff3da"
            emissiveIntensity={0.25}
          />
          {/* Mặt ảnh dùng material không đổ bóng để ảnh luôn rõ trong cảnh tối */}
          <meshBasicMaterial
            attach="material-4"
            map={tex}
            color="#e6e6e6"
            toneMapped={false}
          />
          <meshStandardMaterial
            attach="material-5"
            color="#fff3da"
            emissive="#fff3da"
            emissiveIntensity={0.25}
          />
        </mesh>
      </group>
    </group>
  );
}

/**
 * Treo ảnh lên vành các tầng lá (từ tầng 2 trở lên, để ảnh lơ lửng
 * dưới vành chứ không chạm cành). Số ảnh mỗi tầng chia theo chu vi vành.
 */
function PhotoFrames({
  photos,
  lowPower,
  onSelect,
  onHover,
}: {
  photos: PhotoItem[];
  lowPower: boolean;
  onSelect?: (photo: SelectedPhoto) => void;
  onHover?: (hovering: boolean) => void;
}) {
  const items = useMemo(() => {
    // Quá nhiều ảnh sẽ chen nhau, giới hạn 12
    const list = photos.slice(0, 12);
    const n = list.length;
    if (n === 0) return [];

    // Chia ảnh cho các tầng 1..LAYERS-1 theo bán kính (largest remainder)
    const tierIdx = Array.from({ length: LAYERS - 1 }, (_, k) => k + 1);
    const weightSum = tierIdx.reduce((a, i) => a + TIERS[i].radius, 0);
    const raw = tierIdx.map((i) => (n * TIERS[i].radius) / weightSum);
    const counts = raw.map(Math.floor);
    let remain = n - counts.reduce((a, b) => a + b, 0);
    raw
      .map((r, k) => ({ k, frac: r - Math.floor(r) }))
      .sort((a, b) => b.frac - a.frac)
      .forEach(({ k }) => {
        if (remain > 0) {
          counts[k] += 1;
          remain -= 1;
        }
      });

    const result: {
      item: PhotoItem;
      pos: [number, number, number];
      angle: number;
      scale: number;
      phase: number;
    }[] = [];
    let cursor = 0;
    tierIdx.forEach((tier, k) => {
      const tp = TIERS[tier];
      const c = counts[k];
      for (let j = 0; j < c; j++) {
        // Mỗi tầng lệch góc một chút để ảnh không thẳng hàng dọc
        const angle = tier * 0.9 + (j / c) * TAU;
        const r = tp.radius * 1.12;
        result.push({
          item: list[cursor++],
          pos: [Math.cos(angle) * r, tp.y - 0.1, Math.sin(angle) * r],
          angle,
          // Tầng càng cao càng nhỏ để cân đối với cây
          scale: 0.55 + 0.45 * (tp.radius / BASE_RADIUS),
          phase: cursor * 1.7,
        });
      }
    });
    return result;
  }, [photos]);

  const texWidth = lowPower ? 384 : 512;

  return (
    <group>
      {items.map((o, i) => (
        <PhotoFrame
          key={i}
          item={o.item}
          pos={o.pos}
          angle={o.angle}
          scale={o.scale}
          phase={o.phase}
          texWidth={texWidth}
          onSelect={onSelect}
          onHover={onHover}
        />
      ))}
    </group>
  );
}

/**
 * Cây thông Noel tạo bằng hình học thủ tục:
 * 5 tầng lá có vành rũ + cành kim + đèn nhấp nháy + dải sáng xoắn
 * + quả châu đung đưa + ảnh Polaroid + ngôi sao + thân + hộp quà.
 */
export function ChristmasTree({
  lowPower,
  photos = [],
  onPhotoClick,
  onPhotoHover,
}: Props) {
  // Biến thiên màu xanh trên từng tầng (tầng trên sáng hơn một chút)
  const layerColors = useMemo(() => {
    const base = new THREE.Color("#1d5a43");
    const dark = new THREE.Color("#0f3426");
    return Array.from({ length: LAYERS }, (_, i) =>
      base.clone().lerp(dark, (i / (LAYERS - 1)) * 0.55),
    );
  }, []);

  return (
    <group>
      {layerColors.map((c, i) => (
        <TreeLayer key={i} index={i} color={c} />
      ))}
      <Needles lowPower={lowPower} />
      <Trunk />
      <FairyLights lowPower={lowPower} />
      <GlowRibbons lowPower={lowPower} />
      <Ornaments lowPower={lowPower} />
      <PhotoFrames
        photos={photos}
        lowPower={lowPower}
        onSelect={onPhotoClick}
        onHover={onPhotoHover}
      />
      <TopStar lowPower={lowPower} />
      <Gifts />
    </group>
  );
}
