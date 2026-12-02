import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { UClampBracketBuilder } from '../src/three/UClampBracket';
import { CargoBoxSystem } from '../src/three/CargoBox';
import { BaseRackBuilder } from '../src/three/BaseRackBuilder';
import { FloatingChecker } from '../src/three/FloatingChecker';
import { CollisionChecker } from '../src/three/CollisionChecker';
import { parseProfileThickness } from '../src/utils/weldedJointsUtils';

describe('UClampBracketBuilder - Presilha em U com 2 Parafusos', () => {
  it('1. deve construir a presilha em U com todos os componentes mecânicos realistas', () => {
    const clamp = UClampBracketBuilder.create({
      label: 'Presilha em U / Sapata com 2 Parafusos (Subchassi Base #1)',
      profileSpec: 'Presilha em U c/ 2 Parafusos M8 e Porcas Travantes'
    });

    expect(clamp).toBeInstanceOf(THREE.Mesh);
    expect(clamp.userData.isBar).toBe(true);
    expect(clamp.userData.isSubchassis).toBe(true);
    expect(clamp.userData.isBaseAnchor).toBe(true);
    expect(clamp.userData.barLabel).toContain('Presilha em U');

    // Filhos: assento superior (saddle), 2 colares, 2 parafusos, calço borracha, 2 arruelas, 2 porcas sextavadas, 1 hitbox
    expect(clamp.children.length).toBeGreaterThanOrEqual(8);

    const hitbox = clamp.children.find(c => c.name === '__hitbox');
    expect(hitbox).toBeDefined();

    const bbox = new THREE.Box3().setFromObject(clamp);
    const size = new THREE.Vector3();
    bbox.getSize(size);

    // Dimensões nominais: ~74mm largura (X), ~68mm altura (Y), ~38mm profundidade (Z)
    expect(size.x).toBeGreaterThan(0.065);
    expect(size.x).toBeLessThan(0.085);
    expect(size.y).toBeGreaterThan(0.055);
    expect(size.y).toBeLessThan(0.080);
    expect(size.z).toBeGreaterThan(0.025);
    expect(size.z).toBeLessThan(0.045);
  });

  it('2. deve instanciar as 4 presilhas no subchassi do baú com espaçamento de 1,00m entre eixos', () => {
    const cargoBox = new CargoBoxSystem({
      enabled: true,
      length: 1600,
      width: 1000,
      height: 330,
      volumeLiters: 450,
      tiltAngleDeg: 45,
      lidAngleDeg: 60,
      isTilted: false,
      isLidOpen: false,
      verticalLiftMm: 0,
      isTelescopic: true,
      hingeSide: 'driver'
    }, 2.06, 0.40, 'aluminum', 'silver', 'mm', true, 200, 2.0, 1.5, 'front');

    const clamps: THREE.Mesh[] = [];
    cargoBox.subchassisGroup.traverse((c: any) => {
      if (c.isMesh && (c.userData?.barLabel?.includes('Presilha') || c.userData?.barLabel?.includes('Sapata'))) {
        clamps.push(c);
      }
    });

    expect(clamps.length).toBe(4);
    const zPositions = clamps.map(c => c.position.z);
    const maxZ = Math.max(...zPositions);
    const minZ = Math.min(...zPositions);
    expect(maxZ - minZ).toBeCloseTo(1.00, 2);

    // As presilhas devem estar alinhadas nas longarinas da Doblò a ±0.55m (110cm de distância entre centros)
    const xPositions = clamps.map(c => Math.abs(c.position.x));
    expect(xPositions.every(x => Math.abs(x - 0.55) < 0.001)).toBe(true);

    // As travessas intermediárias do subchassi devem estar alinhadas exatamente com as presilhas em Z
    const crossbars = cargoBox.subchassisGroup.children.filter(
      (c: any) => c.userData?.isBar && c.userData?.barLabel?.includes('Travessa do Subchassi de Apoio')
    );
    expect(crossbars.length).toBe(2);
    const crossZ = crossbars.map(c => c.position.z).sort((a, b) => a - b);
    expect(crossZ[0]).toBeCloseTo(minZ, 3);
    expect(crossZ[1]).toBeCloseTo(maxZ, 3);
  });

  it('3. FloatingChecker e CollisionChecker devem aprovar a estrutura com as presilhas sem falsos erros', () => {
    const cargoBox = new CargoBoxSystem({
      enabled: true,
      length: 1600,
      width: 1000,
      height: 330,
      volumeLiters: 450,
      tiltAngleDeg: 45,
      lidAngleDeg: 60,
      isTilted: false,
      isLidOpen: false,
      verticalLiftMm: 0,
      isTelescopic: true,
      hingeSide: 'driver'
    }, 2.06, 0.40, 'aluminum', 'silver', 'mm', true, 200, 2.0, 1.5, 'front');

    const scene = new THREE.Scene();
    scene.add(cargoBox.subchassisGroup);
    scene.updateMatrixWorld(true);

    const floatSummary = FloatingChecker.checkAll(scene);
    expect(floatSummary.errorCount).toBe(0);
    expect(floatSummary.floatingBars).toBe(0);

    const colSummary = CollisionChecker.checkAll(scene);
    expect(colSummary.collisions.length).toBe(0);
  });

  it('4. parseProfileThickness deve classificar a Presilha em U como ferragem/acessório sem corte de barra', () => {
    const pAcc = parseProfileThickness(
      'Presilha em U c/ 2 Parafusos M8 e Porcas Travantes',
      'Presilha em U / Sapata com 2 Parafusos (Subchassi Base #1)'
    );

    expect(pAcc.thicknessMm).toBe(0);
    expect(pAcc.sectionCategory).toBe('accessories');
    expect(pAcc.groupTitle).toContain('FERRAGENS');
  });

  it('5. deve instanciar as presilhas no rack base padrão alinhadas exatamente a ±0.55m (110cm entre centros)', () => {
    const targetGroup = new THREE.Group();
    const rackMeshes: THREE.Mesh[] = [];
    const aluminumBracketsGroup = new THREE.Group();
    const weldGussetsGroup = new THREE.Group();

    BaseRackBuilder.buildBaseRack(
      targetGroup,
      rackMeshes,
      aluminumBracketsGroup,
      weldGussetsGroup,
      { trayWidth: 1.34, trayLength: 1.08 },
      0.40,
      2.06,
      'metalon',
      'silver',
      false, // cargoBoxEnabled = false
      2.06,
      'mm',
      2.0,
      1.40,
      2.20
    );

    const clamps: THREE.Mesh[] = [];
    targetGroup.traverse((c: any) => {
      if (c.isMesh && (c.userData?.barLabel?.includes('Presilha') || c.userData?.barLabel?.includes('Sapata'))) {
        clamps.push(c);
      }
    });

    expect(clamps.length).toBe(4);
    const xPositions = clamps.map(c => Math.abs(c.position.x));
    expect(xPositions.every(x => Math.abs(x - 0.55) < 0.001)).toBe(true);

    const clampZs = Array.from(new Set(clamps.map(c => +c.position.z.toFixed(3)))).sort((a, b) => a - b);
    const midCrossbars = rackMeshes.filter(c => c.userData?.barLabel?.includes('Travessa Transversal do Rack Base'));
    const midCrossZs = Array.from(new Set(midCrossbars.map(c => +c.position.z.toFixed(3)))).sort((a, b) => a - b);
    expect(midCrossZs).toContain(clampZs[0]);
    expect(midCrossZs).toContain(clampZs[1]);
  });

  it('6. deve criar as longarinas de teto da Doblò a ±0.55m (110cm entre centros) sem colisão e sem hover', async () => {
    const { DobloVehicle } = await import('../src/three/DobloModel');
    const vehicle = new DobloVehicle();

    const railsGroup = vehicle.group.getObjectByName('DobloRoofRailsGroup');
    expect(railsGroup).toBeDefined();

    const railMeshes: THREE.Mesh[] = [];
    railsGroup?.traverse((c: any) => {
      if (c.isMesh && c.name === 'DobloRoofRail') {
        railMeshes.push(c);
      }
    });

    expect(railMeshes.length).toBeGreaterThanOrEqual(2);

    // Não deve conter isBar e deve ter ignoreHover para não entrar na lista de peças nem ter hover
    railMeshes.forEach(mesh => {
      expect(mesh.userData.isBar).toBeFalsy();
      expect(mesh.userData.ignoreHover).toBe(true);
      expect(mesh.userData.isVehiclePart).toBe(true);
    });

    // Os tubos longitudinais devem estar centrados em ±0.55m
    const xCoords = Array.from(new Set(railMeshes.map(m => +Math.abs(m.position.x).toFixed(2))));
    expect(xCoords).toContain(0.55);

    // Deve ter altura rente ao teto (1.855m), comprimento encurtado em 30cm (1.75m) e deslocado 30cm adicionais para trás (-1.075m)
    const mainTubes = railMeshes.filter(m => m.geometry instanceof THREE.CylinderGeometry && (m.geometry as THREE.CylinderGeometry).parameters.height > 1.0);
    expect(mainTubes.length).toBe(2);
    expect(mainTubes[0].position.y).toBeCloseTo(1.855, 3);
    expect(mainTubes[0].position.z).toBeCloseTo(-1.075, 3);
    expect((mainTubes[0].geometry as THREE.CylinderGeometry).parameters.height).toBeCloseTo(1.75, 2);

    // Deve ter apenas 2 pilares por lado (4 pilares no total)
    const pedestals = railMeshes.filter(m => m.geometry instanceof THREE.CylinderGeometry && (m.geometry as THREE.CylinderGeometry).parameters.height < 0.20 && (m.geometry as THREE.CylinderGeometry).parameters.height >= 0.05);
    expect(pedestals.length).toBe(4);
  });
});
