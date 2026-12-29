import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { InternalBoxItem, InternalGridConfig } from '../../types';
import { BoxElectronicsBuilder } from '../../three/boxes/BoxElectronicsBuilder';
import { UpperCabinetBuilder } from '../../three/boxes/UpperCabinetBuilder';
import { buildFridgeApplianceAccessory } from '../../three/boxes/accessories/FridgePortaPottiBuilder';
import { buildWaterJugApplianceAccessory } from '../../three/boxes/accessories/WaterJugApplianceBuilder';
import { buildSinkApplianceAccessory } from '../../three/boxes/accessories/SinkApplianceBuilder';
import { buildStoveApplianceAccessory } from '../../three/boxes/accessories/StoveApplianceBuilder';
import { BoxToggleClampBuilder } from '../../three/boxes/accessories/BoxToggleClampBuilder';
import { BoxCornerBracketBuilder } from '../../three/boxes/accessories/BoxCornerBracketBuilder';
import { getBoxThickness, PLYWOOD_THICKNESS } from '../../three/boxes/BoxGeometryHelpers';
import { useSolar } from '../../context/SolarContext';
import { buildTargetHoverPayload } from '../../three/scene/raycaster/RaycasterHoverPayloads';
import { useIsLightTheme } from '../../hooks/useAppTheme';

interface Module3DPreviewProps {
  box: InternalBoxItem;
  boxWMm: number;
  boxLMm: number;
  boxHMm: number;
  internalGrid?: InternalGridConfig;
  selectedKey?: string | null;
}

type CamView = 'iso' | 'rear' | 'front' | 'left' | 'right' | 'top';

