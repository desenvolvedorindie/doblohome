import * as THREE from 'three';

/**
 * Conversor DC-DC selado (Step-Up / Step-Down) em carcaça trapezoidal de alumínio fundido.
 *
 * Dimensões conforme desenho técnico (unidades em metros):
 *  - X = largura total (W = 80 mm)
 *  - Y = comprimento da carcaça (L = 100 mm); saída dos 4 fios na extremidade -Y
 *  - Z = altura total (H = 39 mm); base plana/resina em -Z, aletas transversais em +Z
 * Furação de fixação: 4 furos Ø5 mm em 70 mm (largura) × 48 mm (comprimento: 26 + 48 + 26 mm).
 */
export class DcdcConverterBuilder {
  static readonly WIDTH_MM = 80;
  static readonly LENGTH_MM = 100;
  static readonly HEIGHT_MM = 39;
  static readonly HOLE_SPAN_X_MM = 70;
  static readonly HOLE_SPAN_Y_MM = 48; // 26 mm de cada extremidade
  static readonly HOLE_DIAMETER_MM = 5;
  static readonly LEAD_LENGTH_MM = 12;

  static createDcdcConverterMesh(options?: { includeLeads?: boolean }): THREE.Group {
    const includeLeads = options?.includeLeads ?? true;
    const mm = 0.001;
    const W = this.WIDTH_MM * mm;
    const L = this.LENGTH_MM * mm;
    const H = this.HEIGHT_MM * mm;
    const zBack = -H / 2;
    const zAt = (zMm: number) => zBack + zMm * mm;

    const g = new THREE.Group();
    g.name = 'DcdcConverter100x80x39';

    // Materiais (sem MaterialLibrary.init para compatibilidade com testes headless)
    const matAluCast = new THREE.MeshStandardMaterial({
      color: 0xa6acb5,
      metalness: 0.72,
      roughness: 0.42
    });
    const matAluGroove = new THREE.MeshStandardMaterial({
      color: 0x6f7681,
      metalness: 0.65,
      roughness: 0.56
    });
    const matAluBoss = new THREE.MeshStandardMaterial({
      color: 0xb4bac2,
      metalness: 0.68,
      roughness: 0.36
    });
    const matEpoxy = new THREE.MeshStandardMaterial({
      color: 0x15181c,
      metalness: 0.08,
      roughness: 0.78
    });
    const matHole = new THREE.MeshStandardMaterial({
      color: 0x07080a,
      metalness: 0.1,
      roughness: 0.92
    });
    const matWireRing = new THREE.MeshStandardMaterial({
      color: 0xd1d5db,
      metalness: 0.85,
      roughness: 0.25
    });

    const add = (
      geo: THREE.BufferGeometry,
      mat: THREE.Material,
      x: number,
      y: number,
      z: number,
      name: string,
      shadow = true
    ) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.name = name;
      m.castShadow = shadow;
      m.receiveShadow = true;
      g.add(m);
      return m;
    };

    // 1. Carcaça trapezoidal extrudada em alumínio fundido (80 × 100 × 34 mm base + 5 mm aletas)
    const flangeH = 3.8 * mm;
    const baseBodyTopMm = 34.0;
    const halfW = W / 2;
    const bodyBaseHalfW = 32.5 * mm;
    const bodyTopHalfW = 27.5 * mm;
    const bevel = 0.0; // sem bevel externo para preservar cota exata 80 × 100 × 39 mm

    const profile = new THREE.Shape();
    profile.moveTo(-halfW, 0);
    profile.lineTo(halfW, 0);
    profile.lineTo(halfW, flangeH);
    profile.lineTo(bodyBaseHalfW, flangeH);
    profile.lineTo(bodyTopHalfW, baseBodyTopMm * mm);
    profile.lineTo(-bodyTopHalfW, baseBodyTopMm * mm);
    profile.lineTo(-bodyBaseHalfW, flangeH);
    profile.lineTo(-halfW, flangeH);
    profile.closePath();

    const bodyGeo = new THREE.ExtrudeGeometry(profile, {
      depth: L,
      bevelEnabled: bevel > 0,
      curveSegments: 8
    });
    // Centraliza em Z da extrusão e gira para X=largura, Y=comprimento, Z=altura (0..34mm)
    bodyGeo.translate(0, 0, -L / 2);
    bodyGeo.rotateX(Math.PI / 2);
    bodyGeo.translate(0, 0, zBack);
    add(bodyGeo, matAluCast, 0, 0, 0, 'DcdcBody');

