import * as THREE from 'three';
import { HumanFigureGender, HumanFigureItem, DEFAULT_HUMAN_FIGURES } from '../types';

/**
 * Cores temáticas PBR dos bonecos de referência por tipo
 */
const FIGURE_THEME_COLORS: Record<HumanFigureGender, { body: number; dim: number; label: string }> = {
  man: { body: 0x6366f1, dim: 0x818cf8, label: 'Homem' },
  woman: { body: 0xec4899, dim: 0xf472b6, label: 'Mulher' },
  child: { body: 0x10b981, dim: 0x34d399, label: 'Criança' },
};

/**
 * Construtor dos Bonecos de Referência de Escala Humana (Estilo Manequim 3D).
 * Suporta até 3 bonecos em cena simultaneamente com escolha de gênero e idade:
 * - Homem (👨)
 * - Mulher (👩)
 * - Criança (🧒)
 * Cada boneco possui proporções anatômicas estilizadas, cores distintas e cota vertical individual.
 */
export class HumanFigureBuilder {
  group: THREE.Group;
  private figures: HumanFigureItem[] = [...DEFAULT_HUMAN_FIGURES];
  private positionX: number = -1.85;
  /** Wrapper do boneco sentado no banco giratório do passageiro (acompanha o giro do banco) */
  private passengerSeatedWrapper: THREE.Group | null = null;

  // Assentos da cabine (coordenadas da cena): pivô do banco, altura do assento e quadril relativo ao pivô
  private static readonly SEAT_SPOTS = [
    { pivot: [0.432, 0, 0.047] as [number, number, number], seatTopY: 0.62, hipZ: -0.12 },   // Motorista (+X)
    { pivot: [-0.414, 0, 0.047] as [number, number, number], seatTopY: 0.62, hipZ: -0.12 },  // Passageiro (-X) — giratório
    { pivot: [0.0, 0, -0.95] as [number, number, number], seatTopY: 0.55, hipZ: 0.0 },       // 3º ocupante: banco improvisado no corredor
  ];
  private static readonly CABIN_FLOOR_Y = 0.33;

  constructor() {
    this.group = new THREE.Group();
    this.group.name = 'HumanFiguresGroup';

    this.buildFigures(this.figures);
  }

  /**
   * Retorna a lista atual de bonecos configurados.
   */
  getFigures(): HumanFigureItem[] {
    return [...this.figures];
  }

  /**
   * Define e reconstrói todos os bonecos (suporta de 1 a 3 bonecos).
   */
  setFigures(figures: HumanFigureItem[]) {
    this.figures = (figures && figures.length > 0) ? figures.slice(0, 3) : [...DEFAULT_HUMAN_FIGURES];
    this.buildFigures(this.figures);
  }

  /**
   * Compatibilidade com versão anterior: altera a altura do primeiro boneco.
   */
  setHeight(heightM: number) {
    if (this.figures.length > 0) {
      this.figures[0].heightM = heightM;
    } else {
      this.figures = [{ id: 'fig-1', type: 'man', heightM }];
    }
    this.buildFigures(this.figures);
  }

  /**
   * Compatibilidade com versão anterior.
   */
  build(heightM: number) {
    this.setHeight(heightM);
  }

