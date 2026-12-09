import * as THREE from 'three';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { MaterialLibrary } from './Materials';
import { applyWindowTintToMaterial, DEFAULT_WINDOW_TINT_VLT } from './WindowTint';

/**
 * Modelo 3D da Fiat Doblò
 * Carrega o modelo realista assets/doblo.obj com materiais automotivos PBR
 */
export class DobloVehicle {
  group: THREE.Group;
  private leftSlidingDoorGroup: THREE.Group | null = null;
  private rightSlidingDoorGroup: THREE.Group | null = null;
  private leftDoorTarget = 0; // 0 = fechada, 1 = aberta
  private rightDoorTarget = 0;
  private leftDoorProgress = 0;
  private rightDoorProgress = 0;
  private slidingDoorsVisible = true;
  onSlidingDoorClosed?: (side: 'left' | 'right') => void;

  private leftFrontDoorPivot: THREE.Group | null = null;
  private rightFrontDoorPivot: THREE.Group | null = null;
  private leftFrontDoorTarget = 0;
  private rightFrontDoorTarget = 0;
  private leftFrontDoorProgress = 0;
  private rightFrontDoorProgress = 0;
  private static readonly FRONT_DOOR_MAX_RAD = (70 * Math.PI) / 180;

  // Rodas: pivôs (centro + eixo do cubo) extraídos do doblo.obj; dianteiras esterçadas ~30°
  // Banco do passageiro giratório (no doblo.obj ele vem virado para trás)
  private passengerSeatPivot: THREE.Group | null = null;
  private passengerSeatAngleDeg = 0;       // 0 = virado para frente | 180 = virado para trás
  private passengerSeatTargetDeg = 0;
  private static readonly SEAT_PIVOT: [number, number, number] = [-0.414, 0, 0.047];

  private wheelPivots: THREE.Group[] = [];
  private wheelSpinTarget = 0; // rad/s
  private wheelSpinSpeed = 0;
  private static readonly WHEEL_SPIN_RAD_S = 9;
  private static readonly WHEEL_DEFS: Record<string, { center: [number, number, number]; axis: [number, number, number] }> = {
    '1': { center: [-0.7763, 0.3119, -1.3561], axis: [1, 0, 0] },
    '2': { center: [-0.7844, 0.3119, 1.3547], axis: [0.8659, 0, -0.5002] },
    '3': { center: [0.7764, 0.3119, -1.3561], axis: [1, 0, 0] },
    '4': { center: [0.7838, 0.3119, 1.4314], axis: [0.8662, 0, -0.4998] },
  };

  // Deslocamento da posição aberta (nativa do doblo.obj) até a posição fechada rente à lataria
  private static readonly SLIDE_OUT_X = 0.150;
  private static readonly SLIDE_BACK_Z = 0.701;

  constructor() {
    this.group = new THREE.Group();
    this.group.name = "FiatDoblo";
    this.loadOBJModel();
  }

