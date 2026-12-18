import * as THREE from 'three';
import { AirConditionerConfig, DEFAULT_AIR_CONDITIONER_CONFIG } from '../types';
import { extractAirConditionerCutStats } from '../utils/airConditionerCuttingUtils';
import { applyWindowTintToMaterial, DEFAULT_WINDOW_TINT_VLT } from './WindowTint';

/**
 * Subsistema 3D do Ar Condicionado Split 12V 12.000 BTU (Aspligo / Estacionamento CC)
 * Fixado diretamente na porta direita traseira (lado passageiro, -X) da Fiat Doblò:
 * - Unidade Externa (Condensadora 490 × 600 × 210 mm): face externa (-Z) da porta direita traseira
 * - Unidade Interna (Evaporadora 495 × 355 × 165 mm): face interna (+Z) da mesma porta,
 *   com 5 difusores circulares 360°, painel LED digital, mangueiras frigoríficas e dreno.
 *
 * Convenção de coordenadas da cena 3D (Fiat Doblò):
 * - Dianteira (capô): +Z | Traseira (portas): -Z (face externa porta ≈ -2.075m, face interna ≈ -2.015m)
 * - Lado Esquerdo (motorista): +X | Lado Direito (passageiro): -X
 * - Porta direita traseira (folha menor 40%): X ∈ [-0.70m, -0.12m], centro X ≈ -0.41m
 */
export class AirConditionerSystem {
  group: THREE.Group;
  config: AirConditionerConfig;
  onDoorClosed?: (side: 'right' | 'left') => void;

  private contentGroup: THREE.Group;
  private doorPivotGroup: THREE.Group | null = null;
  private doorFrameGroup: THREE.Group | null = null;
  private leftDoorPivotGroup: THREE.Group | null = null;
  private currentDoorAngleDeg: number = 0;
  private targetDoorAngleDeg: number = 0;
  private currentLeftDoorAngleDeg: number = 0;
  private targetLeftDoorAngleDeg: number = 0;
  private fanBladesGroup: THREE.Group | null = null;
  private airFlowMeshes: THREE.Mesh[] = [];
  private acUnitGroups: THREE.Group[] = [];
  private acStructureGroup: THREE.Group | null = null;
  private acUnitsVisible: boolean = true;
  private acStructureVisible: boolean = true;
  private flowClock: number = 0;
  private ledCanvasTexture: THREE.CanvasTexture | null = null;
  private windowTintVlt: number = DEFAULT_WINDOW_TINT_VLT;
  private doorGlassMat: THREE.MeshStandardMaterial | null = null;

  // Referência geométrica das portas traseiras 60/40 da Fiat Doblò (doblo.obj)
  static readonly DOOR_HINGE_X = -0.735;      // Dobradiça porta direita (40%, passageiro)
  static readonly LEFT_DOOR_HINGE_X = 0.735;  // Dobradiça porta esquerda (60%, motorista)
  static readonly DOOR_HINGE_Z = -2.075;
  static readonly DOOR_CENTER_X = -0.41;
  static readonly SPARE_TIRE_CENTER_X = 0.24;
  static readonly SPARE_TIRE_CENTER_Y = 0.84;
  static readonly DOOR_OUTER_Z = -2.075;
  static readonly DOOR_INNER_Z = -2.015;
  static readonly EXT_BASE_Y = 1.36;
  static readonly INT_BASE_Y = 1.42;

  constructor(config?: Partial<AirConditionerConfig>) {
    this.group = new THREE.Group();
    this.group.name = 'AirConditionerSystem';
    this.config = { ...DEFAULT_AIR_CONDITIONER_CONFIG, ...(config || {}) };
    this.currentDoorAngleDeg = this.clampDoorAngle(this.config.doorOpenAngleDeg);
    this.targetDoorAngleDeg = this.currentDoorAngleDeg;
    this.currentLeftDoorAngleDeg = this.clampDoorAngle(this.config.leftDoorOpenAngleDeg);
    this.targetLeftDoorAngleDeg = this.currentLeftDoorAngleDeg;

    this.contentGroup = new THREE.Group();
    this.contentGroup.name = 'AirConditionerMeshes';
    this.group.add(this.contentGroup);

    this.build();
  }

  /**
   * Aplica a película (VLT %) no vidro da porta traseira esquerda
   */
  setWindowTint(vltPercent: number) {
    this.windowTintVlt = vltPercent;
    if (this.doorGlassMat) applyWindowTintToMaterial(this.doorGlassMat, vltPercent);
  }

  private clampDoorAngle(deg?: number): number {
    return Math.max(0, Math.min(90, Number(deg) || 0));
  }

  /**
   * Cria geometria extrudada de folha de porta traseira com arredondamento superior/inferior
   * acompanhando exatamente o vão traseiro da Fiat Doblò (Y = 0.42m até Y = 1.805m) e janela vazada.
   */
  private createRoundedDoorGeometries(params: {
    side: 'right' | 'left';
    xOuter: number;
    xSeam: number;
    doorD: number;
  }): { bodyGeo: THREE.ExtrudeGeometry; glassGeo: THREE.ShapeGeometry; windowShape: THREE.Shape } {
    const { side, xOuter, xSeam, doorD } = params;
    const yBot = 0.42;
    const yTopCenter = 1.805;
    const dir = side === 'right' ? 1 : -1; // +1 da borda externa (+X) para o centro; -1 na porta esquerda

    // Contorno externo da porta (CCW no plano XY)
    const shape = new THREE.Shape();
    if (side === 'right') {
      shape.moveTo(xOuter + 0.035, yBot);
      shape.lineTo(xSeam, yBot);
      shape.lineTo(xSeam, yTopCenter);
      shape.quadraticCurveTo(xOuter + 0.16, yTopCenter, xOuter + 0.075, 1.772);
      shape.quadraticCurveTo(xOuter + 0.010, 1.750, xOuter, 1.635);
      shape.lineTo(xOuter, yBot + 0.042);
      shape.quadraticCurveTo(xOuter, yBot, xOuter + 0.035, yBot);
    } else {
      shape.moveTo(xSeam, yBot);
      shape.lineTo(xOuter - 0.035, yBot);
      shape.quadraticCurveTo(xOuter, yBot, xOuter, yBot + 0.042);
      shape.lineTo(xOuter, 1.635);
      shape.quadraticCurveTo(xOuter - 0.010, 1.750, xOuter - 0.075, 1.772);
      shape.quadraticCurveTo(xOuter - 0.16, yTopCenter, xSeam, yTopCenter);
      shape.lineTo(xSeam, yBot);
    }

    // Recorte da janela traseira com cantos arredondados
    const wMinX = side === 'right' ? xOuter + 0.058 : xSeam + 0.048;
    const wMaxX = side === 'right' ? xSeam - 0.048 : xOuter - 0.058;
    const wMinY = 1.13;
    const wMaxY = 1.685;
    const r = 0.042;
    const rTopOuter = 0.072;

    const createWindowPath = (inset: number): THREE.Path => {
      const x0 = wMinX + inset;
      const x1 = wMaxX - inset;
      const y0 = wMinY + inset;
      const y1 = wMaxY - inset;
      const rBL = side === 'right' ? r : r;
      const rBR = side === 'right' ? r : r;
      const rTL = side === 'right' ? rTopOuter : r;
      const rTR = side === 'right' ? r : rTopOuter;
      const p = new THREE.Path();
      p.moveTo(x0 + rBL, y0);
      p.lineTo(x1 - rBR, y0);
      p.quadraticCurveTo(x1, y0, x1, y0 + rBR);
      p.lineTo(x1, y1 - rTR);
      p.quadraticCurveTo(x1, y1, x1 - rTR, y1);
      p.lineTo(x0 + rTL, y1);
      p.quadraticCurveTo(x0, y1, x0, y1 - rTL);
      p.lineTo(x0, y0 + rBL);
      p.quadraticCurveTo(x0, y0, x0 + rBL, y0);
      return p;
    };

    // Furo no shape da chapa da porta (mantém referência dir para futura assimetria se necessário)
    void dir;
    shape.holes.push(createWindowPath(0));

    const bodyGeo = new THREE.ExtrudeGeometry(shape, {
      depth: Math.max(0.02, doorD - 0.012),
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.006,
      bevelSegments: 3,
      curveSegments: 16
    });
    bodyGeo.translate(0, 0, 0.006);

    const glassShape = new THREE.Shape(createWindowPath(-0.006).getPoints(16));
    const glassGeo = new THREE.ShapeGeometry(glassShape);

    return { bodyGeo, glassGeo, windowShape: glassShape };
  }

