import * as THREE from 'three';
import { UnderbodyWaterTankConfig } from '../types';
import { DEFAULT_UNDERBODY_WATER_TANK_CONFIG } from './solar/SolarDefaults';
import { calculateUnderbodyWaterTankStats } from '../utils/underbodyWaterTankUtils';
import { MaterialLibrary } from './Materials';

/**
 * Subsistema 3D da Caixa d'Água no Espaço do Step (Sob o Assoalho Traseiro da Fiat Doblò Adventure).
 *
 * Na Fiat Doblò Adventure, o estepe fica montado na porta traseira, liberando o vão inferior
 * entre o eixo traseiro (Z ≈ -1.35m) e o para-choque traseiro (Z ≈ -2.05m), abaixo do assoalho (Y = 0.465m).
 *
 * Convenção de coordenadas da cena 3D:
 * - +Z: Dianteira | -Z: Traseira
 * - +X: Lado Motorista | -X: Lado Passageiro
 * - +Y: Cima (solo em Y = 0)
 */
export class UnderbodyWaterTankSystem {
  group: THREE.Group;
  config: UnderbodyWaterTankConfig;
  private contentGroup: THREE.Group;

  constructor(config?: Partial<UnderbodyWaterTankConfig>) {
    this.group = new THREE.Group();
    this.group.name = 'UnderbodyWaterTankSystem';
    this.config = { ...DEFAULT_UNDERBODY_WATER_TANK_CONFIG, ...(config || {}) };

    this.contentGroup = new THREE.Group();
    this.contentGroup.name = 'UnderbodyWaterTankMeshes';
    this.group.add(this.contentGroup);

    this.build();
  }

  setConfig(updates: Partial<UnderbodyWaterTankConfig>) {
    this.config = { ...this.config, ...updates };
    this.build();
  }

  private clearContent() {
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

  /**
   * Cria geometria extrudada de prisma retangular com cantos boleados no plano X-Z.
   */
  private createRoundedTankGeometry(widthM: number, heightM: number, lengthM: number, cornerRadiusM: number): THREE.ExtrudeGeometry {
    const hw = Math.max(0.05, widthM / 2);
    const hl = Math.max(0.05, lengthM / 2);
    const r = Math.min(cornerRadiusM, hw * 0.35, hl * 0.35);

    const shape = new THREE.Shape();
    shape.moveTo(-hw + r, -hl);
    shape.lineTo(hw - r, -hl);
    shape.quadraticCurveTo(hw, -hl, hw, -hl + r);
    shape.lineTo(hw, hl - r);
    shape.quadraticCurveTo(hw, hl, hw - r, hl);
    shape.lineTo(-hw + r, hl);
    shape.quadraticCurveTo(-hw, hl, -hw, hl - r);
    shape.lineTo(-hw, -hl + r);
    shape.quadraticCurveTo(-hw, -hl, -hw + r, -hl);

    const bevel = Math.min(0.012, heightM * 0.08);
    const extrudeDepth = Math.max(0.02, heightM - 2 * bevel);

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: extrudeDepth,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 3,
      curveSegments: 12,
    });

