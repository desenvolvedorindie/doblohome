import * as THREE from 'three';
import { StarlinkMiniConfig } from '../types/starlinkMini';

/**
 * Modelo 3D da Antena Starlink Mini (298,5 × 259 × 38,5 mm):
 * - Modo 'windshield' (padrão): montada por dentro do para-brisa da Doblò com suporte de 4 ventosas,
 *   acompanhando a inclinação do vidro (~46,8°) logo acima do painel.
 * - Modo 'rack': montada no rack/teto com suporte flat-mount em alumínio.
 */
export class StarlinkMiniSystem {
  public group: THREE.Group;
  private meshesGroup: THREE.Group;
  private config: StarlinkMiniConfig;

  public baseY: number;
  public rackOffsetZ: number;
  public rackWidth: number;
  public rackLength: number;
  public groupOffsetY: number = -0.14;
  public groupOffsetZ: number = -1.20;

  constructor(
    config: StarlinkMiniConfig,
    baseY: number = 2.06,
    rackOffsetZ: number = 0.40,
    rackWidth: number = 1.40,
    rackLength: number = 1.955
  ) {
    this.config = { ...config };
    this.baseY = baseY;
    this.rackOffsetZ = rackOffsetZ;
    this.rackWidth = rackWidth;
    this.rackLength = rackLength;

    this.group = new THREE.Group();
    this.group.name = 'StarlinkMiniGroup';
    this.meshesGroup = new THREE.Group();
    this.group.add(this.meshesGroup);

    this.build();
  }

