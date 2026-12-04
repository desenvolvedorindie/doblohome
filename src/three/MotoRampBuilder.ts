import * as THREE from 'three';

export const MOTO_RAMP_SPECS = {
  name: 'Rampa Dobrável de Alumínio p/ Moto',
  unfoldedLengthM: 1.85,
  foldedLengthM: 0.93,
  widthM: 0.28,
  railHeightM: 0.042,
  railWidthM: 0.024,
  weightKg: 6.5,
} as const;

export type MotoRampDisplayMode = 'deployed' | 'folded';

export interface MotoRampBuildOptions {
  mode?: MotoRampDisplayMode;
  /** Altura do ponto superior de apoio em metros (padrão FLOOR_Y = 0.48 m). */
  topHeightM?: number;
}

/**
 * Constrói uma rampa dobrável de alumínio automotivo para embarque de motos (ex.: Pop 110i / Biz),
 * com longarinas laterais em perfil C, degraus antiderrapantes, dobradiça central em aço
 * e aba superior emborrachada de apoio no assoalho/porta-malas.
 *
 * Sistema local no modo 'deployed':
 * - Origem na borda superior de apoio (0, 0, 0)
 * - Rampa desce em direção a -Z e -Y até tocar o solo em (0, -topHeightM, -horizontalRun)
 */