    // Extrude é ao longo de +Z; rotaciona para ficar vertical no eixo Y e centraliza
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, -extrudeDepth / 2, 0);
    geo.computeVertexNormals();
    return geo;
  }

  build() {
    this.clearContent();
    if (!this.config.enabled) return;

    const stats = calculateUnderbodyWaterTankStats(this.config);
    const { widthM, lengthM, heightM, centerXM, centerYM, centerZM, topYM, bottomYM } = stats;

    const mats = MaterialLibrary.materials;

    // Material principal do reservatório
    let tankMat: THREE.MeshStandardMaterial;
    if (stats.material === 'stainless') {
      tankMat = new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        roughness: 0.28,
        metalness: 0.85,
      });
    } else if (stats.material === 'aluminum') {
      tankMat = new THREE.MeshStandardMaterial({
        color: 0xcbd5e1,
        roughness: 0.35,
        metalness: 0.78,
      });
    } else {
      // PEAD Rotomoldado (azul petróleo / grafite escuro automotivo)
      tankMat = new THREE.MeshStandardMaterial({
        color: 0x162436,
        roughness: 0.52,
        metalness: 0.10,
      });
    }

    const strapMat = mats.stainlessHinge || new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.35,
      metalness: 0.80,
    });

    const brassMat = mats.kingboBrass || new THREE.MeshStandardMaterial({
      color: 0xd97706,
      roughness: 0.30,
      metalness: 0.80,
    });

    const waterAccentMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: new THREE.Color(0x0284c7),
      emissiveIntensity: 0.45,
      roughness: 0.20,
      metalness: 0.30,
    });

    const hoseMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.65,
      metalness: 0.10,
    });

    const tankGroup = new THREE.Group();
    tankGroup.name = 'UnderbodyWaterTankAssembly';

    const commonUserData: Record<string, any> = {
      isUnderbodyWaterTank: true,
      underbodyTankRoot: tankGroup,
      name: `Caixa d'Água do Step (${stats.usableLiters} L)`,
      category: '💧 Hidráulica • Espaço do Step (Sob o Assoalho)',
      barProfile: `${stats.widthMm} × ${stats.lengthMm} × ${stats.heightMm} mm`,
      capacity: `${stats.usableLiters} Litros úteis (${stats.grossLiters}L brutos) · Vão livre: ${stats.groundClearanceMm}mm`,
      material: stats.materialLabel,
      weightKg: stats.fullWeightKg,
      purpose: 'Reservatório de água limpa instalado no vão livre do estepe sob o assoalho traseiro da Doblò Adventure, mantendo o centro de gravidade baixo.'
    };
    tankGroup.userData = { ...commonUserData };

    // 1. Corpo principal do reservatório
    const tankGeo = this.createRoundedTankGeometry(widthM, heightM, lengthM, 0.045);
    const tankMesh = new THREE.Mesh(tankGeo, tankMat);
    tankMesh.position.set(centerXM, centerYM, centerZM);
    tankMesh.castShadow = true;
    tankMesh.receiveShadow = true;
    tankMesh.name = 'UnderbodyWaterTankBody';
    tankMesh.userData = { ...commonUserData };
    tankGroup.add(tankMesh);

    // 2. Faixa azul indicadora de nível de água na face traseira (-Z) e lateral
    const sightW = Math.min(0.28, widthM * 0.45);
    const sightH = Math.max(0.03, heightM * 0.55);
    const sightGeo = new THREE.BoxGeometry(sightW, sightH, 0.008);
    const sightMesh = new THREE.Mesh(sightGeo, waterAccentMat);
    sightMesh.position.set(centerXM, centerYM, centerZM - lengthM / 2 - 0.002);
    sightMesh.name = 'UnderbodyWaterTankSightStrip';
    sightMesh.userData = { ...commonUserData };
    tankGroup.add(sightMesh);

    // 3. 2× Cintas metálicas de fixação ao chassi (envolvendo o fundo e subindo até Y = 0.465m)
    const chassisMountY = 0.465;
    const strapThick = 0.004;
    const strapWidth = 0.035;
    const strapXPositions = [-widthM * 0.28, widthM * 0.28];

    strapXPositions.forEach((sx, idx) => {
      const strapGroup = new THREE.Group();
      strapGroup.name = `UnderbodyTankStrap_${idx + 1}`;

      // Trecho horizontal inferior sob o tanque
      const botGeo = new THREE.BoxGeometry(strapWidth, strapThick, lengthM + 0.03);
      const botMesh = new THREE.Mesh(botGeo, strapMat);
      botMesh.position.set(sx, bottomYM - strapThick / 2 - 0.002, centerZM);
      botMesh.castShadow = true;
      botMesh.userData = { ...commonUserData };
      strapGroup.add(botMesh);

      // Subidas verticais dianteira e traseira até as longarinas/assoalho
      const verticalH = chassisMountY - (bottomYM - strapThick);
      const vertCenterY = (bottomYM - strapThick) + verticalH / 2;

      [-1, 1].forEach((dir) => {
        const vertGeo = new THREE.BoxGeometry(strapWidth, verticalH, strapThick);
        const vertMesh = new THREE.Mesh(vertGeo, strapMat);
        vertMesh.position.set(sx, vertCenterY, centerZM + dir * (lengthM / 2 + 0.015));
        vertMesh.castShadow = true;
        vertMesh.userData = { ...commonUserData };
        strapGroup.add(vertMesh);

        // Aba de parafusamento no chassi
        const earGeo = new THREE.BoxGeometry(strapWidth, strapThick, 0.035);
        const earMesh = new THREE.Mesh(earGeo, strapMat);
        earMesh.position.set(sx, chassisMountY - strapThick / 2, centerZM + dir * (lengthM / 2 + 0.032));
        earMesh.userData = { ...commonUserData };
        strapGroup.add(earMesh);
      });

      tankGroup.add(strapGroup);
    });

    // 4. Bocal de Abastecimento (Entrada Ø38mm) no lado configurado
    const fillSign = this.config.fillSide === 'driver' ? 1 : -1; // +X motorista, -X passageiro
    const fillNeckGeo = new THREE.CylinderGeometry(0.020, 0.020, 0.09, 16);
    fillNeckGeo.rotateZ(fillSign * (Math.PI / 2 - 0.35));
    const fillNeckMesh = new THREE.Mesh(fillNeckGeo, hoseMat);
    fillNeckMesh.position.set(
      centerXM + fillSign * (widthM / 2 + 0.03),
      topYM - 0.035,
      centerZM - lengthM * 0.18
    );
    fillNeckMesh.userData = { ...commonUserData };
    tankGroup.add(fillNeckMesh);

    const fillCapGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.018, 16);
    fillCapGeo.rotateZ(fillSign * (Math.PI / 2 - 0.35));
    const fillCapMesh = new THREE.Mesh(fillCapGeo, waterAccentMat);
    fillCapMesh.position.set(
      centerXM + fillSign * (widthM / 2 + 0.072),
      topYM - 0.020,
      centerZM - lengthM * 0.18
    );
    fillCapMesh.userData = { ...commonUserData };
    tankGroup.add(fillCapMesh);

    // 5. Saída para Bomba 12V (Espigão Latão 1/2" na face dianteira +Z)
    const outletGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.045, 12);
    outletGeo.rotateX(Math.PI / 2);
    const outletMesh = new THREE.Mesh(outletGeo, brassMat);
    outletMesh.position.set(centerXM + widthM * 0.20, bottomYM + 0.035, centerZM + lengthM / 2 + 0.02);
    outletMesh.userData = { ...commonUserData };
    tankGroup.add(outletMesh);

    // 6. Respiro 10mm (superior)
    const ventGeo = new THREE.CylinderGeometry(0.007, 0.007, 0.03, 10);
    const ventMesh = new THREE.Mesh(ventGeo, brassMat);
    ventMesh.position.set(centerXM - widthM * 0.22, topYM + 0.012, centerZM + lengthM * 0.20);
    ventMesh.userData = { ...commonUserData };
    tankGroup.add(ventMesh);

    // 7. Dreno Inferior de Limpeza (Latão 1/2" no fundo)
    const drainGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.024, 12);
    const drainMesh = new THREE.Mesh(drainGeo, brassMat);
    drainMesh.position.set(centerXM, bottomYM - 0.012, centerZM - lengthM * 0.25);
    drainMesh.userData = { ...commonUserData };
    tankGroup.add(drainMesh);

    this.contentGroup.add(tankGroup);
  }
}