    // 2. Placa de resina preta (potting IP67) na face inferior (-Z)
    const backPotting = add(
      new THREE.PlaneGeometry(60 * mm, 92 * mm),
      matEpoxy,
      0,
      0,
      zBack - 0.0001,
      'DcdcBottomPotting',
      false
    );
    backPotting.rotation.y = Math.PI;

    // 3. Aletas transversais no topo (+Z, de 34 mm até 39 mm)
    const finCount = 11;
    const finSpanY = 96 * mm;
    const finThickY = 3.2 * mm;
    const finH = (this.HEIGHT_MM - baseBodyTopMm) * mm; // 5 mm exatos
    const finW = bodyTopHalfW * 2; // 55 mm
    const finZ = zAt(baseBodyTopMm) + finH / 2;

    // Leito escuro entre as aletas para contraste visual fiel à foto
    add(
      new THREE.BoxGeometry(finW - 1 * mm, finSpanY, 0.6 * mm),
      matAluGroove,
      0,
      0,
      zAt(baseBodyTopMm) + 0.3 * mm,
      'DcdcFinBed',
      false
    );

    const finGeo = new THREE.BoxGeometry(finW, finThickY, finH);
    for (let i = 0; i < finCount; i++) {
      const fy = -finSpanY / 2 + (i * finSpanY) / (finCount - 1);
      add(finGeo, matAluCast, 0, fy, finZ, `DcdcFin_${i}`);
    }

    // 4. Quatro nervuras laterais reforçadas nas paredes inclinadas (arremate fundido das extremidades)
    [-1, 1].forEach((sx) => {
      // Ombro sutil longitudinal acompanhando a base superior
      const railGeo = new THREE.BoxGeometry(2.6 * mm, L - 2 * mm, finH * 0.85);
      add(railGeo, matAluCast, sx * (bodyTopHalfW - 1.3 * mm), 0, finZ - finH * 0.075, `DcdcSideRail_${sx < 0 ? 'L' : 'R'}`, false);
    });

    // 5. Quatro pinos circulares em relevo (marcas de ejeção de fundição idênticas à foto)
    const bossGeo = new THREE.CylinderGeometry(3.4 * mm, 3.8 * mm, 1.0 * mm, 16);
    bossGeo.rotateX(Math.PI / 2);
    const bossPositions: Array<[number, number]> = [
      [0, 21.5 * mm],
      [0, -21.5 * mm],
      [-15.5 * mm, -41.5 * mm],
      [15.5 * mm, -41.5 * mm]
    ];
    bossPositions.forEach(([bx, by], i) => {
      add(bossGeo, matAluBoss, bx, by, zAt(this.HEIGHT_MM - 0.5), `DcdcCastBoss_${i}`, false);
    });

    // 6. Quatro furos de montagem Ø5 mm nas abas laterais (70 × 48 mm: 26/48/26 mm)
    const holeR = (this.HOLE_DIAMETER_MM / 2) * mm;
    const holeX = (this.HOLE_SPAN_X_MM / 2) * mm; // ±35 mm
    const holeY = (this.HOLE_SPAN_Y_MM / 2) * mm; // ±24 mm
    const holeGeo = new THREE.CylinderGeometry(holeR, holeR, flangeH + 0.4 * mm, 16);
    holeGeo.rotateX(Math.PI / 2);
    const recessGeo = new THREE.CylinderGeometry(4.2 * mm, 4.2 * mm, 12 * mm, 14);
    recessGeo.rotateX(Math.PI / 2);