  /**
   * Carrega o modelo 3D real da Fiat Doblò fornecido em assets/doblo.obj
   */
  loadOBJModel() {
    try {
      const loader = new OBJLoader();
      loader.load(
        '/assets/doblo.obj',
        (obj) => {
          const scale = 0.001; // Converte mm para metros
          const offsetX = 11424.40;
          const offsetY = -343.13;
          const offsetZ = 2.75;

          const leftDoorMeshes: THREE.Object3D[] = [];
          const rightDoorMeshes: THREE.Object3D[] = [];
          const leftFrontDoorMeshes: THREE.Mesh[] = [];
          const rightFrontDoorMeshes: THREE.Mesh[] = [];
          const wheelMeshes: Record<string, THREE.Mesh[]> = { '1': [], '2': [], '3': [], '4': [] };
          const passengerSeatMeshes: THREE.Mesh[] = [];

          obj.traverse((child: any) => {
            if (child.isMesh && child.geometry) {
              const pos = child.geometry.attributes.position;
              if (pos) {
                for (let i = 0; i < pos.count; i++) {
                  const x_sk = pos.getX(i);
                  const y_sk = pos.getY(i);
                  const z_sk = pos.getZ(i);

                  pos.setXYZ(
                    i,
                    (x_sk - offsetX) * scale,
                    (z_sk - offsetZ) * scale,
                    -(y_sk - offsetY) * scale
                  );
                }

                // Inverte a ordem dos vértices/triângulos (winding) para que as normais continuem perfeitamente apontadas para fora
                if (child.geometry.index) {
                  const idx = child.geometry.index;
                  for (let j = 0; j < idx.count; j += 3) {
                    const b = idx.getX(j + 1);
                    const c = idx.getX(j + 2);
                    idx.setX(j + 1, c);
                    idx.setX(j + 2, b);
                  }
                  idx.needsUpdate = true;
                } else {
                  for (let j = 0; j < pos.count; j += 3) {
                    const x1 = pos.getX(j + 1), y1 = pos.getY(j + 1), z1 = pos.getZ(j + 1);
                    const x2 = pos.getX(j + 2), y2 = pos.getY(j + 2), z2 = pos.getZ(j + 2);
                    pos.setXYZ(j + 1, x2, y2, z2);
                    pos.setXYZ(j + 2, x1, y1, z1);
                  }
                }

                pos.needsUpdate = true;
                child.geometry.computeVertexNormals();
                child.geometry.computeBoundingBox();
                child.geometry.computeBoundingSphere();
              }

              // Materiais do OBJ que representam vidro (para-brisa, vidros das portas e do vidro traseiro)
              const GLASS_MATERIAL_NAMES = ['matte__c8141', 'matte__f0000'];
              const isGlassMaterialName = (n?: string) => !!n && GLASS_MATERIAL_NAMES.includes(n.toLowerCase());
              const originalMaterials: any[] = Array.isArray(child.material) ? child.material : [child.material];
              const hasGlassSubMaterial = originalMaterials.some((m) => isGlassMaterialName(m?.name));
              const allGlass = originalMaterials.length > 0 && originalMaterials.every((m) => isGlassMaterialName(m?.name));

              const matName = (child.name + ' ' + (child.material && !Array.isArray(child.material) && child.material.name ? child.material.name : '')).toLowerCase();

              if (allGlass) {
                child.material = this.getWindowGlassMaterial();
              } else if (matName.includes('glass') || matName.includes('vidro') || matName.includes('matte__a0c0c') || matName.includes('color_m09') || matName.includes('matte__ffe1e')) {
                child.material = MaterialLibrary.materials.carGlass;
              } else if (matName.includes('wheel') || matName.includes('roda') || matName.includes('pneu') || matName.includes('tire') || matName.includes('ferro')) {
                child.material = MaterialLibrary.materials.tireRubber;
              } else if (matName.includes('light') || matName.includes('farol') || matName.includes('stop') || matName.includes('vehiclelight')) {
                child.material = new THREE.MeshStandardMaterial({
                  color: matName.includes('stop') ? 0xdc2626 : 0xffffff,
                  emissive: new THREE.Color(matName.includes('stop') ? 0x991b1b : 0xfef08a),
                  emissiveIntensity: 0.45,
                  roughness: 0.1
                });
              } else if (matName.includes('bumper') || matName.includes('preto') || matName.includes('matte__ff000') || matName.includes('zgara') || matName.includes('placa')) {
                child.material = MaterialLibrary.materials.carBumper;
              } else if (matName.includes('logo')) {
                child.material = new THREE.MeshStandardMaterial({ color: 0x991b1b, metalness: 0.8, roughness: 0.2 });
              } else {
                child.material = MaterialLibrary.materials.carPaint;
              }

              // Malhas mistas (carroceria + vidro): mantém o material da peça e troca apenas as faces de vidro
              if (hasGlassSubMaterial && !allGlass) {
                const baseMat = child.material;
                const glassMat = this.getWindowGlassMaterial();
                child.material = originalMaterials.map((m) => (isGlassMaterialName(m?.name) ? glassMat : baseMat));
              }

              (Array.isArray(child.material) ? child.material : [child.material]).forEach((m: any) => {
                m.side = THREE.DoubleSide;
              });
              child.castShadow = true;
              child.receiveShadow = true;

              const meshName = child.name || '';
              const wheelMatch = meshName.match(/roda_de_fe(\d)/);
              if (wheelMatch && wheelMeshes[wheelMatch[1]]) {
                wheelMeshes[wheelMatch[1]].push(child);
              }
              if (meshName.includes('Group2 seats_qaba1')) {
                passengerSeatMeshes.push(child);
              } else if (meshName.includes('seats_qaba1')) {
                // Move o banco do motorista ~7 cm para frente (+Z)
                child.geometry.translate(0, 0, 0.07);
                child.geometry.computeBoundingBox();
                child.geometry.computeBoundingSphere();
              }
              if (meshName.includes('Group4 door_rear1')) {
                leftDoorMeshes.push(child);
              } else if (meshName.includes('Group3 door_rear1')) {
                rightDoorMeshes.push(child);
              } else if (meshName.includes('door_lf_ok1')) {
                leftFrontDoorMeshes.push(child);
              } else if (meshName.includes('door_rf_ok1')) {
                rightFrontDoorMeshes.push(child);
              }
            }
          });

          const leftGroup = new THREE.Group();
          leftGroup.name = 'DobloLeftSlidingDoor';
          leftDoorMeshes.forEach((m) => leftGroup.add(m));
          this.leftSlidingDoorGroup = leftGroup;

          const rightGroup = new THREE.Group();
          rightGroup.name = 'DobloRightSlidingDoor';
          rightDoorMeshes.forEach((m) => rightGroup.add(m));
          this.rightSlidingDoorGroup = rightGroup;

          obj.add(leftGroup);
          obj.add(rightGroup);
          this.applySlidingDoorTransforms();
          this.applySlidingDoorsVisibility();

          const buildFrontDoorPivot = (meshes: THREE.Mesh[], isLeft: boolean, name: string) => {
            if (meshes.length === 0) return null;
            const bb = new THREE.Box3();
            meshes.forEach((m) => {
              m.geometry.computeBoundingBox();
              if (m.geometry.boundingBox) bb.union(m.geometry.boundingBox);
            });
            // Encontra a quina externa da borda frontal da porta (exclui o retrovisor, que fica mais atrás em Z)
            let frontOuterX = isLeft ? -Infinity : Infinity;
            const zThreshold = bb.max.z - 0.03;
            meshes.forEach((m) => {
              const pos = m.geometry.attributes.position;
              if (!pos) return;
              for (let i = 0; i < pos.count; i++) {
                if (pos.getZ(i) >= zThreshold) {
                  const vx = pos.getX(i);
                  if (isLeft ? vx > frontOuterX : vx < frontOuterX) {
                    frontOuterX = vx;
                  }
                }
              }
            });
            const hx = Number.isFinite(frontOuterX) ? frontOuterX : (isLeft ? bb.max.x - 0.19 : bb.min.x + 0.19);
            const hy = (bb.min.y + bb.max.y) / 2;
            const hz = bb.max.z - 0.005;
            const pivot = new THREE.Group();
            pivot.name = name;
            pivot.position.set(hx, hy, hz);
            meshes.forEach((m) => {
              m.geometry.translate(-hx, -hy, -hz);
              m.geometry.computeBoundingBox();
              m.geometry.computeBoundingSphere();
              pivot.add(m);
            });
            obj.add(pivot);
            return pivot;
          };

          this.leftFrontDoorPivot = buildFrontDoorPivot(leftFrontDoorMeshes, true, 'DobloLeftFrontDoorPivot');
          this.rightFrontDoorPivot = buildFrontDoorPivot(rightFrontDoorMeshes, false, 'DobloRightFrontDoorPivot');
          this.applyFrontDoorTransforms();

          // Banco do passageiro em pivô giratório (eixo vertical no centro da almofada)
          if (passengerSeatMeshes.length > 0) {
            const [sx, sy, sz] = DobloVehicle.SEAT_PIVOT;
            const seatPivot = new THREE.Group();
            seatPivot.name = 'DobloPassengerSeatPivot';
            seatPivot.position.set(sx, sy, sz + 0.07); // ~7 cm para frente (+Z)
            passengerSeatMeshes.forEach((m) => {
              m.geometry.translate(-sx, -sy, -sz);
              m.geometry.computeBoundingBox();
              m.geometry.computeBoundingSphere();
              seatPivot.add(m);
            });
            obj.add(seatPivot);
            this.passengerSeatPivot = seatPivot;
            this.applyPassengerSeatRotation();
          }

          // Cria um pivô por roda (no centro do cubo) para poder girar em torno do eixo
          this.wheelPivots = [];
          Object.entries(wheelMeshes).forEach(([key, meshes]) => {
            const def = DobloVehicle.WHEEL_DEFS[key];
            if (!def || meshes.length === 0) return;
            const pivot = new THREE.Group();
            pivot.name = `DobloWheelPivot${key}`;
            pivot.position.set(def.center[0], def.center[1], def.center[2]);
            pivot.userData.axis = new THREE.Vector3(def.axis[0], def.axis[1], def.axis[2]).normalize();
            pivot.userData.angle = 0;
            meshes.forEach((m) => {
              m.geometry.translate(-def.center[0], -def.center[1], -def.center[2]);
              m.geometry.computeBoundingBox();
              m.geometry.computeBoundingSphere();
              pivot.add(m);
            });
            obj.add(pivot);
            this.wheelPivots.push(pivot);
          });

          while (this.group.children.length > 0) {
            const c = this.group.children.find(ch => ch.name !== '__roof_collider');
            if (!c) break;
            this.group.remove(c);
            if ((c as any).geometry) (c as any).geometry.dispose();
          }
          // O modelo 3D da Doblò está nativamente alinhado: dianteira/capô para +Z, traseira/porta-malas para -Z, motorista para +X e passageiro para -X
          this.group.add(obj);
          this.buildRoofRails();
          console.log('✅ Fiat Doblò real carregada com sucesso a partir de /assets/doblo.obj!');
        },
        undefined,
        (err) => {
          console.warn('Não foi possível carregar /assets/doblo.obj, mantendo modelo procedural:', err);
          this.buildProceduralVehicle();
        }
      );
    } catch {
      this.buildProceduralVehicle();
    }
  }

