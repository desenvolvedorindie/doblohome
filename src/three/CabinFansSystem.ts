import * as THREE from 'three';
import { CabinFansConfig } from '../types/cabinFans';

/**
 * Modelo 3D físico de 2 Ventiladores Automotivos 12V/24V com Garra (MCS Brasil · Ø17 cm × 20 cm):
 * - Grade cromada circular com miolo metálico e centro laranja
 * - 3 pás azuis rotativas (animadas quando `isRunning` está ativo)
 * - Carcaça traseira do motor bege/off-white + haste cromada + presilha/garra preta
 */
export class CabinFansSystem {
  public group: THREE.Group;
  private meshesGroup: THREE.Group;
  private bladePivots: THREE.Group[] = [];
  public config: CabinFansConfig;

  constructor(config: CabinFansConfig) {
    this.config = { ...config };
    this.group = new THREE.Group();
    this.group.name = 'CabinFansSystemGroup';
    this.meshesGroup = new THREE.Group();
    this.group.add(this.meshesGroup);
    this.build();
  }

  public setConfig(config: Partial<CabinFansConfig>) {
    this.config = { ...this.config, ...config };
    this.build();
  }

  public updateAnimation(delta: number) {
    if (!this.config.enabled || !this.config.isRunning || this.bladePivots.length === 0) return;
    const speed = 16; // rad/s
    for (const pivot of this.bladePivots) {
      pivot.rotation.z -= speed * Math.min(delta, 0.05);
    }
  }

