import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { buildBoxLedCornerAccessory } from '../src/three/boxes/accessories/BoxLedCornerBuilder';
import { CeilingLedBuilder } from '../src/three/boxes/CeilingLedBuilder';
import { InternalBoxItem, CeilingLedConfig } from '../src/types';

describe('LED Profile Technical Drawing (Desenho Técnico dos Perfis de LED)', () => {
  describe('Perfil de Alumínio de Canto 45° 16×16mm (BoxLedCornerBuilder)', () => {
    const mockBox: InternalBoxItem = {
      id: 'box_kitchen',
      name: 'Módulo Cozinha Gourmet',
      x: 0,
      y: 0,
      w: 0.60,
      l: 0.45,
      h: 0.70,
      color: '#e2e8f0',
      hasLedCorner: true,
      ledCorner: {
        enabled: true,
        edges: ['rear', 'front', 'left', 'right'],
        color: '#fef3c7',
        brightness: 90
      }
    };

    it('constrói os perfis de quina 45° exatamente conforme o desenho técnico industrial de 16×16 mm', () => {
      const container = new THREE.Group();
      buildBoxLedCornerAccessory(container, mockBox.w, mockBox.l, mockBox.h, mockBox, false);

      const ledGroup = container.getObjectByName(`BoxLedCorners_${mockBox.id}`) as THREE.Group;
      expect(ledGroup).toBeDefined();

      // Deve ter os 4 grupos de quina (rear, front, left, right) mais a PointLight
      expect(ledGroup.children.length).toBe(5);

      // Inspeciona a quina traseira (rear)
      const rearProfileMesh = container.getObjectByName(`BoxLedProfile_Aluminum_rear_${mockBox.id}`) as THREE.Mesh;
      expect(rearProfileMesh).toBeDefined();

      const profileGeo = rearProfileMesh.geometry as THREE.ExtrudeGeometry;
      expect(profileGeo).toBeDefined();

      profileGeo.computeBoundingBox();
      const bb = profileGeo.boundingBox!;

      // Conforme o desenho técnico: envelope de 16x16mm (0.016m) e comprimento do módulo w (0.60m)
      expect(bb.min.x).toBeCloseTo(0.0, 3);
      expect(bb.max.x).toBeCloseTo(0.016, 3);
      expect(bb.min.y).toBeCloseTo(0.0, 3);
      expect(bb.max.y).toBeCloseTo(0.016, 3);
      expect(bb.max.z - bb.min.z).toBeCloseTo(0.60, 3);

      // Metadados técnicos do perfil de alumínio extrudado
      expect(rearProfileMesh.userData.isHardware).toBe(true);
      expect(rearProfileMesh.userData.isElectrical).toBe(true);
      expect(rearProfileMesh.userData.specification).toContain('16x16mm');
      expect(rearProfileMesh.userData.specification).toContain('Leito 10.5mm');
      expect(rearProfileMesh.userData.purpose).toContain('desenho técnico industrial');
    });

    it('inclui capa difusora curva em policarbonato snap-in com travas de retenção', () => {
      const container = new THREE.Group();
      buildBoxLedCornerAccessory(container, mockBox.w, mockBox.l, mockBox.h, mockBox, false);

      const diffuserMesh = container.getObjectByName(`BoxLedDiffuser_WhitePlastic_rear_${mockBox.id}`) as THREE.Mesh;
      expect(diffuserMesh).toBeDefined();

      const diffGeo = diffuserMesh.geometry as THREE.ExtrudeGeometry;
      diffGeo.computeBoundingBox();
      const diffBb = diffGeo.boundingBox!;

      // Difusor deve encaixar dentro do envelope de 16x16mm com travas snap-in
      expect(diffBb.max.x).toBeCloseTo(0.016, 3);
      expect(diffBb.max.y).toBeCloseTo(0.016, 3);

      // Comprimento do difusor ligeiramente menor que o alumínio para permitir as ponteiras
      expect(diffBb.max.z - diffBb.min.z).toBeCloseTo(0.596, 3);

      // Material plástico leitoso emissivo
      const mat = diffuserMesh.material as THREE.MeshStandardMaterial;
      expect(mat.roughness).toBeGreaterThan(0.3);
      expect(mat.emissive.getHex()).toBeGreaterThan(0);
    });

    it('inclui ponteiras de fechamento plásticas com passa-fio Ø3.5mm para fiação 12V', () => {
      const container = new THREE.Group();
      buildBoxLedCornerAccessory(container, mockBox.w, mockBox.l, mockBox.h, mockBox, false);

      const capStart = container.getObjectByName(`BoxLedCap_Start_rear_${mockBox.id}`) as THREE.Mesh;
      const capEnd = container.getObjectByName(`BoxLedCap_End_rear_${mockBox.id}`) as THREE.Mesh;
      expect(capStart).toBeDefined();
      expect(capEnd).toBeDefined();

      // Geometria da ponteira deve ter furo passa-fio (holes.length > 0)
      const capGeo = capStart.geometry as THREE.ExtrudeGeometry;
      // ExtrudeGeometry gerada de shape com holes possui a perfuração circular interna
      expect(capGeo.parameters.shapes).toBeDefined();
      const shape = capGeo.parameters.shapes as THREE.Shape;
      expect(shape.holes.length).toBe(1);
    });

    it('assenta a fita LED COB 12V exatamente sobre o leito metálico a 45°', () => {
      const container = new THREE.Group();
      buildBoxLedCornerAccessory(container, mockBox.w, mockBox.l, mockBox.h, mockBox, false);

      const stripMesh = container.getObjectByName(`BoxLedStrip_rear_${mockBox.id}`) as THREE.Mesh;
      expect(stripMesh).toBeDefined();

      // Orientação a -45° (-PI/4 rad) apontando a face emissora para fora
      expect(stripMesh.rotation.z).toBeCloseTo(-Math.PI / 4, 3);

      // Posicionada no centro do leito diagonal (~4.9mm, ~4.9mm)
      expect(stripMesh.position.x).toBeCloseTo(0.0054, 3);
      expect(stripMesh.position.y).toBeCloseTo(0.0054, 3);

      // Largura da fita LED: 9mm (0.009m), espessura: 1.4mm
      const stripGeo = stripMesh.geometry as THREE.BoxGeometry;
      expect(stripGeo.parameters.width).toBeCloseTo(0.009, 3);
      expect(stripGeo.parameters.height).toBeCloseTo(0.0014, 3);
    });
  });

  describe('Perfil de Alumínio Linear de Teto 16×10mm (CeilingLedBuilder)', () => {
    it('constrói perfis lineares U de teto com canaletas de retenção snap-in e leito de dissipação', () => {
      const ceilingGroup = new THREE.Group();
      const builder = new CeilingLedBuilder(ceilingGroup);

      const ledConfig: CeilingLedConfig = {
        enabled: true,
        type: 'strip_double',
        color: '#ffffff',
        brightness: 85
      };

      builder.buildCeilingLed(ledConfig, 1.20, 1.80, 1.40, 0, false, 0.025, 0.012);

      const strips = ceilingGroup.children.filter((c) => c.name.startsWith('CeilingLedStrip_'));
      expect(strips.length).toBe(2);

      const strip1 = strips[0] as THREE.Group;
      const aluMesh = strip1.getObjectByName('CeilingLedProfile_Aluminum_1') as THREE.Mesh;
      expect(aluMesh).toBeDefined();

      const aluGeo = aluMesh.geometry as THREE.ExtrudeGeometry;
      aluGeo.computeBoundingBox();
      const aluBb = aluGeo.boundingBox!;

      // Largura externa de 16mm (-8mm a +8mm) e altura de 10mm (0 a 10mm)
      expect(aluBb.max.x - aluBb.min.x).toBeCloseTo(0.016, 3);
      expect(aluBb.max.y - aluBb.min.y).toBeCloseTo(0.010, 3);

      // Comprimento de 1.76m (1.80m - 0.04m)
      expect(aluBb.max.z - aluBb.min.z).toBeCloseTo(1.76, 2);

      // Difusor snap-in
      const diffMesh = strip1.getObjectByName('CeilingLedDiffuser_1') as THREE.Mesh;
      expect(diffMesh).toBeDefined();

      // Fita COB interna
      const cobMesh = strip1.getObjectByName('CeilingLedStrip_COB_1') as THREE.Mesh;
      expect(cobMesh).toBeDefined();

      // Ponteiras com passa-fio
      const capFront = strip1.getObjectByName('CeilingLedCap_Front_1') as THREE.Mesh;
      const capRear = strip1.getObjectByName('CeilingLedCap_Rear_1') as THREE.Mesh;
      expect(capFront).toBeDefined();
      expect(capRear).toBeDefined();

      const capGeo = capFront.geometry as THREE.ExtrudeGeometry;
      const shape = capGeo.parameters.shapes as THREE.Shape;
      expect(shape.holes.length).toBe(1);
    });
  });
});