  private windowGlassMaterial: THREE.MeshBasicMaterial | null = null;
  private windowTintVlt: number = DEFAULT_WINDOW_TINT_VLT;

  /**
   * Define a película dos vidros (VLT %: 100 = sem película, 5 = limousine)
   */
  setWindowTint(vltPercent: number) {
    this.windowTintVlt = vltPercent;
    applyWindowTintToMaterial(this.getWindowGlassMaterial(), vltPercent);
  }

  /**
   * Material de vidro transparente e claro dos vidros da Doblò (para-brisa, portas e traseiro).
   * MeshBasicMaterial não depende de iluminação/reflexo, então nunca fica escuro.
   */
  private getWindowGlassMaterial(): THREE.MeshBasicMaterial {
    if (!this.windowGlassMaterial) {
      this.windowGlassMaterial = new THREE.MeshBasicMaterial({
        color: 0x9cc3d9,
        transparent: true,
        opacity: 0.25,
        depthWrite: false,
        side: THREE.DoubleSide,
        name: 'DobloWindowGlass'
      });
      this.windowGlassMaterial.userData.alwaysTransparent = true;
      applyWindowTintToMaterial(this.windowGlassMaterial, this.windowTintVlt);
    }
    return this.windowGlassMaterial;
  }

  /**
   * Constrói o modelo procedural como fallback
   */
  buildProceduralVehicle() {
    const mats = MaterialLibrary.materials;
    const vehicleBody = new THREE.Group();

    // 1. Chassi inferior
    const lowerBodyGeo = new THREE.BoxGeometry(1.68, 0.45, 4.10);
    const lowerBody = new THREE.Mesh(lowerBodyGeo, mats.carBumper);
    lowerBody.position.set(0, 0.48, 0);
    lowerBody.castShadow = true;
    lowerBody.receiveShadow = true;
    vehicleBody.add(lowerBody);

    // 2. Cabine Principal da Doblò
    const cabinGeo = new THREE.BoxGeometry(1.64, 1.05, 2.70);
    const cabin = new THREE.Mesh(cabinGeo, mats.carPaint);
    cabin.position.set(0, 1.20, -0.40);
    cabin.castShadow = true;
    cabin.receiveShadow = true;
    vehicleBody.add(cabin);

    // 3. Capô e Frente Aerodinâmica
    const hoodGeo = new THREE.BoxGeometry(1.62, 0.42, 1.15);
    const hood = new THREE.Mesh(hoodGeo, mats.carPaint);
    hood.position.set(0, 0.82, 1.48);
    hood.rotation.x = -0.12;
    hood.castShadow = true;
    vehicleBody.add(hood);

    // 4. Para-brisa dianteiro inclinado
    const windshieldGeo = new THREE.PlaneGeometry(1.48, 0.85);
    const windshield = new THREE.Mesh(windshieldGeo, mats.carGlass);
    windshield.position.set(0, 1.34, 0.98);
    windshield.rotation.x = -0.52;
    windshield.castShadow = true;
    vehicleBody.add(windshield);

    // 5. Vidros Laterais e Traseiro
    const sideGlassFrontGeo = new THREE.PlaneGeometry(0.70, 0.50);
    const glassFL = new THREE.Mesh(sideGlassFrontGeo, mats.carGlass);
    glassFL.position.set(-0.825, 1.35, 0.55);
    glassFL.rotation.y = -Math.PI / 2;
    vehicleBody.add(glassFL);

    const glassFR = new THREE.Mesh(sideGlassFrontGeo, mats.carGlass);
    glassFR.position.set(0.825, 1.35, 0.55);
    glassFR.rotation.y = Math.PI / 2;
    vehicleBody.add(glassFR);

    const sideGlassRearGeo = new THREE.PlaneGeometry(1.50, 0.52);
    const glassRL = new THREE.Mesh(sideGlassRearGeo, mats.carGlass);
    glassRL.position.set(-0.825, 1.35, -0.65);
    glassRL.rotation.y = -Math.PI / 2;
    vehicleBody.add(glassRL);

    const glassRR = new THREE.Mesh(sideGlassRearGeo, mats.carGlass);
    glassRR.position.set(0.825, 1.35, -0.65);
    glassRR.rotation.y = Math.PI / 2;
    vehicleBody.add(glassRR);

    const rearGlassGeo = new THREE.PlaneGeometry(1.40, 0.65);
    const rearGlass = new THREE.Mesh(rearGlassGeo, mats.carGlass);
    rearGlass.position.set(0, 1.35, -1.755);
    rearGlass.rotation.y = Math.PI;
    vehicleBody.add(rearGlass);

    // 6. Rodas e Pneus
    this.addWheel(vehicleBody, -0.76, 0.34, 1.35);
    this.addWheel(vehicleBody, 0.76, 0.34, 1.35);
    this.addWheel(vehicleBody, -0.76, 0.34, -1.15);
    this.addWheel(vehicleBody, 0.76, 0.34, -1.15);

    // 7. Teto
    const roofSheetGeo = new THREE.BoxGeometry(1.42, 0.04, 2.22);
    const roofSheet = new THREE.Mesh(roofSheetGeo, mats.carPaint);
    roofSheet.position.set(0, 1.73, 0);
    roofSheet.receiveShadow = true;
    vehicleBody.add(roofSheet);

    this.group.add(vehicleBody);
    this.buildRoofRails();
  }