  /**
   * Reconstrói as malhas 3D de todos os bonecos cadastrados (até 3).
   */
  buildFigures(figures: HumanFigureItem[]) {
    // 1. Limpa nós anteriores e descarta recursos
    while (this.group.children.length > 0) {
      const child = this.group.children[0] as any;
      this.group.remove(child);
      child.traverse?.((obj: any) => {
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

    const count = Math.max(1, Math.min(3, figures.length));
    const list = figures.slice(0, count);
    this.passengerSeatedWrapper = null;

    // 2. Constrói cada boneco: em pé (lado a lado à esquerda da Doblò) ou sentado dentro do carro
    let standingSlot = 0;
    list.forEach((fig, idx) => {
      if (fig.pose === 'seated') {
        const spot = HumanFigureBuilder.SEAT_SPOTS[idx] || HumanFigureBuilder.SEAT_SPOTS[2];
        const wrapper = new THREE.Group();
        wrapper.name = `HumanFigureSeatedWrapper_${idx}`;
        wrapper.position.set(spot.pivot[0], spot.pivot[1], spot.pivot[2]);
        const seated = this._createSeatedFigureMesh(fig, idx, spot.seatTopY);
        seated.position.set(0, spot.seatTopY, spot.hipZ - spot.pivot[2]);
        wrapper.add(seated);
        this.group.add(wrapper);
        if (idx === 1) this.passengerSeatedWrapper = wrapper;
        return;
      }
      const figGroup = this._createSingleFigureMesh(fig, idx);
      // Espaçamento de 60 cm entre bonecos no eixo X
      const posX = this.positionX - (standingSlot * 0.60);
      standingSlot++;
      const posZ = 0.30;
      figGroup.position.set(posX, 0, posZ);
      this.group.add(figGroup);
    });
  }

  /**
   * Faz o boneco sentado no banco do passageiro acompanhar o giro do banco (0° = frente, 180° = trás).
   */
  setSeatedPassengerAngleDeg(deg: number) {
    if (this.passengerSeatedWrapper) {
      this.passengerSeatedWrapper.rotation.y = -(deg * Math.PI) / 180;
    }
  }

  /**
   * Constrói um boneco sentado. Origem local = ponto do quadril sobre o assento, rosto voltado para +Z.
   */
  private _createSeatedFigureMesh(fig: HumanFigureItem, index: number, seatTopY: number): THREE.Group {
    const g = new THREE.Group();
    g.name = `HumanFigureSeated_${index}_${fig.type}`;

    const type: HumanFigureGender = fig.type || 'man';
    const theme = FIGURE_THEME_COLORS[type] || FIGURE_THEME_COLORS.man;
    const H = Math.max(0.65, Math.min(2.30, fig.heightM || 1.75));
    const mat = new THREE.MeshStandardMaterial({ color: theme.body, roughness: 0.40, metalness: 0.08 });

    let sc: number, headR: number, torsoR: number, torsoBottomFactor: number, armR: number, legR: number, legSpacingFactor: number;
    if (type === 'child') {
      sc = H / 1.15; headR = 0.130 * sc; torsoR = 0.125 * sc; torsoBottomFactor = 0.44; armR = 0.035 * sc; legR = 0.052 * sc; legSpacingFactor = 0.070;
    } else if (type === 'woman') {
      sc = H / 1.65; headR = 0.108 * sc; torsoR = 0.138 * sc; torsoBottomFactor = 0.48; armR = 0.038 * sc; legR = 0.062 * sc; legSpacingFactor = 0.080;
    } else {
      sc = H / 1.75; headR = 0.115 * sc; torsoR = 0.155 * sc; torsoBottomFactor = 0.47; armR = 0.046 * sc; legR = 0.070 * sc; legSpacingFactor = 0.092;
    }

    const add = (geo: THREE.BufferGeometry, x: number, y: number, z: number) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.castShadow = true;
      g.add(m);
      return m;
    };

    // Parte superior: mesma proporção do boneco em pé, deslocada para o quadril ficar sobre o assento
    const hipY = legR; // quadril apoiado na superfície do assento
    const torsoBottomYStd = torsoBottomFactor * H;
    const shift = hipY - torsoBottomYStd; // y_sentado = y_em_pé + shift

    const headCenterYStd = H - headR;
    add(new THREE.SphereGeometry(headR, 24, 20), 0, headCenterYStd + shift, 0);

    const torsoTopYStd = headCenterYStd - headR - 0.02 * sc;
    const torsoHeight = torsoTopYStd - torsoBottomYStd;
    const torsoCylLen = Math.max(0.04, torsoHeight - 2 * torsoR);
    add(new THREE.CapsuleGeometry(torsoR, torsoCylLen, 12, 24), 0, (torsoTopYStd + torsoBottomYStd) / 2 + shift, 0);

    const neckBottomYStd = torsoTopYStd - 0.02 * sc;
    const neckTopYStd = headCenterYStd - headR * 0.75;
    const neckH = Math.max(0.02, neckTopYStd - neckBottomYStd);
    const neckR = 0.05 * sc;
    add(new THREE.CylinderGeometry(neckR, neckR * 1.15, neckH, 16), 0, (neckTopYStd + neckBottomYStd) / 2 + shift, 0);

    // Braços: descem do ombro até repousar sobre as coxas
    const armTopY = torsoTopYStd - 0.035 * sc + shift;
    const armBottomY = hipY + legR * 0.9;
    const armHeight = Math.max(0.1, armTopY - armBottomY);
    const armCylLen = Math.max(0.04, armHeight - 2 * armR);
    const armSpacingX = torsoR + armR + 0.02 * sc;
    const armGeo = new THREE.CapsuleGeometry(armR, armCylLen, 10, 20);
    add(armGeo, armSpacingX, (armTopY + armBottomY) / 2, 0);
    add(armGeo, -armSpacingX, (armTopY + armBottomY) / 2, 0);

    // Pernas: coxa do quadril ao joelho (inclinada se necessário) + canela vertical até o piso da cabine
    const floorRelY = HumanFigureBuilder.CABIN_FLOOR_Y - seatTopY;
    const shinLen = 0.285 * H;
    const thighLen = 0.245 * H;
    const kneeY = Math.max(hipY, floorRelY + shinLen);
    const dy = kneeY - hipY;
    const kneeZ = Math.sqrt(Math.max(0.0001, thighLen * thighLen - dy * dy));
    const legSpacingX = legSpacingFactor * sc;

    const thighCylLen = Math.max(0.02, thighLen - 2 * legR);
    const thighGeo = new THREE.CapsuleGeometry(legR, thighCylLen, 10, 20);
    const thighAngle = Math.atan2(dy, kneeZ); // sobe em direção ao joelho
    [-1, 1].forEach((side) => {
      const thigh = add(thighGeo, side * legSpacingX, hipY + dy / 2, kneeZ / 2);
      // Capsule é vertical (eixo Y): gira para alinhar com a direção quadril -> joelho
      thigh.rotation.x = Math.PI / 2 - thighAngle;
    });

    const shinTotal = Math.max(0.1, kneeY - floorRelY);
    const shinCylLen = Math.max(0.04, shinTotal - 2 * legR);
    const shinGeo = new THREE.CapsuleGeometry(legR * 0.92, shinCylLen, 10, 20);
    [-1, 1].forEach((side) => {
      add(shinGeo, side * legSpacingX, floorRelY + shinTotal / 2, kneeZ);
    });

    return g;
  }

  /**
   * Constrói a geometria completa de um boneco individual estilizado.
   */
  private _createSingleFigureMesh(fig: HumanFigureItem, index: number): THREE.Group {
    const singleGroup = new THREE.Group();
    singleGroup.name = `HumanFigure_${index}_${fig.type}`;

    const type: HumanFigureGender = fig.type || 'man';
    const theme = FIGURE_THEME_COLORS[type] || FIGURE_THEME_COLORS.man;
    const H = Math.max(0.65, Math.min(2.30, fig.heightM || 1.75));

    // Material PBR acetinado na cor do tipo
    const mat = new THREE.MeshStandardMaterial({
      color: theme.body,
      roughness: 0.40,
      metalness: 0.08,
      transparent: false,
    });

    // ─────────────────────────────────────────────────────────────
    // Proporções estilizadas específicas por tipo
    // ─────────────────────────────────────────────────────────────
    let sc: number;
    let headR: number;
    let torsoR: number;
    let torsoBottomFactor: number;
    let armR: number;
    let armBottomFactor: number;
    let legR: number;
    let legSpacingFactor: number;

    if (type === 'child') {
      // Criança: Cabeça proporcionalmente maior (~1/5 da altura) e membros compactos
      sc = H / 1.15;
      headR = 0.130 * sc;
      torsoR = 0.125 * sc;
      torsoBottomFactor = 0.44;
      armR = 0.035 * sc;
      armBottomFactor = 0.38;
      legR = 0.052 * sc;
      legSpacingFactor = 0.070;
    } else if (type === 'woman') {
      // Mulher: Ombros mais delicados, torso proporcional e membros esguios
      sc = H / 1.65;
      headR = 0.108 * sc;
      torsoR = 0.138 * sc;
      torsoBottomFactor = 0.48;
      armR = 0.038 * sc;
      armBottomFactor = 0.42;
      legR = 0.062 * sc;
      legSpacingFactor = 0.080;
    } else {
      // Homem: Ombros largos e silhueta imponente
      sc = H / 1.75;
      headR = 0.115 * sc;
      torsoR = 0.155 * sc;
      torsoBottomFactor = 0.47;
      armR = 0.046 * sc;
      armBottomFactor = 0.40;
      legR = 0.070 * sc;
      legSpacingFactor = 0.092;
    }

    // ─────────────────────────────────────────────────────────────
    // 1. CABEÇA & PESCOÇO
    // ─────────────────────────────────────────────────────────────
    const headCenterY = H - headR; // Topo exato em Y = H
    const headGeo = new THREE.SphereGeometry(headR, 24, 20);
    const headMesh = new THREE.Mesh(headGeo, mat);
    headMesh.position.set(0, headCenterY, 0);
    headMesh.castShadow = true;
    singleGroup.add(headMesh);

    // ─────────────────────────────────────────────────────────────
    // 2. TORSO (Cápsula Arredondada Única)
    // ─────────────────────────────────────────────────────────────
    const torsoTopY = headCenterY - headR - 0.02 * sc;
    const torsoBottomY = torsoBottomFactor * H;
    const torsoHeightTotal = torsoTopY - torsoBottomY;
    const torsoCylinderLen = Math.max(0.04, torsoHeightTotal - 2 * torsoR);
    const torsoCenterY = (torsoTopY + torsoBottomY) / 2;

    const torsoGeo = new THREE.CapsuleGeometry(torsoR, torsoCylinderLen, 12, 24);
    const torsoMesh = new THREE.Mesh(torsoGeo, mat);
    torsoMesh.position.set(0, torsoCenterY, 0);
    torsoMesh.castShadow = true;
    singleGroup.add(torsoMesh);

    // Pescoço de conexão sólido (garante que a cabeça NUNCA flutue)
    const neckBottomY = torsoTopY - 0.02 * sc;
    const neckTopY = headCenterY - headR * 0.75;
    const neckHeight = Math.max(0.02, neckTopY - neckBottomY);
    const neckR = 0.05 * sc;
    const neckGeo = new THREE.CylinderGeometry(neckR, neckR * 1.15, neckHeight, 16);
    const neckMesh = new THREE.Mesh(neckGeo, mat);
    neckMesh.position.set(0, (neckTopY + neckBottomY) / 2, 0);
    neckMesh.castShadow = true;
    singleGroup.add(neckMesh);

    // ─────────────────────────────────────────────────────────────
    // 3. BRAÇOS (Duas cápsulas verticais longas)
    // ─────────────────────────────────────────────────────────────
    const armTopY = torsoTopY - 0.035 * sc;
    const armBottomY = armBottomFactor * H;
    const armHeightTotal = armTopY - armBottomY;
    const armCylinderLen = Math.max(0.04, armHeightTotal - 2 * armR);
    const armCenterY = (armTopY + armBottomY) / 2;
    const armSpacingX = torsoR + armR + 0.02 * sc;

    const armGeo = new THREE.CapsuleGeometry(armR, armCylinderLen, 10, 20);

    const leftArm = new THREE.Mesh(armGeo, mat);
    leftArm.position.set(armSpacingX, armCenterY, 0);
    leftArm.castShadow = true;
    singleGroup.add(leftArm);

    const rightArm = new THREE.Mesh(armGeo, mat);
    rightArm.position.set(-armSpacingX, armCenterY, 0);
    rightArm.castShadow = true;
    singleGroup.add(rightArm);

    // ─────────────────────────────────────────────────────────────
    // 4. PERNAS (Duas cápsulas verticais — pés tocam o solo em Y = 0)
    // ─────────────────────────────────────────────────────────────
    const legTopY = torsoBottomY + torsoR * 0.65;
    const legBottomY = 0;
    const legHeightTotal = legTopY - legBottomY;
    const legCylinderLen = Math.max(0.04, legHeightTotal - 2 * legR);
    const legCenterY = legHeightTotal / 2;
    const legSpacingX = legSpacingFactor * sc;

    const legGeo = new THREE.CapsuleGeometry(legR, legCylinderLen, 10, 20);

    const leftLeg = new THREE.Mesh(legGeo, mat);
    leftLeg.position.set(legSpacingX, legCenterY, 0);
    leftLeg.castShadow = true;
    singleGroup.add(leftLeg);

    const rightLeg = new THREE.Mesh(legGeo, mat);
    rightLeg.position.set(-legSpacingX, legCenterY, 0);
    rightLeg.castShadow = true;
    singleGroup.add(rightLeg);

    // ─────────────────────────────────────────────────────────────
    // 5. DISCO DE CONTATO / SOMBRA SUAVE NO CHÃO
    // ─────────────────────────────────────────────────────────────
    const shadowGeo = new THREE.CircleGeometry(0.24 * sc, 24);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.22,
      depthWrite: false
    });
    const shadow = new THREE.Mesh(shadowGeo, shadowMat);
    shadow.position.set(0, 0.002, 0);
    singleGroup.add(shadow);

    // ─────────────────────────────────────────────────────────────
    // 6. LINHA DE COTA E MEDIÇÃO VERTICAL
    // ─────────────────────────────────────────────────────────────
    this._addHeightDimension(singleGroup, H, armSpacingX + armR + 0.07, theme.dim);

    return singleGroup;
  }

  /**
   * Linha de cota gráfica indicando a altura total medida em metros.
   */
  private _addHeightDimension(parent: THREE.Group, H: number, dimX: number, colorHex: number) {
    const dimPoints = [
      new THREE.Vector3(dimX, 0, 0),
      new THREE.Vector3(dimX, H, 0),
    ];
    const lineMat = new THREE.LineBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.85,
    });
    const lineGeo = new THREE.BufferGeometry().setFromPoints(dimPoints);
    const line = new THREE.Line(lineGeo, lineMat);
    parent.add(line);

    // Tick no topo
    const topTick = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(dimX - 0.04, H, 0),
        new THREE.Vector3(dimX + 0.04, H, 0),
      ]),
      lineMat
    );
    parent.add(topTick);

    // Tick na base
    const botTick = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(dimX - 0.04, 0, 0),
        new THREE.Vector3(dimX + 0.04, 0, 0),
      ]),
      lineMat
    );
    parent.add(botTick);
  }

  setPositionX(x: number) {
    this.positionX = x;
    this.buildFigures(this.figures);
  }

  setVisible(visible: boolean) {
    this.group.visible = visible;
  }
}
