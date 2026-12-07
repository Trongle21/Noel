"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  Environment,
  Lightformer,
  OrbitControls,
  Sparkles,
} from "@react-three/drei";
import { Bloom, EffectComposer, Vignette } from "@react-three/postprocessing";
import * as THREE from "three";
import { HORIZON_COLOR, NightSky } from "./NightSky";
import { ChristmasTree } from "./ChristmasTree";
import { SnowParticles } from "./SnowParticles";
import { SnowGround } from "./SnowGround";
import { PhotoLightbox } from "./PhotoLightbox";
import type { SelectedPhoto } from "./photoTexture";
import { PHOTOS } from "@/config/photo";

interface Props {
  /** Giảm chất lượng cho thiết bị yếu */
  lowPower: boolean;
  /** Người dùng yêu cầu giảm chuyển động */
  reduceMotion?: boolean;
}

interface SceneProps extends Props {
  /** Đang xem ảnh phóng to -> cây ngừng xoay */
  paused: boolean;
  onPhotoClick: (photo: SelectedPhoto) => void;
}

/**
 * Nội dung cảnh 3D.
 * QUAN TRỌNG: mọi thứ dùng useFrame/useThree phải nằm BÊN TRONG <Canvas>,
 * nếu không React Three Fiber sẽ báo lỗi "Hooks can only be used within the Canvas component".
 */
function Scene({
  lowPower,
  reduceMotion = false,
  paused,
  onPhotoClick,
}: SceneProps) {
  const groupRef = useRef<THREE.Group>(null);
  const intro = useRef(0);
  // Rê chuột lên ảnh hoặc đang xem ảnh thì cây xoay chậm dần rồi dừng, dễ bấm hơn
  const hovering = useRef(false);
  const spinSpeed = useRef(1);
  const invalidate = useThree((s) => s.invalidate);

  // Tuyết chạy trên GPU nên số lượng có thể cao hơn trước
  const snowCount = lowPower ? 500 : 1500;

  // Giảm chuyển động: đặt cây về đúng kích thước ngay, không chạy hiệu ứng xuất hiện
  useEffect(() => {
    if (reduceMotion && groupRef.current) {
      groupRef.current.scale.setScalar(1);
      invalidate();
    }
  }, [reduceMotion, invalidate]);

  useFrame((_, delta) => {
    const g = groupRef.current;
    if (!g || reduceMotion) return;

    // Hiệu ứng xuất hiện: cây "nở" nhẹ từ 0.88 -> 1 trong ~2.2 giây
    if (intro.current < 1) {
      intro.current = Math.min(1, intro.current + delta / 2.2);
      const e = 1 - Math.pow(1 - intro.current, 3);
      g.scale.setScalar(0.88 + 0.12 * e);
    }
    // Tự xoay chậm (tôn trọng prefers-reduced-motion)
    const target = paused || hovering.current ? 0 : 1;
    spinSpeed.current += (target - spinSpeed.current) * Math.min(1, delta * 6);
    g.rotation.y += delta * 0.16 * spinSpeed.current;
  });

  return (
    <>
      {/* Ánh sáng: nền lạnh + key light ấm + rim light xanh phía sau */}
      <ambientLight intensity={0.3} color="#9fb6ff" />
      <directionalLight position={[4, 8, 5]} intensity={0.9} color="#ffe9c4" />
      <directionalLight
        position={[-5, 4, -6]}
        intensity={0.7}
        color="#6f9bff"
      />
      <pointLight
        position={[0, 3, 3]}
        intensity={12}
        color="#f5c451"
        distance={14}
      />
      <pointLight
        position={[-3, 1.5, -2]}
        intensity={6}
        color="#4ade80"
        distance={12}
      />

      {/* Phản chiếu cho quả châu và ngôi sao bóng loáng (không cần tải file HDR từ mạng) */}
      {!lowPower && (
        <Environment resolution={64} frames={1}>
          <Lightformer
            form="rect"
            intensity={2.2}
            color="#ffd9a0"
            position={[4, 3, 4]}
            scale={[6, 3, 1]}
          />
          <Lightformer
            form="rect"
            intensity={1.5}
            color="#8fb4ff"
            position={[-5, 2, -3]}
            scale={[6, 3, 1]}
          />
          <Lightformer
            form="rect"
            intensity={0.8}
            color="#ffffff"
            position={[0, 6, 0]}
            rotation-x={Math.PI / 2}
            scale={[8, 8, 1]}
          />
        </Environment>
      )}

      {/* Bầu trời đêm: vòm gradient, sao nhấp nháy, trăng, sao băng */}
      <NightSky lowPower={lowPower} reduceMotion={reduceMotion} />

      {/* Sương mù cùng màu chân trời để mặt đất hòa vào bầu trời */}
      <fog attach="fog" args={[HORIZON_COLOR, 14, 34]} />

      {/* Đồi tuyết (không xoay theo cây) */}
      <SnowGround lowPower={lowPower} />

      <group ref={groupRef} position={[0, -1.1, 0]}>
        <ChristmasTree
          lowPower={lowPower}
          photos={PHOTOS}
          onPhotoClick={onPhotoClick}
          onPhotoHover={(h) => {
            hovering.current = h;
          }}
        />
      </group>

      {/* Tuyết rơi nhiều lớp */}
      <SnowParticles
        count={snowCount}
        lowPower={lowPower}
        reduceMotion={reduceMotion}
      />

      {/* Hạt lấp lánh lơ lửng quanh cây */}
      {!lowPower && (
        <Sparkles
          count={70}
          scale={[10, 6, 10]}
          position={[0, 1.2, 0]}
          size={2.2}
          speed={0.25}
          opacity={0.5}
          color="#ffe6a3"
        />
      )}

      {/* Bụi băng lấp lánh sát mặt tuyết */}
      {!lowPower && (
        <Sparkles
          count={90}
          scale={[14, 0.5, 10]}
          position={[0, -1.0, -0.5]}
          size={3}
          speed={0.1}
          opacity={0.7}
          color="#cfe3ff"
        />
      )}

      {/* Điều khiển: kéo chuột / vuốt ngang để xoay nhẹ */}
      <OrbitControls
        enablePan={false}
        enableZoom={false}
        enableDamping
        dampingFactor={0.06}
        rotateSpeed={0.4}
        minPolarAngle={Math.PI / 3.2}
        maxPolarAngle={Math.PI / 1.85}
        target={[0, 0.9, 0]}
      />

      {/* Bloom chỉ bắt các vật thật sáng (đèn, sao, dải sáng, tuyết) + vignette tối góc */}
      {!lowPower && (
        <EffectComposer multisampling={4}>
          <Bloom
            intensity={1.3}
            luminanceThreshold={0.55}
            luminanceSmoothing={0.3}
            mipmapBlur
          />
          <Vignette eskil={false} offset={0.3} darkness={0.7} />
        </EffectComposer>
      )}
    </>
  );
}