export const Module3DPreview: React.FC<Module3DPreviewProps> = ({
  box,
  boxWMm,
  boxLMm,
  boxHMm,
  internalGrid,
  selectedKey,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const moduleGroupRef = useRef<THREE.Group | null>(null);
  const electronicsBuilderRef = useRef<BoxElectronicsBuilder>(new BoxElectronicsBuilder());
  const upperCabinetBuilderRef = useRef<UpperCabinetBuilder>(new UpperCabinetBuilder());

  const [wallOpacity, setWallOpacity] = useState<number>(0.24);
  const [camView, setCamView] = useState<CamView>('iso');
  const isLight = useIsLightTheme();
  const { setHoverInfo } = useSolar();
  const setHoverInfoRef = useRef(setHoverInfo);
  setHoverInfoRef.current = setHoverInfo;

  const applyCameraPreset = (preset: CamView) => {
    setCamView(preset);
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    const dist = Math.max(0.75, Math.max(boxWMm, boxLMm, boxHMm) / 1000 * 1.65);
    ctrl.target.set(0, 0, 0);
    if (preset === 'iso') cam.position.set(-dist * 0.85, dist * 0.68, dist * 0.95);
    else if (preset === 'rear') cam.position.set(0, dist * 0.25, -dist * 1.25);
    else if (preset === 'front') cam.position.set(0, dist * 0.25, dist * 1.25);
    else if (preset === 'left') cam.position.set(dist * 1.25, dist * 0.25, 0);
    else if (preset === 'right') cam.position.set(-dist * 1.25, dist * 0.25, 0);
    else if (preset === 'top') cam.position.set(0, dist * 1.35, 0.01);
    ctrl.update();
  };

  // Inicializa cena Three.js isolada para o módulo selecionado
  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(isLight ? 0xe2e8f0 : 0x070d1a);
    sceneRef.current = scene;

    const width = el.clientWidth || 420;
    const height = el.clientHeight || 360;
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.02, 20);
    camera.position.set(-0.85, 0.68, 0.95);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    el.innerHTML = '';
    el.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 0.25;
    controls.maxDistance = 4.0;
    controlsRef.current = controls;

    // Iluminação clara de estúdio
    const amb = new THREE.AmbientLight(0xffffff, 0.85);
    scene.add(amb);
    const dir1 = new THREE.DirectionalLight(0xffffff, 1.05);
    dir1.position.set(1.8, 2.5, 2.0);
    scene.add(dir1);
    const dir2 = new THREE.DirectionalLight(0x93c5fd, 0.55);
    dir2.position.set(-1.8, -0.8, -1.6);
    scene.add(dir2);

    const moduleGroup = new THREE.Group();
    scene.add(moduleGroup);
    moduleGroupRef.current = moduleGroup;

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    const findHoverTarget = (obj: THREE.Object3D | null): THREE.Object3D | null => {
      let cur: THREE.Object3D | null = obj;
      while (cur && cur !== moduleGroup) {
        const ud = cur.userData || {};
        if (ud.isElectricalRoot || ud.isElectrical || ud.isWoodPart || ud.isAppliance) {
          return ud.electricalRoot || cur;
        }
        cur = cur.parent;
      }
      return null;
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (e.buttons !== 0) {
        setHoverInfoRef.current(null);
        return;
      }
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(moduleGroup.children, true);
      let hoverObj: THREE.Object3D | null = null;
      for (const hit of hits) {
        const obj = hit.object;
        if (!obj.visible || obj.userData?.isPreviewWall || obj.userData?.isScrew || obj.type === 'LineSegments' || obj.type === 'Box3Helper') {
          continue;
        }
        const resolved = findHoverTarget(obj);
        if (resolved) {
          hoverObj = resolved;
          break;
        }
      }

      if (hoverObj) {
        renderer.domElement.style.cursor = 'pointer';
        setHoverInfoRef.current(buildTargetHoverPayload(hoverObj), e.clientX, e.clientY);
      } else {
        renderer.domElement.style.cursor = 'grab';
        setHoverInfoRef.current(null);
      }
    };

    const handleMouseLeave = () => {
      renderer.domElement.style.cursor = 'grab';
      setHoverInfoRef.current(null);
    };

    renderer.domElement.addEventListener('mousemove', handleMouseMove);
    renderer.domElement.addEventListener('mouseleave', handleMouseLeave);
    renderer.domElement.addEventListener('pointerdown', handleMouseLeave);

    let animId = 0;
    const animate = () => {
      animId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const ro = new ResizeObserver(() => {
      if (!el) return;
      const nw = el.clientWidth || 420;
      const nh = el.clientHeight || 360;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    });
    ro.observe(el);

    return () => {
      cancelAnimationFrame(animId);
      renderer.domElement.removeEventListener('mousemove', handleMouseMove);
      renderer.domElement.removeEventListener('mouseleave', handleMouseLeave);
      renderer.domElement.removeEventListener('pointerdown', handleMouseLeave);
      setHoverInfoRef.current(null);
      ro.disconnect();
      controls.dispose();
      renderer.dispose();
    };
  }, []);

  // Reconstrói as paredes semitransparentes, componentes e fios 3D quando o módulo muda
  useEffect(() => {
    const grp = moduleGroupRef.current;
    if (!grp) return;

    while (grp.children.length > 0) {
      grp.remove(grp.children[0]);
    }

    const w = Math.max(0.15, boxWMm / 1000);
    const l = Math.max(0.15, boxLMm / 1000);
    const h = Math.max(0.12, boxHMm / 1000);

    const tc = getBoxThickness(box);
    const tDef = tc.default || PLYWOOD_THICKNESS;
    const tTop = tc.top ?? tDef;
    const tBot = tc.bottom ?? tDef;
    const tLeft = tc.left ?? tDef;
    const tRight = tc.right ?? tDef;
    const tFront = tc.front ?? tDef;
    const tRear = tc.rear ?? tDef;

    const hasBottom = Boolean(box.panels?.bottom ?? true);
    const hasTop = box.panels?.top ?? (box.type === 'chest');
    const hasLeft = box.panels?.left ?? true;
    const hasRight = box.panels?.right ?? true;
    const hasFront = box.panels?.front ?? true;
    const hasRear = box.panels?.rear ?? true;

    const wallMat = new THREE.MeshPhysicalMaterial({
      color: 0xd6b07c,
      transparent: true,
      opacity: wallOpacity,
      roughness: 0.7,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    const addWall = (
      sx: number,
      sy: number,
      sz: number,
      px: number,
      py: number,
      pz: number,
      edgeColor = 0x94a3b8
    ) => {
      const geo = new THREE.BoxGeometry(sx, sy, sz);
      const mesh = new THREE.Mesh(geo, wallMat);
      mesh.position.set(px, py, pz);
      mesh.userData.isPreviewWall = true;
      grp.add(mesh);

      const edges = new THREE.LineSegments(
        new THREE.EdgesGeometry(geo),
        new THREE.LineBasicMaterial({ color: edgeColor, transparent: true, opacity: 0.55 })
      );
      edges.position.set(px, py, pz);
      grp.add(edges);
    };

    if (hasBottom) addWall(w, tBot, l, 0, -h / 2 + tBot / 2, 0, 0xf59e0b);
    if (hasTop) addWall(w, tTop, l, 0, h / 2 - tTop / 2, 0, 0x64748b);
    if (hasLeft) addWall(tLeft, h, l, w / 2 - tLeft / 2, 0, 0, 0x38bdf8);
    if (hasRight) addWall(tRight, h, l, -w / 2 + tRight / 2, 0, 0, 0x34d399);
    if (hasRear) addWall(w, h, tRear, 0, 0, -l / 2 + tRear / 2, 0xf43f5e);
    if (hasFront) addWall(w, h, tFront, 0, 0, l / 2 - tFront / 2, 0xa855f7);

    // Constrói a geladeira caso esteja ativa via hasFridge antes dos fios para registrar a posição
    if (box.hasFridge && !(box.electronics || []).some((e) => e.id === 'fridge')) {
      buildFridgeApplianceAccessory(grp, w, l, h, box, true);
    }
    if (box.hasWaterJug && !(box.electronics || []).some((e) => e.id === 'water_jug')) {
      buildWaterJugApplianceAccessory(grp, w, l, h, box, true);
    }
    if (box.hasSink && !(box.electronics || []).some((e) => e.id === 'sink')) {
      buildSinkApplianceAccessory(grp, w, l, h, box, true);
    }
    if (box.hasStove && !(box.electronics || []).some((e) => e.id === 'stove')) {
      buildStoveApplianceAccessory(grp, w, l, h, box, true);
    }

    // Fixação do móvel no chão (Grampos Toggle Clamp ou Cantoneira L 90°, meio transparentes)
    if (!box.id.startsWith('upper::')) {
      const mountType = box.floorMountType || 'clamps';
      let mountObj: THREE.Object3D | undefined;
      if (mountType === 'corner_bracket') {
        BoxCornerBracketBuilder.buildModuleCornerBrackets(grp, w, l, h, box, true);
        mountObj = grp.getObjectByName(`CornerBrackets_${box.id}`);
      } else {
        BoxToggleClampBuilder.buildModuleFloorToggleClamps(grp, w, l, h, box, true);
        mountObj = grp.getObjectByName(`FloorToggleClamps_${box.id}`);
      }
      if (mountObj) {
        mountObj.traverse((child) => {
          const mesh = child as THREE.Mesh;
          if (!mesh.isMesh || !mesh.material) return;
          const cloneTranslucent = (mat: THREE.Material) => {
            const c = mat.clone();
            c.transparent = true;
            c.opacity = 0.38;
            c.depthWrite = false;
            return c;
          };
          mesh.material = Array.isArray(mesh.material)
            ? mesh.material.map(cloneTranslucent)
            : cloneTranslucent(mesh.material);
          mesh.castShadow = false;
          mesh.receiveShadow = false;
          mesh.renderOrder = 2;
        });
      }
    }

    // Constrói os componentes elétricos, parafusos, barramentos, saídas de fio e cabos 3D do módulo base
    electronicsBuilderRef.current.buildBoxElectronics(grp, w, l, h, box, true);

    // Se o módulo possuir Armário Aéreo, renderiza o armário junto acima da parte de baixo
    if (box.upperCabinet) {
      const upperContainer = new THREE.Group();
      upperContainer.name = `PreviewUpperCabinet_${box.id}`;
      upperCabinetBuilderRef.current.buildUpperCabinet(
        upperContainer,
        w,
        l,
        h,
        box,
        false,
        Boolean(box.isUpperCabinetOpen),
        internalGrid
      );
      // Torna as chapas de madeira do armário aéreo semitransparentes como a caixa base
      upperContainer.traverse((child) => {
        const mesh = child as THREE.Mesh;
        if (!mesh.isMesh) return;
        const ud = mesh.userData || {};
        if (ud.isWoodPart && !ud.isElectrical && !ud.isElectricalRoot) {
          mesh.material = wallMat;
          mesh.userData.isPreviewWall = true;
          mesh.castShadow = false;
          mesh.receiveShadow = false;
        }
      });
      grp.add(upperContainer);

      // Centraliza verticalmente o conjunto (base + armário aéreo) na cena
      grp.updateMatrixWorld(true);
      const totalBox = new THREE.Box3().setFromObject(grp);
      if (!totalBox.isEmpty()) {
        const center = new THREE.Vector3();
        totalBox.getCenter(center);
        grp.position.set(0, -center.y, 0);
      }
    } else {
      grp.position.set(0, 0, 0);
    }

    // Destaca o componente selecionado com uma caixa wireframe ciano (em coordenadas locais de grp)
    if (selectedKey) {
      grp.updateMatrixWorld(true);
      const invGrp = grp.matrixWorld.clone().invert();
      const targetName = `Installed_${selectedKey.split('__')[0]}_${box.id}`;
      grp.traverse((obj) => {
        if (obj.name === targetName || obj.userData?.compKey === selectedKey) {
          const b3 = new THREE.Box3().setFromObject(obj);
          if (!b3.isEmpty()) {
            b3.applyMatrix4(invGrp);
            const helper = new THREE.Box3Helper(b3, 0x38bdf8);
            grp.add(helper);
          }
        }
      });
    }
  }, [box, boxWMm, boxLMm, boxHMm, internalGrid, wallOpacity, selectedKey]);

  useEffect(() => {
    if (sceneRef.current) {
      sceneRef.current.background = new THREE.Color(isLight ? 0xe2e8f0 : 0x070d1a);
    }
  }, [isLight]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '6px',
          minHeight: '38px',
          boxSizing: 'border-box',
          padding: '4px 10px',
          background: isLight ? '#f1f5f9' : 'rgba(15, 23, 42, 0.9)',
          borderBottom: isLight ? '1px solid #cbd5e1' : '1px solid rgba(148, 163, 184, 0.2)',
          fontSize: '10px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap' }}>
          <span style={{ color: isLight ? '#475569' : '#94a3b8', fontWeight: 700 }}>Vista 3D:</span>
          {(
            [
              { id: 'iso', label: 'Iso' },
              { id: 'rear', label: 'Traseira' },
              { id: 'left', label: 'Esquerda' },
              { id: 'right', label: 'Direita' },
              { id: 'front', label: 'Frontal' },
              { id: 'top', label: 'Topo' },
            ] as { id: CamView; label: string }[]
          ).map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => applyCameraPreset(v.id)}
              style={{
                padding: '2px 7px',
                borderRadius: '4px',
                border: camView === v.id
                  ? (isLight ? '1px solid #0284c7' : '1px solid #38bdf8')
                  : (isLight ? '1px solid #cbd5e1' : '1px solid rgba(148, 163, 184, 0.25)'),
                background: camView === v.id
                  ? (isLight ? 'rgba(14, 165, 233, 0.14)' : 'rgba(56, 189, 248, 0.22)')
                  : (isLight ? '#ffffff' : 'rgba(30, 41, 59, 0.7)'),
                color: camView === v.id
                  ? (isLight ? '#0369a1' : '#7dd3fc')
                  : (isLight ? '#334155' : '#cbd5e1'),
                fontSize: '9.5px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {v.label}
            </button>
          ))}
        </div>

        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: isLight ? '#475569' : '#94a3b8' }}>
          <span>Transparência Madeira:</span>
          <input
            type="range"
            min={0.05}
            max={0.75}
            step={0.05}
            value={wallOpacity}
            onChange={(e) => setWallOpacity(parseFloat(e.target.value))}
            style={{ width: '70px' }}
          />
        </label>
      </div>

      <div ref={mountRef} style={{ flex: 1, minHeight: '280px', width: '100%' }} />
    </div>
  );
};