export class MotoRampBuilder {
  static build(options: MotoRampBuildOptions = {}): THREE.Group {
    const mode: MotoRampDisplayMode = options.mode ?? 'deployed';
    const topHeightM = Math.max(0.15, options.topHeightM ?? 0.48);

    const root = new THREE.Group();
    root.name = 'MotoAluminumRamp';

    const aluMat = new THREE.MeshStandardMaterial({
      color: 0xdbe2ea,
      metalness: 0.85,
      roughness: 0.28,
    });
    const rungMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.82,
      roughness: 0.36,
    });
    const hingeSteelMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.86,
      roughness: 0.32,
    });
    const rubberMat = new THREE.MeshStandardMaterial({
      color: 0x111827,
      roughness: 0.9,
      metalness: 0.04,
    });
    const strapMat = new THREE.MeshStandardMaterial({
      color: 0xea580c,
      roughness: 0.72,
      metalness: 0.05,
    });
    const edgeMat = new THREE.LineBasicMaterial({
      color: 0x475569,
      transparent: true,
      opacity: 0.55,
    });

    const addPart = (mesh: THREE.Mesh, parent: THREE.Object3D = root) => {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, 28), edgeMat);
      mesh.add(edges);
      parent.add(mesh);
      return mesh;
    };

    const W = MOTO_RAMP_SPECS.widthM;
    const railH = MOTO_RAMP_SPECS.railHeightM;
    const railW = MOTO_RAMP_SPECS.railWidthM;
    const halfSpanX = W / 2 - railW / 2;
    const innerRungW = W - railW * 2;

    const buildSection = (sectionLen: number, rungCount: number, withTopLip: boolean, withBottomBevel: boolean) => {
      const sec = new THREE.Group();

      // 2 longarinas laterais em alumínio
      [-halfSpanX, halfSpanX].forEach((rx) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(railW, railH, sectionLen), aluMat);
        rail.position.set(rx, 0, -sectionLen / 2);
        addPart(rail, sec);
      });

      // Degraus / travessas transversais antiderrapantes
      const marginZ = 0.045;
      const usableLen = Math.max(0.1, sectionLen - marginZ * 2);
      const stepZ = rungCount > 1 ? usableLen / (rungCount - 1) : 0;
      for (let i = 0; i < rungCount; i++) {
        const rz = -marginZ - i * stepZ;
        const rung = new THREE.Mesh(new THREE.BoxGeometry(innerRungW, 0.014, 0.028), rungMat);
        rung.position.set(0, railH / 2 - 0.008, rz);
        addPart(rung, sec);

        // Friso serrilhado central no degrau
        const gripBar = new THREE.Mesh(new THREE.BoxGeometry(innerRungW - 0.012, 0.004, 0.008), hingeSteelMat);
        gripBar.position.set(0, railH / 2 - 0.001, rz);
        sec.add(gripBar);
      }

      // Aba superior de apoio + borracha antiderrapante no carro (fica horizontal sobre o assoalho)
      if (withTopLip) {
        const lipPlate = new THREE.Mesh(new THREE.BoxGeometry(W, 0.010, 0.105), aluMat);
        lipPlate.position.set(0, railH / 2 - 0.003, 0.045);
        lipPlate.rotation.x = Math.asin(Math.min(0.95, topHeightM / MOTO_RAMP_SPECS.unfoldedLengthM));
        addPart(lipPlate, sec);

        const pad = new THREE.Mesh(new THREE.BoxGeometry(W - 0.012, 0.006, 0.095), rubberMat);
        pad.position.set(0, railH / 2 - 0.011, 0.045);
        pad.rotation.x = Math.asin(Math.min(0.95, topHeightM / MOTO_RAMP_SPECS.unfoldedLengthM));
        sec.add(pad);

        // Cinta de segurança laranja com gancho ancorando a rampa para não escorregar
        const strap = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.004, 0.11), strapMat);
        strap.position.set(W * 0.28, railH / 2 + 0.004, 0.035);
        sec.add(strap);
      }

      // Sapata chanfrada no chão (plana no solo Y = 0)
      if (withBottomBevel) {
        const footPlate = new THREE.Mesh(new THREE.BoxGeometry(W, 0.008, 0.065), hingeSteelMat);
        footPlate.position.set(0, -railH / 2 + 0.006, -sectionLen - 0.015);
        footPlate.rotation.x = Math.asin(Math.min(0.95, topHeightM / MOTO_RAMP_SPECS.unfoldedLengthM));
        addPart(footPlate, sec);
      }

      return sec;
    };

    if (mode === 'folded') {
      const halfLen = MOTO_RAMP_SPECS.foldedLengthM;
      const lowerHalf = buildSection(halfLen, 9, true, false);
      lowerHalf.position.set(0, railH / 2, halfLen / 2);
      root.add(lowerHalf);

      const upperHalf = buildSection(halfLen, 9, false, true);
      upperHalf.position.set(0, railH * 1.55, -halfLen / 2);
      upperHalf.rotation.x = Math.PI;
      root.add(upperHalf);

      // Dobradiça central fechada na ponta
      [-halfSpanX, halfSpanX].forEach((hx) => {
        const knuckle = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.055, 12), hingeSteelMat);
        knuckle.rotation.z = Math.PI / 2;
        knuckle.position.set(hx, railH, -halfLen / 2);
        addPart(knuckle);
      });
    } else {
      const fullLen = MOTO_RAMP_SPECS.unfoldedLengthM;
      const halfLen = fullLen / 2;
      const clampedDrop = Math.min(fullLen - 0.15, topHeightM);
      const slopeAngle = Math.asin(clampedDrop / fullLen);

      const rampSlopeGroup = new THREE.Group();
      rampSlopeGroup.name = 'MotoRampSlope';
      // Rotação negativa em +X inclina o eixo -Z para baixo (-Y) até tocar o solo
      rampSlopeGroup.rotation.x = -slopeAngle;

      // Metade superior (encosta no assoalho / para-choque)
      const upperSection = buildSection(halfLen, 9, true, false);
      rampSlopeGroup.add(upperSection);

      // Metade inferior (encosta no solo)
      const lowerSection = buildSection(halfLen, 9, false, true);
      lowerSection.position.set(0, 0, -halfLen);
      rampSlopeGroup.add(lowerSection);

      // Dobradiça metálica central unindo as duas metades
      [-halfSpanX, halfSpanX].forEach((hx) => {
        const hingeBracket = new THREE.Mesh(new THREE.BoxGeometry(railW + 0.008, railH + 0.008, 0.055), hingeSteelMat);
        hingeBracket.position.set(hx, 0, -halfLen);
        addPart(hingeBracket, rampSlopeGroup);

        const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.042, 10), aluMat);
        pin.rotation.z = Math.PI / 2;
        pin.position.set(hx, -railH / 2, -halfLen);
        rampSlopeGroup.add(pin);
      });

      root.add(rampSlopeGroup);
    }

    root.userData = {
      isAppliance: true,
      isCabinCargoRamp: true,
      applianceRoot: root,
      name: MOTO_RAMP_SPECS.name,
      category: '🪜 Carga & Acesso • Rampa Moto',
      barProfile: `${Math.round(MOTO_RAMP_SPECS.unfoldedLengthM * 1000)} × ${Math.round(MOTO_RAMP_SPECS.widthM * 1000)} × ${Math.round(MOTO_RAMP_SPECS.railHeightM * 1000)} mm (Dobrável · Cap. 340 kg)`,
      material: 'Alumínio Estrutural 6063-T5 Antiderrapante + Dobradiça Aço + Cinta Segurança',
      capacity: `${MOTO_RAMP_SPECS.weightKg} kg · Carga até 340 kg (Pop 110i = 98 kg)`,
      purpose:
        mode === 'deployed'
          ? 'Rampa de alumínio armada na traseira para embarque/desembarque da Pop 110i no corredor central.'
          : 'Rampa de alumínio dobrada (930 mm) guardada no piso da Doblò.',
    };

    return root;
  }
}