/**
 * Giải phóng tài nguyên GPU khi component unmount (tránh rò rỉ bộ nhớ).
 */
function DisposeOnUnmount() {
  const { gl, scene } = useThree();
  useEffect(() => {
    return () => {
      gl.dispose();
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        const mat = mesh.material;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else if (mat) (mat as THREE.Material).dispose();
      });
    };
  }, [gl, scene]);
  return null;
}

/**
 * Cảnh 3D: cây thông Noel ở giữa, tuyết rơi, bầu trời đêm, đồi tuyết.
 * Cây xoay chậm, người dùng có thể kéo/vuốt để xoay nhẹ.
 */
export default function ChristmasTree3D({ lowPower }: Props) {
  // Tôn trọng prefers-reduced-motion: dừng chuyển động, chỉ render tĩnh
  const [reduceMotion, setReduceMotion] = useState(false);
  // Ảnh đang được bấm vào để xem phóng to
  const [selected, setSelected] = useState<SelectedPhoto | null>(null);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduceMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReduceMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  return (
    <>
      <Canvas
        dpr={[1, 2]}
        // Khi người dùng giảm chuyển động: chỉ render khi cần (tĩnh)
        frameloop={reduceMotion ? "demand" : "always"}
        // Camera lùi ra một chút để thấy trọn ngôi sao trên đỉnh và đồi tuyết
        camera={{ position: [0, 1.9, 8.2], fov: 45, near: 0.1, far: 60 }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
        }}
        style={{ background: "transparent", touchAction: "pan-y" }}
      >
        <Suspense fallback={null}>
          <Scene
            lowPower={lowPower}
            reduceMotion={reduceMotion}
            paused={selected !== null}
            onPhotoClick={setSelected}
          />
          <DisposeOnUnmount />
        </Suspense>
      </Canvas>

      {/* Xem ảnh phóng to + lời nhắn */}
      <PhotoLightbox photo={selected} onClose={() => setSelected(null)} />
    </>
  );
}
