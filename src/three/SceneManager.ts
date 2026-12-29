import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { MaterialLibrary } from './Materials';
import { MechanicalAudio } from './Audio';
import { DobloVehicle } from './DobloModel';
import { SolarSystem } from './SolarSystem';
import { SolarSimulation } from './SolarSimulation';
import { BarMeasurementData, CameraPreset, ViewMode, PartsGroupFilter, RackLayerMask, InternalBoxItem, InternalGridConfig, InternalBoxesPreviewOptions, RulerLiveState, BoxPanelFaceKey } from '../types';
import { CollisionChecker, CollisionSummary } from './CollisionChecker';
import { ModuleCollisionChecker, ModuleCollisionSummary } from './boxes/ModuleCollisionChecker';
import { FloatingChecker, FloatingSummary } from './FloatingChecker';
import { InternalBoxesBuilder } from './InternalBoxesBuilder';
import { InternalBoxesRuler } from './boxes/InternalBoxesRuler';
import { SceneRaycaster } from './scene/SceneRaycaster';
import { BarsLineupBuilder } from './scene/BarsLineupBuilder';
import { SceneCameraManager } from './scene/SceneCameraManager';
import { SceneEnvironment, SceneEnvRefs } from './scene/SceneEnvironment';
import { HumanFigureBuilder } from './HumanFigureBuilder';
import { AirConditionerSystem } from './AirConditionerSystem';
import { TvMonitorSystem } from './TvMonitorSystem';
import { CabinFansSystem } from './CabinFansSystem';
import { DEFAULT_TV_MONITOR_CONFIG, DEFAULT_CABIN_FANS_CONFIG } from '../types';
import { UnderbodyWaterTankSystem } from './UnderbodyWaterTankSystem';
import { CabinCargoVisualizer } from './CabinCargoVisualizer';
import { buildTargetHoverPayload } from './scene/raycaster/RaycasterHoverPayloads';

export class SceneManager {
  container: HTMLElement;
  scene!: THREE.Scene;
  renderer!: THREE.WebGLRenderer;
  camera!: THREE.PerspectiveCamera;
  cameraTop!: THREE.OrthographicCamera;
  cameraFront!: THREE.OrthographicCamera;
  cameraSide!: THREE.OrthographicCamera;
  isQuadView: boolean = false;
  isTechnicalDrawing: boolean = false;
  rackLayerMask: RackLayerMask = 'all';
  get isWireframe(): boolean {
    return this.isTechnicalDrawing;
  }
  set isWireframe(val: boolean) {
    this.isTechnicalDrawing = val;
  }
  controls!: OrbitControls;
  clock: THREE.Clock;

  audio: MechanicalAudio;
  vehicle: DobloVehicle;
  solarSystem: SolarSystem;
  solarSim: SolarSimulation;
  internalBoxesBuilder: InternalBoxesBuilder;
  internalBoxesRuler: InternalBoxesRuler;

  viewMode: ViewMode = 'assembled';
  savedCameraByMode: Partial<Record<ViewMode, { pos: THREE.Vector3; target: THREE.Vector3 }>> = {};
  barsLineupGroup: THREE.Group;
  currentLineupFilter: PartsGroupFilter = 'all';
  barsModuleFilter: string | null = (typeof localStorage !== 'undefined' ? localStorage.getItem('doblo_bars_module_filter') : null) || null;
  woodLineupGroupMode: 'module' | 'category' = (typeof localStorage !== 'undefined' && localStorage.getItem('doblo_wood_view_mode') === 'category') ? 'category' : 'module';
  showDimensions: boolean = true;
  savedVehicleVisible: boolean = true;
  savedHumanFigureVisible: boolean = true;
  humanFigure: HumanFigureBuilder;
  airConditionerSystem: AirConditionerSystem;
  tvMonitorSystem: TvMonitorSystem;
  cabinFansSystem: CabinFansSystem;
  underbodyWaterTankSystem: UnderbodyWaterTankSystem;
  cabinCargoVisualizer: CabinCargoVisualizer;
  airConditionerVisible: boolean = true;
  airConditionerStructureVisible: boolean = true;
  underbodyWaterTankVisible: boolean = true;

  activeExpansionAnim: number | null = null;
  rewindTimeout: any = null;
  isAutoAnimating: boolean = false;
  autoAnimDirection: number = 1;
  autoAnimSpeed: number = 0.45;
  autoAnimPause: number = 0.0;
  lastLockPct: number = 0;

  raycaster: THREE.Raycaster;
  mouse: THREE.Vector2;
  hoveredObject: THREE.Object3D | null = null;
  hoveredOriginalMaterials: Map<THREE.Mesh, THREE.Material | THREE.Material[]> = new Map();
  soloedBar: THREE.Object3D | null = null;
  soloOriginalMaterials: Map<THREE.Mesh, THREE.Material | THREE.Material[]> = new Map();
  onBarHoverChange?: (data: BarMeasurementData | null, screenX: number, screenY: number) => void;
  onSoloBarChange?: (data: BarMeasurementData | null) => void;
  onExpansionChange?: (progress: number) => void;
  onBoxSelect?: (boxId: string | null) => void;
  onBoxDoubleClick?: (boxId: string | null) => void;
  onRulerStateChange?: (state: RulerLiveState) => void;

  private isDisposed: boolean = false;
  private resizeObserver: ResizeObserver | null = null;