  /**
   * Constrói as longarinas de teto originais da Fiat Doblò.
   * Conforme especificação:
   * - Distância entre centros: exatamente 110cm (X = ±0.55m)
   * - Não possui hover e não entra na lista de peças / corte (userData.ignoreHover = true, sem isBar)
   */
  buildRoofRails() {
    const existing = this.group.getObjectByName('DobloRoofRailsGroup');
    if (existing) {
      this.group.remove(existing);
    }

    const railsGroup = new THREE.Group();
    railsGroup.name = 'DobloRoofRailsGroup';

    const railMat = new THREE.MeshStandardMaterial({
      color: 0x1c2026,
      metalness: 0.70,
      roughness: 0.35,
      name: 'DobloRoofRailMaterial'
    });

    const railRadius = 0.016; // Tubo com 32mm de diâmetro (raio 16mm)
    const railLength = 1.75;  // Encurtado em 30cm (de 2.05m para 1.75m)
    const centerZ = -1.075;   // Deslocado 30cm mais para trás (de -0.775 para -1.075: vai de z = -1.95 até z = -0.20)
    const railY = 1.855;      // Posicionado rente ao teto da Doblò (lataria do teto em y ≈ 1.80m)

    // A distância entre os pontos centrais das longarinas é de exatamente 110cm (±0.55m do eixo X)
    const longarinaX = 0.55;
    const sides = [-longarinaX, longarinaX];

    sides.forEach(x => {
      // 1. Tubo Longitudinal Principal
      const tubeGeo = new THREE.CylinderGeometry(railRadius, railRadius, railLength, 20);
      tubeGeo.rotateX(Math.PI / 2);
      const tubeMesh = new THREE.Mesh(tubeGeo, railMat);
      tubeMesh.position.set(x, railY, centerZ);
      tubeMesh.castShadow = true;
      tubeMesh.receiveShadow = true;
      tubeMesh.name = 'DobloRoofRail';
      tubeMesh.userData = { isVehiclePart: true, ignoreHover: true };
      railsGroup.add(tubeMesh);

      // 2. Ponteiras Aerodinâmicas Arredondadas (Dianteira e Traseira)
      const capGeo = new THREE.SphereGeometry(railRadius, 16, 16);

      const frontCap = new THREE.Mesh(capGeo, railMat);
      frontCap.position.set(x, railY, centerZ + railLength / 2);
      frontCap.castShadow = true;
      frontCap.name = 'DobloRoofRail';
      frontCap.userData = { isVehiclePart: true, ignoreHover: true };
      railsGroup.add(frontCap);

      const rearCap = new THREE.Mesh(capGeo, railMat);
      rearCap.position.set(x, railY, centerZ - railLength / 2);
      rearCap.castShadow = true;
      rearCap.name = 'DobloRoofRail';
      rearCap.userData = { isVehiclePart: true, ignoreHover: true };
      railsGroup.add(rearCap);

      // 3. Sapatas / Pedestais de Apoio ao Teto (Apenas 2 pilares: Dianteiro e Traseiro)
      const pedestalZPositions = [
        centerZ + railLength / 2 - 0.08, // Dianteiro: z ~ +0.02
        centerZ - railLength / 2 + 0.08  // Traseiro: z ~ -1.57
      ];

      const pedestalH = 0.055; // Altura do pedestal assentando perfeitamente sobre o teto (1.855 - 0.055 = 1.80m)
      const pedestalY = railY - pedestalH / 2;

      pedestalZPositions.forEach(pz => {
        // Pedestal em formato aerodinâmico cônico
        const pedGeo = new THREE.CylinderGeometry(railRadius * 1.1, railRadius * 1.5, pedestalH, 16);
        const pedMesh = new THREE.Mesh(pedGeo, railMat);
        pedMesh.position.set(x, pedestalY, pz);
        pedMesh.castShadow = true;
        pedMesh.receiveShadow = true;
        pedMesh.name = 'DobloRoofRail';
        pedMesh.userData = { isVehiclePart: true, ignoreHover: true };
        railsGroup.add(pedMesh);

        // Sapata / base de fixação de vedação no teto
        const footPadGeo = new THREE.CylinderGeometry(railRadius * 1.7, railRadius * 2.0, 0.015, 16);
        const footPadMesh = new THREE.Mesh(footPadGeo, railMat);
        footPadMesh.position.set(x, railY - pedestalH, pz);
        footPadMesh.castShadow = true;
        footPadMesh.name = 'DobloRoofRail';
        footPadMesh.userData = { isVehiclePart: true, ignoreHover: true };
        railsGroup.add(footPadMesh);
      });
    });

    this.group.add(railsGroup);
  }