  setConfig(newConfig: Partial<AirConditionerConfig>) {
    const prev = this.config;
    const next = { ...this.config, ...newConfig };
    this.config = next;
    const nextRightAngle = this.clampDoorAngle(next.doorOpenAngleDeg);
    const nextLeftAngle = this.clampDoorAngle(next.leftDoorOpenAngleDeg);
    this.targetDoorAngleDeg = nextRightAngle;
    this.targetLeftDoorAngleDeg = nextLeftAngle;

    // Se somente o ângulo das portas mudou e os pivôs já existem, apenas anima suavemente
    const onlyDoorAnglesChanged =
      (this.doorPivotGroup !== null || this.leftDoorPivotGroup !== null) &&
      prev.enabled === next.enabled &&
      (prev.leftDoorEnabled !== false) === (next.leftDoorEnabled !== false) &&
      (prev.spareTireEnabled !== false) === (next.spareTireEnabled !== false) &&
      Boolean(prev.spareTireHasCover) === Boolean(next.spareTireHasCover) &&
      prev.isRunning === next.isRunning &&
      prev.targetTempC === next.targetTempC &&
      prev.offsetXMm === next.offsetXMm &&
      prev.offsetYMm === next.offsetYMm &&
      (prev.frameProfileSizeMm ?? 10) === (next.frameProfileSizeMm ?? 10) &&
      (prev.frameBoxDepthMm ?? 80) === (next.frameBoxDepthMm ?? 80) &&
      Boolean(prev.frameBoxSidePanels) === Boolean(next.frameBoxSidePanels) &&
      prev.externalWidthMm === next.externalWidthMm &&
      prev.externalHeightMm === next.externalHeightMm &&
      prev.externalDepthMm === next.externalDepthMm &&
      prev.internalWidthMm === next.internalWidthMm &&
      prev.internalHeightMm === next.internalHeightMm &&
      prev.internalDepthMm === next.internalDepthMm;

    if (onlyDoorAnglesChanged) {
      return;
    }

    this.currentDoorAngleDeg = nextRightAngle;
    this.currentLeftDoorAngleDeg = nextLeftAngle;
    this.build();
  }

  private clearMeshes() {
    this.doorPivotGroup = null;
    this.doorFrameGroup = null;
    this.leftDoorPivotGroup = null;
    this.fanBladesGroup = null;
    this.airFlowMeshes = [];
    this.acUnitGroups = [];
    this.acStructureGroup = null;
    if (this.ledCanvasTexture) {
      this.ledCanvasTexture.dispose();
      this.ledCanvasTexture = null;
    }

    while (this.contentGroup.children.length > 0) {
      const child = this.contentGroup.children[0];
      this.contentGroup.remove(child);
      child.traverse((obj: any) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m: any) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
    }
  }

  private createLedDisplayTexture(tempC: number, isRunning: boolean): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 384;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      // Fundo preto brilhante do display
      ctx.fillStyle = '#070b14';
      ctx.fillRect(0, 0, 256, 384);

      // Moldura interna sutil
      ctx.strokeStyle = isRunning ? '#0ea5e9' : '#334155';
      ctx.lineWidth = 6;
      ctx.strokeRect(10, 10, 236, 364);

      // Faixa superior do mostrador digital
      ctx.fillStyle = '#0c1526';
      ctx.fillRect(22, 26, 212, 130);

      // Temperatura em LED ciano
      ctx.fillStyle = isRunning ? '#38bdf8' : '#475569';
      ctx.font = 'bold 72px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(isRunning ? `${Math.round(tempC)}°` : 'OFF', 128, 86);

      // Status modo refrigeração
      ctx.fillStyle = isRunning ? '#7dd3fc' : '#64748b';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText(isRunning ? '❄ COOL · 12V DC' : 'STANDBY 12V', 128, 138);

      // Barra inferior azul luminosa com 3 botões touch (TEMP / ON-OFF / SPEED)
      const grad = ctx.createLinearGradient(0, 180, 0, 355);
      grad.addColorStop(0, isRunning ? '#0369a1' : '#1e293b');
      grad.addColorStop(1, isRunning ? '#0c4a6e' : '#0f172a');
      ctx.fillStyle = grad;
      ctx.fillRect(22, 176, 212, 180);

      const labels = ['TEMP', 'POWER', 'SPEED'];
      const symbols = ['⌄', '⏻', '⌃'];
      labels.forEach((lbl, idx) => {
        const cx = 58 + idx * 70;
        const cy = 248;
        ctx.beginPath();
        ctx.arc(cx, cy, 24, 0, Math.PI * 2);
        ctx.fillStyle = isRunning ? 'rgba(56, 189, 248, 0.28)' : 'rgba(148, 163, 184, 0.14)';
        ctx.fill();
        ctx.strokeStyle = isRunning ? '#bae6fd' : '#64748b';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 22px sans-serif';
        ctx.fillText(symbols[idx], cx, cy + 1);

        ctx.fillStyle = '#e0f2fe';
        ctx.font = 'bold 12px sans-serif';
        ctx.fillText(lbl, cx, cy + 40);
      });