  constructor(
    container: HTMLElement,
    callbacks?: {
      onBarHoverChange?: (data: BarMeasurementData | null, screenX: number, screenY: number) => void;
      onExpansionChange?: (progress: number) => void;
      onBoxSelect?: (boxId: string | null) => void;
      onBoxDoubleClick?: (boxId: string | null) => void;
    }
  ) {
    this.container = container;
    this.clock = new THREE.Clock();
    this.raycaster = new THREE.Raycaster();
    this.mouse = new THREE.Vector2(-999, -999);

    if (callbacks) {
      this.onBarHoverChange = callbacks.onBarHoverChange;
      this.onExpansionChange = callbacks.onExpansionChange;
      this.onBoxSelect = callbacks.onBoxSelect;
      this.onBoxDoubleClick = callbacks.onBoxDoubleClick;
    }

    this.initScene();
    this.initRenderer();
    this.initCamera();
    this.initControls();
    this.initEnvironment();

    MaterialLibrary.init();
    this.audio = new MechanicalAudio();
    this.vehicle = new DobloVehicle();
    let lastSlidingDoorCloseAudioAt = 0;
    this.vehicle.onSlidingDoorClosed = () => {
      const now = performance.now();
      const isSimultaneous = now - lastSlidingDoorCloseAudioAt < 60;
      lastSlidingDoorCloseAudioAt = now;
      this.audio.playDoorCloseSound(isSimultaneous ? 0.055 : 0, true, 1.0);
    };
    this.scene.add(this.vehicle.group);

    this.solarSystem = new SolarSystem(this.scene);
    this.solarSim = new SolarSimulation(this.scene);
    this.internalBoxesBuilder = new InternalBoxesBuilder();
    this.scene.add(this.internalBoxesBuilder.group);

    this.internalBoxesRuler = new InternalBoxesRuler(this);
    this.scene.add(this.internalBoxesRuler.group);

    this.barsLineupGroup = new THREE.Group();
    this.barsLineupGroup.name = 'BarsLineupGroup';
    this.barsLineupGroup.visible = false;
    this.scene.add(this.barsLineupGroup);

    // Boneco de referência humana — colocado fora do veículo, à esquerda
    this.humanFigure = new HumanFigureBuilder();
    this.humanFigure.group.visible = true; // começa visível por padrão
    this.scene.add(this.humanFigure.group);

    // Ar Condicionado Split 12V 12000 BTU fixado na porta direita traseira da Doblò
    this.airConditionerSystem = new AirConditionerSystem();
    let lastDoorCloseAudioAt = 0;
    this.airConditionerSystem.onDoorClosed = (side) => {
      const now = performance.now();
      const isSimultaneous = now - lastDoorCloseAudioAt < 60;
      lastDoorCloseAudioAt = now;
      const isHeavy = side === 'right'
        ? Boolean(this.airConditionerSystem.config.enabled)
        : this.airConditionerSystem.config.spareTireEnabled !== false;
      this.audio.playDoorCloseSound(isSimultaneous ? 0.055 : 0, isHeavy);
    };
    this.scene.add(this.airConditionerSystem.group);

    this.tvMonitorSystem = new TvMonitorSystem({ ...DEFAULT_TV_MONITOR_CONFIG });
    this.scene.add(this.tvMonitorSystem.group);

    this.cabinFansSystem = new CabinFansSystem({ ...DEFAULT_CABIN_FANS_CONFIG });
    this.scene.add(this.cabinFansSystem.group);

    // Caixa d'Água no espaço do step sob o assoalho traseiro da Doblò Adventure
    this.underbodyWaterTankSystem = new UnderbodyWaterTankSystem();
    this.scene.add(this.underbodyWaterTankSystem.group);
    this.syncUnderbodyWaterTankVisibility();

    // Cargas internas desenhadas em 3D (ex.: Honda Pop 110i no corredor central)
    this.cabinCargoVisualizer = new CabinCargoVisualizer();
    this.scene.add(this.cabinCargoVisualizer.group);

    const origBuildSystem = this.solarSystem.buildSystem.bind(this.solarSystem);
    this.solarSystem.buildSystem = () => {
      if (this.soloedBar) {
        this.clearSoloBar(false);
      }
      origBuildSystem();
      if (this.viewMode === 'bars_lineup') {
        this.buildBarsLineup();
      }
    };

    this.onWindowResize = this.onWindowResize.bind(this);
    window.addEventListener('resize', this.onWindowResize);

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => {
        this.onWindowResize();
      });
      this.resizeObserver.observe(this.container);
    }

    this.initBarHoverEvents();

    this.animate = this.animate.bind(this);
    requestAnimationFrame(this.animate);
  }

  initScene() {
    this.scene = SceneEnvironment.createScene();
  }

  initRenderer() {
    this.renderer = SceneEnvironment.createRenderer(this.container);
  }

  initCamera() {
    this.camera = SceneCameraManager.createCamera(this.container);

    const aspect = (this.container.clientWidth || 800) / (this.container.clientHeight || 600);
    const target = new THREE.Vector3(0, 1.85, 0);

    // 1. Vista Superior (Planta) - Olhando de cima para baixo
    this.cameraTop = new THREE.OrthographicCamera(-3.2 * aspect, 3.2 * aspect, 3.2, -3.2, 0.1, 100);
    this.cameraTop.position.set(0, 15, 0);
    this.cameraTop.up.set(0, 0, 1);
    this.cameraTop.lookAt(target);

    // 2. Vista Frontal (Elevação) - Frente da peça / Doblò (+Z)
    this.cameraFront = new THREE.OrthographicCamera(-2.0 * aspect, 2.0 * aspect, 2.0, -2.0, 0.1, 100);
    this.cameraFront.position.set(0, 1.85, 15);
    this.cameraFront.up.set(0, 1, 0);
    this.cameraFront.lookAt(target);

    // 3. Vista Lateral Esquerda (Perfil) - Lateral esquerda (-X, lado do motorista)
    this.cameraSide = new THREE.OrthographicCamera(-2.4 * aspect, 2.4 * aspect, 2.4, -2.4, 0.1, 100);
    this.cameraSide.position.set(-15, 1.85, 0);
    this.cameraSide.up.set(0, 1, 0);
    this.cameraSide.lookAt(target);
  }

  initControls() {
    this.controls = SceneCameraManager.createControls(this.camera, this.renderer.domElement);
  }

  private envRefs: SceneEnvRefs | null = null;
  private themeObserver: MutationObserver | null = null;

  initEnvironment() {
    this.envRefs = SceneEnvironment.createEnvironment(this.scene);
    if (typeof document !== 'undefined' && typeof MutationObserver !== 'undefined') {
      this.themeObserver = new MutationObserver(() => {
        const isLight = document.documentElement.classList.contains('light');
        SceneEnvironment.applyTheme(this.scene, isLight, this.envRefs);
      });
      this.themeObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['class']
      });
    }
  }

  onWindowResize() {
    if (!this.container || this.isDisposed) return;
    const width = this.container.clientWidth || window.innerWidth || 800;
    const height = this.container.clientHeight || window.innerHeight || 600;

    if (!this.isQuadView) {
      SceneCameraManager.onResize(this.container, this.camera, this.renderer);
    } else {
      this.renderer.setSize(width, height);
      const wHalf = Math.floor(width / 2);
      const hHalf = Math.floor(height / 2);
      const wRest = width - wHalf;
      const hRest = height - hHalf;

      this.camera.aspect = wHalf / hRest;
      this.camera.updateProjectionMatrix();

      this.updateOrthoCamera(this.cameraTop, wRest, hRest, 3.2);
      this.updateOrthoCamera(this.cameraFront, wHalf, hHalf, 2.0);
      this.updateOrthoCamera(this.cameraSide, wRest, hHalf, 2.4);
    }
  }

  setQuadView(enabled: boolean) {
    this.isQuadView = enabled;
    if (!this.container || this.isDisposed) return;
    const width = this.container.clientWidth || window.innerWidth || 800;
    const height = this.container.clientHeight || window.innerHeight || 600;

    if (!enabled) {
      this.renderer.setScissorTest(false);
      this.renderer.setViewport(0, 0, width, height);
      this.camera.aspect = width / height;
      this.camera.updateProjectionMatrix();
      this.controls.enabled = true;
    } else {
      this.onWindowResize();
    }
  }

  setTechnicalDrawing(enabled: boolean) {
    this.isTechnicalDrawing = enabled;
    if (this.internalBoxesBuilder) {
      this.internalBoxesBuilder.setTechnicalDrawing(enabled);
    }
    this.applyTechnicalDrawing();
  }

  setRackLayerMask(mask: RackLayerMask) {
    if (this.soloedBar) {
      this.clearSoloBar();
    }
    this.rackLayerMask = mask;
    if (this.solarSystem) {
      this.solarSystem.setRackLayerMask(mask);
    }
  }

  setWireframe(enabled: boolean) {
    this.setTechnicalDrawing(enabled);
  }

  applyTechnicalDrawing() {
    const enabled = this.isTechnicalDrawing;

    // Garante que o Three.js NUNCA use mat.wireframe = true (que desenha as arestas diagonais de triangulação)
    if (MaterialLibrary.materials) {
      Object.values(MaterialLibrary.materials).forEach((mat: any) => {
        if (mat && 'wireframe' in mat) {
          mat.wireframe = false;
        }
      });
    }

    if (this.scene) {
      this.scene.traverse((obj: THREE.Object3D) => {
        if (obj.name === '__module_box_frame') {
          obj.visible = enabled;
          return;
        }

        if ((obj as any).isGridHelper || (obj as any).isAxesHelper) return;

        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          if (mesh.name?.includes('Hitbox') || mesh.name?.includes('hit')) return;

          const applyMat = (mat: any) => {
            if (mat && 'wireframe' in mat) {
              mat.wireframe = false;
            }
            if (mat) {
              mat.polygonOffset = enabled;
              mat.polygonOffsetFactor = 1;
              mat.polygonOffsetUnits = 1;
            }
          };

          if (Array.isArray(mesh.material)) {
            mesh.material.forEach(applyMat);
          } else if (mesh.material) {
            applyMat(mesh.material);
          }

          // Arestas de desenho técnico (EdgesGeometry com threshold = 20° para omitir arestas coplanares diagonais)
          if (enabled) {
            if (!mesh.userData.__technicalEdgesLine && mesh.geometry) {
              try {
                const edgesGeo = new THREE.EdgesGeometry(mesh.geometry, 20);
                const edgesMat = new THREE.LineBasicMaterial({
                  color: 0x0f172a,
                  linewidth: 1,
                  transparent: true,
                  opacity: 0.75
                });
                const line = new THREE.LineSegments(edgesGeo, edgesMat);
                line.name = '__technical_edges';
                mesh.add(line);
                mesh.userData.__technicalEdgesLine = line;
              } catch (_) { }
            } else if (mesh.userData.__technicalEdgesLine) {
              mesh.userData.__technicalEdgesLine.visible = true;
            }
          } else {
            if (mesh.userData.__technicalEdgesLine) {
              mesh.userData.__technicalEdgesLine.visible = false;
            }
          }
        }
      });
    }
  }

  applyWireframe() {
    this.applyTechnicalDrawing();
  }

  private updateOrthoCamera(cam: THREE.OrthographicCamera, w: number, h: number, d: number) {
    const aspect = w / h;
    cam.left = -d * aspect;
    cam.right = d * aspect;
    cam.top = d;
    cam.bottom = -d;
    cam.updateProjectionMatrix();
  }

  panOrthoCamera(cam: THREE.OrthographicCamera, dx: number, dy: number) {
    if (!this.renderer?.domElement) return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    const wHalf = Math.floor(rect.width / 2);
    const hHalf = Math.floor(rect.height / 2);

    const viewW = cam === this.cameraFront ? wHalf : rect.width - wHalf;
    const viewH = cam === this.cameraTop ? rect.height - hHalf : hHalf;

    const worldW = (cam.right - cam.left) / cam.zoom;
    const worldH = (cam.top - cam.bottom) / cam.zoom;

    const factorX = worldW / Math.max(1, viewW);
    const factorY = worldH / Math.max(1, viewH);

    cam.updateMatrixWorld();
    const camRight = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0);
    const camUp = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);

    cam.position.addScaledVector(camRight, -dx * factorX);
    cam.position.addScaledVector(camUp, dy * factorY);

    // Trava estrita dos eixos fixos
    if (cam === this.cameraTop) {
      cam.position.y = 15;
    } else if (cam === this.cameraFront) {
      cam.position.z = 15;
    } else if (cam === this.cameraSide) {
      cam.position.x = -15;
    }
  }

  zoomOrthoCamera(cam: THREE.OrthographicCamera, factor: number, screenX?: number, screenY?: number) {
    const prevZoom = cam.zoom;
    const newZoom = Math.max(0.15, Math.min(25.0, prevZoom * factor));
    if (Math.abs(newZoom - prevZoom) < 1e-4) return;

    if (screenX !== undefined && screenY !== undefined) {
      const { ndc } = this.getPointerCameraAndNdc(screenX, screenY);
      cam.updateMatrixWorld();
      const pointBefore = new THREE.Vector3(ndc.x, ndc.y, 0).unproject(cam);

      cam.zoom = newZoom;
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld();

      const pointAfter = new THREE.Vector3(ndc.x, ndc.y, 0).unproject(cam);
      cam.position.add(pointBefore.sub(pointAfter));
    } else {
      cam.zoom = newZoom;
      cam.updateProjectionMatrix();
    }

    // Trava estrita dos eixos fixos
    if (cam === this.cameraTop) {
      cam.position.y = 15;
    } else if (cam === this.cameraFront) {
      cam.position.z = 15;
    } else if (cam === this.cameraSide) {
      cam.position.x = -15;
    }
  }

  resetOrthoCamera(cameraType: 'top' | 'front' | 'side' | 'all') {
    const target = new THREE.Vector3(0, 1.85, 0);

    if (cameraType === 'top' || cameraType === 'all') {
      this.cameraTop.position.set(0, 15, 0);
      this.cameraTop.up.set(0, 0, 1);
      this.cameraTop.lookAt(target);
      this.cameraTop.zoom = 1.0;
      this.cameraTop.updateProjectionMatrix();
    }

    if (cameraType === 'front' || cameraType === 'all') {
      this.cameraFront.position.set(0, 1.85, 15);
      this.cameraFront.up.set(0, 1, 0);
      this.cameraFront.lookAt(target);
      this.cameraFront.zoom = 1.0;
      this.cameraFront.updateProjectionMatrix();
    }

    if (cameraType === 'side' || cameraType === 'all') {
      this.cameraSide.position.set(-15, 1.85, 0);
      this.cameraSide.up.set(0, 1, 0);
      this.cameraSide.lookAt(target);
      this.cameraSide.zoom = 1.0;
      this.cameraSide.updateProjectionMatrix();
    }
  }

  private renderQuadView(width: number, height: number) {
    this.renderer.setScissorTest(true);

    const wHalf = Math.floor(width / 2);
    const hHalf = Math.floor(height / 2);
    const wRest = width - wHalf;
    const hRest = height - hHalf;

    const showDims = this.solarSystem?.showDimensions ?? true;

    // 1. Top-Left: Visão Perspectiva (3D Isométrica Livre) - Labels visíveis
    if (this.solarSystem?.dimensionsGroup) {
      this.solarSystem.dimensionsGroup.visible = showDims;
    }
    if (this.solarSystem?.technicalTopGroup) this.solarSystem.technicalTopGroup.visible = false;
    if (this.solarSystem?.technicalFrontGroup) this.solarSystem.technicalFrontGroup.visible = false;
    if (this.solarSystem?.technicalSideGroup) this.solarSystem.technicalSideGroup.visible = false;

    this.camera.aspect = wHalf / hRest;
    this.camera.updateProjectionMatrix();
    this.renderer.setViewport(0, hHalf, wHalf, hRest);
    this.renderer.setScissor(0, hHalf, wHalf, hRest);
    this.renderer.render(this.scene, this.camera);

    // 2. Top-Right: Vista Superior (Planta / Top View 3D Ortográfica)
    if (this.solarSystem?.dimensionsGroup) {
      this.solarSystem.dimensionsGroup.visible = showDims;
    }
    if (this.solarSystem?.technicalTopGroup) this.solarSystem.technicalTopGroup.visible = false;
    if (this.solarSystem?.technicalFrontGroup) this.solarSystem.technicalFrontGroup.visible = false;
    if (this.solarSystem?.technicalSideGroup) this.solarSystem.technicalSideGroup.visible = false;

    this.updateOrthoCamera(this.cameraTop, wRest, hRest, 3.2);
    this.renderer.setViewport(wHalf, hHalf, wRest, hRest);
    this.renderer.setScissor(wHalf, hHalf, wRest, hRest);
    this.renderer.render(this.scene, this.cameraTop);

    // 3. Bottom-Left: Vista Frontal (Elevação / Front View 3D Ortográfica)
    if (this.solarSystem?.dimensionsGroup) {
      this.solarSystem.dimensionsGroup.visible = showDims;
    }
    if (this.solarSystem?.technicalTopGroup) this.solarSystem.technicalTopGroup.visible = false;
    if (this.solarSystem?.technicalFrontGroup) this.solarSystem.technicalFrontGroup.visible = false;
    if (this.solarSystem?.technicalSideGroup) this.solarSystem.technicalSideGroup.visible = false;

    this.updateOrthoCamera(this.cameraFront, wHalf, hHalf, 2.0);
    this.renderer.setViewport(0, 0, wHalf, hHalf);
    this.renderer.setScissor(0, 0, wHalf, hHalf);
    this.renderer.render(this.scene, this.cameraFront);

    // 4. Bottom-Right: Vista Lateral Esquerda (Perfil / Side View 3D Ortográfica)
    if (this.solarSystem?.dimensionsGroup) {
      this.solarSystem.dimensionsGroup.visible = showDims;
    }
    if (this.solarSystem?.technicalTopGroup) this.solarSystem.technicalTopGroup.visible = false;
    if (this.solarSystem?.technicalFrontGroup) this.solarSystem.technicalFrontGroup.visible = false;
    if (this.solarSystem?.technicalSideGroup) this.solarSystem.technicalSideGroup.visible = false;

    this.updateOrthoCamera(this.cameraSide, wRest, hHalf, 2.4);
    this.renderer.setViewport(wHalf, 0, wRest, hHalf);
    this.renderer.setScissor(wHalf, 0, wRest, hHalf);
    this.renderer.render(this.scene, this.cameraSide);

    // Restaura a visibilidade original dos labels
    if (this.solarSystem?.technicalTopGroup) this.solarSystem.technicalTopGroup.visible = false;
    if (this.solarSystem?.technicalFrontGroup) this.solarSystem.technicalFrontGroup.visible = false;
    if (this.solarSystem?.technicalSideGroup) this.solarSystem.technicalSideGroup.visible = false;
    if (this.solarSystem?.dimensionsGroup) {
      this.solarSystem.dimensionsGroup.visible = showDims;
    }
  }

  getPointerCameraAndNdc(screenX: number, screenY: number): { camera: THREE.Camera; ndc: THREE.Vector2 } {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;
    const localX = screenX - rect.left;
    const localY = screenY - rect.top;

    if (!this.isQuadView) {
      return {
        camera: this.camera,
        ndc: new THREE.Vector2(
          (localX / width) * 2 - 1,
          -(localY / height) * 2 + 1
        )
      };
    }

    const wHalf = Math.floor(width / 2);
    const hHalf = Math.floor(height / 2);

    // Top-Left (Perspectiva)
    if (localX < wHalf && localY < hHalf) {
      return {
        camera: this.camera,
        ndc: new THREE.Vector2(
          (localX / wHalf) * 2 - 1,
          -(localY / hHalf) * 2 + 1
        )
      };
    }
    // Top-Right (Superior / Planta)
    if (localX >= wHalf && localY < hHalf) {
      return {
        camera: this.cameraTop,
        ndc: new THREE.Vector2(
          ((localX - wHalf) / (width - wHalf)) * 2 - 1,
          -(localY / hHalf) * 2 + 1
        )
      };
    }
    // Bottom-Left (Frontal / Elevação)
    if (localX < wHalf && localY >= hHalf) {
      return {
        camera: this.cameraFront,
        ndc: new THREE.Vector2(
          (localX / wHalf) * 2 - 1,
          -((localY - hHalf) / (height - hHalf)) * 2 + 1
        )
      };
    }
    // Bottom-Right (Lateral Esquerda / Perfil)
    return {
      camera: this.cameraSide,
      ndc: new THREE.Vector2(
        ((localX - wHalf) / (width - wHalf)) * 2 - 1,
        -((localY - hHalf) / (height - hHalf)) * 2 + 1
      )
    };
  }

  cancelCurrentAnimation() {
    if (this.activeExpansionAnim) {
      cancelAnimationFrame(this.activeExpansionAnim);
      this.activeExpansionAnim = null;
    }
    if (this.rewindTimeout) {
      clearTimeout(this.rewindTimeout);
      this.rewindTimeout = null;
    }
  }

  setExpansion(val: number) {
    const clamped = Math.max(0, Math.min(1, val));
    this.solarSystem.updateExpansion(clamped);

    const pct = Math.round(clamped * 100);
    if ((pct === 0 || pct === 100) && this.lastLockPct !== pct) {
      this.audio.playLockClick();
      this.lastLockPct = pct;
    } else if (pct > 0 && pct < 100) {
      this.lastLockPct = -1;
    }

    if (this.onExpansionChange) {
      this.onExpansionChange(clamped);
    }
  }

  animateExpansionTo(target: number, duration: number = 800, onComplete?: () => void) {
    this.cancelCurrentAnimation();
    this.isAutoAnimating = false;

    const startVal = this.solarSystem.expansionProgress;
    const startTime = performance.now();
    const self = this;

    function step(now: number) {
      const elapsed = now - startTime;
      const t = Math.min(elapsed / duration, 1.0);
      const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      const current = startVal + (target - startVal) * ease;
      self.setExpansion(current);
      self.audio.playSlideSound(0.8);

      if (t < 1.0) {
        self.activeExpansionAnim = requestAnimationFrame(step);
      } else {
        self.activeExpansionAnim = null;
        if (onComplete) onComplete();
      }
    }

    this.activeExpansionAnim = requestAnimationFrame(step);
  }

  rewindCycle(onFinished?: () => void) {
    this.cancelCurrentAnimation();
    this.isAutoAnimating = false;

    const current = this.solarSystem.expansionProgress;
    const self = this;

    if (current < 0.9) {
      this.animateExpansionTo(1.0, 700, () => {
        self.rewindTimeout = setTimeout(() => {
          self.animateExpansionTo(0.0, 900, () => {
            if (onFinished) onFinished();
          });
        }, 350);
      });
    } else {
      this.animateExpansionTo(0.0, 900, () => {
        if (onFinished) onFinished();
      });
    }
  }

  toggleAutoAnim(): boolean {
    this.cancelCurrentAnimation();
    this.isAutoAnimating = !this.isAutoAnimating;
    this.autoAnimPause = 0.0;
    this.audio.playLockClick();
    return this.isAutoAnimating;
  }

  currentCameraPreset: CameraPreset = 'iso';

  setCameraPreset(view: CameraPreset) {
    this.currentCameraPreset = view;
    SceneCameraManager.setCameraPreset(this.camera, this.controls, view);
    this.updateTechnicalGroupVisibility();
  }

  setDriverLookDirection(direction: 'rear' | 'front') {
    this.currentCameraPreset = 'driver';
    SceneCameraManager.setDriverLookDirection(this.camera, this.controls, direction);
  }

  updateTechnicalGroupVisibility() {
    if (!this.solarSystem) return;
    const showDims = this.solarSystem.showDimensions ?? true;

    // Nas vistas 3D (perspectiva ou ortográficas solo), mantém os modelos e cotas normais 3D
    // O desenho técnico 2D formal fica exclusivamente na Prancha Técnica 2D (modal ABNT) conforme solicitado pelo usuário
    if (this.solarSystem.technicalTopGroup) {
      this.solarSystem.technicalTopGroup.visible = false;
    }
    if (this.solarSystem.technicalFrontGroup) {
      this.solarSystem.technicalFrontGroup.visible = false;
    }
    if (this.solarSystem.technicalSideGroup) {
      this.solarSystem.technicalSideGroup.visible = false;
    }
    if (this.solarSystem.dimensionsGroup) {
      this.solarSystem.dimensionsGroup.visible = showDims;
    }
  }

  animateCameraTo(targetPos: THREE.Vector3, targetLookAt: THREE.Vector3) {
    SceneCameraManager.animateCameraTo(this.camera, this.controls, targetPos, targetLookAt);
  }

  initBarHoverEvents() {
    let isMouseDown = false;
    let downX = 0;
    let downY = 0;
    let lastDragX = 0;
    let lastDragY = 0;
    let didDrag = false;
    let activeOrthoCam: THREE.OrthographicCamera | null = null;

    const el = this.renderer.domElement;

    // Zoom nos eixos ortogonais e ajuste de perspectiva (FOV) interceptados na fase de captura
    el.addEventListener(
      'wheel',
      (e) => {
        if (this.isQuadView) {
          const { camera } = this.getPointerCameraAndNdc(e.clientX, e.clientY);
          if (camera instanceof THREE.OrthographicCamera) {
            e.stopImmediatePropagation();
            e.preventDefault();
            const zoomFactor = e.deltaY < 0 ? 1.12 : 0.893;
            this.zoomOrthoCamera(camera, zoomFactor, e.clientX, e.clientY);
            return;
          }
        }

        // Na Visão Fixa do Motorista (enableZoom === false), o scroll ajusta o FOV diretamente.
        // Na Visão Livre, Shift+Scroll também ajusta o FOV sem perder o zoom de aproximação.
        const isDriverLocked = !this.controls.enableZoom;
        if (isDriverLocked || e.shiftKey) {
          e.stopImmediatePropagation();
          e.preventDefault();
          const step = Math.sign(e.deltaY) * 2.5;
          const nextFov = Math.max(20, Math.min(105, this.camera.fov + step));
          if (Math.abs(nextFov - this.camera.fov) > 0.01) {
            this.camera.fov = nextFov;
            this.camera.updateProjectionMatrix();
          }
        }
      },
      { passive: false, capture: true }
    );

    el.addEventListener('mousedown', (e) => {
      isMouseDown = true;
      didDrag = false;
      downX = e.clientX;
      downY = e.clientY;
      lastDragX = e.clientX;
      lastDragY = e.clientY;
      this.clearBarHover();

      if (this.isQuadView) {
        const { camera } = this.getPointerCameraAndNdc(e.clientX, e.clientY);
        if (camera instanceof THREE.OrthographicCamera) {
          this.controls.enabled = false;
          activeOrthoCam = camera;
          el.style.cursor = 'grabbing';
        } else {
          this.controls.enabled = true;
          activeOrthoCam = null;
        }
      } else {
        this.controls.enabled = true;
        activeOrthoCam = null;
      }
    });

    el.addEventListener('mouseup', (e: MouseEvent) => {
      const wasDrag = didDrag || Math.hypot(e.clientX - downX, e.clientY - downY) > 4;
      isMouseDown = false;
      didDrag = false;
      activeOrthoCam = null;

      if (this.isQuadView) {
        this.controls.enabled = true;
        const { camera } = this.getPointerCameraAndNdc(e.clientX, e.clientY);
        el.style.cursor = camera instanceof THREE.OrthographicCamera ? 'grab' : 'default';
      } else {
        el.style.cursor = 'default';
      }

      if (!wasDrag && (this.viewMode === 'internal_boxes' || this.viewMode === 'assembled') && this.internalBoxesRuler.isActive) {
        if (e.button === 0) {
          this.internalBoxesRuler.handleClick(e.clientX, e.clientY, e.shiftKey);
          this.audio.playLockClick();
          return;
        }
        if (e.button === 2 && this.internalBoxesRuler.hasPendingStartPoint()) {
          this.internalBoxesRuler.cancelPendingPoint();
          return;
        }
      }
      if (!wasDrag && e.button === 0) {
        this.handleCanvasClick(e.clientX, e.clientY);
      }
    });

    el.addEventListener('dblclick', (e: MouseEvent) => {
      if (e.button === 0) {
        if ((this.viewMode === 'internal_boxes' || this.viewMode === 'assembled') && this.internalBoxesRuler.isActive) {
          return;
        }
        if (this.isQuadView) {
          const { camera } = this.getPointerCameraAndNdc(e.clientX, e.clientY);
          if (camera === this.cameraTop) {
            this.resetOrthoCamera('top');
            return;
          }
          if (camera === this.cameraFront) {
            this.resetOrthoCamera('front');
            return;
          }
          if (camera === this.cameraSide) {
            this.resetOrthoCamera('side');
            return;
          }
        }
        this.handleCanvasDoubleClick(e.clientX, e.clientY);
      }
    });

    el.addEventListener('mousemove', (e) => {
      if (isMouseDown) {
        if (Math.hypot(e.clientX - downX, e.clientY - downY) > 3) {
          didDrag = true;
        }
        this.clearBarHover();

        if (this.isQuadView && activeOrthoCam) {
          const dx = e.clientX - lastDragX;
          const dy = e.clientY - lastDragY;
          lastDragX = e.clientX;
          lastDragY = e.clientY;

          if (dx !== 0 || dy !== 0) {
            this.panOrthoCamera(activeOrthoCam, dx, dy);
          }
          return;
        }
        return;
      }
      if ((this.viewMode === 'internal_boxes' || this.viewMode === 'assembled') && this.internalBoxesRuler.isActive) {
        this.clearBarHover();
        this.internalBoxesRuler.handleMouseMove(e.clientX, e.clientY, e.shiftKey);
        return;
      }

      if (this.isQuadView) {
        const { camera } = this.getPointerCameraAndNdc(e.clientX, e.clientY);
        if (camera instanceof THREE.OrthographicCamera) {
          el.style.cursor = 'grab';
        } else {
          el.style.cursor = 'default';
        }
      }

      // Hover só acontece quando não estiver arrastando (botão solto)
      this.updateBarHover(e.clientX, e.clientY);
    });

    el.addEventListener('mouseleave', () => {
      isMouseDown = false;
      didDrag = false;
      activeOrthoCam = null;
      this.clearBarHover();
      this.internalBoxesRuler.handleMouseLeave();
    });

    // Suporte a Touch para telas touch e trackpads
    let touchCam: THREE.OrthographicCamera | null = null;
    let lastTouchX = 0;
    let lastTouchY = 0;

    el.addEventListener(
      'touchstart',
      (e: TouchEvent) => {
        if (!this.isQuadView || e.touches.length !== 1) return;
        const touch = e.touches[0];
        const { camera } = this.getPointerCameraAndNdc(touch.clientX, touch.clientY);
        if (camera instanceof THREE.OrthographicCamera) {
          touchCam = camera;
          lastTouchX = touch.clientX;
          lastTouchY = touch.clientY;
        }
      },
      { passive: true }
    );

    el.addEventListener(
      'touchmove',
      (e: TouchEvent) => {
        if (!this.isQuadView || !touchCam || e.touches.length !== 1) return;
        const touch = e.touches[0];
        const dx = touch.clientX - lastTouchX;
        const dy = touch.clientY - lastTouchY;
        lastTouchX = touch.clientX;
        lastTouchY = touch.clientY;
        if (dx !== 0 || dy !== 0) {
          this.panOrthoCamera(touchCam, dx, dy);
        }
      },
      { passive: true }
    );

    el.addEventListener(
      'touchend',
      () => {
        touchCam = null;
      },
      { passive: true }
    );
  }

  handleCanvasClick(screenX: number, screenY: number) {
    SceneRaycaster.handleCanvasClick(this, screenX, screenY);
  }

  handleCanvasDoubleClick(screenX: number, screenY: number) {
    SceneRaycaster.handleCanvasDoubleClick(this, screenX, screenY);
  }

  updateBarHover(screenX: number, screenY: number) {
    SceneRaycaster.updateBarHover(this, screenX, screenY);
  }

  highlightObject(target: THREE.Object3D) {
    SceneRaycaster.highlightObject(this, target);
  }

  highlightBar(mesh: THREE.Mesh) {
    this.highlightObject(mesh);
  }

  clearBarHover() {
    SceneRaycaster.clearBarHover(this);
  }

  highlightBoxPanelFace(boxId: string, face: BoxPanelFaceKey | null) {
    this.clearBarHover();
    if (!face) return;
    const mesh = this.internalBoxesBuilder?.findBoxPanelMesh(boxId, face);
    if (mesh) {
      this.highlightObject(mesh);
    }
  }

  // ─── Modo de Visualização: Caixas Internas vs Montado vs Só Barras ──────────

  updateInternalBoxes(
    grid: InternalGridConfig,
    boxes: InternalBoxItem[],
    selectedBoxId: string | null = null,
    previewOpen: boolean | InternalBoxesPreviewOptions = false,
    isolatedBoxId: string | null = null
  ) {
    this.clearBarHover();
    this.internalBoxesBuilder.update(grid, boxes, selectedBoxId, previewOpen, isolatedBoxId);
    if (this.cabinCargoVisualizer) {
      this.cabinCargoVisualizer.setGridOffset(
        grid.offsetX || 0,
        grid.offsetY || 0,
        grid.offsetZ || 0,
        (grid.lengthMm || 1700) / 1000
      );
    }
    if (this.isWireframe) this.applyWireframe();

    // Sincroniza componentes elétricos instalados nos módulos para evitar duplicatas flutuantes
    const assigned = new Set<string>();
    boxes.forEach((b) => {
      if (b.hasBattery) assigned.add('battery');
      b.electronics?.forEach((e) => assigned.add(e.id));
    });
    this.solarSystem.setAssignedElectronics(assigned);

    if (this.viewMode === 'bars_lineup') {
      this.airConditionerSystem.group.visible = false;
      this.underbodyWaterTankSystem.group.visible = false;
      this.buildBarsLineup(this.currentLineupFilter);
    }
  }

  focusOnBox(boxId: string | null) {
    SceneCameraManager.focusOnBox(this.internalBoxesBuilder.boxesGroup, this.camera, this.controls, boxId);
  }

  setViewMode(mode: ViewMode, currentVehicleVisible: boolean = true) {
    this.clearBarHover();
    const prevMode = this.viewMode;
    if (
      prevMode !== mode &&
      (prevMode === 'internal_boxes' || prevMode === 'assembled' || prevMode === 'bars_lineup')
    ) {
      this.savedCameraByMode[prevMode] = {
        pos: this.camera.position.clone(),
        target: this.controls.target.clone(),
      };
    }
    this.viewMode = mode;

    if (mode !== 'internal_boxes' && mode !== 'assembled') {
      this.internalBoxesRuler.setActive(false);
      this.internalBoxesRuler.group.visible = false;
    } else {
      this.internalBoxesRuler.group.visible = true;
    }

    if (mode === 'internal_boxes') {
      this.barsLineupGroup.visible = false;
      this.solarSystem.group.visible = false;
      this.vehicle.setVisible(false);
      this.internalBoxesBuilder.group.visible = true;

      this.syncAirConditionerVisibility();
      this.syncUnderbodyWaterTankVisibility();

      const savedCam = this.savedCameraByMode.internal_boxes;
      if (savedCam) {
        this.camera.position.copy(savedCam.pos);
        this.controls.target.copy(savedCam.target);
        this.controls.update();
      } else {
        // Câmera isométrica focada no assoalho traseiro da Doblò
        this.animateCameraTo(
          new THREE.Vector3(1.6, 2.0, -2.5),
          new THREE.Vector3(0, 0.60, -0.85)
        );
      }
    } else if (mode === 'bars_lineup') {
      this.savedVehicleVisible = currentVehicleVisible;
      this.solarSystem.group.visible = false;
      this.vehicle.setVisible(false);
      this.internalBoxesBuilder.group.visible = false;
      this.airConditionerSystem.group.visible = false;
      if (this.tvMonitorSystem) this.tvMonitorSystem.group.visible = false;
      if (this.cabinFansSystem) this.cabinFansSystem.group.visible = false;
      this.underbodyWaterTankSystem.group.visible = false;
      this.buildBarsLineup(this.currentLineupFilter);
      this.barsLineupGroup.visible = true;

      const savedCam = this.savedCameraByMode.bars_lineup;
      if (savedCam) {
        this.camera.position.copy(savedCam.pos);
        this.controls.target.copy(savedCam.target);
        this.controls.update();
      } else {
        const totalSpanX = this.barsLineupGroup.userData.totalSpanX || 3.5;
        const totalDepthZ = this.barsLineupGroup.userData.totalDepthZ || this.barsLineupGroup.userData.maxLen || 3.0;
        const centerX = this.barsLineupGroup.userData.centerX || 0;
        const centerZ = this.barsLineupGroup.userData.centerZ || (totalDepthZ / 2);
        const camDist = Math.max(4.0, Math.max(totalSpanX * 0.65, totalDepthZ * 0.85));

        this.animateCameraTo(
          new THREE.Vector3(centerX + camDist * 0.15, camDist * 0.80, centerZ + camDist * 0.90),
          new THREE.Vector3(centerX, 0.05, centerZ)
        );
      }
    } else if (mode === 'project_config' || mode === 'consumption' || mode === 'electrical_planar' || mode === 'module_wiring' || mode === 'hydraulic_planar' || mode === 'weights' || mode === 'purchases' || mode === 'technical_drawing' || mode === 'execution_plan') {
      this.airConditionerSystem.group.visible = false;
      if (this.tvMonitorSystem) this.tvMonitorSystem.group.visible = false;
      if (this.cabinFansSystem) this.cabinFansSystem.group.visible = false;
      this.underbodyWaterTankSystem.group.visible = false;
      this.barsLineupGroup.visible = false;
      this.solarSystem.group.visible = false;
      this.vehicle.setVisible(false);
      this.internalBoxesBuilder.group.visible = false;
    } else {
      // assembled
      this.syncAirConditionerVisibility();
      if (this.tvMonitorSystem) this.tvMonitorSystem.group.visible = true;
      if (this.cabinFansSystem) this.cabinFansSystem.group.visible = true;
      this.syncUnderbodyWaterTankVisibility();
      this.barsLineupGroup.visible = false;
      this.solarSystem.group.visible = true;
      this.vehicle.setVisible(currentVehicleVisible);
      this.internalBoxesBuilder.group.visible = true;
      const savedCam = this.savedCameraByMode.assembled;
      if (savedCam) {
        this.camera.position.copy(savedCam.pos);
        this.controls.target.copy(savedCam.target);
        this.controls.update();
      } else {
        this.setCameraPreset('iso');
      }
    }
    this.syncCabinCargoVisibility();
  }

  syncCabinCargoVisibility() {
    if (!this.cabinCargoVisualizer) return;
    this.cabinCargoVisualizer.setAssembledView(this.viewMode === 'assembled');
    // Moto vai no reboque traseiro (vista Montada), não mais dentro do corredor de Módulos
    this.cabinCargoVisualizer.setModeVisible(this.viewMode === 'assembled');
  }

  setCabinCargoItems(items: any[]) {
    if (!this.cabinCargoVisualizer) return;
    this.cabinCargoVisualizer.setItems(items);
    this.syncCabinCargoVisibility();
    if (this.viewMode === 'bars_lineup') {
      this.buildBarsLineup(this.currentLineupFilter);
    }
    if (this.isWireframe) this.applyWireframe();
  }

  focusOnCabinMoto(itemId?: string) {
    if (!this.cabinCargoVisualizer || this.cabinCargoVisualizer.group.children.length === 0) return;
    const targetObj = itemId
      ? this.cabinCargoVisualizer.group.children.find((c) => c.userData?.cabinCargoItemId === itemId) ||
      this.cabinCargoVisualizer.group.children[0]
      : this.cabinCargoVisualizer.group.children[0];
    if (!targetObj) return;
    this.cabinCargoVisualizer.group.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(targetObj);
    const center = new THREE.Vector3();
    box.getCenter(center);
    // Câmera olhando por trás/diagonal para enxergar a moto inteira no corredor sem bater no teto
    const camPos = new THREE.Vector3(center.x + 1.05, Math.max(1.35, center.y + 0.45), center.z - 2.25);
    SceneCameraManager.restoreFreeOrbitControls(this.camera, this.controls);
    this.animateCameraTo(camPos, center);
  }

  syncAirConditionerVisibility() {
    if (!this.airConditionerSystem) return;
    const modeAllows = this.viewMode === 'assembled';
    this.airConditionerSystem.group.visible = modeAllows;
    this.airConditionerSystem.setAcUnitsVisible(this.airConditionerVisible);
    this.airConditionerSystem.setAcStructureVisible(this.airConditionerStructureVisible);
  }

  setCabinFansConfig(cfg: any) {
    if (this.cabinFansSystem) {
      this.cabinFansSystem.setConfig(cfg);
    }
  }

  setTvMonitorConfig(cfg: any) {
    if (this.tvMonitorSystem) {
      this.tvMonitorSystem.setConfig(cfg);
    }
  }

  setAirConditionerConfig(cfg: any) {
    if (!this.airConditionerSystem) return;
    this.airConditionerSystem.setConfig(cfg);
    this.syncAirConditionerVisibility();
    this.syncAirConditionerAudio(cfg);
    if (this.isWireframe) this.applyWireframe();
  }

  private syncAirConditionerAudio(cfg?: any) {
    const activeCfg = cfg || this.airConditionerSystem?.config;
    const shouldPlay =
      Boolean(activeCfg?.isRunning) &&
      activeCfg?.enabled !== false &&
      this.airConditionerVisible;
    if (shouldPlay) {
      const targetTemp = typeof activeCfg?.targetTempC === 'number' ? activeCfg.targetTempC : 20;
      const intensity = Math.max(0.35, Math.min(1, (30 - targetTemp) / 14));
      this.audio.startAirConditionerSound(intensity);
    } else {
      this.audio.stopAirConditionerSound();
    }
  }

  setAirConditionerVisible(visible: boolean) {
    this.airConditionerVisible = visible;
    this.syncAirConditionerVisibility();
    this.syncAirConditionerAudio();
  }

  setAirConditionerStructureVisible(visible: boolean) {
    this.airConditionerStructureVisible = visible;
    this.syncAirConditionerVisibility();
  }

  syncUnderbodyWaterTankVisibility() {
    if (!this.underbodyWaterTankSystem) return;
    const modeAllows = this.viewMode === 'assembled';
    const hasContent = Boolean(this.underbodyWaterTankSystem.config.enabled);
    this.underbodyWaterTankSystem.group.visible =
      modeAllows && this.underbodyWaterTankVisible && hasContent;
  }

  setUnderbodyWaterTankConfig(cfg: any) {
    if (!this.underbodyWaterTankSystem) return;
    this.underbodyWaterTankSystem.setConfig(cfg);
    this.syncUnderbodyWaterTankVisibility();
    if (this.isWireframe) this.applyWireframe();
  }

  setUnderbodyWaterTankVisible(visible: boolean) {
    this.underbodyWaterTankVisible = visible;
    this.syncUnderbodyWaterTankVisibility();
  }

  focusOnUnderbodyWaterTank() {
    if (!this.underbodyWaterTankSystem || !this.underbodyWaterTankSystem.config.enabled) return;
    this.underbodyWaterTankSystem.group.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(this.underbodyWaterTankSystem.group);
    if (box.isEmpty()) return;
    const center = new THREE.Vector3();
    box.getCenter(center);
    // Câmera baixa na diagonal traseira para visualizar claramente o vão do step sob o assoalho
    const camPos = new THREE.Vector3(center.x + 1.15, Math.max(0.28, center.y + 0.06), center.z - 1.55);
    SceneCameraManager.restoreFreeOrbitControls(this.camera, this.controls);
    this.animateCameraTo(camPos, center);
  }

  setVehicleOpacity(opacity: number) {
    this.vehicle.setOpacity(opacity);
  }

  setVehicleVisible(visible: boolean) {
    this.savedVehicleVisible = visible;
    this.vehicle.setVisible(this.viewMode === 'assembled' ? visible : false);
  }

  setLeftSlidingDoorOpen(open: boolean, immediate: boolean = false) {
    if (!immediate) {
      this.audio.playSlideSound(0.75);
    }
    this.vehicle.setLeftSlidingDoorOpen(open, immediate);
  }

  setRightSlidingDoorOpen(open: boolean, immediate: boolean = false) {
    if (!immediate) {
      this.audio.playSlideSound(0.75);
    }
    this.vehicle.setRightSlidingDoorOpen(open, immediate);
  }

  setSlidingDoorsVisible(visible: boolean) {
    this.vehicle.setSlidingDoorsVisible(visible);
  }

  setLeftFrontDoorOpen(open: boolean, immediate: boolean = false) {
    if (!immediate) {
      this.audio.playSlideSound(0.75);
    }
    this.vehicle.setLeftFrontDoorOpen(open, immediate);
  }

  setRightFrontDoorOpen(open: boolean, immediate: boolean = false) {
    if (!immediate) {
      this.audio.playSlideSound(0.75);
    }
    this.vehicle.setRightFrontDoorOpen(open, immediate);
  }

  setPassengerSeatAngle(deg: number, immediate: boolean = false) {
    this.vehicle.setPassengerSeatAngle(deg, immediate);
  }

  setWindowTint(vltPercent: number) {
    this.vehicle.setWindowTint(vltPercent);
    this.airConditionerSystem?.setWindowTint(vltPercent);
  }

  setBarsLineupFilter(filter: PartsGroupFilter) {
    const filterChanged = this.currentLineupFilter !== filter;
    this.currentLineupFilter = filter;
    if (filterChanged) {
      this.barsModuleFilter = null;
      delete this.savedCameraByMode.bars_lineup;
      try {
        localStorage.removeItem('doblo_bars_module_filter');
      } catch { }
    }
    if (this.viewMode === 'bars_lineup') {
      this.buildBarsLineup(filter);
      const totalSpanX = this.barsLineupGroup.userData.totalSpanX || 3.5;
      const totalDepthZ = this.barsLineupGroup.userData.totalDepthZ || this.barsLineupGroup.userData.maxLen || 3.0;
      const centerX = this.barsLineupGroup.userData.centerX || 0;
      const centerZ = this.barsLineupGroup.userData.centerZ || (totalDepthZ / 2);
      const camDist = Math.max(4.0, Math.max(totalSpanX * 0.65, totalDepthZ * 0.85));

      this.animateCameraTo(
        new THREE.Vector3(centerX + camDist * 0.15, camDist * 0.80, centerZ + camDist * 0.90),
        new THREE.Vector3(centerX, 0.05, centerZ)
      );
    }
  }

  setBarsModuleFilter(moduleKey: string | null) {
    this.barsModuleFilter = moduleKey;
    delete this.savedCameraByMode.bars_lineup;
    if (this.viewMode === 'bars_lineup') {
      this.buildBarsLineup(this.currentLineupFilter);
      const totalSpanX = this.barsLineupGroup.userData.totalSpanX || 3.5;
      const totalDepthZ = this.barsLineupGroup.userData.totalDepthZ || this.barsLineupGroup.userData.maxLen || 3.0;
      const centerX = this.barsLineupGroup.userData.centerX || 0;
      const centerZ = this.barsLineupGroup.userData.centerZ || (totalDepthZ / 2);
      const camDist = Math.max(3.4, Math.max(totalSpanX * 0.65, totalDepthZ * 0.85));

      this.animateCameraTo(
        new THREE.Vector3(centerX + camDist * 0.15, camDist * 0.80, centerZ + camDist * 0.90),
        new THREE.Vector3(centerX, 0.05, centerZ)
      );
    }
  }

  createGroupHeaderSprite(title: string, subtitle: string, colorHex: string): THREE.Sprite {
    return BarsLineupBuilder.createGroupHeaderSprite(title, subtitle, colorHex);
  }

  createBarLengthSprite(rank: number, lengthM: number, widthM: number, areaM2: number, type: 'metal' | 'wood' | 'upholstery' | 'pvc' | 'awning' | 'cork' | 'air_conditioner' | 'trailer', customLabel?: string, isFabric?: boolean): THREE.Sprite {
    return BarsLineupBuilder.createBarLengthSprite(rank, lengthM, widthM, areaM2, type, customLabel, isFabric);
  }

  setDimensionsVisible(visible: boolean): void {
    this.showDimensions = visible;
    if (this.solarSystem) {
      this.solarSystem.setDimensionsVisible(visible);
    }
    this.updateBarsLineupLabelsVisibility(visible);
  }

  setRailsVisible(visible: boolean): void {
    if (this.solarSystem?.setRailsVisible) {
      this.solarSystem.setRailsVisible(visible);
    }
  }

  updateBarsLineupLabelsVisibility(visible?: boolean): void {
    const isVisible = visible !== undefined ? visible : (this.showDimensions ?? this.solarSystem?.showDimensions ?? true);
    if (this.barsLineupGroup) {
      this.barsLineupGroup.traverse((child: any) => {
        if (child.isSprite || child.userData?.isLineupLabel || child.name?.includes('Sprite')) {
          child.visible = isVisible;
        }
      });
    }
  }

  setWoodLineupGroupMode(mode: 'module' | 'category') {
    this.woodLineupGroupMode = mode;
    this.barsModuleFilter = null;
    if (this.viewMode === 'bars_lineup') {
      this.buildBarsLineup(this.currentLineupFilter);
      const totalSpanX = this.barsLineupGroup.userData.totalSpanX || 3.5;
      const totalDepthZ = this.barsLineupGroup.userData.totalDepthZ || this.barsLineupGroup.userData.maxLen || 3.0;
      const centerX = this.barsLineupGroup.userData.centerX || 0;
      const centerZ = this.barsLineupGroup.userData.centerZ || (totalDepthZ / 2);
      const camDist = Math.max(4.0, Math.max(totalSpanX * 0.65, totalDepthZ * 0.85));

      this.animateCameraTo(
        new THREE.Vector3(centerX + camDist * 0.15, camDist * 0.80, centerZ + camDist * 0.90),
        new THREE.Vector3(centerX, 0.05, centerZ)
      );
    }
  }

  buildBarsLineup(filter: PartsGroupFilter = this.currentLineupFilter): number {
    const result = BarsLineupBuilder.build(this.barsLineupGroup, this.solarSystem, this.internalBoxesBuilder, filter, this);
    if (this.isWireframe) this.applyWireframe();
    if (typeof this.updateBarsLineupLabelsVisibility === 'function') {
      this.updateBarsLineupLabelsVisibility();
    }
    return result;
  }

  // ─── Verificação Estrutural de Colisões ────────────────────────────────────

  checkStructuralCollisions(): CollisionSummary {
    return CollisionChecker.checkAll(this.scene);
  }

  checkModuleCollisions(boxes: InternalBoxItem[]): ModuleCollisionSummary {
    return ModuleCollisionChecker.check(this.internalBoxesBuilder.boxesGroup, boxes);
  }

  hoverCollisionObjects(targets: THREE.Object3D[] | null): void {
    if (!targets || targets.length === 0) {
      ModuleCollisionChecker.clearHoverFocus();
      return;
    }
    ModuleCollisionChecker.setHoverFocus(targets, this.scene);
  }

  setModuleWallsGhost(value: boolean): void {
    this.internalBoxesBuilder.setGhostWalls(value);
  }

  clearModuleCollisions(): void {
    ModuleCollisionChecker.clearHighlights();
  }

  clearStructuralCollisions(): void {
    CollisionChecker.clearAll();
  }

  hasStructuralCollisions(): boolean {
    return CollisionChecker.hasCollisions();
  }

  // ─── Verificação de Peças Flutuantes (Sustentação da Base) ──────────────────

  checkFloatingProfiles(): FloatingSummary {
    return FloatingChecker.checkAll(this.scene);
  }

  clearFloatingHighlights(): void {
    FloatingChecker.clearAll();
  }

  hasFloatingProfiles(): boolean {
    return FloatingChecker.hasFloating();
  }

  takeScreenshot() {
    this.renderer.render(this.scene, this.camera);
    const dataURL = this.renderer.domElement.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataURL;
    a.download = `doblohome-3d-${Date.now()}.png`;
    a.click();
  }

  animate() {
    if (this.isDisposed) return;
    requestAnimationFrame(this.animate);

    const delta = this.clock.getDelta();
    this.controls.update();
    if (this.airConditionerSystem) {
      this.airConditionerSystem.updateAnimation(delta);
    }
    if (this.cabinFansSystem) {
      this.cabinFansSystem.updateAnimation(delta);
    }
    if (this.vehicle) {
      this.vehicle.updateAnimation(delta);
      this.humanFigure?.setSeatedPassengerAngleDeg(this.vehicle.getPassengerSeatAngleDeg());
    }

    if (this.isAutoAnimating) {
      if (this.autoAnimPause > 0) {
        this.autoAnimPause -= delta;
      } else {
        let current = this.solarSystem.expansionProgress;
        current += this.autoAnimDirection * this.autoAnimSpeed * delta;

        if (current >= 1.0) {
          current = 1.0;
          this.autoAnimDirection = -1;
          this.autoAnimPause = 1.2;
        } else if (current <= 0.0) {
          current = 0.0;
          this.autoAnimDirection = 1;
          this.autoAnimPause = 0.9;
        }

        this.setExpansion(current);
        this.audio.playSlideSound(0.5);
      }
    }

    if (!this.isQuadView) {
      this.renderer.setScissorTest(false);
      this.renderer.setViewport(0, 0, this.container.clientWidth, this.container.clientHeight);
      this.renderer.render(this.scene, this.camera);
    } else {
      this.renderQuadView(this.container.clientWidth, this.container.clientHeight);
    }
  }

  // ─── Modo Solo / Transparência de Barras do Rack ─────────────────────────────

  clearSoloBar(notify: boolean = true): void {
    if (this.soloOriginalMaterials.size > 0) {
      this.soloOriginalMaterials.forEach((origMat, mesh) => {
        if (mesh && origMat) {
          mesh.material = origMat;
        }
      });
      this.soloOriginalMaterials.clear();
    }
    this.soloedBar = null;
    if (notify && this.onSoloBarChange) {
      this.onSoloBarChange(null);
    }
  }

  toggleSoloBar(bar: THREE.Object3D): void {
    if (this.soloedBar === bar) {
      this.clearSoloBar();
    } else {
      this.setSoloBar(bar);
    }
  }

  setSoloBar(targetBar: THREE.Object3D | null): void {
    if (!targetBar) {
      this.clearSoloBar();
      return;
    }

    if (this.soloOriginalMaterials.size > 0) {
      this.soloOriginalMaterials.forEach((origMat, mesh) => {
        if (mesh && origMat) {
          mesh.material = origMat;
        }
      });
      this.soloOriginalMaterials.clear();
    }

    this.soloedBar = targetBar;

    const soloMeshes = new Set<THREE.Object3D>();
    targetBar.traverse((child) => {
      if ((child as any).isMesh) {
        soloMeshes.add(child);
      }
    });

    const rootGroups: THREE.Object3D[] = [];
    if (this.viewMode === 'bars_lineup') {
      rootGroups.push(this.barsLineupGroup);
    } else {
      if (this.solarSystem?.group) rootGroups.push(this.solarSystem.group);
      if (this.vehicle?.group) rootGroups.push(this.vehicle.group);
    }

    rootGroups.forEach((group) => {
      group.traverse((child: any) => {
        if (child.isMesh && child.material) {
          if (
            child.name === '__box_hitbox' ||
            child.name === '__hitbox' ||
            child.name === '__pvc_hitbox' ||
            child.userData?.isInternalBoxHitbox
          ) {
            return;
          }

          if (soloMeshes.has(child)) {
            if (!this.soloOriginalMaterials.has(child)) {
              this.soloOriginalMaterials.set(child, child.material);
            }
            const cloneActive = (m: any) => {
              const clone = m.clone();
              if (clone.emissive) {
                clone.emissive.setHex(0x38bdf8);
                clone.emissiveIntensity = 0.45;
              }
              return clone;
            };
            child.material = Array.isArray(child.material)
              ? child.material.map(cloneActive)
              : cloneActive(child.material);
          } else {
            if (!this.soloOriginalMaterials.has(child)) {
              this.soloOriginalMaterials.set(child, child.material);
            }
            const cloneGhost = (m: any) => {
              const clone = m.clone();
              clone.transparent = true;
              clone.opacity = Math.min(typeof clone.opacity === 'number' ? clone.opacity : 1, 0.20);
              clone.depthWrite = false;
              return clone;
            };
            child.material = Array.isArray(child.material)
              ? child.material.map(cloneGhost)
              : cloneGhost(child.material);
          }
        }
      });
    });

    const payload = buildTargetHoverPayload(targetBar);
    if (this.onSoloBarChange) {
      this.onSoloBarChange(payload);
    }
  }

  dispose() {
    this.clearSoloBar(false);
    this.isDisposed = true;
    window.removeEventListener('resize', this.onWindowResize);
    this.resizeObserver?.disconnect();
    this.themeObserver?.disconnect();
    this.resizeObserver = null;
    this.cancelCurrentAnimation();
    this.internalBoxesRuler.dispose();
    if (this.renderer && this.renderer.domElement && this.renderer.domElement.parentElement) {
      this.renderer.domElement.parentElement.removeChild(this.renderer.domElement);
    }
  }
}


