import * as THREE from 'three';
import { AwningConfig } from '../types';
import { buildMetalonCapMesh } from './metalon/MetalonRectGeometry';

/**
 * Subsistema 3D do Toldo Retrátil Overland para o Rack da Fiat Doblò.
 * Suporta dois modelos principais de expedição:
 * 1. Toldo Traseiro Reto (montado na extremidade traseira do rack, abre sobre o porta-malas aberto)
 * 2. Toldo Asa de Morcego 270° (montado na lateral com pivô na quina traseira, abre em leque contínuo)
 *
 * Convenção de coordenadas da van (Fiat Doblò):
 * - Frente (capô, faróis, para-brisa): direção -Z (ou dianteira da cabine)
 * - Traseira (porta-malas, tampa traseira): extremidade +Z (onde o rack termina em Z = +1.50m)
 * - Lado Passageiro: -X (-0.72m)
 * - Lado Motorista: +X (+0.72m)
 */
export class AwningSystem {
  group: THREE.Group;
  config: AwningConfig;
  baseY: number;
  rackOffsetZ: number;
  rackWidth: number;
  rackLength: number;

  private awningMeshesGroup: THREE.Group;

  constructor(
    config: AwningConfig,
    baseY: number = 2.06,
    rackOffsetZ: number = 0.40,
    rackWidth: number = 1.40,
    rackLength: number = 1.80
  ) {
    this.group = new THREE.Group();
    this.group.name = 'AwningSystem';
    this.config = config;
    this.baseY = baseY;
    this.rackOffsetZ = rackOffsetZ;
    this.rackWidth = rackWidth;
    this.rackLength = rackLength;

    this.awningMeshesGroup = new THREE.Group();
    this.awningMeshesGroup.name = 'AwningMeshes';
    this.group.add(this.awningMeshesGroup);

    this.build();
  }

  setConfig(newConfig: AwningConfig) {
    this.config = { ...newConfig };
    this.build();
  }

  updateDimensions(baseY?: number, rackOffsetZ?: number, rackWidth?: number, rackLength?: number) {
    if (baseY !== undefined) this.baseY = baseY;
    if (rackOffsetZ !== undefined) this.rackOffsetZ = rackOffsetZ;
    if (rackWidth !== undefined) this.rackWidth = rackWidth;
    if (rackLength !== undefined) this.rackLength = rackLength;
    this.build();
  }

  build() {
    // Limpa meshes anteriores
    while (this.awningMeshesGroup.children.length > 0) {
      const child = this.awningMeshesGroup.children[0];
      this.awningMeshesGroup.remove(child);
      if ((child as any).geometry) (child as any).geometry.dispose();
      if ((child as any).material) {
        if (Array.isArray((child as any).material)) {
          (child as any).material.forEach((m: any) => m.dispose());
        } else {
          (child as any).material.dispose();
        }
      }
    }

    if (!this.config.enabled) {
      this.group.visible = false;
      return;
    }

    this.group.visible = true;

    if (this.config.type === 'rear') {
      this.buildStraightAwning();
    } else {
      this.buildBatwingAwning();
    }
  }

