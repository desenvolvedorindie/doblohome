import * as THREE from 'three';
import { TV_MONITOR_PRESETS, TvMonitorConfig } from '../types/tvMonitor';

/**
 * Modelo 3D físico da TV / Monitor (padrão LG 24MS500-B: 539,9 × 321,4 × 56,2 mm)
 * com suporte articulado VESA 75×75 mm montado no interior da Fiat Doblò.
 */
export class TvMonitorSystem {
  public group: THREE.Group;
  private meshesGroup: THREE.Group;
  public config: TvMonitorConfig;

  constructor(config: TvMonitorConfig) {
    this.config = { ...config };
    this.group = new THREE.Group();
    this.group.name = 'TvMonitorSystemGroup';
    this.meshesGroup = new THREE.Group();
    this.group.add(this.meshesGroup);
    this.build();
  }

  public setConfig(config: Partial<TvMonitorConfig>) {
    this.config = { ...this.config, ...config };
    this.build();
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

    if (!this.config.enabled) return;

    const preset = TV_MONITOR_PRESETS.find((p) => p.id === this.config.modelId) || TV_MONITOR_PRESETS[0];
    const w = preset.widthMm / 1000;
    const h = preset.heightMm / 1000;
    const d = preset.depthMm / 1000;

    const watts = this.config.powerWatts || preset.powerWatts;
    const voltage = this.config.voltage || 12.8;
    const nominalAmps = +(watts / voltage).toFixed(1);
    const dailyWh = Math.round(watts * (this.config.dailyHours || 3));

    const hoverData = {
      isTvMonitor: true,
      isElectrical: true,
      electricalType: 'TV / Monitor VESA',
      name: preset.name,
      partLabel: preset.name,
      category: '🖥️ Entretenimento & Elétrica',
      voltage: preset.voltageText,
      power: `${watts}W típicos`,
      current: `~${nominalAmps} A @ 12.8V`,
      capacity: `${this.config.dailyHours || 3}h/dia (${dailyWh} Wh/dia) · VESA ${preset.vesaMm}`,
      material: `Painel ${preset.inches}" IPS · ${Math.round(preset.widthMm)} × ${Math.round(preset.heightMm)} × ${Math.round(preset.depthMm)} mm (${preset.weightKg} kg)`,
      purpose: preset.description,
    };

    const chassisMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.55, metalness: 0.15 });
    const bezelMat = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.4, metalness: 0.2 });
    const bracketMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.78 });
    const screenMat = this.config.isOn
      ? new THREE.MeshStandardMaterial({
          color: 0x0f172a,
          emissive: new THREE.Color(0x0ea5e9),
          emissiveIntensity: 0.28,
          roughness: 0.18,
          metalness: 0.08,
        })
      : new THREE.MeshStandardMaterial({
          color: 0x05070c,
          roughness: 0.15,
          metalness: 0.12,
        });
    const logoMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.3, metalness: 0.6 });
    const ledMat = new THREE.MeshBasicMaterial({ color: this.config.isOn ? 0x38bdf8 : 0xef4444 });

    // Posição base do suporte na parede/teto da Doblò
    const mountY = Math.max(0.75, Math.min(1.68, (this.config.offsetYMm || 1380) / 1000));
    const mountZ = Math.max(-1.60, Math.min(0.45, (this.config.offsetZMm ?? -450) / 1000));
    const fineX = (this.config.offsetXMm || 0) / 1000;

    let wallX = 0.71 + fineX;
    let baseYaw = -Math.PI / 2; // Aponta tela para -X (interior da van)
    if (this.config.mountPreset === 'right_wall') {
      wallX = -0.71 + fineX;
      baseYaw = Math.PI / 2; // Aponta tela para +X
    } else if (this.config.mountPreset === 'cabin_overhead') {
      wallX = fineX;
      baseYaw = Math.PI; // Aponta tela para -Z (para a cama/traseira)
    }

    const rootPivot = new THREE.Group();
    rootPivot.position.set(wallX, mountY, mountZ);
    rootPivot.rotation.y = baseYaw;
    rootPivot.userData = { ...hoverData, isElectricalRoot: true };

    // 1. Placa de fixação na parede/estrutura + braço articulado VESA
    const wallPlate = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.010), bracketMat);
    wallPlate.position.set(0, 0, 0.005);
    wallPlate.castShadow = true;
    wallPlate.userData = { ...hoverData };
    rootPivot.add(wallPlate);

    const armLen = 0.075;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.026, armLen), bracketMat);
    arm.position.set(0, 0, 0.010 + armLen / 2);
    arm.castShadow = true;
    arm.userData = { ...hoverData };
    rootPivot.add(arm);

    // 2. Pivô articulado da tela (Giro + Inclinação)
    const screenPivot = new THREE.Group();
    screenPivot.position.set(0, 0, 0.010 + armLen);
    screenPivot.rotation.order = 'YXZ';
    screenPivot.rotation.y = ((this.config.swivelDeg || 0) * Math.PI) / 180;
    screenPivot.rotation.x = ((this.config.tiltDeg || 0) * Math.PI) / 180;

    // Placa VESA 75×75 mm
    const vesaPlate = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.085, 0.008), bracketMat);
    vesaPlate.position.set(0, 0, 0.004);
    vesaPlate.userData = { ...hoverData };
    screenPivot.add(vesaPlate);

    // Corpo traseiro escalonado do LG 24MS500-B (parte fina superior + caixa eletrônica inferior)
    const panelBack = new THREE.Mesh(new THREE.BoxGeometry(w, h, d * 0.42), chassisMat);
    panelBack.position.set(0, 0, 0.008 + d * 0.21);
    panelBack.castShadow = true;
    panelBack.receiveShadow = true;
    panelBack.userData = { ...hoverData };
    screenPivot.add(panelBack);

    const electronicsBox = new THREE.Mesh(new THREE.BoxGeometry(w * 0.56, h * 0.52, d * 0.52), chassisMat);
    electronicsBox.position.set(0, -h * 0.14, 0.008 + d * 0.26);
    electronicsBox.userData = { ...hoverData };
    screenPivot.add(electronicsBox);

    // Moldura frontal (3 bordas ultrafinas + queixo inferior com logo LG)
    const bezelFront = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.008), bezelMat);
    bezelFront.position.set(0, 0, 0.008 + d * 0.44);
    bezelFront.userData = { ...hoverData };
    screenPivot.add(bezelFront);

    // Tela ativa (IPS 23.8")
    const screenW = w - 0.012;
    const screenH = h - 0.024;
    const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(screenW, screenH), screenMat);
    screenMesh.position.set(0, 0.006, 0.008 + d * 0.44 + 0.0045);
    screenMesh.userData = { ...hoverData };
    screenPivot.add(screenMesh);

    // Logo sutil no queixo inferior + LED de status
    const logoBadge = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.006, 0.002), logoMat);
    logoBadge.position.set(0, -h / 2 + 0.009, 0.008 + d * 0.44 + 0.0045);
    screenPivot.add(logoBadge);

    const statusLed = new THREE.Mesh(new THREE.SphereGeometry(0.0025, 8, 8), ledMat);
    statusLed.position.set(0, -h / 2 + 0.003, 0.008 + d * 0.44 + 0.003);
    screenPivot.add(statusLed);

    rootPivot.add(screenPivot);
    this.meshesGroup.add(rootPivot);
  }
}
