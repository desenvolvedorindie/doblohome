// @vitest-environment jsdom
import { describe, it, expect, beforeAll } from 'vitest';
import * as THREE from 'three';
import { MaterialLibrary } from '../src/three/Materials';
import { CargoBoxBody } from '../src/three/cargobox/CargoBoxBody';
import { SolarPanelBuilder } from '../src/three/SolarPanelBuilder';
import { TrayLevelBuilder } from '../src/three/tray/TrayLevelBuilder';
import { buildTargetHoverPayload } from '../src/three/scene/raycaster/RaycasterHoverPayloads';
import { resolveSceneHoverTarget } from '../src/three/scene/raycaster/RaycasterTargetResolver';

describe('Hover do Baú de Teto e Filetes de Cortiça 1mm', () => {
  beforeAll(() => {
    MaterialLibrary.init();
  });

  it('1. CargoBoxBody deve configurar userData de isCargoBox no grupo e em todas as malhas filhas', () => {
    const boxGroup = new THREE.Group();
    const boxLidGroup = new THREE.Group();

    CargoBoxBody.build({
      L: 1.60,
      W: 1.00,
      H: 0.33,
      boxCenterZ: 0,
      baseY: 2.06,
      profileSize: 0.040,
      hingeSide: 'driver',
      subchassisWidth: 1.40,
      boxGroup,
      boxLidGroup,
      getEmblemTexture: () => new THREE.Texture()
    });

    expect(boxGroup.userData.isCargoBox).toBe(true);
    expect(boxGroup.userData.barLabel).toContain('Baú de Teto');
    expect(boxGroup.userData.boxLength).toBe(1600);
    expect(boxGroup.userData.boxWidth).toBe(1000);
    expect(boxGroup.userData.boxHeight).toBe(330);

    // Todas as malhas filhas (cuba, tampa, nervuras, etc.) devem referenciar o boxGroup
    let meshCount = 0;
    boxGroup.traverse((child: any) => {
      if (child.isMesh) {
        meshCount++;
        expect(child.userData.isCargoBox).toBe(true);
        expect(child.userData.cargoBoxRoot).toBe(boxGroup);
      }
    });
    expect(meshCount).toBeGreaterThanOrEqual(10);

    // Payload de hover do baú
    const payload = buildTargetHoverPayload(boxGroup);
    expect(payload.isCargoBox).toBe(true);
    expect(payload.name).toContain('Baú de Teto');
    expect(payload.category).toContain('Baú');
    expect(payload.capacity).toContain('Litros');
    expect(payload.material).toContain('ABS');
    expect(payload.purpose).toContain('bagagens');
  });

  it('2. resolveSceneHoverTarget deve detectar o Baú de Teto quando o raio atingir qualquer malha da tampa ou cuba', () => {
    const scene = new THREE.Scene();
    const boxGroup = new THREE.Group();
    const boxLidGroup = new THREE.Group();

    CargoBoxBody.build({
      L: 1.60,
      W: 1.00,
      H: 0.33,
      boxCenterZ: 0,
      baseY: 2.06,
      profileSize: 0.040,
      hingeSide: 'driver',
      subchassisWidth: 1.40,
      boxGroup,
      boxLidGroup,
      getEmblemTexture: () => new THREE.Texture()
    });

    scene.add(boxGroup);

    // Simula hit na tampa ou cuba do baú
    const anyMesh = boxGroup.children[0]?.children?.find((c: any) => c.isMesh) as THREE.Mesh;
    expect(anyMesh).toBeDefined();

    const mockSceneManager = {
      scene,
      solarSystem: { group: scene },
      vehicle: { group: new THREE.Group() },
      internalBoxesBuilder: { group: new THREE.Group() },
      viewMode: 'solar',
      raycaster: {
        intersectObjects: () => [{ object: anyMesh, distance: 1.5 }]
      }
    };

    const target = resolveSceneHoverTarget(mockSceneManager as any);
    expect(target).toBe(boxGroup);
    expect(target?.userData?.isCargoBox).toBe(true);
  });

  it('3. Painel rígido com moldura deve possuir filetes de cortiça de 1mm de assentamento estrutural', () => {
    const rigidSpecs = {
      width: 0.668,
      length: 1.115,
      thickness: 0.030,
      hasAluminumFrame: true,
      frameProfileMm: 30
    };

    const panelGroup = SolarPanelBuilder.createFlexiblePanelMesh(
      0.668,
      1.115,
      0.030,
      'PainelRigido_Teste',
      rigidSpecs
    );

    const corkGaskets: any[] = [];
    panelGroup.traverse((c: any) => {
      if (c.userData?.isCorkGasket) corkGaskets.push(c);
    });

    // Deve possuir 4 filetes de cortiça sob a moldura de alumínio (esquerda, direita, frente, trás)
    expect(corkGaskets.length).toBe(4);
    const firstCork = corkGaskets[0];
    expect(firstCork.userData.barLabel).toContain('Cortiça 1mm');
    expect(firstCork.userData.profileSpec).toContain('1mm');

    const payload = buildTargetHoverPayload(firstCork);
    expect(payload.isCorkGasket).toBe(true);
    expect(payload.category).toContain('Cortiça');
    expect(payload.material).toContain('Cortiça');
  });

  it('4. Painel flexível deve possuir filetes de cortiça de 1mm de proteção perimetral contra atrito', () => {
    const flexSpecs = {
      width: 0.540,
      length: 1.050,
      thickness: 0.003,
      hasAluminumFrame: false
    };

    const panelGroup = SolarPanelBuilder.createFlexiblePanelMesh(
      0.540,
      1.050,
      0.003,
      'PainelFlexivel_Teste',
      flexSpecs
    );

    const corkGaskets: any[] = [];
    panelGroup.traverse((c: any) => {
      if (c.userData?.isCorkGasket) corkGaskets.push(c);
    });

    expect(corkGaskets.length).toBeGreaterThanOrEqual(2);
  });

  it('5. TrayLevelBuilder deve incluir filete de cortiça de 1mm entre placas solares adjacentes', () => {
    const targetGroup = new THREE.Group();
    const trayDims = {
      trayWidth: 1.40,
      trayLength: 1.20,
      panelW: 0.668,
      panelL: 1.115,
      cols: 2, // 2 placas lado a lado
      rows: 1,
      panelCount: 2
    };

    const panelSpecs = {
      hasAluminumFrame: true,
      frameProfileMm: 30,
      thickness: 0.030
    };

    TrayLevelBuilder.buildTrayLevel(
      targetGroup,
      trayDims as any,
      0,
      2.10,
      0,
      1,
      'Nível 1 Fixo',
      'steel_metalon',
      'silver',
      0.030,
      panelSpecs,
      'mm',
      1.5,
      false,
      'welded'
    );

    const betweenPanelsCork: any[] = [];
    targetGroup.traverse((c: any) => {
      if (c.userData?.isCorkGasket && c.userData?.barLabel?.includes('Entre Placas')) {
        betweenPanelsCork.push(c);
      }
    });

    // Deve conter filete vertical de cortiça de 1mm na emenda entre as 2 placas
    expect(betweenPanelsCork.length).toBe(1);
    expect(betweenPanelsCork[0].userData.barLabel).toContain('Entre Placas');
    expect(betweenPanelsCork[0].userData.profileSpec).toContain('1mm');

    const perimCork: any[] = [];
    targetGroup.traverse((c: any) => {
      if (c.userData?.isCorkGasket && c.userData?.barLabel?.includes('Placa-Estrutura')) {
        perimCork.push(c);
      }
    });
    // Deve conter 4 filetes perimetrais de cortiça de 1mm entre as placas e a estrutura (esquerda, direita, frente, trás)
    expect(perimCork.length).toBe(4);
    expect(perimCork[0].userData.barLabel).toContain('Placa-Estrutura');
    expect(perimCork[0].userData.profileSpec).toContain('1mm');
  });

  it('6. TrayLevelBuilder e calculateTrayDimensions devem suportar espaçamento ajustável customizado (ex: 2mm)', () => {
    const customSpacingM = 0.002; // 2mm
    const customFrameGapM = 0.002; // 2mm
    const panelSpecs = { width: 0.60, length: 1.00, hasAluminumFrame: true };

    const dims = TrayLevelBuilder.calculateTrayDimensions
      ? (TrayLevelBuilder as any).calculateTrayDimensions(2, 'longitudinal', panelSpecs, customSpacingM, customFrameGapM)
      : null;

    const targetGroup = new THREE.Group();
    const trayDims = {
      trayWidth: 1.40,
      trayLength: 1.20,
      panelW: 0.60,
      panelL: 1.00,
      cols: 2,
      rows: 1,
      panelCount: 2,
      panelSpacing: customSpacingM,
      panelFrameGap: customFrameGapM
    };

    TrayLevelBuilder.buildTrayLevel(
      targetGroup,
      trayDims as any,
      0, 2.10, 0, 1, 'Nível Custom', 'steel_metalon', 'silver', 0.030, panelSpecs, 'mm', 1.5, false, 'welded'
    );

    const betweenPanelsCork: any[] = [];
    const perimCork: any[] = [];
    targetGroup.traverse((c: any) => {
      if (c.userData?.isCorkGasket) {
        if (c.userData?.barLabel?.includes('Entre Placas')) betweenPanelsCork.push(c);
        if (c.userData?.barLabel?.includes('Placa-Estrutura')) perimCork.push(c);
      }
    });

    expect(betweenPanelsCork.length).toBe(1);
    expect(betweenPanelsCork[0].userData.profileSpec).toContain('2mm');
    expect(perimCork.length).toBe(4);
    expect(perimCork[0].userData.profileSpec).toContain('2mm');
  });
});
