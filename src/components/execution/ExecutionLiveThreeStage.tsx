import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { ExecutionPlanProjectSnapshot } from '../../data/executionPlanData';
import { createGuideSceneContext, GuideSceneContext } from './guideScenes/guideSceneTypes';
import { buildGuidePhase1to5 } from './guideScenes/guidePhases1to5';
import { buildGuidePhase6to9 } from './guideScenes/guidePhases6to9';

interface ExecutionLiveThreeStageProps {
  snapshot: ExecutionPlanProjectSnapshot;
  activeStepId: string;
  isPlaying: boolean;
}

function clearThreeGroup(g: THREE.Group) {
  while (g.children.length > 0) {
    const c = g.children[0];
    g.remove(c);
    c.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        (obj as THREE.Mesh).geometry?.dispose();
      }
    });
  }
}

export const ExecutionLiveThreeStage: React.FC<ExecutionLiveThreeStageProps> = ({
  snapshot,
  activeStepId,
  isPlaying,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;

  const stageRef = useRef<THREE.Group | null>(null);
  const ctxRef = useRef<GuideSceneContext | null>(null);
  const activeObjRef = useRef<THREE.Group | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0b111a');

    const camDist = 6.2;
    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    const camera = new THREE.PerspectiveCamera(38, w / h, 0.05, 60);
    camera.position.set(0.2, camDist * 0.28, camDist);
    camera.lookAt(0, 0.1, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    container.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.65));
    scene.add(new THREE.HemisphereLight(0xe0f2fe, 0x1e293b, 0.65));
    const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.45);
    keyLight.position.set(4.5, 6.0, 5.0);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.45);
    rimLight.position.set(-4.0, 2.5, -3.0);
    scene.add(rimLight);

    const grid = new THREE.GridHelper(16, 32, '#1e3a5f', '#111c2d');
    grid.position.y = -0.85;
    scene.add(grid);

    const stageGroup = new THREE.Group();
    stageGroup.position.set(0.3, 0.05, 0);
    scene.add(stageGroup);

    stageRef.current = stageGroup;
    ctxRef.current = createGuideSceneContext(snapshot);

    let rafId = 0;
    let angle = 0.55;
    let lastTime = performance.now();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (isPlayingRef.current) {
        angle += dt * 0.34;
      }
      stageGroup.rotation.set(0.18, angle, 0);

      const activeObj = activeObjRef.current;
      if (activeObj) {
        const tWave = (Math.sin(now * 0.0022) + 1) * 0.5;
        activeObj.traverse((child) => {
          const anim = child.userData.animType as string | undefined;
          if (!anim) return;
          if (anim === 'float' && typeof child.userData.baseY === 'number') {
            child.position.y =
              child.userData.baseY + Math.sin(now * 0.0024 + (child.userData.floatIdx ?? 0)) * 0.045;
          } else if (anim === 'pressTop' && typeof child.userData.baseY === 'number') {
            child.position.y = child.userData.baseY + (1 - tWave) * 0.28;
          } else if (anim === 'foldLeg') {
            const xSign = (child.userData.xSign as number) || 1;
            child.rotation.z = -xSign * tWave * 0.55;
          } else if (anim === 'slideShelf' && typeof child.userData.baseZ === 'number') {
            child.position.z = child.userData.baseZ + (1 - tWave) * 0.42;
          } else if (anim === 'pulse') {
            const sc = 1 + Math.sin(now * 0.006) * 0.14;
            child.scale.setScalar(sc);
          } else if (anim === 'spinWheel') {
            if (isPlayingRef.current) child.rotation.x += dt * 1.4;
          } else if (anim === 'rainDrop') {
            const phase = ((now * 0.0014 + (child.userData.floatIdx ?? 0) * 0.17) % 1);
            child.position.y = 1.8 - phase * 1.45;
          }
        });
      }

      renderer.render(scene, camera);
    };

    animate();

    const ro = new ResizeObserver(() => {
      const nw = Math.max(1, container.clientWidth);
      const nh = Math.max(1, container.clientHeight);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    });
    ro.observe(container);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      clearThreeGroup(stageGroup);
      stageRef.current = null;
      ctxRef.current = null;
      activeObjRef.current = null;
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [snapshot]);

  useEffect(() => {
    const stageGroup = stageRef.current;
    const ctx = ctxRef.current;
    if (!stageGroup || !ctx) return;

    clearThreeGroup(stageGroup);
    const nextObj = buildGuidePhase1to5(ctx, activeStepId) ?? buildGuidePhase6to9(ctx, activeStepId);
    activeObjRef.current = nextObj;
    if (nextObj) {
      stageGroup.add(nextObj);
    }
  }, [activeStepId, snapshot]);

  return <div ref={containerRef} style={{ width: '100%', height: '100%' }} />;
};