  addWheel(parent: THREE.Group, x: number, y: number, z: number) {
    const mats = MaterialLibrary.materials;
    const wheelGroup = new THREE.Group();

    const tireGeo = new THREE.CylinderGeometry(0.33, 0.33, 0.20, 24);
    tireGeo.rotateZ(Math.PI / 2);
    const tire = new THREE.Mesh(tireGeo, mats.tireRubber);
    tire.castShadow = true;
    wheelGroup.add(tire);

    const rimGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.21, 16);
    rimGeo.rotateZ(Math.PI / 2);
    const rim = new THREE.Mesh(rimGeo, mats.wheelRim);
    wheelGroup.add(rim);

    wheelGroup.position.set(x, y, z);
    parent.add(wheelGroup);
  }

  setVisible(visible: boolean) {
    this.group.visible = visible;
  }

  setLeftSlidingDoorOpen(open: boolean, immediate: boolean = false) {
    this.leftDoorTarget = open ? 1 : 0;
    if (immediate) {
      this.leftDoorProgress = this.leftDoorTarget;
      this.applySlidingDoorTransforms();
    }
  }

  setRightSlidingDoorOpen(open: boolean, immediate: boolean = false) {
    this.rightDoorTarget = open ? 1 : 0;
    if (immediate) {
      this.rightDoorProgress = this.rightDoorTarget;
      this.applySlidingDoorTransforms();
    }
  }

  /**
   * Gira o banco do passageiro: 0° = virado para frente, 180° = virado para trás (como no doblo.obj)
   */
  setPassengerSeatAngle(deg: number, immediate: boolean = false) {
    this.passengerSeatTargetDeg = Math.max(0, Math.min(180, deg));
    if (immediate) {
      this.passengerSeatAngleDeg = this.passengerSeatTargetDeg;
      this.applyPassengerSeatRotation();
    }
  }

  /** \u00c2ngulo atual (animado) do banco do passageiro: 0\u00b0 = frente, 180\u00b0 = tr\u00e1s */
  getPassengerSeatAngleDeg(): number {
    return this.passengerSeatAngleDeg;
  }

  private applyPassengerSeatRotation() {
    if (!this.passengerSeatPivot) return;
    // No modelo original o banco está virado para trás (rotação 0). Frente = 180° em torno de Y.
    this.passengerSeatPivot.rotation.y = Math.PI - (this.passengerSeatAngleDeg * Math.PI) / 180;
  }

  setWheelsSpinning(spinning: boolean) {
    this.wheelSpinTarget = spinning ? DobloVehicle.WHEEL_SPIN_RAD_S : 0;
  }

  setSlidingDoorsVisible(visible: boolean) {
    this.slidingDoorsVisible = visible;
    this.applySlidingDoorsVisibility();
  }

  setLeftFrontDoorOpen(open: boolean, immediate: boolean = false) {
    this.leftFrontDoorTarget = open ? 1 : 0;
    if (immediate) {
      this.leftFrontDoorProgress = this.leftFrontDoorTarget;
      this.applyFrontDoorTransforms();
    }
  }

  setRightFrontDoorOpen(open: boolean, immediate: boolean = false) {
    this.rightFrontDoorTarget = open ? 1 : 0;
    if (immediate) {
      this.rightFrontDoorProgress = this.rightFrontDoorTarget;
      this.applyFrontDoorTransforms();
    }
  }

  private applyFrontDoorTransforms() {
    if (this.leftFrontDoorPivot) {
      this.leftFrontDoorPivot.rotation.y = -this.leftFrontDoorProgress * DobloVehicle.FRONT_DOOR_MAX_RAD;
    }
    if (this.rightFrontDoorPivot) {
      this.rightFrontDoorPivot.rotation.y = this.rightFrontDoorProgress * DobloVehicle.FRONT_DOOR_MAX_RAD;
    }
  }

  private applySlidingDoorsVisibility() {
    if (this.leftSlidingDoorGroup) {
      this.leftSlidingDoorGroup.visible = this.slidingDoorsVisible;
    }
    if (this.rightSlidingDoorGroup) {
      this.rightSlidingDoorGroup.visible = this.slidingDoorsVisible;
    }
  }

  private computeDoorOffset(progress: number, sideSign: 1 | -1): { x: number; z: number } {
    // Stage 1 (0 -> 0.22): porta projeta para fora no eixo X antes de correr para trás
    const popRaw = Math.min(1, progress / 0.22);
    const popSmooth = popRaw * popRaw * (3 - 2 * popRaw);
    const x = sideSign * DobloVehicle.SLIDE_OUT_X * (popSmooth - 1);

    // Stage 2 (0.15 -> 1.0): porta corre para trás (-Z) no trilho lateral
    const slideRaw = Math.max(0, Math.min(1, (progress - 0.15) / 0.85));
    const slideSmooth = slideRaw * slideRaw * (3 - 2 * slideRaw);
    const z = DobloVehicle.SLIDE_BACK_Z * (1 - slideSmooth);

    return { x, z };
  }

  private applySlidingDoorTransforms() {
    if (this.leftSlidingDoorGroup) {
      const { x, z } = this.computeDoorOffset(this.leftDoorProgress, 1);
      this.leftSlidingDoorGroup.position.set(x, 0, z);
    }
    if (this.rightSlidingDoorGroup) {
      const { x, z } = this.computeDoorOffset(this.rightDoorProgress, -1);
      this.rightSlidingDoorGroup.position.set(x, 0, z);
    }
  }

  updateAnimation(delta: number) {
    if (Math.abs(this.passengerSeatAngleDeg - this.passengerSeatTargetDeg) > 0.05) {
      const step = 220 * delta;
      this.passengerSeatAngleDeg = this.passengerSeatAngleDeg < this.passengerSeatTargetDeg
        ? Math.min(this.passengerSeatTargetDeg, this.passengerSeatAngleDeg + step)
        : Math.max(this.passengerSeatTargetDeg, this.passengerSeatAngleDeg - step);
      this.applyPassengerSeatRotation();
    }
    // Rodas: acelera/desacelera suavemente até a velocidade alvo (motor ligado = girando)
    const targetSpin = this.wheelSpinTarget;
    if (Math.abs(this.wheelSpinSpeed - targetSpin) > 0.001) {
      const accel = (targetSpin > this.wheelSpinSpeed ? 6 : 4) * delta;
      this.wheelSpinSpeed = this.wheelSpinSpeed < targetSpin
        ? Math.min(targetSpin, this.wheelSpinSpeed + accel)
        : Math.max(targetSpin, this.wheelSpinSpeed - accel);
    }
    if (Math.abs(this.wheelSpinSpeed) > 0.001 && this.wheelPivots.length > 0) {
      const dAngle = this.wheelSpinSpeed * delta;
      this.wheelPivots.forEach((p) => {
        p.userData.angle = (p.userData.angle + dAngle) % (Math.PI * 2);
        p.quaternion.setFromAxisAngle(p.userData.axis, p.userData.angle);
      });
    }

    const speed = 1.8;
    let changed = false;

    if (Math.abs(this.leftDoorProgress - this.leftDoorTarget) > 0.0005) {
      const step = speed * delta;
      const wasOpen = this.leftDoorProgress > 0.0005;
      if (this.leftDoorProgress < this.leftDoorTarget) {
        this.leftDoorProgress = Math.min(this.leftDoorTarget, this.leftDoorProgress + step);
      } else {
        this.leftDoorProgress = Math.max(this.leftDoorTarget, this.leftDoorProgress - step);
        if (wasOpen && this.leftDoorProgress <= 0.0005 && this.leftDoorTarget === 0) {
          this.leftDoorProgress = 0;
          this.onSlidingDoorClosed?.('left');
        }
      }
      changed = true;
    }

    if (Math.abs(this.rightDoorProgress - this.rightDoorTarget) > 0.0005) {
      const step = speed * delta;
      const wasOpen = this.rightDoorProgress > 0.0005;
      if (this.rightDoorProgress < this.rightDoorTarget) {
        this.rightDoorProgress = Math.min(this.rightDoorTarget, this.rightDoorProgress + step);
      } else {
        this.rightDoorProgress = Math.max(this.rightDoorTarget, this.rightDoorProgress - step);
        if (wasOpen && this.rightDoorProgress <= 0.0005 && this.rightDoorTarget === 0) {
          this.rightDoorProgress = 0;
          this.onSlidingDoorClosed?.('right');
        }
      }
      changed = true;
    }

    if (changed) {
      this.applySlidingDoorTransforms();
    }

    let frontChanged = false;
    if (Math.abs(this.leftFrontDoorProgress - this.leftFrontDoorTarget) > 0.0005) {
      const step = speed * delta;
      this.leftFrontDoorProgress = this.leftFrontDoorProgress < this.leftFrontDoorTarget
        ? Math.min(this.leftFrontDoorTarget, this.leftFrontDoorProgress + step)
        : Math.max(this.leftFrontDoorTarget, this.leftFrontDoorProgress - step);
      frontChanged = true;
    }
    if (Math.abs(this.rightFrontDoorProgress - this.rightFrontDoorTarget) > 0.0005) {
      const step = speed * delta;
      this.rightFrontDoorProgress = this.rightFrontDoorProgress < this.rightFrontDoorTarget
        ? Math.min(this.rightFrontDoorTarget, this.rightFrontDoorProgress + step)
        : Math.max(this.rightFrontDoorTarget, this.rightFrontDoorProgress - step);
      frontChanged = true;
    }
    if (frontChanged) {
      this.applyFrontDoorTransforms();
    }
  }

  setOpacity(opacity: number) {
    const isTranslucent = opacity < 0.99;
    this.group.traverse((child: any) => {
      if (child.isMesh && child.name !== '__roof_collider') {
        const mat = child.material;
        if (mat) {
          const updateMat = (m: any) => {
            if (m.userData?.origOpacity === undefined) {
              m.userData = { ...m.userData, origOpacity: m.opacity ?? 1 };
            }
            m.transparent = isTranslucent || Boolean(m.userData.alwaysTransparent);
            m.opacity = isTranslucent ? Math.min(opacity, m.userData.origOpacity) : m.userData.origOpacity;
            m.depthWrite = !(isTranslucent || m.userData.alwaysTransparent);
          };
          if (Array.isArray(mat)) {
            mat.forEach(updateMat);
          } else {
            updateMat(mat);
          }
        }
      }
    });
  }
}

