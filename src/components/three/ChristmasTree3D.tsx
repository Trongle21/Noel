"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, Sparkles } from "@react-three/drei";
import { EffectComposer, Bloom } from "@react-three/postprocessing";
import * as THREE from "three";
import { NightSky } from "./NightSky";
import { ChristmasTree } from "./ChristmasTree";
import { SnowParticles } from "./SnowParticles";

interface Props {
  /** Giảm chất lượng cho thiết bị yếu */
  lowPower: boolean;
  /** Người dùng yêu cầu giảm chuyển động */
  reduceMotion?: boolean;
}

/**
 * Nội dung cảnh 3D.
 * QUAN TRỌNG: mọi thứ dùng useFrame/useThree phải nằm BÊN TRONG <Canvas>,
 * nếu không React Three Fiber sẽ báo lỗi "Hooks can only be used within the Canvas component".
 */
function Scene({ lowPower, reduceMotion = false }: Props) {
  const groupRef = useRef<THREE.Group>(null);

  // Số hạt tuyết: 800 trên desktop, 300 trên mobile/thiết bị yếu
  const snowCount = lowPower ? 300 : 800;

  // Tự động xoay nhẹ cây (tôn trọng prefers-reduced-motion)
  useFrame((state, delta) => {
    if (groupRef.current && !reduceMotion) {
      groupRef.current.rotation.y += delta * 0.16;
    }
  });

  return (
    <>
      {/* Ánh sáng: key light lạnh + rim light ấm */}
      <ambientLight intensity={0.35} color="#9fb6ff" />
      <directionalLight
        position={[4, 8, 5]}
        intensity={1.1}
        color="#ffe9c4"
        castShadow={false}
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

      {/* Bầu trời đêm có sao lấp lánh nhẹ */}
      <NightSky lowPower={lowPower} />

      {/* Sương mù nhẹ */}
      <fog attach="fog" args={["#0b1026", 12, 30]} />

      <group ref={groupRef} position={[0, -1.1, 0]}>
        <ChristmasTree lowPower={lowPower} />
      </group>

      {/* Tuyết rơi */}
      <SnowParticles
        count={snowCount}
        lowPower={lowPower}
        reduceMotion={reduceMotion}
      />

      {/* Hạt lấp lánh trong không khí */}
      {!lowPower && (
        <Sparkles
          count={60}
          scale={[10, 6, 10]}
          size={2.2}
          speed={0.25}
          opacity={0.5}
          color="#ffe6a3"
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
        target={[0, 0.6, 0]}
      />

      {/* Bloom cho ngôi sao & dây đèn */}
      {!lowPower && (
        <EffectComposer>
          <Bloom
            intensity={1.15}
            luminanceThreshold={0.22}
            luminanceSmoothing={0.35}
            mipmapBlur
          />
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
 * Cảnh 3D: cây thông Noel ở giữa, tuyết rơi, bầu trời đêm.
 * Cây xoay chậm, người dùng có thể kéo/vuốt để xoay nhẹ.
 */
export default function ChristmasTree3D({ lowPower }: Props) {
  // Tôn trọng prefers-reduced-motion: dừng chuyển động, chỉ render tĩnh
  const [reduceMotion, setReduceMotion] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduceMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReduceMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  return (
    <Canvas
      dpr={[1, 2]}
      // Khi người dùng giảm chuyển động: chỉ render 1 frame (tĩnh)
      frameloop={reduceMotion ? "demand" : "always"}
      camera={{ position: [0, 1.6, 6.2], fov: 45, near: 0.1, far: 60 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      style={{ background: "transparent", touchAction: "pan-y" }}
    >
      <Suspense fallback={null}>
        <Scene lowPower={lowPower} reduceMotion={reduceMotion} />
        <DisposeOnUnmount />
      </Suspense>
    </Canvas>
  );
}