    const screwMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.22 });
    const screwGeo = new THREE.CylinderGeometry(2.1 * mm, 2.1 * mm, 1.8 * mm, 12);
    screwGeo.rotateX(Math.PI / 2);

    [-1, 1].forEach((sx) => {
      [-1, 1].forEach((sy) => {
        const tag = `${sx < 0 ? 'L' : 'R'}_${sy < 0 ? 'B' : 'T'}`;
        // Furo escuro na aba
        const hole = add(holeGeo, matHole, sx * holeX, sy * holeY, zAt(1.9), `DcdcMountHole_${tag}`, false);
        hole.userData.isMountHole = true;
        // Nicho semicilíndrico de folga na lateral inclinada
        add(recessGeo, matAluGroove, sx * 31.2 * mm, sy * holeY, zAt(10), `DcdcMountRelief_${tag}`, false);
        // Parafuso cabeça panela assentado no furo (marcado como isScrew para filtro)
        const screw = add(screwGeo, screwMat, sx * holeX, sy * holeY, zAt(4.1), `DcdcMountScrew_${tag}`, false);
        screw.userData.isScrew = true;
      });
    });

    // 7. Bloco preto de resina epóxi (potting frontal) na extremidade -Y
    const pottingW = 36 * mm;
    const pottingHMm = 18;
    const pottingH = pottingHMm * mm;
    const pottingDepth = 1.6 * mm;
    const pottingCenterZ = zAt(2.2 + pottingHMm / 2);
    add(
      new THREE.BoxGeometry(pottingW, pottingDepth, pottingH),
      matEpoxy,
      0,
      -L / 2 + pottingDepth / 2,
      pottingCenterZ,
      'DcdcFrontPotting',
      false
    );

    // 8. Quatro saídas de fio coloridas (vista frontal de -Y com +Z para cima: Amarelo, Preto, Branco, Vermelho)
    const leads: Array<{ xMm: number; color: number; label: string }> = [
      { xMm: 12, color: 0xeab308, label: 'Yellow' }, // saída + (esquerda na vista frontal)
      { xMm: 4, color: 0x111827, label: 'Black' },   // saída -
      { xMm: -4, color: 0xf8fafc, label: 'White' },  // entrada -
      { xMm: -12, color: 0xdc2626, label: 'Red' }    // entrada + (direita na vista frontal)
    ];

    const leadLen = this.LEAD_LENGTH_MM * mm;
    const wireR = 1.75 * mm;
    const leadZ = zAt(10.5);
    const grommetGeo = new THREE.TorusGeometry(wireR + 0.55 * mm, 0.55 * mm, 8, 14);
    grommetGeo.rotateX(Math.PI / 2);

    leads.forEach((lead) => {
      const wireMat = new THREE.MeshStandardMaterial({
        color: lead.color,
        roughness: 0.55,
        metalness: 0.08
      });
      // Anel/grommet colorido faceado no bloco preto (face externa em -L/2)
      add(grommetGeo, wireMat, lead.xMm * mm, -L / 2 + 0.55 * mm, leadZ, `DcdcLeadGrommet_${lead.label}`, false);
      // Pontinha metálica/núcleo do terminal
      const coreGeo = new THREE.CylinderGeometry(wireR * 0.65, wireR * 0.65, 0.8 * mm, 12);
      add(coreGeo, matWireRing, lead.xMm * mm, -L / 2 + 0.4 * mm, leadZ, `DcdcLeadCore_${lead.label}`, false);

      if (includeLeads) {
        const wireGeo = new THREE.CylinderGeometry(wireR, wireR, leadLen, 12);
        add(wireGeo, wireMat, lead.xMm * mm, -L / 2 - leadLen / 2, leadZ, `DcdcLead_${lead.label}`);
      }
    });

    // 9. Metadados elétricos
    const meta = {
      isElectrical: true,
      isElectricalRoot: true,
      electricalType: 'dcdc_converter' as const,
      name: 'Conversor DC-DC 100×80×39 mm (IP67)',
      category: 'Conversão DC-DC',
      voltage: 'Entrada: 12V DC • Saída: 19V / 24V / 5V DC',
      current: '5A a 10A contínuos',
      material: 'Alumínio fundido aletado selado em resina epóxi (IP67)',
      dimensionsMm: { width: this.WIDTH_MM, height: this.LENGTH_MM, depth: this.HEIGHT_MM },
      mountingPatternMm: `${this.HOLE_SPAN_X_MM} × ${this.HOLE_SPAN_Y_MM} mm (4× Ø${this.HOLE_DIAMETER_MM} mm)`,
      features: [
        'Carcaça trapezoidal em alumínio fundido 100×80×39 mm',
        '11 aletas transversais de dissipação térmica',
        '4 furos Ø5 mm (70 mm × 48 mm · margens 26 mm)',
        'Vedação em resina epóxi com 4 fios codificados'
      ]
    };
    g.userData = meta;
    g.traverse((c) => {
      if ((c as THREE.Mesh).isMesh) {
        c.userData = { ...c.userData, ...meta, isElectricalRoot: false, electricalRoot: g };
      }
    });

    return g;
  }
}
