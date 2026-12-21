"use client";
import { useEffect, useMemo } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { gsap, MOTION_OK } from "@/lib/gsap";
import { stage, STAGE_READY } from "@/lib/stage";
import { createBuilding, KEY_DIR } from "./building";
import { update } from "./rig";

function Building() {
  const building = useMemo(() => createBuilding(), []);
  useFrame(({ camera, size, gl }, delta) => {
    const still = !matchMedia(MOTION_OK).matches;
    if (update(camera as THREE.PerspectiveCamera, size.width, size.height, Math.min(delta, 0.05), still)) gl.shadowMap.needsUpdate = true;
  });
  return <primitive object={building} />;
}

/** The loop belongs to GSAP's ticker: one clock for scroll, DOM and building, and no frames while nobody can see it. */
function Driver({ onLost }: { onLost: () => void }) {
  const advance = useThree((s) => s.advance);
  const gl = useThree((s) => s.gl);

  useEffect(() => {
    let frames = 0;
    let hiddenAt = 0;
    const tick = (time: number) => {
      if (document.hidden) return;
      if (stage.visible) hiddenAt = 0;
      else if (!hiddenAt) hiddenAt = time;
      // Keep drawing through the DOM-side fade, then stop until it is wanted again.
      if (frames > 2 && hiddenAt && time - hiddenAt > 0.6) return;
      advance(time);
      if (++frames === 3) {
        stage.ready = true;
        window.dispatchEvent(new Event(STAGE_READY));
      }
    };
    gsap.ticker.add(tick);
    const canvas = gl.domElement;
    canvas.addEventListener("webglcontextlost", onLost);
    return () => {
      gsap.ticker.remove(tick);
      canvas.removeEventListener("webglcontextlost", onLost);
    };
  }, [advance, gl, onLost]);
  return null;
}

export default function Scene({ onLost }: { onLost: () => void }) {
  return (
    <Canvas
      frameloop="never"
      flat
      shadows="percentage"
      dpr={[1, 1.75]}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance", stencil: false }}
      camera={{ fov: 24, position: [0, 60, 0] }}
      style={{ pointerEvents: "none" }}
      onCreated={({ gl }) => {
        gl.shadowMap.autoUpdate = false; // redrawn only while the floors move
        gl.shadowMap.needsUpdate = true;
      }}
    >
      <hemisphereLight args={["#a9b4dd", "#141b3c", 1.5]} />
      <directionalLight
        position={KEY_DIR.clone().multiplyScalar(60).add(new THREE.Vector3(0, 10, 0))}
        target-position={[0, 10, 0]}
        color="#eef1ff"
        intensity={3.4}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-22}
        shadow-camera-right={22}
        shadow-camera-top={26}
        shadow-camera-bottom={-22}
        shadow-camera-near={10}
        shadow-camera-far={120}
        shadow-bias={-0.0006}
        shadow-normalBias={0.03}
        shadow-radius={3}
      />
      <directionalLight position={[30, 14, -24]} color="#8c9bd8" intensity={1.6} />
      <Building />
      <Driver onLost={onLost} />
    </Canvas>
  );
}
