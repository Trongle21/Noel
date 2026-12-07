"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { getGlowTexture } from "./getGlowTexture";

interface Props {
  lowPower: boolean;
  reduceMotion?: boolean;
}

/** Màu chân trời: dùng chung cho vòm trời và sương mù (fog) để không bị lộ đường ranh */
export const HORIZON_COLOR = "#14244d";

const TAU = Math.PI * 2;

/* ------------------------------------------------------------------ */
/* Vòm trời gradient                                                   */
/* ------------------------------------------------------------------ */

const DOME_VERT = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const DOME_FRAG = /* glsl */ `
  uniform vec3 uTop;
  uniform vec3 uMid;
  uniform vec3 uHorizon;
  varying vec3 vDir;
  void main() {
    float h = vDir.y;
    vec3 col = mix(uHorizon, uMid, smoothstep(-0.05, 0.28, h));
    col = mix(col, uTop, smoothstep(0.2, 0.85, h));
    gl_FragColor = vec4(col, 1.0);
  }
`;

function SkyDome() {
  // THREE.Color đã được đổi sang không gian màu tuyến tính, hiển thị đúng màu hex
  const uniforms = useMemo(
    () => ({
      uTop: { value: new THREE.Color("#04081a") },
      uMid: { value: new THREE.Color("#0b1738") },
      uHorizon: { value: new THREE.Color(HORIZON_COLOR) },
    }),
    [],
  );
  return (
    <mesh renderOrder={-10} frustumCulled={false}>
      <sphereGeometry args={[48, 32, 16]} />
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={DOME_VERT}
        fragmentShader={DOME_FRAG}
        side={THREE.BackSide}
        depthWrite={false}
      />
    </mesh>
  );
}

/* ------------------------------------------------------------------ */
/* Sao lấp lánh                                                        */
/* ------------------------------------------------------------------ */

/** aSeed = (pha nhấp nháy, kích thước, sắc độ lạnh/ấm) */
const STAR_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  attribute vec3 aSeed;
  varying float vTw;
  varying float vTint;
  void main() {
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    float speed = 0.7 + aSeed.x * 1.8;
    float tw = 0.5 + 0.5 * sin(uTime * speed + aSeed.x * 40.0);
    vTw = 0.35 + 0.65 * tw;
    vTint = aSeed.z;
    gl_PointSize = aSeed.y * uPixelRatio * (0.8 + tw * 0.5);
  }
`;

const STAR_FRAG = /* glsl */ `
  varying float vTw;
  varying float vTint;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = pow(clamp(1.0 - d * 2.0, 0.0, 1.0), 1.5) * vTw;
    vec3 cold = vec3(0.78, 0.88, 1.0);
    vec3 warm = vec3(1.0, 0.93, 0.8);
    gl_FragColor = vec4(mix(cold, warm, vTint), a);
  }
