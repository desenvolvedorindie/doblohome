import * as THREE from 'three';
import { AwningConfig } from '../types';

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
    const caseW = 0.12;
    const caseH = 0.14;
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
    const caseY = this.baseY + 0.05;

    // Face externa da longarina lateral do rack base
    const rackOuterX = sideSign * (this.rackWidth / 2);
    // Afastamento do suporte (standoff de 22mm para os brackets de fixação fora da barra de ferro)
    const bracketStandoff = 0.022;
    const mountX = rackOuterX + sideSign * (bracketStandoff + caseW / 2);

    // Pivô montado com recuo técnico na quina traseira do rack (-Z)
    const rackRearZ = this.rackOffsetZ - (this.rackLength / 2);
    // Para que o braço transversal de 270° passe BEM RENTE à face traseira da travessa sem colidir com ela:
    // A travessa do rack tem face traseira em rackRearZ. Com a espessura do braço de 24mm (semi-espessura 12mm),
    // posicionamos o centro do pivô em rackRearZ - 0.015m, deixando uma folga precisa de 3mm rente à barra do rack.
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

    // Suportes em L reforçados conectando o estojo à face externa da longarina lateral do rack
    const bracketSpanX = bracketStandoff + 0.015;
    const bracketCenterX = rackOuterX + sideSign * (bracketStandoff / 2);
    [-0.6, 0, 0.6].forEach(offset => {
      // Braço horizontal que projeta para fora da longarina
      const bArmGeo = new THREE.BoxGeometry(bracketSpanX, 0.008, 0.05);
      const bArm = new THREE.Mesh(bArmGeo, metalMat);
      bArm.position.set(bracketCenterX, caseY - 0.02, caseCenterZ + offset);
      this.awningMeshesGroup.add(bArm);

      // Flange vertical aparafusada na face externa da longarina
      const bFlangeGeo = new THREE.BoxGeometry(0.006, 0.05, 0.05);
      const bFlange = new THREE.Mesh(bFlangeGeo, metalMat);
      bFlange.position.set(rackOuterX - sideSign * 0.003, caseY - 0.02, caseCenterZ + offset);
      this.awningMeshesGroup.add(bFlange);

      // Placa de reforço vertical no dorso do estojo do toldo
      const bBackGeo = new THREE.BoxGeometry(0.006, 0.06, 0.05);
      const bBack = new THREE.Mesh(bBackGeo, metalMat);
      bBack.position.set(mountX - sideSign * (caseW / 2 + 0.003), caseY, caseCenterZ + offset);
      this.awningMeshesGroup.add(bBack);
    });

    // 2. Pivô Articulado de Alta Carga na quina traseira
    const pivotGeo = new THREE.CylinderGeometry(0.038, 0.038, 0.16, 20);
    const pivotMesh = new THREE.Mesh(pivotGeo, pivotMat);
    pivotMesh.position.set(mountX, caseY, pivotZ);
    this.awningMeshesGroup.add(pivotMesh);

    // Suporte reforçado do mancal do pivô conectado à quina traseira da longarina/travessa
    const pivotArmDistX = Math.abs(mountX - rackOuterX);
    const pivotBracketGeo = new THREE.BoxGeometry(pivotArmDistX + 0.02, 0.012, 0.06);
    const pivotBracket = new THREE.Mesh(pivotBracketGeo, metalMat);
    pivotBracket.position.set(
      (mountX + rackOuterX) / 2,
      caseY - 0.03,
      rackRearZ + 0.01
    );
    this.awningMeshesGroup.add(pivotBracket);

    // 3. Estrutura Desdobrada em Leque 270° com Abertura Progressiva Contínua
    const progress = (this.config.openProgress !== undefined)
      ? this.config.openProgress
      : (this.config.isOpen ? 1.0 : 0.0);

    if (progress > 0.005) {
      const fabricColor = new THREE.Color(this.config.fabricColor || '#c2b280');
      const fabricMat = new THREE.MeshStandardMaterial({
        color: fabricColor,
        roughness: 0.88,
        metalness: 0.03,
        side: THREE.DoubleSide
      });

      // 5 Braços radiais cobrindo o leque de 270°:
      // angle = 0: aponta para a dianteira (+Z), ao longo do estojo
      // angle = 270°: atravessa a traseira da van paralelamente à travessa traseira do rack
      const targetAngles = [
        0,
        (Math.PI * 3) / 8,
        (Math.PI * 3) / 4,
        (Math.PI * 9) / 8,
        (Math.PI * 3) / 2
      ];

      const poleMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.88, roughness: 0.22 });
      const outerPoints: THREE.Vector3[] = [];

      targetAngles.forEach((targetAngle, idx) => {
        const isRearArm = (idx === targetAngles.length - 1);
        const isSideArm = (idx === 0);

        // Abertura progressiva dos braços proporcional ao slider
        const currentAngle = targetAngle * progress;
        const dirX = sideSign * Math.sin(currentAngle);
        const dirZ = Math.cos(currentAngle);

        // Os braços de apoio estrutural no rack (traseiro e lateral) são mantidos rigorosamente nivelados
        // sem caimento (drop = 0), garantindo alinhamento perfeitamente rente à travessa traseira do rack.
        // Os braços intermediários em balanço possuem caimento suave proporcional para escoamento pluvial.
        const drop = (isRearArm || isSideArm) ? 0.0 : +(0.14 * progress).toFixed(4);
        const tipX = mountX + dirX * radiusM;
        const tipY = caseY - drop;
        // Na abertura completa (100%), o braço traseiro fixa exatamente em pivotZ (paralelo e rente à barra de trás)
        const tipZ = (isRearArm && progress >= 0.999) ? pivotZ : +(pivotZ + dirZ * radiusM).toFixed(4);
        outerPoints.push(new THREE.Vector3(tipX, tipY, tipZ));

        // Braço radial em tubo redondo de alumínio estrutural (Ø 24mm)
        const armRadius = 0.012;
        if (isRearArm && progress >= 0.999) {
          // Quando totalmente aberto a 270°, o braço traseiro corre exatamente ao longo do eixo X,
          // perfeitamente paralelo e rente à travessa traseira sem qualquer inclinação angular ou torção
          const armGeo = new THREE.CylinderGeometry(armRadius, armRadius, radiusM, 16);
          armGeo.rotateZ(Math.PI / 2);
          const armMesh = new THREE.Mesh(armGeo, metalMat);
          armMesh.userData = { isAwningProfile: true, isRearArm: true, lengthM: radiusM };
          armMesh.position.set(mountX + (dirX * radiusM) / 2, caseY, pivotZ);
          armMesh.rotation.set(0, 0, 0);
          armMesh.castShadow = true;
          this.awningMeshesGroup.add(armMesh);
        } else if (isSideArm && currentAngle === 0) {
          const armGeo = new THREE.CylinderGeometry(armRadius, armRadius, radiusM, 16);
          armGeo.rotateX(Math.PI / 2);
          const armMesh = new THREE.Mesh(armGeo, metalMat);
          armMesh.userData = { isAwningProfile: true, isSideArm: true, lengthM: radiusM };
          armMesh.position.set(mountX, caseY, pivotZ + radiusM / 2);
          armMesh.rotation.set(0, 0, 0);
          armMesh.castShadow = true;
          this.awningMeshesGroup.add(armMesh);
        } else {
          const armGeo = new THREE.CylinderGeometry(armRadius, armRadius, radiusM, 16);
          armGeo.rotateX(Math.PI / 2);
          const armCenter = new THREE.Vector3(
            mountX + (dirX * radiusM) / 2,
            caseY - drop / 2,
            pivotZ + (dirZ * radiusM) / 2
          );
          const armMesh = new THREE.Mesh(armGeo, metalMat);
          armMesh.userData = { isAwningProfile: true, lengthM: radiusM };
          armMesh.position.copy(armCenter);
          armMesh.lookAt(new THREE.Vector3(tipX, tipY, tipZ));
          armMesh.castShadow = true;
          this.awningMeshesGroup.add(armMesh);
        }

        // Terminal do braço com olhal
        const tipGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.04, 12);
        const tipMesh = new THREE.Mesh(tipGeo, pivotMat);
        tipMesh.position.set(tipX, tipY, tipZ);
        this.awningMeshesGroup.add(tipMesh);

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

      // Lona em leque contínuo multifacetada conectando o pivô central a todos os braços
      const lonaGeo = new THREE.BufferGeometry();
      const vertices: number[] = [];

      for (let i = 0; i < outerPoints.length - 1; i++) {
        const p1 = outerPoints[i];
        const p2 = outerPoints[i + 1];

        // Triângulo frontal
        vertices.push(mountX, caseY, pivotZ);
        vertices.push(p1.x, p1.y, p1.z);
        vertices.push(p2.x, p2.y, p2.z);

        // Triângulo traseiro (double-sided)
        vertices.push(mountX, caseY, pivotZ);
        vertices.push(p2.x, p2.y, p2.z);
        vertices.push(p1.x, p1.y, p1.z);
      }

      lonaGeo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
      lonaGeo.computeVertexNormals();
      const lonaMesh = new THREE.Mesh(lonaGeo, fabricMat);
      lonaMesh.castShadow = true;
      lonaMesh.receiveShadow = true;
      this.awningMeshesGroup.add(lonaMesh);
    }
  }
}
