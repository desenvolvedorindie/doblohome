import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { buildSinkApplianceAccessory } from '../src/three/boxes/accessories/SinkApplianceBuilder';
import { InternalBoxesBuilder } from '../src/three/InternalBoxesBuilder';
import { InternalBoxItem, InternalGridConfig } from '../src/types';
import { DEFAULT_SINK_PRESETS, loadSinkPresets } from '../src/data/sinkPresets';
import { extractModuleSummaries } from '../src/utils/woodUtils';

describe('Módulo de Cuba de Pia (Redonda e Retangular sob Desenho Técnico)', () => {
  const dummyMat = new THREE.MeshBasicMaterial();

  const baseBox: InternalBoxItem = {
    id: 'box_kitchen_1',
    name: 'Bancada de Cozinha',
    type: 'chest',
    colStart: 0,
    colSpan: 2,
    rowStart: 0,
    rowSpan: 2,
    heightMm: 450,
    material: 'plywood',
    color: '#e2e8f0'
  };

  it('deve carregar todos os presets comerciais com desenhos técnicos (redondas e retangulares)', () => {
    const presets = loadSinkPresets();
    expect(presets.length).toBeGreaterThanOrEqual(8);

    const roundPresets = presets.filter(p => p.shape === 'round');
    const rectPresets = presets.filter(p => p.shape === 'rectangular');

    expect(roundPresets.length).toBeGreaterThanOrEqual(3);
    expect(rectPresets.length).toBeGreaterThanOrEqual(4);

    // Deve conter preset padrão Ø300 mm
    const defaultPreset = DEFAULT_SINK_PRESETS.find(p => p.isDefault);
    expect(defaultPreset).toBeDefined();
    expect(defaultPreset?.shape).toBe('round');
    expect(defaultPreset?.width).toBe(300);
    expect(defaultPreset?.cutoutWidthMm).toBe(270);
  });

  it('deve construir cuba REDONDA 3D com flange de sobrepor, bojo cônico, fundo com caimento e válvula', () => {
    const container = new THREE.Group();
    const roundBox: InternalBoxItem = {
      ...baseBox,
      hasSink: true,
      sinkShape: 'round',
      sinkPresetId: 'sink-round-300',
      sinkWidthMm: 300,
      sinkDepthMm: 130,
      sinkFlangeMm: 18,
      sinkDrainMm: 90,
      hasFaucet: true
    };

    buildSinkApplianceAccessory(container, 0.60, 0.60, 0.45, roundBox, false, false, false);

    const sinkGroup = container.getObjectByName(`SinkAppliance_${roundBox.id}`);
    expect(sinkGroup).toBeDefined();

    // Deve conter bojo da cuba (flange e cilindros)
    const bowlGroup = sinkGroup?.getObjectByName('SinkBowlGroup');
    expect(bowlGroup).toBeDefined();
    expect(bowlGroup?.children.length).toBeGreaterThanOrEqual(3);

    // Deve conter válvula de escoamento e sifão
    const drainGroup = sinkGroup?.getObjectByName('SinkDrainGroup');
    expect(drainGroup).toBeDefined();
    expect(drainGroup?.children.length).toBeGreaterThanOrEqual(4);

    // Deve conter torneira monocomando dobrável
    const faucetGroup = sinkGroup?.getObjectByName('SinkFaucetGroup');
    expect(faucetGroup).toBeDefined();

    // Metadados técnicos
    expect(sinkGroup?.userData?.technicalSpec?.shape).toBe('round');
    expect(sinkGroup?.userData?.technicalSpec?.widthMm).toBe(300);
    expect(sinkGroup?.userData?.technicalSpec?.depthMm).toBe(130);
    expect(sinkGroup?.userData?.technicalSpec?.cutoutShape).toBe('circle');
  });

  it('deve construir cuba RETANGULAR 3D com cantos arredondados, paredes e fundo estampado', () => {
    const container = new THREE.Group();
    const rectBox: InternalBoxItem = {
      ...baseBox,
      hasSink: true,
      sinkShape: 'rectangular',
      sinkPresetId: 'sink-rect-340x300',
      sinkWidthMm: 340,
      sinkLengthMm: 300,
      sinkDepthMm: 140,
      sinkFlangeMm: 18,
      sinkDrainMm: 90,
      sinkFinish: 'inox',
      hasFaucet: true
    };

    buildSinkApplianceAccessory(container, 0.60, 0.60, 0.45, rectBox, false, false, false);

    const sinkGroup = container.getObjectByName(`SinkAppliance_${rectBox.id}`);
    expect(sinkGroup).toBeDefined();

    const bowlGroup = sinkGroup?.getObjectByName('SinkBowlGroup');
    expect(bowlGroup).toBeDefined();
    expect(bowlGroup?.children.length).toBeGreaterThanOrEqual(4); // Flange + paredes arredondadas + curva na base + fundo
    expect(bowlGroup?.getObjectByName('RectSinkFlange')).toBeDefined();
    expect(bowlGroup?.getObjectByName('RectSinkWalls')).toBeDefined();
    expect(bowlGroup?.getObjectByName('RectSinkBaseCurve')).toBeDefined();
    expect(bowlGroup?.getObjectByName('RectSinkBottom')).toBeDefined();

    expect(sinkGroup?.userData?.technicalSpec?.shape).toBe('rectangular');
    expect(sinkGroup?.userData?.technicalSpec?.widthMm).toBe(340);
    expect(sinkGroup?.userData?.technicalSpec?.lengthMm).toBe(300);
    expect(sinkGroup?.userData?.technicalSpec?.cutoutShape).toBe('rounded_rect');
  });

  it('deve respeitar acabamentos Black Matte e Gold PVD', () => {
    const containerBlack = new THREE.Group();
    const boxBlack: InternalBoxItem = {
      ...baseBox,
      hasSink: true,
      sinkShape: 'rectangular',
      sinkFinish: 'black'
    };
    buildSinkApplianceAccessory(containerBlack, 0.60, 0.60, 0.45, boxBlack, false);
    const sinkBlack = containerBlack.getObjectByName(`SinkAppliance_${boxBlack.id}`);
    expect(sinkBlack?.userData?.technicalSpec?.finish).toBe('black');

    const containerGold = new THREE.Group();
    const boxGold: InternalBoxItem = {
      ...baseBox,
      hasSink: true,
      sinkShape: 'round',
      sinkFinish: 'gold'
    };
    buildSinkApplianceAccessory(containerGold, 0.60, 0.60, 0.45, boxGold, false);
    const sinkGold = containerGold.getObjectByName(`SinkAppliance_${boxGold.id}`);
    expect(sinkGold?.userData?.technicalSpec?.finish).toBe('gold');
  });

  it('deve permitir tamanho customizado sob medida e calcular gabarito de corte CNC', () => {
    const container = new THREE.Group();
    const customBox: InternalBoxItem = {
      ...baseBox,
      hasSink: true,
      sinkShape: 'rectangular',
      sinkPresetId: 'sink-custom',
      sinkWidthMm: 420,
      sinkLengthMm: 360,
      sinkDepthMm: 160,
      sinkFlangeMm: 20
    };

    buildSinkApplianceAccessory(container, 0.70, 0.70, 0.45, customBox, false);

    const sinkGroup = container.getObjectByName(`SinkAppliance_${customBox.id}`);
    expect(sinkGroup?.userData?.technicalSpec?.widthMm).toBe(420);
    expect(sinkGroup?.userData?.technicalSpec?.lengthMm).toBe(360);
    expect(sinkGroup?.userData?.technicalSpec?.depthMm).toBe(160);
    expect(sinkGroup?.userData?.technicalSpec?.cutoutWidthMm).toBe(385); // 420 - 40 + 5
    expect(sinkGroup?.userData?.technicalSpec?.cutoutLengthMm).toBe(325); // 360 - 40 + 5
  });

  it('deve incluir ferragens náuticas e corte CNC da cuba no resumo de marcenaria (woodUtils)', () => {
    const sinkBox: InternalBoxItem = {
      ...baseBox,
      hasSink: true,
      sinkShape: 'rectangular',
      sinkWidthMm: 340,
      sinkLengthMm: 300,
      sinkDrainMm: 90,
      hasFaucet: true
    };

    const summary = extractModuleSummaries([], [sinkBox]);
    const kitchenModule = summary.modules.find(m => m.moduleId === sinkBox.id);

    expect(kitchenModule).toBeDefined();

    // Válvula de escoamento inox
    const drainValve = kitchenModule?.hardware.find(h => h.key.includes('sink_drain_valve'));
    expect(drainValve).toBeDefined();
    expect(drainValve?.spec).toContain('3 1/2"');

    // Sifão anti-odor
    const siphon = kitchenModule?.hardware.find(h => h.key.includes('sink_flexible_siphon'));
    expect(siphon).toBeDefined();

    // Grampos U-clamp de fixação
    const clamps = kitchenModule?.hardware.find(h => h.key.includes('sink_mounting_clamps'));
    expect(clamps).toBeDefined();
    expect(clamps?.qty).toBe(4);

    // Torneira dobrável
    const faucet = kitchenModule?.hardware.find(h => h.key.includes('sink_folding_faucet'));
    expect(faucet).toBeDefined();
  });

  it('deve renderizar a cuba integrada através do InternalBoxesBuilder', () => {
    const builder = new InternalBoxesBuilder();
    const grid: InternalGridConfig = {
      colsX: 2,
      rowsZ: 2,
      widthMm: 1200,
      lengthMm: 1200,
      heightMm: 450
    };

    const sinkBox: InternalBoxItem = {
      ...baseBox,
      hasSink: true,
      sinkShape: 'round',
      sinkWidthMm: 300,
      sinkDepthMm: 130
    };

    builder.update(grid, [sinkBox], null, false);

    const boxGroup = builder.boxesGroup.getObjectByName(`BoxContainer_${sinkBox.id}`);
    expect(boxGroup).toBeDefined();

    const sinkGroup = boxGroup?.getObjectByName(`SinkAppliance_${sinkBox.id}`);
    expect(sinkGroup).toBeDefined();
  });

  it('deve vazar a madeira do tampo superior (corte CNC) para acomodar a cuba nos módulos (chest, drawer, vertical_lift)', () => {
    const builder = new InternalBoxesBuilder();
    const grid: InternalGridConfig = {
      colsX: 3,
      rowsZ: 1,
      widthMm: 1800,
      lengthMm: 600,
      heightMm: 450
    };

    const chestBox: InternalBoxItem = {
      ...baseBox,
      id: 'box_chest_sink',
      type: 'chest',
      hasSink: true,
      sinkShape: 'round',
      sinkWidthMm: 300,
      hasFaucet: true,
      colStart: 0,
      colSpan: 1,
      rowStart: 0,
      rowSpan: 1,
      panels: { top: true, front: true, back: true, left: true, right: true, bottom: false }
    };

    const drawerBox: InternalBoxItem = {
      ...baseBox,
      id: 'box_drawer_sink',
      type: 'drawer',
      hasSink: true,
      sinkShape: 'rectangular',
      sinkWidthMm: 340,
      sinkLengthMm: 300,
      hasFaucet: true,
      colStart: 1,
      colSpan: 1,
      rowStart: 0,
      rowSpan: 1,
      panels: { top: true, front: true, back: true, left: true, right: true, bottom: true }
    };

    const liftBox: InternalBoxItem = {
      ...baseBox,
      id: 'box_lift_sink',
      type: 'vertical_lift',
      hasSink: true,
      sinkShape: 'round',
      sinkWidthMm: 260,
      hasFaucet: true,
      colStart: 2,
      colSpan: 1,
      rowStart: 0,
      rowSpan: 1,
      panels: { top: true, front: true, back: true, left: true, right: true, bottom: false }
    };

    builder.update(grid, [chestBox, drawerBox, liftBox], null, false);

    // 1. Verifica Baú (chest)
    const chestGroup = builder.boxesGroup.getObjectByName(`BoxContainer_${chestBox.id}`);
    expect(chestGroup).toBeDefined();
    let chestTopMesh: THREE.Mesh | undefined;
    chestGroup?.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh && (obj.userData?.partType === 'top' || obj.userData?.hasSinkCutout)) {
        chestTopMesh = obj as THREE.Mesh;
      }
    });
    expect(chestTopMesh).toBeDefined();
    expect(chestTopMesh?.userData?.hasSinkCutout).toBe(true);
    expect(chestTopMesh?.userData?.material).toContain('Usinado CNC (Berço Cuba)');
    expect(chestTopMesh?.geometry).toBeInstanceOf(THREE.BufferGeometry);
    // Deve ser uma geometria usinada (ExtrudeGeometry tem mais de 24 vértices padrão de um cubo)
    expect(chestTopMesh?.geometry.attributes.position.count).toBeGreaterThan(24);

    // 2. Verifica Gaveteiro (drawer)
    const drawerGroup = builder.boxesGroup.getObjectByName(`BoxContainer_${drawerBox.id}`);
    expect(drawerGroup).toBeDefined();
    let drawerTopMesh: THREE.Mesh | undefined;
    drawerGroup?.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh && (obj.userData?.partType === 'top' || obj.userData?.hasSinkCutout)) {
        drawerTopMesh = obj as THREE.Mesh;
      }
    });
    expect(drawerTopMesh).toBeDefined();
    expect(drawerTopMesh?.userData?.hasSinkCutout).toBe(true);
    expect(drawerTopMesh?.userData?.material).toContain('Usinado CNC (Berço Cuba)');
    expect(drawerTopMesh?.geometry.attributes.position.count).toBeGreaterThan(24);

    // 3. Verifica Tampo Elevatório (vertical_lift)
    const liftGroup = builder.boxesGroup.getObjectByName(`BoxContainer_${liftBox.id}`);
    expect(liftGroup).toBeDefined();
    let liftTopMesh: THREE.Mesh | undefined;
    liftGroup?.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh && (obj.userData?.partType === 'top_lift' || obj.userData?.hasSinkCutout)) {
        liftTopMesh = obj as THREE.Mesh;
      }
    });
    expect(liftTopMesh).toBeDefined();
    expect(liftTopMesh?.userData?.hasSinkCutout).toBe(true);
    expect(liftTopMesh?.userData?.material).toContain('Usinado CNC (Berço Cuba)');
    expect(liftTopMesh?.geometry.attributes.position.count).toBeGreaterThan(24);
  });

  it('deve permitir ajustar o offset fino (X e Z) da torneira e sincronizar no modelo 3D e no furo CNC', () => {
    const container = new THREE.Group();
    const faucetOffsetBox: InternalBoxItem = {
      ...baseBox,
      hasSink: true,
      sinkShape: 'rectangular',
      sinkWidthMm: 340,
      sinkLengthMm: 300,
      hasFaucet: true,
      faucetPosition: 'back',
      faucetOffsetX: 40,   // +40mm lateral
      faucetOffsetZ: -15   // -15mm mais para trás
    };

    buildSinkApplianceAccessory(container, 0.60, 0.60, 0.45, faucetOffsetBox, false);

    const sinkGroup = container.getObjectByName(`SinkAppliance_${faucetOffsetBox.id}`);
    expect(sinkGroup).toBeDefined();

    const faucetGroup = sinkGroup?.getObjectByName('SinkFaucetGroup');
    expect(faucetGroup).toBeDefined();

    // Posição padrão traseira: fOffsetZ = -(sLM / 2 + 0.035) = -(0.150 + 0.035) = -0.185
    // Com offset: fOffsetX = 0 + 0.040 = 0.040, fOffsetZ = -0.185 + (-0.015) = -0.200
    expect(faucetGroup?.position.x).toBeCloseTo(0.040, 3);
    expect(faucetGroup?.position.z).toBeCloseTo(-0.200, 3);
  });

  it('deve subir a cuba junto com o tampo na abertura do módulo de elevação vertical (vertical_lift)', () => {
    const builder = new InternalBoxesBuilder();
    const grid: InternalGridConfig = {
      colsX: 1,
      rowsZ: 1,
      widthMm: 600,
      lengthMm: 600,
      heightMm: 450
    };

    const liftBox: InternalBoxItem = {
      ...baseBox,
      id: 'box_lift_elevating_sink',
      type: 'vertical_lift',
      hasSink: true,
      sinkShape: 'rectangular',
      sinkWidthMm: 340,
      sinkLengthMm: 300,
      hasFaucet: true,
      colStart: 0,
      colSpan: 1,
      rowStart: 0,
      rowSpan: 1,
      isOpen: true,
      panels: { top: true, front: true, back: true, left: true, right: true, bottom: true }
    };

    builder.update(grid, [liftBox], null, false);

    const boxGroup = builder.boxesGroup.getObjectByName(`BoxContainer_${liftBox.id}`);
    expect(boxGroup).toBeDefined();

    // Deve conter o grupo elevatório
    const lidGroup = boxGroup?.getObjectByName('VerticalLiftLidGroup') as THREE.Group | undefined;
    expect(lidGroup).toBeDefined();
    expect(lidGroup?.position.y).toBeGreaterThan(0.45 / 2); // Subiu com o pistão a gás

    // A cuba deve estar ancorada dentro do grupo móvel do tampo (lidGroup), e não no container estático
    const sinkInLid = lidGroup?.getObjectByName(`SinkAppliance_${liftBox.id}`);
    expect(sinkInLid).toBeDefined();

    // A torneira também sobe junto
    const faucetInLid = sinkInLid?.getObjectByName('SinkFaucetGroup');
    expect(faucetInLid).toBeDefined();

    // Valida que a posição absoluta Y da torneira acompanhou a elevação do tampo
    const faucetWorldPos = new THREE.Vector3();
    faucetInLid?.getWorldPosition(faucetWorldPos);
    expect(faucetWorldPos.y).toBeGreaterThan(0.45 / 2);
  });

  it('deve construir tábua de corte de madeira REDONDA no formato da pia quando hasCuttingBoard estiver ativado', () => {
    const container = new THREE.Group();
    const roundBoxWithBoard: InternalBoxItem = {
      ...baseBox,
      hasSink: true,
      sinkShape: 'round',
      sinkPresetId: 'sink-round-300',
      sinkWidthMm: 300,
      hasCuttingBoard: true
    };

    buildSinkApplianceAccessory(container, 0.60, 0.60, 0.45, roundBoxWithBoard, false);

    const sinkGroup = container.getObjectByName(`SinkAppliance_${roundBoxWithBoard.id}`);
    expect(sinkGroup).toBeDefined();

    // Deve conter o grupo da tábua de corte
    const boardGroup = sinkGroup?.getObjectByName('SinkCuttingBoardGroup');
    expect(boardGroup).toBeDefined();

    // Metadados técnicos da madeira
    expect(boardGroup?.userData?.isWoodPart).toBe(true);
    expect(boardGroup?.userData?.partType).toBe('cutting_board');
    expect(boardGroup?.userData?.woodMaterial).toBe('Teca Nobre Maciça');
    expect(boardGroup?.userData?.thicknessMm).toBe(18);
    expect(boardGroup?.userData?.technicalSpec?.shape).toBe('round');
    // Deve ser menor que a cuba externa (300mm) para caber dentro da cuba (Ø260mm)
    expect(boardGroup?.userData?.technicalSpec?.widthMm).toBeLessThan(300);
    expect(boardGroup?.userData?.technicalSpec?.widthMm).toBe(260);
    expect(boardGroup?.userData?.technicalSpec?.fingerHoleMm).toBe(24);
    expect(boardGroup?.userData?.technicalSpec?.isFlushWithCountertop).toBe(true);

    // Deve possuir o anel de apoio interno, a tábua maciça de 18mm e a canaleta de sucos
    expect(boardGroup?.children.length).toBeGreaterThanOrEqual(3);
  });

  it('deve construir tábua de corte de madeira RETANGULAR no formato da pia retangular com cantos arredondados e canaleta', () => {
    const container = new THREE.Group();
    const rectBoxWithBoard: InternalBoxItem = {
      ...baseBox,
      hasSink: true,
      sinkShape: 'rectangular',
      sinkPresetId: 'sink-rect-340x300',
      sinkWidthMm: 340,
      sinkLengthMm: 300,
      hasCuttingBoard: true
    };

    buildSinkApplianceAccessory(container, 0.60, 0.60, 0.45, rectBoxWithBoard, false);

    const sinkGroup = container.getObjectByName(`SinkAppliance_${rectBoxWithBoard.id}`);
    const boardGroup = sinkGroup?.getObjectByName('SinkCuttingBoardGroup');
    expect(boardGroup).toBeDefined();

    expect(boardGroup?.userData?.isWoodPart).toBe(true);
    expect(boardGroup?.userData?.partType).toBe('cutting_board');
    expect(boardGroup?.userData?.technicalSpec?.shape).toBe('rectangular');
    // Dimensões internas menores para encaixar dentro da cuba rente com o tampo
    expect(boardGroup?.userData?.technicalSpec?.widthMm).toBeLessThan(340);
    expect(boardGroup?.userData?.technicalSpec?.lengthMm).toBeLessThan(300);
    expect(boardGroup?.userData?.technicalSpec?.widthMm).toBe(300);
    expect(boardGroup?.userData?.technicalSpec?.lengthMm).toBe(260);
    expect(boardGroup?.userData?.technicalSpec?.fingerHoleMm).toBe(24);
    expect(boardGroup?.userData?.technicalSpec?.isFlushWithCountertop).toBe(true);
  });

  it('deve registrar a tábua de corte no resumo de marcenaria/hardware do módulo (extractModuleSummaries)', () => {
    const boxWithBoard: InternalBoxItem = {
      ...baseBox,
      id: 'box_sink_cb_test',
      name: 'Bancada Cozinha',
      hasSink: true,
      sinkShape: 'round',
      sinkWidthMm: 300,
      hasCuttingBoard: true
    };

    const summaries = extractModuleSummaries([], [boxWithBoard]);
    const moduleSummary = summaries.modules.find(m => m.moduleId === boxWithBoard.id);
    expect(moduleSummary).toBeDefined();

    // Deve conter item de hardware/acessório da tábua de corte
    const boardHardware = moduleSummary?.hardware.find(h => h.key === `${boxWithBoard.id}_sink_cutting_board`);
    expect(boardHardware).toBeDefined();
    expect(boardHardware?.label).toContain('Tábua de Corte Embutida');
    expect(boardHardware?.label).toContain('Redonda');
    expect(boardHardware?.icon).toBe('🪵');
    expect(boardHardware?.spec).toContain('18mm');
  });

  it('a tábua de corte deve subir junto com a cuba no módulo de elevação vertical', () => {
    const builder = new InternalBoxesBuilder();
    const grid: InternalGridConfig = {
      colsX: 1,
      rowsZ: 1,
      widthMm: 600,
      lengthMm: 600,
      heightMm: 450
    };

    const liftBox: InternalBoxItem = {
      ...baseBox,
      id: 'box_lift_sink_board',
      type: 'vertical_lift',
      hasSink: true,
      sinkShape: 'round',
      sinkWidthMm: 300,
      hasCuttingBoard: true,
      colStart: 0,
      colSpan: 1,
      rowStart: 0,
      rowSpan: 1,
      isOpen: true,
      panels: { top: true, front: true, back: true, left: true, right: true, bottom: true }
    };

    builder.update(grid, [liftBox], null, false);

    const boxGroup = builder.boxesGroup.getObjectByName(`BoxContainer_${liftBox.id}`);
    const lidGroup = boxGroup?.getObjectByName('VerticalLiftLidGroup') as THREE.Group | undefined;
    expect(lidGroup).toBeDefined();

    const sinkInLid = lidGroup?.getObjectByName(`SinkAppliance_${liftBox.id}`);
    expect(sinkInLid).toBeDefined();

    const boardInLid = sinkInLid?.getObjectByName('SinkCuttingBoardGroup');
    expect(boardInLid).toBeDefined();

    // Posição no mundo deve acompanhar a elevação
    const boardWorldPos = new THREE.Vector3();
    boardInLid?.getWorldPosition(boardWorldPos);
    expect(boardWorldPos.y).toBeGreaterThan(0.45 / 2);
  });
});