  public build() {
    while (this.meshesGroup.children.length > 0) {
      const child = this.meshesGroup.children[0] as THREE.Mesh;
      this.meshesGroup.remove(child);
      if (child.geometry) child.geometry.dispose();
      if (child.material) {
        if (Array.isArray(child.material)) child.material.forEach((m) => m.dispose());
        else child.material.dispose();
      }
    }
    this.bladePivots = [];

    if (!this.config.enabled) return;

    const diamM = (this.config.diameterMm || 170) / 1000;
    const radius = diamM / 2; // 0.085 m
    const totalWatts = (this.config.powerWattsEach || 12) * (this.config.quantity || 2);
    const nominalAmps = +(totalWatts / (this.config.voltage || 12.8)).toFixed(1);
    const dailyWh = Math.round(totalWatts * (this.config.dailyHours || 6));

    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.88, roughness: 0.22 });
    const blueBladeMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.38, metalness: 0.08, side: THREE.DoubleSide });
    const motorCreamMat = new THREE.MeshStandardMaterial({ color: 0xe7e0d0, roughness: 0.65, metalness: 0.05 });
    const clipBlackMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.78, metalness: 0.12 });
    const orangeLogoMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });

    const buildSingleFan = (index: number, pos: [number, number, number], yaw: number, pitch: number) => {
      const hoverData = {
        isCabinFan: true,
        isElectrical: true,
        electricalType: 'Ventilador 12V/24V Garra',
        name: `Ventilador Automotivo 12V #${index + 1} (Ø17 cm · Garra)`,
        partLabel: `Ventilador 12V #${index + 1}`,
        category: '🌀 Ventilação & Elétrica 12V',
        voltage: '12V / 24V DC (Plugue 12V c/ fio 135 cm)',
        power: `${this.config.powerWattsEach || 12}W cada (${totalWatts}W o par)`,
        current: `~${nominalAmps} A @ 12.8V (2 un.)`,
        capacity: `${this.config.dailyHours || 6}h/dia (${dailyWh} Wh/dia total)`,
        material: `Grade Ø17 cm × 20 cm altura · 3 Pás Azuis · Garra Preta (${this.config.weightKgEach || 0.45} kg)`,
        purpose: 'Ventilador automotivo com garra de fixação rápida e interruptor no cabo.',
      };

      const fanRoot = new THREE.Group();
      fanRoot.position.set(pos[0], pos[1], pos[2]);
      fanRoot.rotation.order = 'YXZ';
      fanRoot.rotation.y = yaw;
      fanRoot.rotation.x = pitch;
      fanRoot.userData = { ...hoverData, isElectricalRoot: true };

      // 1. Garra / Presilha preta (base)
      const clipLower = new THREE.Mesh(new THREE.BoxGeometry(0.050, 0.012, 0.085), clipBlackMat);
      clipLower.position.set(0, 0.006, 0);
      clipLower.userData = { ...hoverData };
      fanRoot.add(clipLower);

      const clipUpper = new THREE.Mesh(new THREE.BoxGeometry(0.050, 0.012, 0.082), clipBlackMat);
      clipUpper.position.set(0, 0.024, 0);
      clipUpper.rotation.x = 0.14;
      clipUpper.userData = { ...hoverData };
      fanRoot.add(clipUpper);

      // Haste cromada até o motor
      const neck = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.045, 0.010), chromeMat);
      neck.position.set(0, 0.048, -0.010);
      neck.userData = { ...hoverData };
      fanRoot.add(neck);

      // 2. Cabeça do ventilador (eixo em Y = 0.048 + 0.070 = 0.118 m)
      const headGroup = new THREE.Group();
      headGroup.position.set(0, 0.115, 0);

      // Motor traseiro bege/off-white
      const motorBox = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.062, 0.046), motorCreamMat);
      motorBox.position.set(0, 0, -0.028);
      motorBox.castShadow = true;
      motorBox.userData = { ...hoverData };
      headGroup.add(motorBox);

      // Anel externo da grade cromada (frontal + traseiro)
      const outerRing = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.003, 10, 28), chromeMat);
      outerRing.position.set(0, 0, 0.012);
      outerRing.userData = { ...hoverData };
      headGroup.add(outerRing);

      const backRing = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.96, 0.0025, 8, 24), chromeMat);
      backRing.position.set(0, 0, -0.006);
      backRing.userData = { ...hoverData };
      headGroup.add(backRing);

      // Fios radiais simples da grade frontal
      for (let i = 0; i < 6; i++) {
        const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.0012, 0.0012, radius * 2, 6), chromeMat);
        spoke.rotation.z = (i * Math.PI) / 6;
        spoke.position.set(0, 0, 0.016);
        headGroup.add(spoke);
      }

      // Miolo central cromado + detalhe laranja
      const hubCap = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, 0.008, 16), chromeMat);
      hubCap.rotation.x = Math.PI / 2;
      hubCap.position.set(0, 0, 0.017);
      hubCap.userData = { ...hoverData };
      headGroup.add(hubCap);

      const orangeDot = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.003, 12), orangeLogoMat);
      orangeDot.rotation.x = Math.PI / 2;
      orangeDot.position.set(0, 0, 0.021);
      headGroup.add(orangeDot);

      // 3 Pás Azuis rotativas
      const bladesPivot = new THREE.Group();
      bladesPivot.position.set(0, 0, 0.004);
      const bladeGeo = new THREE.BoxGeometry(0.036, radius * 0.78, 0.003);
      for (let b = 0; b < 3; b++) {
        const armGroup = new THREE.Group();
        armGroup.rotation.z = (b * Math.PI * 2) / 3;
        const blade = new THREE.Mesh(bladeGeo, blueBladeMat);
        blade.position.set(0, radius * 0.44, 0);
        blade.rotation.y = 0.35; // passo aerodinâmico da pá
        blade.userData = { ...hoverData };
        armGroup.add(blade);
        bladesPivot.add(armGroup);
      }
      this.bladePivots.push(bladesPivot);
      headGroup.add(bladesPivot);

      fanRoot.add(headGroup);
      this.meshesGroup.add(fanRoot);
    };

    // Posicionamentos pré-definidos dos 2 ventiladores dentro da Doblò
    if (this.config.mountPreset === 'dashboard') {
      // Presos nas saídas de ar / painel dianteiro
      buildSingleFan(0, [0.38, 1.02, 0.92], Math.PI, -0.08);
      buildSingleFan(1, [-0.38, 1.02, 0.92], Math.PI, -0.08);
    } else if (this.config.mountPreset === 'rear_bed') {
      // Na parte traseira / cama apontando para a frente
      buildSingleFan(0, [0.60, 1.38, -1.45], -0.35, 0.12);
      buildSingleFan(1, [-0.60, 1.38, -1.45], 0.35, 0.12);
    } else {
      // 'camper_sides' (padrão): presos nas laterais internas do baú/teto apontando para o centro da cabine
      buildSingleFan(0, [0.64, 1.42, -0.35], -Math.PI / 2, 0.12);
      buildSingleFan(1, [-0.64, 1.42, -0.35], Math.PI / 2, 0.12);
    }
  }
}