`;

function Stars({ lowPower, reduceMotion }: Props) {
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const count = lowPower ? 520 : 1100;

  const { positions, seeds } = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const theta = Math.random() * TAU;
      // Dồn sao về phía thấp hơn của bầu trời (vùng camera nhìn thấy nhiều nhất)
      const cosPhi = Math.pow(Math.random(), 1.8) * 0.9 + 0.03;
      const sinPhi = Math.sqrt(1 - cosPhi * cosPhi);
      const r = 34 + Math.random() * 10;
      positions[i * 3] = r * sinPhi * Math.cos(theta);
      positions[i * 3 + 1] = r * cosPhi;
      positions[i * 3 + 2] = r * sinPhi * Math.sin(theta);
      seeds[i * 3] = Math.random();
      // Đa số sao nhỏ, vài ngôi sao sáng to
      seeds[i * 3 + 1] =
        1.6 + Math.pow(Math.random(), 3) * (lowPower ? 3 : 4.5);
      seeds[i * 3 + 2] = Math.random();
    }
    return { positions, seeds };
  }, [count, lowPower]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    }),
    [],
  );

  useFrame((state) => {
    if (!matRef.current || reduceMotion) return;
    matRef.current.uniforms.uTime.value = state.clock.elapsedTime;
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
        vertexShader={STAR_VERT}
        fragmentShader={STAR_FRAG}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

/* ------------------------------------------------------------------ */
/* Trăng                                                               */
/* ------------------------------------------------------------------ */

function Moon() {
  const glow = useMemo(() => getGlowTexture(), []);
  return (
    <group position={[-11, 9.5, -28]}>
      <mesh>
        <sphereGeometry args={[1.5, 32, 32]} />
        <meshBasicMaterial color="#fff4dc" toneMapped={false} fog={false} />
      </mesh>
      <sprite scale={[18, 18, 1]}>
        <spriteMaterial
          map={glow}
          color="#b8d0ff"
          transparent
          opacity={0.5}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
          fog={false}
        />
      </sprite>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Sao băng (thỉnh thoảng một vệt)                                     */
/* ------------------------------------------------------------------ */

const TRAIL_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const TRAIL_FRAG = /* glsl */ `
  uniform float uAlpha;
  varying vec2 vUv;
  void main() {
    // Đầu sáng ở vUv.x = 1, đuôi mờ dần về 0
    float along = pow(vUv.x, 2.6);
    float across = pow(1.0 - abs(vUv.y - 0.5) * 2.0, 1.6);
    gl_FragColor = vec4(vec3(0.85, 0.93, 1.0) * 2.0, along * across * uAlpha);
  }
`;

function ShootingStars() {
  const meshRef = useRef<THREE.Mesh>(null);
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const uniforms = useMemo(() => ({ uAlpha: { value: 0 } }), []);
  const st = useRef({
    clock: 0,
    next: 3.5,
    active: false,
    life: 0,
    start: new THREE.Vector2(),
    dir: new THREE.Vector2(),
  });

  useFrame((_, delta) => {
    const mesh = meshRef.current;
    const mat = matRef.current;
    if (!mesh || !mat) return;
    const s = st.current;
    const dt = Math.min(delta, 0.05);

    if (!s.active) {
      s.clock += dt;
      if (s.clock >= s.next) {
        s.active = true;
        s.life = 0;
        s.clock = 0;
        s.next = 6 + Math.random() * 9;
        // Bay chéo xuống, hướng trái hoặc phải ngẫu nhiên
        const side = Math.random() < 0.5 ? -1 : 1;
        const a = -(Math.PI / 7 + Math.random() * (Math.PI / 6));
        s.dir.set(side * Math.cos(a), Math.sin(a));
        s.start.set(-side * (2 + Math.random() * 9), 7 + Math.random() * 6);
        mesh.rotation.z = Math.atan2(s.dir.y, s.dir.x);
        mesh.visible = true;
      }
      return;
    }

    s.life += dt / 1.1;
    if (s.life >= 1) {
      s.active = false;
      mesh.visible = false;
      mat.uniforms.uAlpha.value = 0;
      return;
    }
    const travel = s.life * 18;
    mesh.position.set(
      s.start.x + s.dir.x * travel,
      s.start.y + s.dir.y * travel,
      -26,
    );
    mat.uniforms.uAlpha.value = Math.sin(s.life * Math.PI);
  });

  return (
    <mesh ref={meshRef} visible={false} frustumCulled={false}>
      <planeGeometry args={[3.4, 0.06]} />
      <shaderMaterial
        ref={matRef}
        uniforms={uniforms}
        vertexShader={TRAIL_VERT}
        fragmentShader={TRAIL_FRAG}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </mesh>
  );
}

/**
 * Bầu trời đêm: vòm gradient xanh thẫm, sao nhấp nháy, vầng trăng và sao băng.
 * (Lớp sương dưới gốc cây nằm trong SnowGround.)
 */
export function NightSky({ lowPower, reduceMotion = false }: Props) {
  return (
    <>
      <SkyDome />
      <Stars lowPower={lowPower} reduceMotion={reduceMotion} />
      {!lowPower && <Moon />}
      {!lowPower && !reduceMotion && <ShootingStars />}
    </>
  );
}