  /**
   * Constrói o Toldo Reto Overland
   * Pode ser instalado em 3 posições do rack:
   * 1. 'rear' (Atrás / Traseira): montado na travessa traseira, abre para trás cobrindo o porta-malas aberto
   * 2. 'passenger' (Passageiro / Direita): montado na longarina direita, abre para a lateral do passageiro
   * 3. 'driver' (Motorista / Esquerda): montado na longarina esquerda, abre para a lateral do motorista
   *
   * A profundidade ocupada no rack fechado corresponde à largura da bolsa (diâmetro do estojo ~90mm).
   * A extensão/avanço da lona aberta corresponde à profundidade útil do toldo no camping.
   */
  private buildStraightAwning() {
    const side = this.config.side || 'rear';
    const isRear = side === 'rear';
    const isPassenger = side === 'passenger';

    // A largura da bolsa e a profundidade do toldo são estritamente iguais:
    // "a profundidade tem que ter o mesmo tamanho da largura"
    // Os braços que dobram têm o mesmo comprimento da bolsa (rackWidth ou rackLength).
    const caseSpanM = isRear
      ? (this.rackWidth || 1.40)
      : (this.rackLength || 1.80);

    const extensionM = caseSpanM; // Profundidade estritamente igual à largura da bolsa
    const caseY = this.baseY + 0.04;
    const rackRearZ = this.rackOffsetZ - (this.rackLength / 2);
    const halfRackW = this.rackWidth / 2;

    const darkAluMat = new THREE.MeshStandardMaterial({
      color: 0x18181b,
      metalness: 0.85,
      roughness: 0.25
    });
    const capMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      metalness: 0.92,
      roughness: 0.18
    });
    const bracketMat = new THREE.MeshStandardMaterial({
      color: 0x27272a,
      metalness: 0.8,
      roughness: 0.3
    });

    const caseRadius = 0.045; // Diâmetro de 90mm = largura/espessura da bolsa do toldo
    const progress = (this.config.openProgress !== undefined)
      ? this.config.openProgress
      : (this.config.isOpen ? 1.0 : 0.0);

    if (isRear) {
      // ═════════════════════════════════════════════════════════
      // 1. TOLDO RETO TRASEIRO (Montado na travessa traseira)
      // ═════════════════════════════════════════════════════════
      const caseWidth = caseSpanM;
      const caseZ = rackRearZ - 0.045;

      if (!this.config.hideCover) {
        const caseGeo = new THREE.CylinderGeometry(caseRadius, caseRadius, caseWidth, 24);
        caseGeo.rotateZ(Math.PI / 2);
        const caseMesh = new THREE.Mesh(caseGeo, darkAluMat);
        caseMesh.position.set(0, caseY, caseZ);
        caseMesh.castShadow = true;
        caseMesh.receiveShadow = true;
        caseMesh.userData = {
          isAwning: true,
          partLabel: `Toldo Dobrável 2 Pivôs Traseiro Overland (Case ${caseWidth.toFixed(2)}m)`
        };
        this.awningMeshesGroup.add(caseMesh);

        // Tampas laterais
        const capGeo = new THREE.CylinderGeometry(caseRadius + 0.003, caseRadius + 0.003, 0.015, 24);
        capGeo.rotateZ(Math.PI / 2);
        [-caseWidth / 2, caseWidth / 2].forEach(x => {
          const cap = new THREE.Mesh(capGeo, capMat);
          cap.position.set(x, caseY, caseZ);
          this.awningMeshesGroup.add(cap);
        });
      }

      // Brackets na travessa traseira
      [-caseWidth * 0.38, caseWidth * 0.38].forEach(x => {
        const bTop = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.008, 0.06), bracketMat);
        bTop.position.set(x, caseY + 0.01, rackRearZ);
        this.awningMeshesGroup.add(bTop);

        const bFace = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.06, 0.008), bracketMat);
        bFace.position.set(x, caseY - 0.02, caseZ + caseRadius);
        this.awningMeshesGroup.add(bFace);
      });

      // ═════════════════════════════════════════════════════════════════
      // 2 PIVÔS (1 EM CADA LADO DESDOBRANDO OS BRAÇOS EM ARCO DE 90°)
      // ═════════════════════════════════════════════════════════════════
      const hw = caseWidth * 0.48;
      const pivotMat = new THREE.MeshStandardMaterial({
        color: 0xd4d4d8,
        metalness: 0.92,
        roughness: 0.18
      });

      // Mancais verticais dos 2 pivôs (Canto Esquerdo -hw e Canto Direito +hw)
      [-hw, hw].forEach(x => {
        const pivotHub = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.06, 20), pivotMat);
        pivotHub.position.set(x, caseY, caseZ);
        pivotHub.castShadow = true;
        this.awningMeshesGroup.add(pivotHub);

        const pivotBolt = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.075, 16), darkAluMat);
        pivotBolt.position.set(x, caseY, caseZ);
        this.awningMeshesGroup.add(pivotBolt);
      });

      // Desdobramento dos 2 braços giratórios e da lona quando aberto:
      // "ele abre um lado para outro" - Estágio 1: Desdobra Braço 1 | Estágio 2: Desdobra Braço 2
      // "o ferro da parte de trás também encaixa após montagem, assim como os pés"
      if (progress > 0.005) {
        const fabricColor = new THREE.Color(this.config.fabricColor || '#c2b280');
        const fabricMat = new THREE.MeshStandardMaterial({
          color: fabricColor,
          roughness: 0.88,
          metalness: 0.03,
          side: THREE.DoubleSide
        });

        // Profundidade é exatamente a largura da bolsa:
        const armLen = caseWidth;
        const currentDropY = 0.12 * progress;
        const p1 = new THREE.Vector3(-hw, caseY, caseZ);
        const p2 = new THREE.Vector3(hw, caseY, caseZ);

        let t1: THREE.Vector3;
        let t2: THREE.Vector3;
        let vertices: Float32Array;

        if (progress <= 0.5) {
          // Estágio 1: Desdobra o primeiro lado (Braço 1 no Pivô 1 gira de 0° a 90°)
          const subP1 = progress / 0.5; // 0 a 1
          const theta1 = subP1 * (Math.PI / 2);
          const tip1X = -hw + armLen * Math.cos(theta1);
          const tip1Z = caseZ - armLen * Math.sin(theta1);
          const tip1Y = caseY - currentDropY;
          t1 = new THREE.Vector3(tip1X, tip1Y, tip1Z);

          // Braço 2 permanece recolhido ao longo da bolsa (apontando de +hw para -hw)
          t2 = new THREE.Vector3(hw - armLen, caseY, caseZ);

          // Lona abre em triângulo técnico a partir do estojo
          vertices = new Float32Array([
            p1.x, p1.y, p1.z,   p2.x, p2.y, p2.z,   t1.x, t1.y, t1.z,
            p1.x, p1.y, p1.z,   t1.x, t1.y, t1.z,   p2.x, p2.y, p2.z
          ]);
        } else {
          // Estágio 2: Braço 1 já está 90° e Braço 2 desdobra o outro lado (0° a 90°)
          t1 = new THREE.Vector3(-hw, caseY - currentDropY, caseZ - armLen);

          const subP2 = (progress - 0.5) / 0.5; // 0 a 1
          const theta2 = subP2 * (Math.PI / 2);
          const tip2X = hw - armLen * Math.cos(theta2);
          const tip2Z = caseZ - armLen * Math.sin(theta2);
          const tip2Y = caseY - currentDropY;
          t2 = new THREE.Vector3(tip2X, tip2Y, tip2Z);

          // Lona desdobra em quadrilátero sem cruzar nem torcer
          vertices = new Float32Array([
            p1.x, p1.y, p1.z,   p2.x, p2.y, p2.z,   t2.x, t2.y, t2.z,
            p1.x, p1.y, p1.z,   t2.x, t2.y, t2.z,   t1.x, t1.y, t1.z,
            p1.x, p1.y, p1.z,   t2.x, t2.y, t2.z,   p2.x, p2.y, p2.z,
            p1.x, p1.y, p1.z,   t1.x, t1.y, t1.z,   t2.x, t2.y, t2.z
          ]);
        }

        // 1. Lona técnica
        const canvasGeo = new THREE.BufferGeometry();
        canvasGeo.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
        canvasGeo.computeVertexNormals();
        const canvasMesh = new THREE.Mesh(canvasGeo, fabricMat);
        canvasMesh.castShadow = true;
        canvasMesh.receiveShadow = true;
        this.awningMeshesGroup.add(canvasMesh);

        // 2. Braço 1 (Pivô 1 no canto esquerdo - Tubo Redondo Alumínio Ø25mm)
        const mid1 = new THREE.Vector3().addVectors(p1, t1).multiplyScalar(0.5);
        const armGeo = new THREE.CylinderGeometry(0.0125, 0.0125, armLen, 16);
        armGeo.rotateX(Math.PI / 2);
        const arm1 = new THREE.Mesh(armGeo, darkAluMat);
        arm1.position.copy(mid1);
        arm1.lookAt(t1);
        arm1.castShadow = true;
        this.awningMeshesGroup.add(arm1);

        // 3. Braço 2 (Pivô 2 no canto direito - Tubo Redondo Alumínio Ø25mm)
        const mid2 = new THREE.Vector3().addVectors(p2, t2).multiplyScalar(0.5);
        const arm2 = new THREE.Mesh(armGeo, darkAluMat);
        arm2.position.copy(mid2);
        arm2.lookAt(t2);
        arm2.castShadow = true;
        this.awningMeshesGroup.add(arm2);

        // 4. O ferro da parte de trás e os pés SÓ ENCAIXAM APÓS A MONTAGEM (progress >= 0.95)
        if (progress >= 0.95) {
          // Barra transversal externa (tubo redondo de alumínio Ø30mm)
          const leadMid = new THREE.Vector3(0, caseY - currentDropY, caseZ - armLen);
          const leadBarGeo = new THREE.CylinderGeometry(0.015, 0.015, caseWidth * 0.98, 16);
          leadBarGeo.rotateZ(Math.PI / 2);
          const leadBar = new THREE.Mesh(leadBarGeo, darkAluMat);
          leadBar.position.copy(leadMid);
          leadBar.castShadow = true;
          this.awningMeshesGroup.add(leadBar);

          const leadCapGeo = new THREE.CylinderGeometry(0.017, 0.017, 0.012, 16);
          leadCapGeo.rotateZ(Math.PI / 2);
          [t1, t2].forEach(pt => {
            const c = new THREE.Mesh(leadCapGeo, capMat);
            c.position.copy(pt);
            this.awningMeshesGroup.add(c);
          });

          // Postes de solo (os pés telescópicos)
          const poleMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.88, roughness: 0.22 });
          [t1, t2].forEach(pt => {
            const poleHeight = pt.y;
            const upperH = poleHeight * 0.55;
            const upperMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, upperH, 16), poleMat);
            upperMesh.position.set(pt.x, poleHeight - upperH / 2, pt.z);
            upperMesh.castShadow = true;
            this.awningMeshesGroup.add(upperMesh);

            const lockMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.035, 16), darkAluMat);
            lockMesh.position.set(pt.x, poleHeight - upperH, pt.z);
            this.awningMeshesGroup.add(lockMesh);

            const lowerH = poleHeight * 0.50;
            const lowerMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, lowerH, 16), poleMat);
            lowerMesh.position.set(pt.x, lowerH / 2, pt.z);
            lowerMesh.castShadow = true;
            this.awningMeshesGroup.add(lowerMesh);

            const footMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.012, 20), darkAluMat);
            footMesh.position.set(pt.x, 0.006, pt.z);
            footMesh.receiveShadow = true;
            this.awningMeshesGroup.add(footMesh);
          });
        }
      }
    } else {
      // ═════════════════════════════════════════════════════════
      // 2. TOLDO DOBRÁVEL 2 PIVÔS LATERAL (Passageiro ou Motorista)
      // ═════════════════════════════════════════════════════════
      const caseLength = caseSpanM;
      const caseZ = this.rackOffsetZ;
      // Passageiro (direita): -X | Motorista (esquerda): +X
      const sideDir = isPassenger ? -1 : 1;
      const caseX = sideDir * (halfRackW + caseRadius);

      const caseGeo = new THREE.CylinderGeometry(caseRadius, caseRadius, caseLength, 24);
      caseGeo.rotateX(Math.PI / 2); // Orientado ao longo do eixo longitudinal Z
      const caseMesh = new THREE.Mesh(caseGeo, darkAluMat);
      caseMesh.position.set(caseX, caseY, caseZ);
      caseMesh.castShadow = true;
      caseMesh.receiveShadow = true;
      caseMesh.userData = {
        isAwning: true,
        partLabel: `Toldo Dobrável 2 Pivôs Lateral Overland — ${isPassenger ? 'Passageiro' : 'Motorista'} (${caseLength.toFixed(2)}m)`
      };
      this.awningMeshesGroup.add(caseMesh);

      // Tampas nas pontas dianteira e traseira do estojo
      const capGeo = new THREE.CylinderGeometry(caseRadius + 0.003, caseRadius + 0.003, 0.015, 24);
      capGeo.rotateX(Math.PI / 2);
      [-caseLength / 2, caseLength / 2].forEach(dz => {
        const cap = new THREE.Mesh(capGeo, capMat);
        cap.position.set(caseX, caseY, caseZ + dz);
        this.awningMeshesGroup.add(cap);
      });

      // Brackets de fixação na longarina lateral 40x40
      [-caseLength * 0.38, caseLength * 0.38].forEach(dz => {
        // Aba horizontal de apoio sobre a longarina
        const bTop = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.008, 0.04), bracketMat);
        bTop.position.set(caseX - sideDir * 0.035, caseY + 0.01, caseZ + dz);
        this.awningMeshesGroup.add(bTop);

        // Aba vertical que abraça o estojo
        const bFace = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.06, 0.04), bracketMat);
        bFace.position.set(caseX - sideDir * caseRadius, caseY - 0.02, caseZ + dz);
        this.awningMeshesGroup.add(bFace);
      });

      // ═════════════════════════════════════════════════════════════════
      // 2 PIVÔS LATERAIS (1 NA PONTA DIANTEIRA E 1 NA PONTA TRASEIRA)
      // ═════════════════════════════════════════════════════════════════
      const hl = caseLength * 0.48;
      const pivotMat = new THREE.MeshStandardMaterial({
        color: 0xd4d4d8,
        metalness: 0.92,
        roughness: 0.18
      });

      [-hl, hl].forEach(dz => {
        const pivotHub = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.06, 20), pivotMat);
        pivotHub.position.set(caseX, caseY, caseZ + dz);
        pivotHub.castShadow = true;
        this.awningMeshesGroup.add(pivotHub);

        const pivotBolt = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.075, 16), darkAluMat);
        pivotBolt.position.set(caseX, caseY, caseZ + dz);
        this.awningMeshesGroup.add(pivotBolt);
      });

      // Desdobramento dos 2 braços laterais e da lona quando aberto:
      // "ele abre um lado para outro" - Estágio 1: Desdobra Braço Dianteiro | Estágio 2: Desdobra Braço Traseiro
      // "o ferro da parte de trás também encaixa após montagem, assim como os pés"
      if (progress > 0.005) {
        const fabricColor = new THREE.Color(this.config.fabricColor || '#c2b280');
        const fabricMat = new THREE.MeshStandardMaterial({
          color: fabricColor,
          roughness: 0.88,
          metalness: 0.03,
          side: THREE.DoubleSide
        });

        // Profundidade é exatamente o comprimento da bolsa:
        const armLen = caseLength;
        const currentDropY = 0.12 * progress;
        const p1 = new THREE.Vector3(caseX, caseY, caseZ - hl);
        const p2 = new THREE.Vector3(caseX, caseY, caseZ + hl);

        let t1: THREE.Vector3;
        let t2: THREE.Vector3;
        let vertices: Float32Array;

        if (progress <= 0.5) {
          // Estágio 1: Desdobra o primeiro lado (Braço 1 dianteiro gira de 0° a 90°)
          const subP1 = progress / 0.5;
          const theta1 = subP1 * (Math.PI / 2);
          const tip1X = caseX + sideDir * armLen * Math.sin(theta1);
          const tip1Z = (caseZ - hl) + armLen * Math.cos(theta1);
          const tip1Y = caseY - currentDropY;
          t1 = new THREE.Vector3(tip1X, tip1Y, tip1Z);

          // Braço 2 permanece recolhido ao longo da bolsa (apontando de +hl para -hl)
          t2 = new THREE.Vector3(caseX, caseY, (caseZ + hl) - armLen);

          // Lona abre em triângulo a partir da longarina
          vertices = new Float32Array([
            p1.x, p1.y, p1.z,   p2.x, p2.y, p2.z,   t1.x, t1.y, t1.z,
            p1.x, p1.y, p1.z,   t1.x, t1.y, t1.z,   p2.x, p2.y, p2.z
          ]);
        } else {
          // Estágio 2: Braço 1 já está 90° e Braço 2 desdobra o outro lado (0° a 90°)
          t1 = new THREE.Vector3(caseX + sideDir * armLen, caseY - currentDropY, caseZ - hl);

          const subP2 = (progress - 0.5) / 0.5;
          const theta2 = subP2 * (Math.PI / 2);
          const tip2X = caseX + sideDir * armLen * Math.sin(theta2);
          const tip2Z = (caseZ + hl) - armLen * Math.cos(theta2);
          const tip2Y = caseY - currentDropY;
          t2 = new THREE.Vector3(tip2X, tip2Y, tip2Z);

          // Lona desdobra em quadrilátero sem cruzar nem torcer
          vertices = new Float32Array([
            p1.x, p1.y, p1.z,   p2.x, p2.y, p2.z,   t2.x, t2.y, t2.z,
            p1.x, p1.y, p1.z,   t2.x, t2.y, t2.z,   t1.x, t1.y, t1.z,
            p1.x, p1.y, p1.z,   t2.x, t2.y, t2.z,   p2.x, p2.y, p2.z,
            p1.x, p1.y, p1.z,   t1.x, t1.y, t1.z,   t2.x, t2.y, t2.z
          ]);
        }

        // 1. Lona técnica
        const canvasGeo = new THREE.BufferGeometry();
        canvasGeo.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
        canvasGeo.computeVertexNormals();
        const canvasMesh = new THREE.Mesh(canvasGeo, fabricMat);
        canvasMesh.castShadow = true;
        canvasMesh.receiveShadow = true;
        this.awningMeshesGroup.add(canvasMesh);

        // 2. Braço 1 (conectado ao Pivô 1 dianteiro - Tubo Redondo Alumínio Ø25mm)
        const mid1 = new THREE.Vector3().addVectors(p1, t1).multiplyScalar(0.5);
        const armGeo = new THREE.CylinderGeometry(0.0125, 0.0125, armLen, 16);
        armGeo.rotateX(Math.PI / 2);
        const arm1 = new THREE.Mesh(armGeo, darkAluMat);
        arm1.position.copy(mid1);
        arm1.lookAt(t1);
        arm1.castShadow = true;
        this.awningMeshesGroup.add(arm1);

        // 3. Braço 2 (conectado ao Pivô 2 traseiro - Tubo Redondo Alumínio Ø25mm)
        const mid2 = new THREE.Vector3().addVectors(p2, t2).multiplyScalar(0.5);
        const arm2 = new THREE.Mesh(armGeo, darkAluMat);
        arm2.position.copy(mid2);
        arm2.lookAt(t2);
        arm2.castShadow = true;
        this.awningMeshesGroup.add(arm2);

        // 4. O ferro da parte de trás e os pés SÓ ENCAIXAM APÓS A MONTAGEM (progress >= 0.95)
        if (progress >= 0.95) {
          // Barra longitudinal externa conectando as pontas dos 2 braços ao longo do eixo Z (tubo redondo Ø30mm)
          const leadMid = new THREE.Vector3(caseX + sideDir * armLen, caseY - currentDropY, caseZ);
          const leadBarGeo = new THREE.CylinderGeometry(0.015, 0.015, caseLength * 0.98, 16);
          leadBarGeo.rotateX(Math.PI / 2);
          const leadBar = new THREE.Mesh(leadBarGeo, darkAluMat);
          leadBar.position.copy(leadMid);
          leadBar.castShadow = true;
          this.awningMeshesGroup.add(leadBar);

          const leadCapGeo = new THREE.CylinderGeometry(0.017, 0.017, 0.012, 16);
          leadCapGeo.rotateX(Math.PI / 2);
          [t1, t2].forEach(pt => {
            const c = new THREE.Mesh(leadCapGeo, capMat);
            c.position.copy(pt);
            this.awningMeshesGroup.add(c);
          });

          // Postes verticais telescópicos ao solo (os pés)
          const poleMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.88, roughness: 0.22 });
          [t1, t2].forEach(pt => {
            const poleHeight = pt.y;
            const upperH = poleHeight * 0.55;
            const upperMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, upperH, 16), poleMat);
            upperMesh.position.set(pt.x, poleHeight - upperH / 2, pt.z);
            upperMesh.castShadow = true;
            this.awningMeshesGroup.add(upperMesh);

            const lockMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.035, 16), darkAluMat);
            lockMesh.position.set(pt.x, poleHeight - upperH, pt.z);
            this.awningMeshesGroup.add(lockMesh);

            const lowerH = poleHeight * 0.50;
            const lowerMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, lowerH, 16), poleMat);
            lowerMesh.position.set(pt.x, lowerH / 2, pt.z);
            lowerMesh.castShadow = true;
            this.awningMeshesGroup.add(lowerMesh);

            const footMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.012, 20), darkAluMat);
            footMesh.position.set(pt.x, 0.006, pt.z);
            footMesh.receiveShadow = true;
            this.awningMeshesGroup.add(footMesh);
          });
        }
      }
    }
  }

  /**
   * Alias de compatibilidade com testes e código legado
   */
  private buildRearAwning() {
    this.buildStraightAwning();
  }

  /**
   * Constrói o Toldo Asa de Morcego 270° (Expedição Overland)
   * Pivô de alta resistência montado na quina traseira do rack (+1.50m).
   * O estojo se estende para a frente ao longo do bordo lateral.
   * Quando aberto, abre em leque contínuo de 270° cobrindo a lateral e a traseira completa da van.
   */
  private buildBatwingAwning() {
    const isPassenger = this.config.side !== 'driver';
    const sideSign = isPassenger ? -1 : 1; // Passageiro = -X, Motorista = +X
    // 2. Dimensões da pilha do pivô articulado na quina traseira (base: barra de ferro 30×60mm + arruela)
    const fixedArmSize = 0.030;      // 1ª haste fixa: barra quadrada/retangular 30×30mm (prende o tecido c/ ilhós e ganchos)
    const fixedArmHalf = fixedArmSize / 2; // 15mm
    const armRadius = 0.012;         // Hastes móveis (2ª a 5ª): tubo redondo Ø 24mm
    const washerH = 0.002;           // 2mm por arruela (1 arruela espaçadora entre cada par de hastes e na base)
    const armPitchY = 2 * armRadius + washerH; // 26mm centro-a-centro entre hastes redondas
    const baseBarH = 0.030;          // altura da barra de ferro 30×60mm da base (centrada em this.baseY)
    const baseBarDepthZ = 0.060;     // largura (60mm) da barra de ferro 30×60mm
    const nutH = 0.010;

    // A base do pivô é a barra de ferro 30×60mm (this.baseY) + 1 arruela, empilhando as 5 hastes para cima:
    const baseBarTopY = this.baseY + baseBarH / 2;
    const bottomArmY = baseBarTopY + washerH + fixedArmHalf; // 1ª haste (fixa 30×30mm) sobre a arruela da base
    const arm1Y = bottomArmY + fixedArmHalf + washerH + armRadius; // 2ª haste (1ª móvel Ø24mm) acima da arruela
    const topArmY = arm1Y + 3 * armPitchY; // 5ª haste (traseira Ø24mm)
    const caseBottomY = bottomArmY - fixedArmHalf - washerH - 0.015;
    const caseTopY = topArmY + armRadius + washerH + nutH + 0.015;
    const caseW = 0.12;
    const caseH = Math.max(0.18, caseTopY - caseBottomY);
    // O comprimento das barras e do estojo do toldo asa de morcego respeita uma margem de folga
    // para acomodação na bag do toldo (zíper, mancal articulado e ponteiras) e na estrutura do rack.
    const maxStructureL = this.rackLength || 1.80;
    // Estojo (bag): 50mm menor que o rack para não ficar rente às pontas (ex: 1,75m para rack de 1,80m)
    const maxBagL = Math.max(1.20, maxStructureL - 0.05);
    const rawCaseL = this.config.lengthMm ? this.config.lengthMm / 1000 : maxBagL;
    const caseL = Math.min(rawCaseL, maxBagL);

    // Barras radiais: 50mm menores que a bag para caberem com folga confortável dentro do estojo fechado (ex: 1,70m)
    const maxBarL = Math.max(1.10, caseL - 0.05);
    const rawRadius = this.config.extensionMm ? this.config.extensionMm / 1000 : maxBarL;
    const radiusM = Math.min(rawRadius, maxBarL);
    const caseY = (caseBottomY + caseTopY) / 2;

    // Face externa da longarina lateral do rack base
    const rackOuterX = sideSign * (this.rackWidth / 2);
    // Afastamento do suporte (standoff de 22mm para os brackets de fixação fora da barra de ferro)
    const bracketStandoff = 0.022;
    const mountX = rackOuterX + sideSign * (bracketStandoff + caseW / 2);

    // Pivô montado na quina traseira do rack (-Z) para o braço traseiro passar limpo por trás da travessa sem atravessar o rack
    const rackRearZ = this.rackOffsetZ - (this.rackLength / 2);
    const pivotZ = rackRearZ - 0.015;
    // O estojo se estende do pivô traseiro em direção à dianteira da van (+Z)
    const caseCenterZ = pivotZ + caseL / 2;

    const caseMat = new THREE.MeshStandardMaterial({
      color: 0x18181b,
      metalness: 0.25,
      roughness: 0.8
    });
    const strapMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.6 });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.85, roughness: 0.25 });
    const pivotMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.92, roughness: 0.18 });

    if (!this.config.hideCover) {
      // 1. Estojo Longitudinal (Capa PVC 1000D resistente fixada externamente na lateral do rack)
      const caseGeo = new THREE.BoxGeometry(caseW, caseH, caseL);
      const caseMesh = new THREE.Mesh(caseGeo, caseMat);
      caseMesh.position.set(mountX, caseY, caseCenterZ);
      caseMesh.castShadow = true;
      caseMesh.receiveShadow = true;
      caseMesh.userData = {
        isAwning: true,
        partLabel: `Toldo Asa de Morcego 270° Overland (${isPassenger ? 'Lado Passageiro' : 'Lado Motorista'} 2.0m)`
      };
      this.awningMeshesGroup.add(caseMesh);

      // Cintas de fechamento rápido em nylon laranja
      [-0.55, 0, 0.55].forEach(offset => {
        const strapGeo = new THREE.BoxGeometry(caseW + 0.005, caseH + 0.005, 0.03);
        const strap = new THREE.Mesh(strapGeo, strapMat);
        strap.position.set(mountX, caseY, caseCenterZ + offset);
        this.awningMeshesGroup.add(strap);
      });
    }

    // Suportes em L reforçados conectando o estojo à face externa da longarina lateral do rack (alinhados em Y = this.baseY)
    const bracketSpanX = bracketStandoff;
    const bracketCenterX = rackOuterX + sideSign * (bracketStandoff / 2);
    const bracketOffsets = [-0.6, 0, 0.6].filter((off) => Math.abs(off) <= caseL / 2 - 0.06);
    bracketOffsets.forEach(offset => {
      // Braço horizontal alinhado ao eixo Y da longarina (this.baseY)
      const bArmGeo = new THREE.BoxGeometry(bracketSpanX, 0.008, 0.05);
      const bArm = new THREE.Mesh(bArmGeo, metalMat);
      bArm.position.set(bracketCenterX, this.baseY, caseCenterZ + offset);
      this.awningMeshesGroup.add(bArm);

      // Flange vertical (40mm = altura exata da longarina) aparafusada na face externa da longarina
      const bFlangeGeo = new THREE.BoxGeometry(0.006, 0.040, 0.05);
      const bFlange = new THREE.Mesh(bFlangeGeo, metalMat);
      bFlange.position.set(rackOuterX + sideSign * 0.003, this.baseY, caseCenterZ + offset);
      this.awningMeshesGroup.add(bFlange);

      // Placa de reforço vertical no dorso do estojo do toldo ligando o braço ao estojo
      const bBackH = Math.max(0.06, (caseY - this.baseY) + 0.04);
      const bBackGeo = new THREE.BoxGeometry(0.006, bBackH, 0.05);
      const bBack = new THREE.Mesh(bBackGeo, metalMat);
      bBack.position.set(mountX - sideSign * (caseW / 2 + 0.003), (caseY + this.baseY) / 2, caseCenterZ + offset);
      this.awningMeshesGroup.add(bBack);
    });

    // 2. Pivô Articulado na quina traseira: Base em barra de ferro 30×60mm + arruela
    const pivotArmDistX = Math.abs(mountX - rackOuterX);
    const pivotBarSpanX = pivotArmDistX + fixedArmHalf + 0.008;
    const pivotBracketGeo = new THREE.BoxGeometry(pivotBarSpanX, baseBarH, baseBarDepthZ);
    const pivotBracket = new THREE.Mesh(pivotBracketGeo, metalMat);
    pivotBracket.position.set(
      rackOuterX + sideSign * (pivotBarSpanX / 2),
      this.baseY,
      pivotZ
    );
    pivotBracket.castShadow = true;
    pivotBracket.receiveShadow = true;
    pivotBracket.userData = { isAwning: true, partLabel: 'Base do Pivô — Barra de Ferro 30×60mm' };
    // CAP plástico PEAD 30×60mm na ponta externa exposta da barra da base
    const baseCapMat = new THREE.MeshStandardMaterial({ color: 0x181a1f, roughness: 0.62, metalness: 0.06 });
    const baseBarCap = buildMetalonCapMesh(baseBarDepthZ, baseBarH, 0.002, baseCapMat, { centered: false });
    baseBarCap.position.set(sideSign * (pivotBarSpanX / 2), 0, 0);
    baseBarCap.rotation.y = sideSign > 0 ? Math.PI / 2 : -Math.PI / 2;
    pivotBracket.add(baseBarCap);
    this.awningMeshesGroup.add(pivotBracket);

    // Parafuso central vertical atravessando a barra 30×60mm da base, 5 hastes (1ª fixa + 4 móveis) e arruelas
    const boltBottomY = this.baseY - baseBarH / 2 - nutH;
    const boltTopY = topArmY + armRadius + washerH + nutH;
    const boltLen = boltTopY - boltBottomY;
    const boltGeo = new THREE.CylinderGeometry(0.0055, 0.0055, boltLen, 16);
    const boltMesh = new THREE.Mesh(boltGeo, pivotMat);
    boltMesh.position.set(mountX, (boltBottomY + boltTopY) / 2, pivotZ);
    boltMesh.userData = { isAwning: true, partLabel: 'Parafuso Central Inox do Pivô 270°' };
    this.awningMeshesGroup.add(boltMesh);

    const nutGeo = new THREE.CylinderGeometry(0.011, 0.011, nutH, 6);
    const topNut = new THREE.Mesh(nutGeo, pivotMat);
    topNut.position.set(mountX, topArmY + armRadius + washerH + nutH / 2, pivotZ);
    this.awningMeshesGroup.add(topNut);

    // Cabeça/porca inferior encostada exatamente na face de baixo da barra 30×60mm da base
    const botHead = new THREE.Mesh(nutGeo, pivotMat);
    botHead.position.set(mountX, this.baseY - baseBarH / 2 - nutH / 2, pivotZ);
    this.awningMeshesGroup.add(botHead);

    // 1 Arruela lisa inox na base (sobre a barra 30×60mm), entre cada par de hastes e no topo
    const washerMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.95, roughness: 0.12 });
    const washerGeo = new THREE.CylinderGeometry(0.013, 0.013, washerH, 20);

    // Arruela da base (entre a barra 30×60mm e a 1ª haste fixa 30×30mm) e arruela de topo
    const botWasher = new THREE.Mesh(washerGeo, washerMat);
    botWasher.position.set(mountX, baseBarTopY + washerH / 2, pivotZ);
    botWasher.userData = { isAwning: true, partLabel: 'Arruela Lisa Inox (Base do Pivô)' };
    this.awningMeshesGroup.add(botWasher);
    const topWasher = new THREE.Mesh(washerGeo, washerMat);
    topWasher.position.set(mountX, topArmY + armRadius + washerH / 2, pivotZ);
    this.awningMeshesGroup.add(topWasher);

    for (let g = 0; g < 4; g++) {
      const gapCenterY = g === 0
        ? bottomArmY + fixedArmHalf + washerH / 2
        : arm1Y + (g - 0.5) * armPitchY;
      // 1 arruela separando a haste de baixo da haste de cima
      const spacerWasher = new THREE.Mesh(washerGeo, washerMat);
      spacerWasher.position.set(mountX, gapCenterY, pivotZ);
      spacerWasher.userData = { isAwning: true, partLabel: `Arruela Lisa Inox (Pivô #${g + 1})` };
      this.awningMeshesGroup.add(spacerWasher);
    }

    // 1ª haste (lateral, idx = 0): barra retangular/quadrada FIXA 30×30mm ao longo do rack
    // Estende-se fixedArmHalf (15mm) atrás do centro do parafuso para que o parafuso atravesse o miolo da barra
    const fixedArmBase = new THREE.Vector3(mountX, bottomArmY, pivotZ);
    const fixedArmTip = new THREE.Vector3(mountX, bottomArmY, +(pivotZ + radiusM).toFixed(4));
    const fixedArmBack = new THREE.Vector3(mountX, bottomArmY, pivotZ - fixedArmHalf);
    const fixedArmVec = new THREE.Vector3().subVectors(fixedArmTip, fixedArmBase);
    const fixedArmMeshLen = fixedArmBack.distanceTo(fixedArmTip);
    const fixedArmGeo = new THREE.BoxGeometry(fixedArmSize, fixedArmSize, fixedArmMeshLen);
    const fixedArmMesh = new THREE.Mesh(fixedArmGeo, metalMat);
    fixedArmMesh.userData = {
      isAwningProfile: true,
      isSideArm: true,
      isFixedArm: true,
      profileSpec: '30x30mm',
      lengthM: radiusM
    };
    fixedArmMesh.position.copy(fixedArmBack).add(fixedArmTip).multiplyScalar(0.5);
    fixedArmMesh.castShadow = true;
    fixedArmMesh.receiveShadow = true;
    // CAPs plásticos PEAD 30×30mm nas duas pontas da 1ª haste fixa
    const fixedCapFront = buildMetalonCapMesh(fixedArmSize, fixedArmSize, 0.002, baseCapMat, { centered: false });
    fixedCapFront.position.set(0, 0, fixedArmMeshLen / 2);
    fixedArmMesh.add(fixedCapFront);
    const fixedCapRear = buildMetalonCapMesh(fixedArmSize, fixedArmSize, 0.002, baseCapMat, { centered: false });
    fixedCapRear.position.set(0, 0, -fixedArmMeshLen / 2);
    fixedCapRear.rotation.y = Math.PI;
    fixedArmMesh.add(fixedCapRear);
    this.awningMeshesGroup.add(fixedArmMesh);

    // Ganchos metálicos fixados na face externa da barra 30×30mm (visíveis também quando o toldo está fechado)
    const hookFractions = [0.08, 0.26, 0.44, 0.62, 0.80, 0.96];
    const hookMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.92, roughness: 0.2 });
    const hookFaceX = mountX + sideSign * fixedArmHalf;

    // 3. Estrutura Desdobrada em Leque 270° com Abertura Progressiva Contínua (4 hastes móveis + lona)
    const progress = (this.config.openProgress !== undefined)
      ? this.config.openProgress
      : (this.config.isOpen ? 1.0 : 0.0);

    // Helper para gerar um gancho em "J" contínuo (TubeGeometry) rigorosamente no plano de 90° da haste/barra
    const createJHookGeometry = (
      hookStart: THREE.Vector3,
      outDir: THREE.Vector3,
      upDir: THREE.Vector3,
      reach: number
    ): THREE.TubeGeometry => {
      const d = Math.max(0.010, reach);
      const pt = (s: number, h: number) =>
        hookStart.clone().addScaledVector(outDir, s).addScaledVector(upDir, h);
      const curve = new THREE.CatmullRomCurve3([
        pt(0, 0),
        pt(Math.max(0.002, d - 0.0085), -0.0005),
        pt(Math.max(0.003, d - 0.005), -0.0038),
        pt(d, -0.0036),
        pt(d + 0.0005, 0.0028),
        pt(d - 0.0032, 0.0052),
        pt(d - 0.0058, 0.0032)
      ]);
      return new THREE.TubeGeometry(curve, 16, 0.0016, 8, false);
    };

    // 5 Braços radiais cobrindo o leque de 270° (sempre presentes: recolhidos a 0° quando fechado):
    // idx = 0 (angle = 0): 1ª haste FIXA 30×30mm apontando para a dianteira (+Z), ao longo do rack
    // idx = 1..4: 4 hastes móveis Ø24mm que abrem progressivamente até 270° (traseira da van)
    const targetAngles = [
      0,
      (Math.PI * 3) / 8,
      (Math.PI * 3) / 4,
      (Math.PI * 9) / 8,
      (Math.PI * 3) / 2
    ];

    const poleMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.88, roughness: 0.22 });
    const armSegments: Array<{
      base: THREE.Vector3;
      tip: THREE.Vector3;
      axis: THREE.Vector3;
      fallbackSide: THREE.Vector3;
      isFixedBar?: boolean;
    }> = [
      {
        base: fixedArmBase,
        tip: fixedArmTip,
        axis: fixedArmVec.clone().normalize(),
        fallbackSide: new THREE.Vector3(sideSign, 0, 0),
        isFixedBar: true
      }
    ];

    targetAngles.forEach((targetAngle, idx) => {
      // A 1ª haste (idx = 0) é fixa 30×30mm e já foi construída acima
      if (idx === 0) return;

      const isRearArm = (idx === targetAngles.length - 1);
      const armBaseY = arm1Y + (idx - 1) * armPitchY;

      // Abertura progressiva das 4 hastes móveis proporcional ao slider (0° quando fechado)
      const currentAngle = targetAngle * progress;
      const dirX = sideSign * Math.sin(currentAngle);
      const dirZ = Math.cos(currentAngle);

      // Todas as hastes permanecem totalmente horizontais na altura do seu respectivo nível no pivô
      const tipY = armBaseY;
      const tipX = mountX + dirX * radiusM;
      // Na abertura completa (100%), o braço traseiro fixa exatamente em pivotZ (paralelo e rente à barra de trás)
      const tipZ = (isRearArm && progress >= 0.999) ? pivotZ : +(pivotZ + dirZ * radiusM).toFixed(4);

      const basePt = new THREE.Vector3(mountX, armBaseY, pivotZ);
      const tipPt = new THREE.Vector3(tipX, tipY, tipZ);
      const armVec = new THREE.Vector3().subVectors(tipPt, basePt);
      const armLen3D = armVec.length();
      const armAxis = armVec.clone().normalize();
      const fallbackSide = new THREE.Vector3(
        sideSign * Math.cos(currentAngle),
        0,
        -Math.sin(currentAngle)
      ).normalize();

      armSegments.push({
        base: basePt,
        tip: tipPt,
        axis: armAxis,
        fallbackSide
      });

      // Braço radial em tubo redondo de alumínio estrutural (Ø 24mm):
      // Estende-se 18mm atrás do centro do parafuso (olhal/passagem) para que o parafuso atravesse o miolo do tubo
      const pivotOverhang = 0.018;
      const armBackPt = basePt.clone().addScaledVector(armAxis, -pivotOverhang);
      const armMeshLen = armLen3D + pivotOverhang;
      const armGeo = new THREE.CylinderGeometry(armRadius, armRadius, armMeshLen, 16);
      armGeo.rotateX(Math.PI / 2);
      const armCenter = new THREE.Vector3().addVectors(armBackPt, tipPt).multiplyScalar(0.5);
      const armMesh = new THREE.Mesh(armGeo, metalMat);
      armMesh.userData = {
        isAwningProfile: true,
        ...(isRearArm ? { isRearArm: true } : {}),
        lengthM: radiusM
      };
      armMesh.position.copy(armCenter);
      armMesh.lookAt(tipPt);
      armMesh.castShadow = true;

      // CAPs plásticos redondos PEAD Ø24mm nas duas pontas do tubo (pivô e ponta externa)
      const roundCapFlangeGeo = new THREE.CylinderGeometry(armRadius + 0.0005, armRadius + 0.0005, 0.004, 16);
      roundCapFlangeGeo.rotateX(Math.PI / 2);
      const roundCapData = {
        isAwning: true,
        isCover: true,
        isMetalonCap: true,
        capSizeMm: 24,
        name: 'Cover / Ponteira Plástica Redonda (Ø24 mm)',
        partLabel: 'CAP / Ponteira Plástica Redonda (Ø24 mm)',
        category: '🛡️ Cover / Acabamento',
        barProfile: 'Ø24 mm (Encaixe Interno)',
        material: 'Polietileno de Alta Densidade (PEAD)',
        purpose: 'Ponteira plástica de vedação e acabamento das hastes redondas do toldo'
      };
      [-armMeshLen / 2 - 0.002, armMeshLen / 2 + 0.002].forEach((cz) => {
        const capMesh = new THREE.Mesh(roundCapFlangeGeo, baseCapMat);
        capMesh.position.set(0, 0, cz);
        capMesh.userData = { ...roundCapData };
        armMesh.add(capMesh);
      });

      this.awningMeshesGroup.add(armMesh);

      // Poste vertical telescópico central de apoio ao solo (apenas no braço do meio #3 / idx === 2):
      // As pontas são auto-portantes / cantilever, mantendo apenas a sustentação central fincada ao solo.
      if (progress >= 0.95 && idx === 2) {
        const poleH = tipY;
        const poleGeo = new THREE.CylinderGeometry(0.014, 0.014, poleH, 16);
        const poleMesh = new THREE.Mesh(poleGeo, poleMat);
        poleMesh.position.set(tipX, poleH / 2, tipZ);
        poleMesh.castShadow = true;
        this.awningMeshesGroup.add(poleMesh);

        // Sapata
        const footGeo = new THREE.CylinderGeometry(0.045, 0.055, 0.012, 16);
        const footMesh = new THREE.Mesh(footGeo, caseMat);
        footMesh.position.set(tipX, 0.006, tipZ);
        this.awningMeshesGroup.add(footMesh);
      }
    });

    if (progress <= 0.005) {
      const outDir = new THREE.Vector3(sideSign, 0, 0);
      const upDir = new THREE.Vector3(0, 1, 0);
      hookFractions.forEach((frac, hIdx) => {
        const hz = pivotZ + frac * radiusM;
        const hStart = new THREE.Vector3(hookFaceX, bottomArmY, hz);
        const hookMesh = new THREE.Mesh(createJHookGeometry(hStart, outDir, upDir, 0.015), hookMat);
        hookMesh.userData = { isAwning: true, isAwningHook: true, partLabel: `Gancho 90° de Fixação da Lona #${hIdx + 1}` };
        this.awningMeshesGroup.add(hookMesh);
      });
    }

    if (progress > 0.005) {
      const fabricColor = new THREE.Color(this.config.fabricColor || '#c2b280');
      const fabricMat = new THREE.MeshStandardMaterial({
        color: fabricColor,
        roughness: 0.88,
        metalness: 0.03,
        side: THREE.DoubleSide
      });

      // Calcula o ponto exato na borda (superfície do cilindro) da haste A voltada para a haste B,
      // projetando o vetor entre centros (centerB - centerA) no plano perpendicular ao eixo do cilindro A.
      const getCylinderEdgePoint = (
        centerA: THREE.Vector3,
        axisA: THREE.Vector3,
        centerB: THREE.Vector3,
        fallbackDir: THREE.Vector3,
        radius: number
      ): THREE.Vector3 => {
        const diff = new THREE.Vector3().subVectors(centerB, centerA);
        const projAlongAxis = diff.dot(axisA);
        const radial = diff.addScaledVector(axisA, -projAlongAxis);
        if (radial.lengthSq() < 1e-10) {
          radial.copy(fallbackDir);
        } else {
          radial.normalize();
        }
        return centerA.clone().addScaledVector(radial, radius);
      };

      // Lona em leque contínuo ligando a borda de cada haste (via ganchos a 90° + ilhós com furo real no tecido)
      const tStart = Math.min(0.02, 0.015 / Math.max(0.1, radiusM));
      const hookGap = 0.006;        // 6mm de vão do gancho entre a superfície da haste e a borda do tecido
      const eyeletAcrossInset = 0.012; // 12mm ao longo da corda (~10mm perpendicular à borda -> ilhós 100% dentro)
      const eyeletHoleRadius = 0.0048; // Raio do furo real recortado no tecido (Ø9.6mm, emoldurado pelo ilhós)

      const computeSectorEdgesAt = (
        armA: (typeof armSegments)[number],
        armB: (typeof armSegments)[number],
        t: number
      ) => {
        const cA = new THREE.Vector3().lerpVectors(armA.base, armA.tip, t);
        const cB = new THREE.Vector3().lerpVectors(armB.base, armB.tip, t);

        const surfaceA = armA.isFixedBar
          ? new THREE.Vector3(hookFaceX, bottomArmY, cA.z)
          : getCylinderEdgePoint(cA, armA.axis, cB, armA.fallbackSide, armRadius);
        const surfaceB = getCylinderEdgePoint(cB, armB.axis, cA, armB.fallbackSide.clone().negate(), armRadius);

        const spanVec = new THREE.Vector3().subVectors(surfaceB, surfaceA);
        const spanLen = spanVec.length();
        const spanDir = spanLen > 1e-6 ? spanVec.clone().divideScalar(spanLen) : armA.fallbackSide.clone();
        const effGap = Math.min(hookGap, spanLen * 0.2);

        const edgeA = surfaceA.clone().addScaledVector(spanDir, effGap);
        const edgeB = surfaceB.clone().addScaledVector(spanDir, -effGap);
        return { surfaceA, surfaceB, edgeA, edgeB };
      };

      const eyeletMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.9, roughness: 0.22 });
      const eyeletGeo = new THREE.TorusGeometry(0.006, 0.0018, 10, 16); // Ø15.6mm externo, furo interno Ø8.4mm
      const unitZ = new THREE.Vector3(0, 0, 1);

      // Adiciona gancho em "J" contínuo rigorosamente no plano de 90° da haste/barra + ilhós alinhado ao plano do tecido
      const addPerpHookAndEyelet = (
        arm: (typeof armSegments)[number],
        eyeletPos: THREE.Vector3,
        fabricNormal: THREE.Vector3,
        labelSuffix: string
      ) => {
        // Ilhós de latão emoldurando o furo real no plano exato da lona
        const eyelet = new THREE.Mesh(eyeletGeo, eyeletMat);
        eyelet.position.copy(eyeletPos);
        eyelet.quaternion.setFromUnitVectors(unitZ, fabricNormal);
        eyelet.userData = { isAwning: true, isAwningEyelet: true, partLabel: `Ilhós Latão (${labelSuffix})` };
        this.awningMeshesGroup.add(eyelet);

        // Projeção ortogonal exata de eyeletPos sobre o eixo da haste/barra -> garante plano exato de 90°
        const toEyelet = new THREE.Vector3().subVectors(eyeletPos, arm.base);
        const proj = toEyelet.dot(arm.axis);
        const cProj = arm.base.clone().addScaledVector(arm.axis, proj);
        const perpVec = new THREE.Vector3().subVectors(eyeletPos, cProj);
        const perpDist = perpVec.length();
        if (perpDist < 1e-4) return;
        const perpDir = perpVec.clone().divideScalar(perpDist);

        // Vetor "up" também rigorosamente perpendicular ao eixo da haste/barra (e apontando para cima +Y)
        const upDir = fabricNormal.clone().addScaledVector(arm.axis, -fabricNormal.dot(arm.axis));
        if (upDir.lengthSq() < 1e-6) {
          upDir.crossVectors(arm.axis, perpDir);
        }
        upDir.normalize();
        if (upDir.y < 0) upDir.negate();

        // Ponto de saída do gancho na superfície exata da barra 30×30mm ou do cilindro Ø24mm
        let surfaceOffset = armRadius;
        if (arm.isFixedBar) {
          surfaceOffset = fixedArmHalf / Math.max(0.2, Math.abs(perpDir.x));
        }
        const hookStart = cProj.clone().addScaledVector(perpDir, surfaceOffset);
        const hookReach = Math.max(0.010, perpDist - surfaceOffset);

        const hookMesh = new THREE.Mesh(createJHookGeometry(hookStart, perpDir, upDir, hookReach), hookMat);
        hookMesh.userData = {
          isAwning: true,
          isAwningHook: true,
          hookDir: perpDir.clone(),
          partLabel: `Gancho 90° (${labelSuffix})`
        };
        this.awningMeshesGroup.add(hookMesh);
      };

      const sectorPositions: number[] = [];

      for (let i = 0; i < armSegments.length - 1; i++) {
        const armA = armSegments[i];
        const armB = armSegments[i + 1];

        const startEdges = computeSectorEdgesAt(armA, armB, tStart);
        const endEdges = computeSectorEdgesAt(armA, armB, 1.0);
        const halfW0 = Math.max(0.002, startEdges.edgeA.distanceTo(startEdges.edgeB) / 2);
        const halfW1 = Math.max(0.02, endEdges.edgeA.distanceTo(endEdges.edgeB) / 2);
        // Altura real do trapézio em 2D (escala 1:1 com 3D para que os furos fiquem perfeitamente circulares)
        const radialSpan = Math.max(0.05, radiusM * (1 - tStart));
        const sectorLen = Math.sqrt(Math.max(0.0025, radialSpan * radialSpan - (halfW1 - halfW0) * (halfW1 - halfW0)));

        // Constrói o gomo em 2D (metros reais) com furos circulares reais para todos os ilhós
        const shape = new THREE.Shape();
        shape.moveTo(-halfW0, 0);
        shape.lineTo(halfW0, 0);
        shape.lineTo(halfW1, sectorLen);
        shape.lineTo(-halfW1, sectorLen);
        shape.closePath();

        // Adiciona os furos reais dos ilhós em ambas as bordas do gomo
        hookFractions.forEach((frac, hIdx) => {
          const t = Math.max(tStart, Math.min(0.98, frac));
          const u = (t - tStart) / (1 - tStart);
          const y2d = u * sectorLen;
          const halfW = halfW0 + (halfW1 - halfW0) * u;

          // Posiciona os ilhós e ganchos 90° exatamente no centro de cada furo em 3D
          const tNext = Math.min(1.0, t + 0.01);
          const curr = computeSectorEdgesAt(armA, armB, t);
          const next = computeSectorEdgesAt(armA, armB, tNext);
          const spanLen = curr.edgeA.distanceTo(curr.edgeB);

          if (spanLen > eyeletAcrossInset * 2 + 0.008) {
            const vA = eyeletAcrossInset / spanLen;
            const vB = 1 - vA;
            const xLeft = -halfW + vA * (2 * halfW);
            const xRight = -halfW + vB * (2 * halfW);
            const rx = eyeletHoleRadius * ((2 * halfW) / spanLen);
            const ry = eyeletHoleRadius;

            if (xLeft - rx > -halfW + 0.001 && xRight + rx < halfW - 0.001) {
              const holeLeft = new THREE.Path();
              holeLeft.absellipse(xLeft, y2d, rx, ry, 0, Math.PI * 2, true, 0);
              shape.holes.push(holeLeft);

              const holeRight = new THREE.Path();
              holeRight.absellipse(xRight, y2d, rx, ry, 0, Math.PI * 2, true, 0);
              shape.holes.push(holeRight);
            }

            const eyeletPosA = new THREE.Vector3().lerpVectors(curr.edgeA, curr.edgeB, vA);
            const eyeletPosB = new THREE.Vector3().lerpVectors(curr.edgeA, curr.edgeB, vB);

            const acrossDir = new THREE.Vector3().subVectors(curr.edgeB, curr.edgeA).normalize();
            const alongDirA = new THREE.Vector3().subVectors(next.edgeA, curr.edgeA).normalize();
            const normalA = new THREE.Vector3().crossVectors(alongDirA, acrossDir).normalize();
            if (normalA.lengthSq() < 1e-6) normalA.set(0, 1, 0);

            const alongDirB = new THREE.Vector3().subVectors(next.edgeB, curr.edgeB).normalize();
            const normalB = new THREE.Vector3().crossVectors(alongDirB, acrossDir).normalize();
            if (normalB.lengthSq() < 1e-6) normalB.set(0, 1, 0);

            addPerpHookAndEyelet(armA, eyeletPosA, normalA, `Gomo ${i + 1} Haste ${i + 1} #${hIdx + 1}`);
            addPerpHookAndEyelet(armB, eyeletPosB, normalB, `Gomo ${i + 1} Haste ${i + 2} #${hIdx + 1}`);
          }
        });

        // Triangula o gomo 2D com os furos reais e projeta cada vértice na superfície 3D borda-a-borda
        const flatGeo = new THREE.ShapeGeometry(shape, 10);
        const flatPos = flatGeo.getAttribute('position') as THREE.BufferAttribute;
        const flatIdx = flatGeo.getIndex();

        const mapVertexTo3D = (idx2d: number): THREE.Vector3 => {
          const x2d = flatPos.getX(idx2d);
          const y2d = flatPos.getY(idx2d);
          const u = Math.max(0, Math.min(1, y2d / sectorLen));
          const t = tStart + u * (1 - tStart);
          const halfW = halfW0 + (halfW1 - halfW0) * u;
          const v = Math.max(0, Math.min(1, (x2d + halfW) / (2 * halfW)));
          const { edgeA, edgeB } = computeSectorEdgesAt(armA, armB, t);
          return new THREE.Vector3().lerpVectors(edgeA, edgeB, v);
        };

        if (flatIdx) {
          for (let k = 0; k < flatIdx.count; k += 3) {
            const p0 = mapVertexTo3D(flatIdx.getX(k));
            const p1 = mapVertexTo3D(flatIdx.getX(k + 1));
            const p2 = mapVertexTo3D(flatIdx.getX(k + 2));
            if (sideSign < 0) {
              sectorPositions.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z, p2.x, p2.y, p2.z);
            } else {
              sectorPositions.push(p0.x, p0.y, p0.z, p2.x, p2.y, p2.z, p1.x, p1.y, p1.z);
            }
          }
        }
        flatGeo.dispose();
      }

      const lonaGeo = new THREE.BufferGeometry();
      lonaGeo.setAttribute('position', new THREE.Float32BufferAttribute(sectorPositions, 3));
      lonaGeo.computeVertexNormals();
      const lonaMesh = new THREE.Mesh(lonaGeo, fabricMat);
      lonaMesh.userData = { isAwningFabric: true };
      lonaMesh.castShadow = true;
      lonaMesh.receiveShadow = true;
      this.awningMeshesGroup.add(lonaMesh);
    }
  }
}