  public setConfig(config: Partial<StarlinkMiniConfig>) {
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

    const dishW = (this.config.widthMm || 298.5) / 1000;
    const dishD = (this.config.depthMm || 259) / 1000;
    const dishH = (this.config.heightMm || 38.5) / 1000;

    const mountMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.25, roughness: 0.45 });
    const darkMountMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.72, roughness: 0.35 });
    const rubberMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85, metalness: 0.05 });
    const bezelMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.75, metalness: 0.1 });
    const dishTopMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.42, metalness: 0.05 });
    const backMat = new THREE.MeshStandardMaterial({ color: 0xdbe2ea, roughness: 0.55, metalness: 0.08 });
    const cableMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
    const ledMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

    const dishLabel = `Starlink Mini (${Math.round(dishW * 1000)}×${Math.round(dishD * 1000)}×${Math.round(dishH * 1000)} mm)`;
    const nominalAmps = +((this.config.powerWatts || 25) / (this.config.voltage || 12.8)).toFixed(1);
    const starlinkHoverData = {
      isStarlinkMini: true,
      isElectrical: true,
      electricalType: 'Internet Satélite DC',
      name: dishLabel,
      partLabel: dishLabel,
      category: '📡 Conectividade & Elétrica 12V',
      voltage: `${this.config.voltage || 12.8}V DC (12–48V)`,
      power: `${this.config.powerWatts || 25}W médios (Pico ${this.config.maxPowerWatts || 40}W)`,
      current: `~${nominalAmps} A @ 12.8V`,
      capacity: `${this.config.dailyHours || 6}h/dia (${Math.round((this.config.powerWatts || 25) * (this.config.dailyHours || 6))} Wh/dia)`,
      material: 'Antena Phased Array + Suporte 4 Ventosas (1,5 kg)',
      purpose: 'Antena de internet via satélite montada na face interna do para-brisa com suporte articulado de 4 ventosas.',
    };

    const buildDishBody = () => {
      const g = new THREE.Group();

      const bezel = new THREE.Mesh(
        new THREE.BoxGeometry(dishW, dishH * 0.82, dishD),
        bezelMat
      );
      bezel.position.set(0, dishH * 0.41, 0);
      bezel.castShadow = true;
      bezel.receiveShadow = true;
      bezel.userData = { ...starlinkHoverData };
      g.add(bezel);

      // Face superior (voltada para o céu/vidro)
      const topFace = new THREE.Mesh(
        new THREE.BoxGeometry(dishW - 0.014, 0.008, dishD - 0.014),
        dishTopMat
      );
      topFace.position.set(0, dishH * 0.82 + 0.003, 0);
      topFace.castShadow = true;
      topFace.receiveShadow = true;
      topFace.userData = { ...starlinkHoverData };
      g.add(topFace);

      // Carcaça traseira integrada
      const routerPod = new THREE.Mesh(
        new THREE.BoxGeometry(dishW * 0.44, 0.014, dishD * 0.36),
        backMat
      );
      routerPod.position.set(0, -0.005, -dishD * 0.12);
      routerPod.userData = { ...starlinkHoverData };
      g.add(routerPod);

      // LED indicador de status
      const led = new THREE.Mesh(new THREE.SphereGeometry(0.0035, 8, 8), ledMat);
      led.position.set(-dishW * 0.28, dishH * 0.4, -dishD * 0.502);
      g.add(led);

      return g;
    };

    const mountType = this.config.mountType || 'windshield';

    if (mountType === 'windshield') {
      // Para-brisa interno da Fiat Doblò:
      // Posição fixa no lado do passageiro (-380mm X, +160mm ao longo do vidro) com recuo de 25mm pela curvatura do vidro
      const rakeRad = (46.8 * Math.PI) / 180;
      const offX = -0.38;
      const slideAlongGlass = 0.16;

      // Move ao longo do plano do vidro (subindo em Y e recuando em Z) e compensa curvatura + offset do SolarSystem.group
      const baseGlassY = 1.23 + slideAlongGlass * Math.cos(rakeRad);
      const baseGlassZ = 1.117 - slideAlongGlass * Math.sin(rakeRad) - 0.062;

      const wsPivot = new THREE.Group();
      wsPivot.userData = { ...starlinkHoverData, isElectricalRoot: true };
      wsPivot.position.set(offX, baseGlassY - this.groupOffsetY, baseGlassZ - this.groupOffsetZ);
      // Inclina paralelo ao para-brisa (46.8° em X) e acompanha a curvatura horizontal no lado do passageiro (-6.3° em Y)
      wsPivot.rotation.order = 'YXZ';
      wsPivot.rotation.y = -0.11;
      wsPivot.rotation.x = rakeRad;

      // 4 ventosas pretas encostadas no vidro interno (y = 0 é a face do vidro)
      const cupPositions: Array<[number, number]> = [
        [-(dishW / 2 + 0.036), dishD * 0.30],
        [dishW / 2 + 0.036, dishD * 0.30],
        [-(dishW / 2 + 0.036), -dishD * 0.30],
        [dishW / 2 + 0.036, -dishD * 0.30],
      ];

      cupPositions.forEach(([cx, cz]) => {
        // Disco de borracha da ventosa pressionado contra o vidro
        const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.034, 0.008, 16), rubberMat);
        pad.position.set(cx, -0.004, cz);
        pad.userData = { ...starlinkHoverData };
        wsPivot.add(pad);

        // Corpo plástico da trava da ventosa
        const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.020, 0.024, 12), darkMountMat);
        housing.position.set(cx, -0.018, cz);
        housing.userData = { ...starlinkHoverData };
        wsPivot.add(housing);

        // Braço branco ligando a ventosa ao suporte da antena
        const armLen = Math.abs(cx) - dishW * 0.38;
        const arm = new THREE.Mesh(new THREE.BoxGeometry(armLen + 0.016, 0.012, 0.022), mountMat);
        arm.position.set(cx > 0 ? cx - armLen / 2 : cx + armLen / 2, -0.028, cz);
        arm.userData = { ...starlinkHoverData };
        wsPivot.add(arm);
      });

      // Duas travessas brancas do suporte abraçando a traseira da Starlink Mini
      [-dishD * 0.30, dishD * 0.30].forEach((cz) => {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(dishW + 0.030, 0.012, 0.022), mountMat);
        bar.position.set(0, -0.056, cz);
        bar.userData = { ...starlinkHoverData };
        wsPivot.add(bar);
      });

      // Antena Starlink Mini posicionada logo abaixo do vidro (-Y local = para dentro da cabine, face +Y voltada ao vidro)
      const dish = buildDishBody();
      dish.position.set(0, -0.052, 0);
      wsPivot.add(dish);

      // Cabo DC descendo em direção ao painel do carro (+Z local aponta para baixo ao longo do vidro)
      const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.18, 8), cableMat);
      cable.position.set(0.02, -0.075, dishD * 0.56);
      cable.rotation.x = Math.PI / 2 - 0.35;
      wsPivot.add(cable);

      this.meshesGroup.add(wsPivot);
      return;
    }

    // Modo 'rack': montada no rack de teto com suporte flat-mount em alumínio
    const maxOffX = Math.max(0.1, this.rackWidth / 2 - dishW / 2 - 0.04);
    const maxOffZ = Math.max(0.1, this.rackLength / 2 - dishD / 2 - 0.04);
    const offX = Math.max(-maxOffX, Math.min(maxOffX, (this.config.offsetXMm || 0) / 1000));
    const offZ = Math.max(-maxOffZ, Math.min(maxOffZ, (this.config.offsetZMm || 0) / 1000));

    const dishPivot = new THREE.Group();
    dishPivot.userData = { ...starlinkHoverData, isElectricalRoot: true };
    dishPivot.position.set(offX, this.baseY + 0.012, this.rackOffsetZ + offZ);

    const railGeo = new THREE.BoxGeometry(0.022, 0.016, dishD * 0.92);
    [-dishW * 0.38, dishW * 0.38].forEach((rx) => {
      const rail = new THREE.Mesh(railGeo, darkMountMat);
      rail.position.set(rx, 0.008, 0);
      rail.castShadow = true;
      rail.userData = { isStarlinkMini: true, partLabel: 'Suporte Flat-Mount Starlink Mini' };
      dishPivot.add(rail);
    });

    const crossGeo = new THREE.BoxGeometry(dishW * 0.82, 0.008, 0.024);
    [-dishD * 0.3, dishD * 0.3].forEach((cz) => {
      const cross = new THREE.Mesh(crossGeo, darkMountMat);
      cross.position.set(0, 0.016, cz);
      dishPivot.add(cross);
    });

    const tiltGroup = new THREE.Group();
    const tiltRad = -((Math.max(0, Math.min(25, this.config.tiltDeg || 0)) * Math.PI) / 180);
    tiltGroup.position.set(0, 0.022, 0);
    tiltGroup.rotation.x = tiltRad;
    tiltGroup.add(buildDishBody());

    dishPivot.add(tiltGroup);
    this.meshesGroup.add(dishPivot);
  }
}