      // Flocos decorativos na base
      ctx.fillStyle = isRunning ? '#38bdf8' : '#475569';
      ctx.font = '20px sans-serif';
      ctx.fillText('❄   ❄   ❄', 128, 334);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    this.ledCanvasTexture = tex;
    return tex;
  }

  build() {
    this.clearMeshes();

    const cfg = this.config;
    const isAcEnabled = Boolean(cfg.enabled);
    const isLeftDoorEnabled = cfg.leftDoorEnabled !== false;

    this.group.visible = true;

    const extW = Math.max(0.25, (cfg.externalWidthMm || 490) / 1000);
    const extH = Math.max(0.30, (cfg.externalHeightMm || 600) / 1000);
    const extD = Math.max(0.10, (cfg.externalDepthMm || 210) / 1000);

    const intW = Math.max(0.25, (cfg.internalWidthMm || 495) / 1000);
    const intH = Math.max(0.20, (cfg.internalHeightMm || 355) / 1000);
    const intD = Math.max(0.08, (cfg.internalDepthMm || 165) / 1000);

    const offsetX = (cfg.offsetXMm || 0) / 1000;
    const offsetY = (cfg.offsetYMm || 0) / 1000;

    const hingeX = AirConditionerSystem.DOOR_HINGE_X;
    const hingeZ = AirConditionerSystem.DOOR_HINGE_Z;

    // Materiais compartilhados
    const whiteAbsMat = new THREE.MeshStandardMaterial({
      color: 0xf4f6f9,
      roughness: 0.28,
      metalness: 0.08
    });
    const carPaintMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      metalness: 0.45,
      roughness: 0.25
    });
    const doorGlassMat = new THREE.MeshStandardMaterial({
      color: 0x9cc3d9,
      transparent: true,
      opacity: 0.25,
      depthWrite: false,
      roughness: 0.08,
      metalness: 0.0
    });
    applyWindowTintToMaterial(doorGlassMat, this.windowTintVlt);
    this.doorGlassMat = doorGlassMat;
    const offWhiteMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.38,
      metalness: 0.1
    });
    const darkPlasticMat = new THREE.MeshStandardMaterial({
      color: 0x18181b,
      roughness: 0.55,
      metalness: 0.18
    });
    const grilleMetalMat = new THREE.MeshStandardMaterial({
      color: 0x27272a,
      roughness: 0.35,
      metalness: 0.65
    });
    const steelBracketMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.35,
      metalness: 0.82
    });
    const aluFittingMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.22,
      metalness: 0.9
    });
    const hoseMat = new THREE.MeshStandardMaterial({
      color: 0x111827,
      roughness: 0.72,
      metalness: 0.08
    });
    const drainHoseMat = new THREE.MeshStandardMaterial({
      color: 0xdbeafe,
      roughness: 0.3,
      metalness: 0.05,
      transparent: true,
      opacity: 0.72
    });

    // ═══════════════════════════════════════════════════════════════════════
    // PORTA ESQUERDA TRASEIRA (60% — LADO MOTORISTA +X) + ESTEPE EXTERNO
    // ═══════════════════════════════════════════════════════════════════════
    if (isLeftDoorEnabled) {
      this.buildLeftRearDoorAndSpareTire({
        hingeZ,
        carPaintMat,
        doorGlassMat,
        darkPlasticMat,
        steelBracketMat,
        aluFittingMat,
        grilleMetalMat
      });
    }

    // Grupo pivô na dobradiça direita traseira da Fiat Doblò (-0.735, 0, -2.075)
    // A folha da porta direita traseira (40%) sempre existe no veículo; quando o AC está desligado usa vidro original.
    const doorPivot = new THREE.Group();
    doorPivot.name = 'AC_RightRearDoorPivot';
    doorPivot.position.set(hingeX, 0, hingeZ);
    doorPivot.rotation.y = THREE.MathUtils.degToRad(this.currentDoorAngleDeg);
    this.doorPivotGroup = doorPivot;
    this.contentGroup.add(doorPivot);

    // Coordenadas locais relativas ao eixo da dobradiça da porta direita traseira
    const centerX = (AirConditionerSystem.DOOR_CENTER_X - offsetX) - hingeX;
    const extCenterY = AirConditionerSystem.EXT_BASE_Y + offsetY;
    const intCenterY = AirConditionerSystem.INT_BASE_Y + offsetY;
    const outerDoorZ = AirConditionerSystem.DOOR_OUTER_Z - hingeZ;
    const innerDoorZ = AirConditionerSystem.DOOR_INNER_Z - hingeZ;

    // Folha da porta direita traseira (40%) em chapa arredondada (Y = 0.42m .. 1.805m) + vidro fumê ou ACM + dobradiças
    const doorFrameGroup = new THREE.Group();
    doorFrameGroup.name = 'AC_RightRearDoorFrame';
    const doorD = 0.048;
    const xOuterR = 0.025;
    const xSeamR = 0.610;

    const { bodyGeo: rightBodyGeo, glassGeo: rightGlassGeo, windowShape: rightWindowShape } = this.createRoundedDoorGeometries({
      side: 'right',
      xOuter: xOuterR,
      xSeam: xSeamR,
      doorD
    });

    const rightDoorMesh = new THREE.Mesh(rightBodyGeo, carPaintMat);
    rightDoorMesh.castShadow = true;
    rightDoorMesh.receiveShadow = true;
    rightDoorMesh.userData = { ignoreHover: true };
    doorFrameGroup.add(rightDoorMesh);

    const acCutStats = extractAirConditionerCutStats(cfg);
    if (isAcEnabled) {
      rightGlassGeo.dispose();

      // Chapa de ACM 6mm substituindo o vidro original da porta direita traseira
      const acmMat = new THREE.MeshStandardMaterial({
        color: 0x1e242d, // ACM Preto Fosco / Grafite Automotivo
        metalness: 0.55,
        roughness: 0.34
      });
      const acmGeo = new THREE.ExtrudeGeometry(rightWindowShape, {
        depth: 0.006, // Chapa ACM 6mm
        bevelEnabled: false,
        curveSegments: 16
      });
      const rightAcmPanel = new THREE.Mesh(acmGeo, acmMat);
      rightAcmPanel.name = 'AC_AcmPanel';
      rightAcmPanel.position.z = doorD / 2 - 0.003;
      rightAcmPanel.castShadow = true;
      rightAcmPanel.receiveShadow = true;
      rightAcmPanel.userData = {
        isAppliance: true,
        isAcmPanel: true,
        applianceRoot: rightAcmPanel,
        name: 'Chapa de ACM 6mm (Substituição do Vidro — Porta Direita)',
        category: '🛡️ Fechamento ACM • Porta Direita Traseira',
        barProfile: '490 × 560 × 6 mm (ACM Alumínio Composto + Vedação PU)',
        material: 'Chapa ACM 6mm (Núcleo Polietileno + Dupla Face Alumínio)',
        capacity: `${(acCutStats.acmItems[0]?.weightKg ?? 2.0).toFixed(2)} kg · Vedação térmica/estanque entre Evaporadora e Frame Externo`,
        purpose: 'Substitui o vidro traseiro direito original, permitindo passagem vedada das mangueiras e apoio conjunto com o frame de alumínio.'
      };
      doorFrameGroup.add(rightAcmPanel);

      // Rebites / parafusos inox perimetrais fixando a chapa de ACM no quadro da janela
      const acmRivetCoords = [
        [xOuterR + 0.075, 1.155],
        [(xOuterR + xSeamR) / 2, 1.155],
        [xSeamR - 0.068, 1.155],
        [xOuterR + 0.075, 1.660],
        [(xOuterR + xSeamR) / 2, 1.660],
        [xSeamR - 0.068, 1.660],
        [xOuterR + 0.075, 1.405],
        [xSeamR - 0.068, 1.405]
      ];
      acmRivetCoords.forEach(([rx, ry]) => {
        const rivet = new THREE.Mesh(
          new THREE.CylinderGeometry(0.004, 0.004, 0.008, 10),
          aluFittingMat
        );
        rivet.rotation.x = Math.PI / 2;
        rivet.position.set(rx, ry, doorD / 2 - 0.004);
        rivet.userData = { ignoreHover: true };
        doorFrameGroup.add(rivet);
      });
    } else {
      const rightGlass = new THREE.Mesh(rightGlassGeo, doorGlassMat);
      rightGlass.position.z = doorD / 2;
      rightGlass.material.side = THREE.DoubleSide;
      rightGlass.userData = { ignoreHover: true };
      doorFrameGroup.add(rightGlass);
    }

    // Borracha de vedação central na emenda entre as duas portas
    const seamSealR = new THREE.Mesh(
      new THREE.BoxGeometry(0.012, 1.385, doorD + 0.004),
      darkPlasticMat
    );
    seamSealR.position.set(xSeamR + 0.004, 0.42 + 1.385 / 2, doorD / 2);
    seamSealR.userData = { ignoreHover: true };
    doorFrameGroup.add(seamSealR);

    // 2 dobradiças metálicas no eixo vertical da coluna direita
    [0.68, 1.54].forEach((hy) => {
      const hingeKnuckle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.014, 0.014, 0.068, 12),
        steelBracketMat
      );
      hingeKnuckle.position.set(0, hy, 0.004);
      hingeKnuckle.userData = { ignoreHover: true };
      doorFrameGroup.add(hingeKnuckle);
    });

    this.doorFrameGroup = doorFrameGroup;
    doorPivot.add(doorFrameGroup);

    if (!isAcEnabled) {
      return;
    }

    // ═══════════════════════════════════════════════════════════════════════
    // 0. CAIXA ESTRUTURAL 3D EM METALON 10×10 MM COM PROFUNDIDADE (ESPAÇO P/ FIOS E MANGUEIRAS)
    // ═══════════════════════════════════════════════════════════════════════
    const doorGapM = 0.004;        // 4mm borracha/vedação contra a porta/ACM
    const boxDepthMm = Math.max(40, Math.min(150, cfg.frameBoxDepthMm ?? 80));
    const frameDepthM = boxDepthMm / 1000; // Profundidade real da caixa (padrão 80mm para alojar fios e curvas de mangueiras)
    const condPadM = 0.006;        // 6mm coxins antivibração até a condensadora
    const totalStandoffM = doorGapM + frameDepthM + condPadM; // Espaço total porta → condensadora
    const boxFrontZ = outerDoorZ - doorGapM;           // Face encostada na porta/ACM
    const boxRearZ = boxFrontZ - frameDepthM;          // Face de apoio da condensadora
    const frameCenterZ = (boxFrontZ + boxRearZ) / 2;   // Centro da cavidade interna de fios

    const aluFrameMat = new THREE.MeshStandardMaterial({
      color: 0xdbe4ee,
      metalness: 0.86,
      roughness: 0.24
    });
    const crossMetalonMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      metalness: 0.84,
      roughness: 0.30
    });
    const frameEdgeMat = new THREE.LineBasicMaterial({
      color: 0x1e293b,
      transparent: true,
      opacity: 0.6
    });

    const addFrameBar = (
      parent: THREE.Group,
      w: number,
      h: number,
      d: number,
      x: number,
      y: number,
      z: number,
      mat: THREE.Material,
      rotZ: number = 0,
      rotX: number = 0,
      barLabel?: string
    ) => {
      const geo = new THREE.BoxGeometry(w, h, d);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      mesh.rotation.z = rotZ;
      mesh.rotation.x = rotX;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      if (barLabel) {
        const barLen = +Math.max(w, h, d).toFixed(4);
        mesh.userData = {
          isBar: true,
          barLength: barLen,
          barLabel,
          profileSpec: `Metalon Alumínio ${acCutStats.profileSizeMm}×${acCutStats.profileSizeMm}×${acCutStats.wallThicknessMm.toFixed(1).replace('.', ',')}mm`
        };
      }
      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo), frameEdgeMat);
      mesh.add(edges);
      parent.add(mesh);
      return mesh;
    };

    const frameGroup = new THREE.Group();
    frameGroup.name = 'AC_ReinforcementFrame';
    const frameXMin = xOuterR + 0.022; // 0.047 — apoiado na coluna externa direita
    const frameXMax = xSeamR - 0.022;  // 0.588 — apoiado na coluna central da porta
    const frameW = frameXMax - frameXMin; // ~541 mm
    const frameMidX = (frameXMin + frameXMax) / 2;
    const frameYMin = 1.02 + offsetY;  // Ancorado na chapa inferior abaixo da janela
    const frameYMax = 1.70 + offsetY;  // Ancorado na travessa superior acima da janela
    const frameH = frameYMax - frameYMin; // 680 mm
    const frameMidY = (frameYMin + frameYMax) / 2;
    const profileSizeMm = acCutStats.profileSizeMm;
    const mSize = profileSizeMm / 1000; // Metalon 10×10 mm ou 20×20 mm

    const frontFaceZ = boxFrontZ - mSize / 2; // Plano Z do quadro frontal (junto ao ACM/porta)
    const rearFaceZ = boxRearZ + mSize / 2;   // Plano Z do quadro traseiro (junto à condensadora)
    const innerDepthZ = Math.max(0, frameDepthM - mSize * 2);

    const frameAluWeightKg = +(acCutStats.metalonWeightKg + acCutStats.hardwareWeightKg).toFixed(2);
    frameGroup.userData = {
      isAppliance: true,
      isAirConditionerFrame: true,
      applianceRoot: frameGroup,
      name: `Caixa Estrutural Metalon Alumínio ${profileSizeMm}×${profileSizeMm} mm (${boxDepthMm} mm Profundidade p/ Fios)`,
      category: `🔩 Caixa Metalon Alumínio ${profileSizeMm}×${profileSizeMm} • Porta Direita Traseira`,
      barProfile: `${Math.round(frameW * 1000)} × ${Math.round(frameH * 1000)} × ${boxDepthMm} mm (Alumínio 6063-T5 ${profileSizeMm}×${profileSizeMm}×${acCutStats.wallThicknessMm.toFixed(1).replace('.', ',')}mm · ${acCutStats.totalMetalonLinearM.toFixed(2)} m)`,
      material: cfg.frameBoxSidePanels
        ? `Metalon Alumínio 6063-T5 ${profileSizeMm}×${profileSizeMm} mm + Fechamento Lateral ACM 6mm + Coxins`
        : `Metalon Alumínio 6063-T5 ${profileSizeMm}×${profileSizeMm}×${acCutStats.wallThicknessMm.toFixed(1).replace('.', ',')} mm (Caixa 3D com Profundidade para Fiação)`,
      capacity: `${frameAluWeightKg.toFixed(2)} kg (Alumínio ${acCutStats.metalonWeightKg.toFixed(2)} kg + Ferragens ${acCutStats.hardwareWeightKg.toFixed(2)} kg) · + ACM ${acCutStats.acmWeightKg.toFixed(2)} kg`,
      purpose: `Caixa estrutural em metalon de alumínio ${profileSizeMm}×${profileSizeMm} mm com profundidade útil entre a chapa de ACM e a condensadora para abrigar fiação 12V, mangueiras frigoríficas e reforçar a porta.`
    };

    const innerSpanX = frameW - mSize * 2;
    const innerSpanY = frameH - mSize * 2;

    // 1) Quadro Frontal (junto à porta/ACM) + Quadro Traseiro (junto à condensadora) em Metalon
    [
      { planeZ: frontFaceZ, sideName: 'Frontal' },
      { planeZ: rearFaceZ, sideName: 'Traseiro' }
    ].forEach(({ planeZ, sideName }) => {
      // 2 verticais (esquerda e direita)
      addFrameBar(frameGroup, mSize, frameH, mSize, frameXMin + mSize / 2, frameMidY, planeZ, aluFrameMat, 0, 0, `Coluna Vertical Esq. Quadro ${sideName} (AC)`);
      addFrameBar(frameGroup, mSize, frameH, mSize, frameXMax - mSize / 2, frameMidY, planeZ, aluFrameMat, 0, 0, `Coluna Vertical Dir. Quadro ${sideName} (AC)`);
      // 2 horizontais (topo e base)
      addFrameBar(frameGroup, innerSpanX, mSize, mSize, frameMidX, frameYMax - mSize / 2, planeZ, aluFrameMat, 0, 0, `Travessa Superior Quadro ${sideName} (AC)`);
      addFrameBar(frameGroup, innerSpanX, mSize, mSize, frameMidX, frameYMin + mSize / 2, planeZ, aluFrameMat, 0, 0, `Travessa Inferior Quadro ${sideName} (AC)`);
    });

    // 2) Barras de Profundidade em Metalon 10×10 mm nos 4 cantos ligando o quadro frontal ao quadro traseiro (caixa 3D limpa)
    const upperMountY = extCenterY + extH * 0.36;
    const lowerMountY = extCenterY - extH * 0.36;

    const depthPostCoords: Array<[number, number]> = [
      // 4 cantos da caixa
      [frameXMin + mSize / 2, frameYMin + mSize / 2],
      [frameXMax - mSize / 2, frameYMin + mSize / 2],
      [frameXMin + mSize / 2, frameYMax - mSize / 2],
      [frameXMax - mSize / 2, frameYMax - mSize / 2]
    ];
    if (innerDepthZ > 0.002) {
      depthPostCoords.forEach(([px, py], idx) => {
        addFrameBar(frameGroup, mSize, mSize, innerDepthZ, px, py, frameCenterZ, aluFrameMat, 0, 0, `Barra de Profundidade #${idx + 1} (AC)`);
      });
    }

    // 3) Duas travessas horizontais de Metalon na face da condensadora (fixação dos 4 coxins)
    [
      { my: upperMountY, label: 'Travessa Fixação Superior Condensadora (AC)' },
      { my: lowerMountY, label: 'Travessa Fixação Inferior Condensadora (AC)' }
    ].forEach(({ my, label }) => {
      addFrameBar(frameGroup, innerSpanX, mSize, mSize, frameMidX, my, rearFaceZ, crossMetalonMat, 0, 0, label);
    });

    // 5) Fechamento lateral opcional da caixa em ACM 6mm (quando o usuário quiser a caixa fechada por fora)
    if (cfg.frameBoxSidePanels) {
      const sideAcmT = 0.006;
      const sideAcmMat = new THREE.MeshStandardMaterial({
        color: 0x1e242d,
        metalness: 0.55,
        roughness: 0.36
      });
      // Lateral esquerda (+X) e direita (-X)
      [frameXMin - sideAcmT / 2, frameXMax + sideAcmT / 2].forEach((sx) => {
        const sMesh = new THREE.Mesh(new THREE.BoxGeometry(sideAcmT, frameH, frameDepthM), sideAcmMat);
        sMesh.position.set(sx, frameMidY, frameCenterZ);
        sMesh.castShadow = true;
        sMesh.receiveShadow = true;
        frameGroup.add(sMesh);
      });
      // Topo e Base da caixa
      [frameYMax + sideAcmT / 2, frameYMin - sideAcmT / 2].forEach((sy) => {
        const tbMesh = new THREE.Mesh(new THREE.BoxGeometry(frameW + sideAcmT * 2, sideAcmT, frameDepthM), sideAcmMat);
        tbMesh.position.set(frameMidX, sy, frameCenterZ);
        tbMesh.castShadow = true;
        tbMesh.receiveShadow = true;
        frameGroup.add(tbMesh);
      });
    }

    // 6) 6 pontos de ancoragem / calços prendendo o quadro frontal na porta/ACM
    const doorAnchorPoints = [
      { x: frameXMin + mSize / 2, y: frameYMin + 0.025 },
      { x: frameXMax - mSize / 2, y: frameYMin + 0.025 },
      { x: frameXMin + mSize / 2, y: frameMidY },
      { x: frameXMax - mSize / 2, y: frameMidY },
      { x: frameXMin + mSize / 2, y: frameYMax - 0.025 },
      { x: frameXMax - mSize / 2, y: frameYMax - 0.025 }
    ];
    doorAnchorPoints.forEach((ap) => {
      const foot = new THREE.Mesh(
        new THREE.BoxGeometry(0.020, 0.024, doorGapM + 0.003),
        darkPlasticMat
      );
      foot.position.set(ap.x, ap.y, outerDoorZ - doorGapM / 2);
      frameGroup.add(foot);

      const anchorBolt = new THREE.Mesh(
        new THREE.CylinderGeometry(0.004, 0.004, mSize + doorGapM + 0.008, 6),
        aluFittingMat
      );
      anchorBolt.rotation.x = Math.PI / 2;
      anchorBolt.position.set(ap.x, ap.y, outerDoorZ - (mSize + doorGapM) / 2);
      frameGroup.add(anchorBolt);
    });

    // 7) 4 coxins antivibração + parafusos fixando a condensadora no quadro traseiro da caixa
    [
      { x: centerX - extW * 0.36, y: upperMountY },
      { x: centerX + extW * 0.36, y: upperMountY },
      { x: centerX - extW * 0.36, y: lowerMountY },
      { x: centerX + extW * 0.36, y: lowerMountY }
    ].forEach((cp) => {
      const pad = new THREE.Mesh(
        new THREE.CylinderGeometry(0.013, 0.013, condPadM + 0.004, 14),
        darkPlasticMat
      );
      pad.rotation.x = Math.PI / 2;
      pad.position.set(cp.x, cp.y, boxRearZ - condPadM / 2);
      frameGroup.add(pad);

      const cBolt = new THREE.Mesh(
        new THREE.CylinderGeometry(0.005, 0.005, condPadM + mSize + 0.008, 6),
        aluFittingMat
      );
      cBolt.rotation.x = Math.PI / 2;
      cBolt.position.set(cp.x, cp.y, boxRearZ - condPadM / 2 + mSize / 2);
      frameGroup.add(cBolt);
    });

    frameGroup.visible = this.acStructureVisible;
    this.acStructureGroup = frameGroup;
    doorPivot.add(frameGroup);

    // ═══════════════════════════════════════════════════════════════════════
    // 1. UNIDADE EXTERNA (CONDENSADORA) — Face Externa (-Z) da Porta Direita
    // ═══════════════════════════════════════════════════════════════════════
    const extGroup = new THREE.Group();
    extGroup.name = 'AC_ExternalUnit';
    const extBackZ = outerDoorZ - totalStandoffM;
    const extCenterZ = extBackZ - extD / 2;
    extGroup.position.set(centerX, extCenterY, extCenterZ);

    const extHoverMeta = {
      isAppliance: true,
      isElectrical: true,
      isAirConditioner: true,
      applianceRoot: extGroup,
      electricalRoot: extGroup,
      name: `Ar Condicionado ${cfg.brand} ${cfg.btu} BTU — Unidade Externa (Condensadora)`,
      category: '❄️ Climatização 12V • Porta Direita Traseira',
      barProfile: `${cfg.externalHeightMm} × ${cfg.externalWidthMm} × ${cfg.externalDepthMm} mm`,
      material: `ABS Automotivo UV + Compressor Inverter 12V · ${cfg.refrigerant}`,
      capacity: `${cfg.btu} BTU (${cfg.coolingPowerMinW}–${cfg.coolingPowerMaxW}W frio) · ${cfg.powerWatts}W / ${cfg.currentMinA}–${cfg.currentMaxA}A · ${cfg.externalWeightKg} kg`,
      purpose: `Condensadora externa fixada na porta direita traseira da Fiat Doblò. Cabo ${cfg.wireGaugeMm2} mm² cobre puro com proteção de baixa tensão.`
    };
    extGroup.userData = { ...extHoverMeta };

    // Base estrutural preta traseira (encostada nos suportes da porta)
    const backChassisD = 0.032;
    const backChassis = new THREE.Mesh(
      new THREE.BoxGeometry(extW + 0.008, extH + 0.008, backChassisD),
      darkPlasticMat
    );
    backChassis.position.set(0, 0, extD / 2 - backChassisD / 2);
    backChassis.castShadow = true;
    backChassis.receiveShadow = true;
    extGroup.add(backChassis);

    // Carcaça branca principal (ligeiramente chanfrada na frente)
    const mainBodyD = extD - backChassisD;
    const mainBody = new THREE.Mesh(
      new THREE.BoxGeometry(extW, extH, mainBodyD),
      whiteAbsMat
    );
    mainBody.position.set(0, 0, -backChassisD / 2);
    mainBody.castShadow = true;
    mainBody.receiveShadow = true;
    extGroup.add(mainBody);

    // Moldura frontal levemente projetada para dar volume automotivo
    const frontBezel = new THREE.Mesh(
      new THREE.BoxGeometry(extW - 0.028, extH - 0.028, 0.014),
      whiteAbsMat
    );
    frontBezel.position.set(0, 0, -extD / 2 - 0.004);
    frontBezel.castShadow = true;
    extGroup.add(frontBezel);

    // Painel rebaixado inferior decorativo (como nas fotos 3 e 4)
    const lowerPanel = new THREE.Mesh(
      new THREE.BoxGeometry(extW * 0.56, extH * 0.24, 0.008),
      offWhiteMat
    );
    lowerPanel.position.set(0, -extH * 0.28, -extD / 2 - 0.011);
    extGroup.add(lowerPanel);

    // Grades laterais pretas de admissão de ar (esquerda e direita)
    const sideGrilleH = extH * 0.78;
    const sideGrilleD = mainBodyD * 0.68;
    [-1, 1].forEach((sideSign) => {
      const sidePanel = new THREE.Mesh(
        new THREE.BoxGeometry(0.012, sideGrilleH, sideGrilleD),
        darkPlasticMat
      );
      sidePanel.position.set(sideSign * (extW / 2 + 0.002), -0.01, -backChassisD / 2 + 0.008);
      extGroup.add(sidePanel);

      // Aletas horizontais nas laterais
      const louverCount = 12;
      for (let i = 0; i < louverCount; i++) {
        const ly = -sideGrilleH / 2 + 0.025 + (i / (louverCount - 1)) * (sideGrilleH - 0.05);
        const slat = new THREE.Mesh(
          new THREE.BoxGeometry(0.006, 0.008, sideGrilleD - 0.018),
          grilleMetalMat
        );
        slat.position.set(sideSign * (extW / 2 + 0.008), ly - 0.01, -backChassisD / 2 + 0.008);
        extGroup.add(slat);
      }
    });

    // Ventilador circular grande voltado para trás (-Z)
    const fanRadius = Math.min(extW, extH) * 0.34;
    const fanCenterY = extH * 0.14;
    const fanFrontZ = -extD / 2 - 0.012;

    // Cavidade escura do ventilador
    const fanCavity = new THREE.Mesh(
      new THREE.CylinderGeometry(fanRadius, fanRadius, 0.022, 32),
      darkPlasticMat
    );
    fanCavity.rotation.x = Math.PI / 2;
    fanCavity.position.set(0, fanCenterY, fanFrontZ + 0.008);
    extGroup.add(fanCavity);

    // Aro circular externo do difusor
    const fanRim = new THREE.Mesh(
      new THREE.TorusGeometry(fanRadius, 0.009, 12, 36),
      grilleMetalMat
    );
    fanRim.position.set(0, fanCenterY, fanFrontZ - 0.002);
    extGroup.add(fanRim);

    // Rotor e 7 pás do ventilador (gira na animação)
    const fanHubGroup = new THREE.Group();
    fanHubGroup.position.set(0, fanCenterY, fanFrontZ + 0.002);
    const hubMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(fanRadius * 0.22, fanRadius * 0.24, 0.018, 20),
      grilleMetalMat
    );
    hubMesh.rotation.x = Math.PI / 2;
    fanHubGroup.add(hubMesh);

    const bladeCount = 7;
    const bladeLen = fanRadius * 0.72;
    for (let b = 0; b < bladeCount; b++) {
      const angle = (b / bladeCount) * Math.PI * 2;
      const bladePivot = new THREE.Group();
      bladePivot.rotation.z = angle;

      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(fanRadius * 0.26, bladeLen, 0.006),
        darkPlasticMat
      );
      blade.position.set(0, fanRadius * 0.18 + bladeLen / 2, 0);
      blade.rotation.y = 0.35;
      bladePivot.add(blade);
      fanHubGroup.add(bladePivot);
    }
    extGroup.add(fanHubGroup);
    this.fanBladesGroup = fanHubGroup;

    // Grade de proteção concêntrica da ventoinha
    [0.35, 0.60, 0.82].forEach((frac) => {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(fanRadius * frac, 0.0028, 8, 32),
        grilleMetalMat
      );
      ring.position.set(0, fanCenterY, fanFrontZ - 0.006);
      extGroup.add(ring);
    });
    for (let s = 0; s < 4; s++) {
      const spoke = new THREE.Mesh(
        new THREE.BoxGeometry(fanRadius * 2, 0.004, 0.004),
        grilleMetalMat
      );
      spoke.rotation.z = (s * Math.PI) / 4;
      spoke.position.set(0, fanCenterY, fanFrontZ - 0.006);
      extGroup.add(spoke);
    }

    // Válvulas de serviço e conexões frigoríficas no lado +X (próximo à junção central das portas)
    [-0.08, -0.14].forEach((vy) => {
      const valve = new THREE.Mesh(
        new THREE.CylinderGeometry(0.011, 0.011, 0.045, 12),
        aluFittingMat
      );
      valve.rotation.z = Math.PI / 2;
      valve.position.set(extW / 2 + 0.018, vy, 0.02);
      extGroup.add(valve);
    });

    doorPivot.add(extGroup);

    // ═══════════════════════════════════════════════════════════════════════
    // 2. UNIDADE INTERNA (EVAPORADORA) — Face Interna (+Z) da Porta Direita
    // ═══════════════════════════════════════════════════════════════════════
    const intGroup = new THREE.Group();
    intGroup.name = 'AC_InternalUnit';
    const intCenterZ = innerDoorZ + intD / 2;
    intGroup.position.set(centerX, intCenterY, intCenterZ);

    const intHoverMeta = {
      isAppliance: true,
      isElectrical: true,
      isAirConditioner: true,
      applianceRoot: intGroup,
      electricalRoot: intGroup,
      name: `Ar Condicionado ${cfg.brand} ${cfg.btu} BTU — Unidade Interna (Evaporadora)`,
      category: '❄️ Climatização 12V • Interno Porta Direita',
      barProfile: `${cfg.internalWidthMm} × ${cfg.internalHeightMm} × ${cfg.internalDepthMm} mm`,
      material: 'ABS Branco c/ 5 Difusores 360° + Painel LED + Controle Remoto',
      capacity: `${cfg.btu} BTU · 350 CFM · ${cfg.powerWatts}W (${cfg.currentMinA}–${cfg.currentMaxA}A @ 12V) · ${cfg.internalWeightKg} kg`,
      purpose: 'Evaporadora interna parafusada na face interna da porta direita traseira, soprando ar gelado para o interior da cabine camper.'
    };
    intGroup.userData = { ...intHoverMeta };

    // Base traseira de fixação na porta
    const intBackPlate = new THREE.Mesh(
      new THREE.BoxGeometry(intW + 0.014, intH + 0.010, 0.014),
      offWhiteMat
    );
    intBackPlate.position.set(0, 0, -intD / 2 + 0.007);
    intGroup.add(intBackPlate);

    // Corpo principal branco da evaporadora
    const intBody = new THREE.Mesh(
      new THREE.BoxGeometry(intW, intH, intD - 0.014),
      whiteAbsMat
    );
    intBody.position.set(0, 0, 0.007);
    intBody.castShadow = true;
    intBody.receiveShadow = true;
    intGroup.add(intBody);

    // Régua inferior com bicos de dreno
    const bottomRail = new THREE.Mesh(
      new THREE.BoxGeometry(intW * 0.94, 0.018, intD * 0.72),
      offWhiteMat
    );
    bottomRail.position.set(0, -intH / 2 - 0.009, 0);
    intGroup.add(bottomRail);

    [-intW * 0.40, intW * 0.40].forEach((dx) => {
      const drainNozzle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.007, 0.007, 0.022, 10),
        offWhiteMat
      );
      drainNozzle.position.set(dx, -intH / 2 - 0.024, -0.02);
      intGroup.add(drainNozzle);
    });

    // 5 Difusores Circulares Pretos 360° (alinhados na metade inferior, voltados para +Z / cabine)
    const ventCount = 5;
    const ventMarginX = 0.052;
    const ventSpanX = intW - ventMarginX * 2;
    const ventRadius = Math.min(0.038, (ventSpanX / (ventCount - 1)) * 0.43);
    const ventY = -intH * 0.16;
    const ventFrontZ = intD / 2 + 0.003;

    for (let v = 0; v < ventCount; v++) {
      const vx = -ventSpanX / 2 + (v / (ventCount - 1)) * ventSpanX;

      // Aro externo preto do difusor
      const bezel = new THREE.Mesh(
        new THREE.TorusGeometry(ventRadius, 0.0055, 10, 24),
        darkPlasticMat
      );
      bezel.position.set(vx, ventY, ventFrontZ);
      intGroup.add(bezel);

      // Fundo escuro do duto
      const innerHole = new THREE.Mesh(
        new THREE.CylinderGeometry(ventRadius - 0.003, ventRadius - 0.003, 0.012, 20),
        darkPlasticMat
      );
      innerHole.rotation.x = Math.PI / 2;
      innerHole.position.set(vx, ventY, ventFrontZ - 0.006);
      intGroup.add(innerHole);

      // 3 aletas direcionais horizontais dentro de cada difusor
      [-0.45, 0, 0.45].forEach((frac) => {
        const louver = new THREE.Mesh(
          new THREE.BoxGeometry(ventRadius * 1.65, 0.0045, 0.012),
          grilleMetalMat
        );
        louver.position.set(vx, ventY + ventRadius * frac, ventFrontZ + 0.001);
        louver.rotation.x = -0.25;
        intGroup.add(louver);
      });

      // Fluxo de ar frio sutil saindo de cada difusor quando ligado
      if (cfg.isRunning) {
        const flowMat = new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.14,
          side: THREE.DoubleSide,
          depthWrite: false
        });
        const flowCone = new THREE.Mesh(
          new THREE.ConeGeometry(ventRadius * 1.15, 0.24, 12, 1, true),
          flowMat
        );
        flowCone.rotation.x = -Math.PI / 2;
        flowCone.position.set(vx, ventY, ventFrontZ + 0.13);
        flowCone.userData = { ignoreHover: true, baseZ: ventFrontZ + 0.13, phase: v * 0.7 };
        intGroup.add(flowCone);
        this.airFlowMeshes.push(flowCone);
      }
    }

    // Painel de Controle LED Digital (canto superior direito olhando de dentro da cabine = +X)
    const panelW = Math.min(0.11, intW * 0.22);
    const panelH = Math.min(0.165, intH * 0.46);
    const panelX = intW / 2 - panelW / 2 - 0.032;
    const panelY = intH / 2 - panelH / 2 - 0.022;

    const panelFrame = new THREE.Mesh(
      new THREE.BoxGeometry(panelW + 0.014, panelH + 0.014, 0.012),
      whiteAbsMat
    );
    panelFrame.position.set(panelX, panelY, intD / 2 + 0.004);
    intGroup.add(panelFrame);

    const ledTex = this.createLedDisplayTexture(cfg.targetTempC || 18, Boolean(cfg.isRunning));
    const ledMat = new THREE.MeshStandardMaterial({
      map: ledTex,
      emissive: new THREE.Color(cfg.isRunning ? 0x0ea5e9 : 0x000000),
      emissiveMap: ledTex,
      emissiveIntensity: cfg.isRunning ? 0.55 : 0.0,
      roughness: 0.15,
      metalness: 0.1
    });
    const ledScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(panelW, panelH),
      ledMat
    );
    ledScreen.position.set(panelX, panelY, intD / 2 + 0.011);
    intGroup.add(ledScreen);

    // Conexões metálicas frigoríficas saindo na lateral +X da evaporadora (como na foto 2)
    [0.02, -0.025].forEach((py) => {
      const elbow = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0085, 0.0085, 0.055, 10),
        aluFittingMat
      );
      elbow.rotation.z = Math.PI / 2;
      elbow.position.set(intW / 2 + 0.025, py, -0.01);
      intGroup.add(elbow);
    });

    // Grade circular de entrada lateral no lado -X
    const intakeGrille = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 0.008, 20),
      offWhiteMat
    );
    intakeGrille.rotation.z = Math.PI / 2;
    intakeGrille.position.set(-intW / 2 - 0.002, 0.02, 0);
    intGroup.add(intakeGrille);

    doorPivot.add(intGroup);

    // ═══════════════════════════════════════════════════════════════════════
    // 3. MANGUEIRAS FRIGORÍFICAS + FIAÇÃO 12V ALOJADAS DENTRO DA CAIXA METALON 10×10 + DRENO
    // ═══════════════════════════════════════════════════════════════════════
    const hosesGroup = new THREE.Group();
    hosesGroup.name = 'AC_HosesAndDrain';

    // Passa-muros posicionados DENTRO da chapa de ACM (sem ultrapassar a emenda entre as portas)
    const grommetX = Math.min(frameXMax - 0.055, centerX + intW * 0.42);
    const grommetY = intCenterY - 0.055;
    const wireGrommetX = Math.max(frameXMin + 0.075, centerX - intW * 0.28);
    const wireGrommetY = intCenterY - 0.085;

    // Passa-muro de borracha das mangueiras atravessando a chapa ACM
    const doorGrommet = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.024, Math.abs(outerDoorZ - innerDoorZ) + 0.018, 16),
      darkPlasticMat
    );
    doorGrommet.rotation.x = Math.PI / 2;
    doorGrommet.position.set(grommetX, grommetY, (outerDoorZ + innerDoorZ) / 2);
    hosesGroup.add(doorGrommet);

    // Passa-muro de borracha do chicote elétrico 12V atravessando a chapa ACM
    const wireGrommet = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.016, Math.abs(outerDoorZ - innerDoorZ) + 0.018, 14),
      darkPlasticMat
    );
    wireGrommet.rotation.x = Math.PI / 2;
    wireGrommet.position.set(wireGrommetX, wireGrommetY, (outerDoorZ + innerDoorZ) / 2);
    hosesGroup.add(wireGrommet);

    // 2 mangueiras pretas (alta e baixa pressão) passando pelo ACM e acomodadas DENTRO da profundidade da caixa 10×10
    [
      { intY: intCenterY + 0.02, extY: extCenterY - 0.09, r: 0.009, dz: 0.008 },
      { intY: intCenterY - 0.025, extY: extCenterY - 0.145, r: 0.011, dz: -0.008 }
    ].forEach((h) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(centerX + intW / 2 + 0.032, h.intY, intCenterZ - 0.01),
        new THREE.Vector3(Math.min(frameXMax - 0.025, centerX + intW / 2 + 0.050), h.intY - 0.04, innerDoorZ + 0.038),
        new THREE.Vector3(grommetX, grommetY, innerDoorZ + 0.008),
        new THREE.Vector3(grommetX, grommetY, frameCenterZ + h.dz),
        new THREE.Vector3(grommetX - 0.045, (grommetY + h.extY) / 2, frameCenterZ + h.dz),
        new THREE.Vector3(centerX + extW * 0.30, h.extY, extBackZ + 0.004)
      ]);
      const tubeGeo = new THREE.TubeGeometry(curve, 28, h.r, 10, false);
      const tubeMesh = new THREE.Mesh(tubeGeo, hoseMat);
      tubeMesh.castShadow = true;
      hosesGroup.add(tubeMesh);
    });

    // Chicote Elétrico 12V (Positivo Vermelho 12mm² + Negativo Preto 12mm² + Comando) alojado na profundidade da caixa
    const redWireMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.55, metalness: 0.08 });
    const blackWireMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65, metalness: 0.08 });
    const signalWireMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.50, metalness: 0.10 });

    const wiringConfigs = [
      { mat: redWireMat, r: 0.0048, dy: 0.012, dz: 0.008, loopDip: -0.11 },
      { mat: blackWireMat, r: 0.0048, dy: 0.0, dz: 0.0, loopDip: -0.13 },
      { mat: signalWireMat, r: 0.0032, dy: -0.010, dz: -0.008, loopDip: -0.08 }
    ];
    wiringConfigs.forEach((wc) => {
      const wireCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(wireGrommetX, wireGrommetY + wc.dy, innerDoorZ + 0.035),
        new THREE.Vector3(wireGrommetX, wireGrommetY + wc.dy, outerDoorZ - 0.006),
        new THREE.Vector3(wireGrommetX + 0.025, wireGrommetY + wc.dy - 0.04, frameCenterZ + wc.dz),
        new THREE.Vector3(frameMidX - 0.03, Math.max(frameYMin + 0.045, extCenterY + wc.loopDip), frameCenterZ + wc.dz),
        new THREE.Vector3(centerX + 0.06, extCenterY - 0.15 + wc.dy, frameCenterZ + wc.dz * 0.5),
        new THREE.Vector3(centerX + 0.04, extCenterY - 0.12 + wc.dy, extBackZ + 0.004)
      ]);
      const wireMesh = new THREE.Mesh(new THREE.TubeGeometry(wireCurve, 26, wc.r, 8, false), wc.mat);
      wireMesh.name = 'AC_InternalBoxWiring';
      wireMesh.castShadow = true;
      hosesGroup.add(wireMesh);
    });

    // Conector / Caixa de junção interna dos cabos 12V dentro da cavidade de profundidade
    const junctionBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.052, 0.034, Math.min(0.028, innerDepthZ * 0.65)),
      darkPlasticMat
    );
    junctionBox.name = 'AC_WiringJunction';
    junctionBox.position.set(frameMidX - 0.04, Math.max(frameYMin + 0.06, extCenterY - 0.12), frameCenterZ);
    hosesGroup.add(junctionBox);

    // Mangueira pingadeira (dreno de condensado) saindo pela chapa ACM para a PARTE DE TRÁS / EXTERNA (-Z) da porta
    const drainOutZ = outerDoorZ - 0.018;
    const drainExitY = intCenterY - intH / 2 - 0.015;
    const drainLeftX = Math.max(frameXMin + 0.045, centerX - intW * 0.34);
    const drainRightX = Math.min(frameXMax - 0.045, centerX + intW * 0.34);

    // 2 pequenos passa-muros vedados levando as saídas de dreno da evaporadora direto para o lado de trás (fora do carro)
    [drainLeftX, drainRightX].forEach((dx) => {
      const dGrommet = new THREE.Mesh(
        new THREE.CylinderGeometry(0.010, 0.010, Math.abs(outerDoorZ - innerDoorZ) + 0.016, 12),
        darkPlasticMat
      );
      dGrommet.rotation.x = Math.PI / 2;
      dGrommet.position.set(dx, drainExitY, (outerDoorZ + innerDoorZ) / 2);
      hosesGroup.add(dGrommet);
    });

    // Mangueira coletora em U na parte de trás/externa (-Z), protegida dentro da base da caixa
    const drainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(drainLeftX, drainExitY, outerDoorZ - 0.004),
      new THREE.Vector3(drainLeftX + 0.03, drainExitY - 0.055, drainOutZ),
      new THREE.Vector3(frameMidX, drainExitY - 0.075, drainOutZ),
      new THREE.Vector3(drainRightX - 0.03, drainExitY - 0.055, drainOutZ),
      new THREE.Vector3(drainRightX, drainExitY, outerDoorZ - 0.004)
    ]);
    const drainMesh = new THREE.Mesh(
      new THREE.TubeGeometry(drainCurve, 24, 0.0065, 8, false),
      drainHoseMat
    );
    drainMesh.name = 'AC_DrainCollectorExterior';
    hosesGroup.add(drainMesh);

    // Conector T do dreno na parte externa traseira (-Z)
    const drainTee = new THREE.Mesh(
      new THREE.CylinderGeometry(0.009, 0.009, 0.028, 10),
      aluFittingMat
    );
    drainTee.rotation.z = Math.PI / 2;
    drainTee.position.set(frameMidX, drainExitY - 0.075, drainOutZ);
    hosesGroup.add(drainTee);

    // Mangueira pingadeira descendo pelo lado de trás (fora do carro) até a base da porta para pingar no chão
    const drainDownCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(frameMidX, drainExitY - 0.075, drainOutZ),
      new THREE.Vector3(frameMidX + 0.05, frameYMin - 0.04, outerDoorZ - 0.016),
      new THREE.Vector3(frameMidX + 0.07, 0.45, outerDoorZ - 0.014)
    ]);
    const drainDownMesh = new THREE.Mesh(
      new THREE.TubeGeometry(drainDownCurve, 18, 0.006, 8, false),
      drainHoseMat
    );
    drainDownMesh.name = 'AC_DrainHoseExterior';
    hosesGroup.add(drainDownMesh);

    this.acUnitGroups = [extGroup, intGroup, hosesGroup];
    this.acUnitGroups.forEach((g) => {
      g.visible = this.acUnitsVisible;
    });
    doorPivot.add(hosesGroup);
  }

  setAcUnitsVisible(visible: boolean) {
    this.acUnitsVisible = visible;
    this.acUnitGroups.forEach((g) => {
      g.visible = visible;
    });
  }

  setAcStructureVisible(visible: boolean) {
    this.acStructureVisible = visible;
    if (this.acStructureGroup) {
      this.acStructureGroup.visible = visible;
    }
  }

  /**
   * Constrói a Porta Esquerda Traseira (folha maior 60%, dobradiça em +X) e o Estepe Externo
   * no estilo Fiat Doblò Adventure (suporte reforçado + pneu 205/70 R15 com roda ou capa protetora).
   */
  private buildLeftRearDoorAndSpareTire(mats: {
    hingeZ: number;
    carPaintMat: THREE.MeshStandardMaterial;
    doorGlassMat: THREE.MeshStandardMaterial;
    darkPlasticMat: THREE.MeshStandardMaterial;
    steelBracketMat: THREE.MeshStandardMaterial;
    aluFittingMat: THREE.MeshStandardMaterial;
    grilleMetalMat: THREE.MeshStandardMaterial;
  }) {
    const cfg = this.config;
    const leftHingeX = AirConditionerSystem.LEFT_DOOR_HINGE_X;
    const leftPivot = new THREE.Group();
    leftPivot.name = 'AC_LeftRearDoorPivot';
    leftPivot.position.set(leftHingeX, 0, mats.hingeZ);
    // Porta esquerda gira em sentido negativo (-Y) para abrir para fora (-Z) e para a esquerda (+X)
    leftPivot.rotation.y = -THREE.MathUtils.degToRad(this.currentLeftDoorAngleDeg);
    this.leftDoorPivotGroup = leftPivot;
    this.contentGroup.add(leftPivot);

    // Folha da porta esquerda traseira (60%): X local = -0.025 (borda externa) até -0.848 (emenda central)
    const doorD = 0.048;
    const xOuterL = -0.025;
    const xSeamL = -0.848;
    const leftDoorCenterX = (xOuterL + xSeamL) / 2;

    const leftDoorGroup = new THREE.Group();
    leftDoorGroup.name = 'AC_LeftRearDoorLeaf';

    const { bodyGeo: leftBodyGeo, glassGeo: leftGlassGeo } = this.createRoundedDoorGeometries({
      side: 'left',
      xOuter: xOuterL,
      xSeam: xSeamL,
      doorD
    });

    const leftDoorMesh = new THREE.Mesh(leftBodyGeo, mats.carPaintMat);
    leftDoorMesh.castShadow = true;
    leftDoorMesh.receiveShadow = true;
    leftDoorMesh.userData = { ignoreHover: true };
    leftDoorGroup.add(leftDoorMesh);

    const leftGlass = new THREE.Mesh(leftGlassGeo, mats.doorGlassMat);
    leftGlass.position.z = doorD / 2;
    leftGlass.material.side = THREE.DoubleSide;
    leftGlass.userData = { ignoreHover: true };
    leftDoorGroup.add(leftGlass);

    // Maçaneta externa preta perto da emenda central (acima do nível do estepe baixo)
    const handle = new THREE.Mesh(
      new THREE.BoxGeometry(0.10, 0.032, 0.022),
      mats.darkPlasticMat
    );
    handle.position.set(xSeamL + 0.075, 1.04, -0.01);
    handle.userData = { ignoreHover: true };
    leftDoorGroup.add(handle);

    // Borracha central de vedação
    const seamSealL = new THREE.Mesh(
      new THREE.BoxGeometry(0.012, 1.385, doorD + 0.004),
      mats.darkPlasticMat
    );
    seamSealL.position.set(xSeamL - 0.004, 0.42 + 1.385 / 2, doorD / 2);
    seamSealL.userData = { ignoreHover: true };
    leftDoorGroup.add(seamSealL);

    // 2 dobradiças verticais na coluna esquerda (+X)
    [0.68, 1.54].forEach((hy) => {
      const hingeKnuckle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.014, 0.014, 0.068, 12),
        mats.steelBracketMat
      );
      hingeKnuckle.position.set(0, hy, 0.004);
      hingeKnuckle.userData = { ignoreHover: true };
      leftDoorGroup.add(hingeKnuckle);
    });

    leftPivot.add(leftDoorGroup);

    // ═══════════════════════════════════════════════════════════════════════
    // ESTEPE EXTERNO (205/70 R15) + SUPORTE METÁLICO REFORÇADO
    // ═══════════════════════════════════════════════════════════════════════
    if (cfg.spareTireEnabled !== false) {
      const spareGroup = new THREE.Group();
      spareGroup.name = 'AC_SpareTireUnit';

      const tireLocalX = AirConditionerSystem.SPARE_TIRE_CENTER_X - leftHingeX; // +0.26 - 0.735 = -0.475
      const tireCenterY = AirConditionerSystem.SPARE_TIRE_CENTER_Y;
      const tireRadius = 0.325;      // Ø 650 mm (205/70 R15 Doblò Adventure)
      const tireWidth = 0.205;       // 205 mm de banda de rodagem
      const bracketStandoff = 0.038; // Folga do suporte metálico até o pneu
      const tireCenterZ = -(bracketStandoff + tireWidth / 2);

      spareGroup.position.set(tireLocalX, tireCenterY, 0);

      const spareWeightKg = +(cfg.spareTireWeightKg || 18.5).toFixed(1);
      spareGroup.userData = {
        isAppliance: true,
        isSpareTire: true,
        applianceRoot: spareGroup,
        name: cfg.spareTireHasCover
          ? 'Estepe Externo Doblò Adventure (205/70 R15 c/ Capa)'
          : 'Estepe Externo Doblò Adventure (Pneu 205/70 R15 + Roda)',
        category: '🛞 Estepe Traseiro • Porta Esquerda (60%)',
        barProfile: 'Ø 650 × 205 mm (Aro 15" · Suporte Reforçado)',
        material: cfg.spareTireHasCover
          ? 'Pneu 205/70 R15 + Roda Liga 15" + Capa Protetora Impermeável'
          : 'Pneu Borracha ATR 205/70 R15 + Roda Liga-Leve 15" + Suporte Aço',
        capacity: `${spareWeightKg} kg · Contrapeso lateral ao Ar Condicionado da porta direita`,
        purpose: 'Estepe externo fixado na porta esquerda traseira (folha 60%), articulado junto com a porta para acesso total ao porta-malas.'
      };

      // Suporte metálico articulado/fixo parafusado na porta esquerda
      const mountPlate = new THREE.Mesh(
        new THREE.BoxGeometry(0.26, 0.22, 0.014),
        mats.steelBracketMat
      );
      mountPlate.position.set(0, -0.03, -0.007);
      spareGroup.add(mountPlate);

      const carrierTube = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.068, bracketStandoff + 0.06, 16),
        mats.steelBracketMat
      );
      carrierTube.rotation.x = Math.PI / 2;
      carrierTube.position.set(0, 0, -(bracketStandoff + 0.04) / 2);
      spareGroup.add(carrierTube);

      if (cfg.spareTireHasCover) {
        // Capa protetora Adventure estilo lona/courvin cáqui-marrom (como na foto 3)
        const coverMat = new THREE.MeshStandardMaterial({
          color: 0x7c6a52,
          roughness: 0.78,
          metalness: 0.05
        });
        const coverTrimMat = new THREE.MeshStandardMaterial({
          color: 0x5c4d3a,
          roughness: 0.85,
          metalness: 0.04
        });

        const coverBody = new THREE.Mesh(
          new THREE.CylinderGeometry(tireRadius + 0.006, tireRadius + 0.006, tireWidth + 0.012, 36),
          coverMat
        );
        coverBody.rotation.x = Math.PI / 2;
        coverBody.position.set(0, 0, tireCenterZ);
        coverBody.castShadow = true;
        coverBody.receiveShadow = true;
        spareGroup.add(coverBody);

        // Costura/borda frontal arredondada da capa
        const coverBead = new THREE.Mesh(
          new THREE.TorusGeometry(tireRadius - 0.008, 0.016, 12, 36),
          coverTrimMat
        );
        coverBead.position.set(0, 0, tireCenterZ - tireWidth / 2);
        spareGroup.add(coverBead);

        // Emblema circular discreto no centro da capa
        const badgeRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.075, 0.006, 10, 28),
          coverTrimMat
        );
        badgeRing.position.set(0, 0.02, tireCenterZ - tireWidth / 2 - 0.008);
        spareGroup.add(badgeRing);
      } else {
        // Pneu ATR 205/70 R15 exposto com banda de rodagem + roda de liga-leve 5 raios
        const rubberMat = new THREE.MeshStandardMaterial({
          color: 0x16181d,
          roughness: 0.88,
          metalness: 0.06
        });
        const rimRadius = 0.195; // Aro 15" (381mm diâmetro)
        const tubeRadius = (tireRadius - rimRadius) / 2;
        const torusMajorR = rimRadius + tubeRadius;

        // Carcaça cilíndrica da banda de rodagem
        const treadDrum = new THREE.Mesh(
          new THREE.CylinderGeometry(tireRadius, tireRadius, tireWidth * 0.74, 36),
          rubberMat
        );
        treadDrum.rotation.x = Math.PI / 2;
        treadDrum.position.set(0, 0, tireCenterZ);
        treadDrum.castShadow = true;
        treadDrum.receiveShadow = true;
        spareGroup.add(treadDrum);

        // Ombros/laterais arredondadas do pneu (frente e verso)
        [-1, 1].forEach((side) => {
          const sidewall = new THREE.Mesh(
            new THREE.TorusGeometry(torusMajorR, tubeRadius * 0.96, 14, 36),
            rubberMat
          );
          sidewall.scale.set(1, 1, 0.55);
          sidewall.position.set(0, 0, tireCenterZ + side * (tireWidth * 0.34));
          sidewall.castShadow = true;
          spareGroup.add(sidewall);
        });

        // Cravos de banda de rodagem ATR ao redor do pneu
        const lugCount = 24;
        for (let i = 0; i < lugCount; i++) {
          const ang = (i / lugCount) * Math.PI * 2;
          const lug = new THREE.Mesh(
            new THREE.BoxGeometry(0.026, 0.010, tireWidth * 0.78),
            mats.darkPlasticMat
          );
          lug.position.set(
            Math.cos(ang) * (tireRadius - 0.001),
            Math.sin(ang) * (tireRadius - 0.001),
            tireCenterZ
          );
          lug.rotation.z = ang + Math.PI / 2;
          spareGroup.add(lug);
        }

        // Tambor interno da roda de liga-leve 15"
        const rimBarrel = new THREE.Mesh(
          new THREE.CylinderGeometry(rimRadius + 0.005, rimRadius + 0.005, tireWidth * 0.80, 28),
          mats.grilleMetalMat
        );
        rimBarrel.rotation.x = Math.PI / 2;
        rimBarrel.position.set(0, 0, tireCenterZ);
        spareGroup.add(rimBarrel);

        // Aro frontal prateado
        const rimLip = new THREE.Mesh(
          new THREE.TorusGeometry(rimRadius - 0.006, 0.012, 12, 32),
          mats.aluFittingMat
        );
        rimLip.position.set(0, 0, tireCenterZ - tireWidth * 0.38);
        spareGroup.add(rimLip);

        // 5 raios esportivos da roda Adventure
        for (let s = 0; s < 5; s++) {
          const ang = (s / 5) * Math.PI * 2;
          const spoke = new THREE.Mesh(
            new THREE.BoxGeometry(0.036, rimRadius * 0.84, 0.018),
            mats.aluFittingMat
          );
          spoke.position.set(
            Math.cos(ang) * (rimRadius * 0.48),
            Math.sin(ang) * (rimRadius * 0.48),
            tireCenterZ - tireWidth * 0.35
          );
          spoke.rotation.z = ang + Math.PI / 2;
          spareGroup.add(spoke);
        }

        // Cubo central + 4 parafusos de roda
        const hub = new THREE.Mesh(
          new THREE.CylinderGeometry(0.056, 0.062, 0.028, 20),
          mats.aluFittingMat
        );
        hub.rotation.x = Math.PI / 2;
        hub.position.set(0, 0, tireCenterZ - tireWidth * 0.35);
        spareGroup.add(hub);

        const cap = new THREE.Mesh(
          new THREE.CylinderGeometry(0.028, 0.028, 0.034, 16),
          mats.darkPlasticMat
        );
        cap.rotation.x = Math.PI / 2;
        cap.position.set(0, 0, tireCenterZ - tireWidth * 0.36);
        spareGroup.add(cap);

        for (let b = 0; b < 4; b++) {
          const ba = (b / 4) * Math.PI * 2 + Math.PI / 4;
          const lugNut = new THREE.Mesh(
            new THREE.CylinderGeometry(0.009, 0.009, 0.022, 6),
            mats.steelBracketMat
          );
          lugNut.rotation.x = Math.PI / 2;
          lugNut.position.set(
            Math.cos(ba) * 0.044,
            Math.sin(ba) * 0.044,
            tireCenterZ - tireWidth * 0.37
          );
          spareGroup.add(lugNut);
        }
      }

      leftPivot.add(spareGroup);
    }
  }

  private stepDoorAngle(current: number, target: number, delta: number): number {
    if (target === 0 && current > 0) {
      // Fechada seca: acelera em direção ao batente sem desacelerar no final
      const progress = 1 - Math.min(1, current / 90);
      const degPerSec = 240 + progress * 340;
      return Math.max(0, current - degPerSec * delta);
    }
    const speed = Math.min(1, delta * (target < current ? 12.0 : 7.5));
    const next = current + (target - current) * speed;
    return Math.abs(target - next) <= 0.1 ? target : next;
  }

  /**
   * Atualiza a animação das duas portas traseiras, da ventoinha externa e do fluxo de ar frio interno
   */
  updateAnimation(delta: number) {
    if (!this.group.visible) return;

    // Animação da abertura/fechamento da porta direita traseira (+Y)
    if (this.doorPivotGroup && Math.abs(this.targetDoorAngleDeg - this.currentDoorAngleDeg) > 0.05) {
      const prevAngle = this.currentDoorAngleDeg;
      this.currentDoorAngleDeg = this.stepDoorAngle(this.currentDoorAngleDeg, this.targetDoorAngleDeg, delta);
      this.doorPivotGroup.rotation.y = THREE.MathUtils.degToRad(this.currentDoorAngleDeg);
      if (this.targetDoorAngleDeg === 0 && prevAngle > 0 && this.currentDoorAngleDeg === 0) {
        this.onDoorClosed?.('right');
      }
    }

    // Animação da abertura/fechamento da porta esquerda traseira (-Y)
    if (this.leftDoorPivotGroup && Math.abs(this.targetLeftDoorAngleDeg - this.currentLeftDoorAngleDeg) > 0.05) {
      const prevLeftAngle = this.currentLeftDoorAngleDeg;
      this.currentLeftDoorAngleDeg = this.stepDoorAngle(this.currentLeftDoorAngleDeg, this.targetLeftDoorAngleDeg, delta);
      this.leftDoorPivotGroup.rotation.y = -THREE.MathUtils.degToRad(this.currentLeftDoorAngleDeg);
      if (this.targetLeftDoorAngleDeg === 0 && prevLeftAngle > 0 && this.currentLeftDoorAngleDeg === 0) {
        this.onDoorClosed?.('left');
      }
    }

    if (!this.config.enabled || !this.config.isRunning) return;
    if (this.fanBladesGroup) {
      this.fanBladesGroup.rotation.z -= delta * 12.0;
    }
    if (this.airFlowMeshes.length > 0) {
      this.flowClock += delta * 2.8;
      this.airFlowMeshes.forEach((cone) => {
        const phase = cone.userData.phase || 0;
        const pulse = 0.5 + 0.5 * Math.sin(this.flowClock + phase);
        const mat = cone.material as THREE.MeshBasicMaterial;
        mat.opacity = 0.06 + pulse * 0.12;
        cone.position.z = (cone.userData.baseZ || 0.2) + pulse * 0.025;
      });
    }
  }
}
