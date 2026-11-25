import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { extractModuleSummaries, WoodCutGroup } from '../src/utils/woodUtils';
import { InternalBoxItem } from '../src/types';
import { BoxCornerBracketBuilder } from '../src/three/boxes/accessories/BoxCornerBracketBuilder';
import { GasStrutBuilder } from '../src/three/boxes/accessories/GasStrutBuilder';
import { BoxToggleClampBuilder } from '../src/three/boxes/accessories/BoxToggleClampBuilder';
import { DrawerBuilder } from '../src/three/boxes/DrawerBuilder';

describe('Agrupamento por Módulo, Conectores Inox e Ferragens (Pistão e Mesa Dobrável)', () => {
  const mockBoxes: InternalBoxItem[] = [
    {
      id: 'box_chest_1',
      name: 'Baú Traseiro Esquerdo',
      type: 'chest',
      colStart: 0,
      colSpan: 2,
      rowStart: 0,
      rowSpan: 3,
      material: 'plywood',
      rearFoldShelf: true,
      rearShelfWidthMm: 450,
      rearShelfDepthMm: 350,
      panels: { top: true, front: true, rear: true, left: true, right: true }
    },
    {
      id: 'box_cabinet_2',
      name: 'Gaveteiro Lateral Cozinha',
      type: 'drawer',
      colStart: 2,
      colSpan: 2,
      rowStart: 0,
      rowSpan: 2,
      material: 'plywood',
      upperCabinet: true,
      upperCabinetClosure: 'doors',
      upperCabinetDoors: true,
      panels: { top: true, front: true, rear: true, left: true, right: true }
    }
  ];

  const mockCutGroups: WoodCutGroup[] = [
    {
      key: 'plywood_15_chest_top',
      label: 'Baú Traseiro Esquerdo • Tampa Basculante (15mm)',
      lengthMm: 600,
      widthMm: 400,
      thicknessMm: 15,
      lengthM: 0.6,
      widthM: 0.4,
      areaM2: 0.24,
      qty: 1,
      totalAreaM2: 0.24,
      material: 'Compensado Naval 15mm Impermeabilizado',
      woodMaterial: 'Compensado Naval',
      moduleName: 'Baú Traseiro Esquerdo'
    },
    {
      key: 'plywood_18_shelf',
      label: 'Baú Traseiro Esquerdo • Prateleira Rebatível Traseira [Pinus 18mm]',
      lengthMm: 450,
      widthMm: 350,
      thicknessMm: 18,
      lengthM: 0.45,
      widthM: 0.35,
      areaM2: 0.1575,
      qty: 1,
      totalAreaM2: 0.1575,
      material: 'Pinus 18mm',
      woodMaterial: 'Pinus Finger-Joint',
      moduleName: 'Baú Traseiro Esquerdo',
      isRearShelf: true
    },
    {
      key: 'plywood_15_drawer_front',
      label: 'Gaveteiro Lateral Cozinha • Frente de Gaveta',
      lengthMm: 400,
      widthMm: 200,
      thicknessMm: 15,
      lengthM: 0.4,
      widthM: 0.2,
      areaM2: 0.08,
      qty: 1,
      totalAreaM2: 0.08,
      material: 'Compensado Naval 15mm Impermeabilizado',
      woodMaterial: 'Compensado Naval',
      moduleName: 'Gaveteiro Lateral Cozinha'
    }
  ];

  it('deve agrupar as peças de madeira cortadas pelo módulo correspondente', () => {
    const summary = extractModuleSummaries(mockCutGroups, mockBoxes);
    expect(summary.modules.length).toBe(2);

    const chestModule = summary.modules.find(m => m.moduleId === 'box_chest_1')!;
    expect(chestModule).toBeDefined();
    expect(chestModule.moduleName).toBe('Baú Traseiro Esquerdo');
    expect(chestModule.woodPieces.length).toBe(2);
    expect(chestModule.totalWoodPieces).toBe(2);
    expect(chestModule.woodPieces.some(p => p.isRearShelf)).toBe(true);

    const drawerModule = summary.modules.find(m => m.moduleId === 'box_cabinet_2')!;
    expect(drawerModule).toBeDefined();
    expect(drawerModule.woodPieces.length).toBe(1);
    expect(drawerModule.totalWoodPieces).toBe(1);
  });

  it('deve incluir as cantoneiras L inox 90° com nervura e 4 furos e parafusos proporcionais', () => {
    const summary = extractModuleSummaries(mockCutGroups, mockBoxes);
    const chestModule = summary.modules.find(m => m.moduleId === 'box_chest_1')!;

    expect(chestModule.connectors.length).toBeGreaterThan(0);
    const bracketConnector = chestModule.connectors[0];
    expect(bracketConnector.label).toContain('Cantoneira L Inox 90°');
    expect(bracketConnector.qty).toBeGreaterThanOrEqual(4);
    // 4 parafusos escareados por cantoneira
    expect(bracketConnector.screwsQty).toBe(bracketConnector.qty * 4);
    expect(bracketConnector.screwSpec).toContain('Parafusos Philips Inox 4.0×16');
  });

  it('deve incluir as ferragens da mesa dobrável (suporte articulado inox com trava e parafusos)', () => {
    const summary = extractModuleSummaries(mockCutGroups, mockBoxes);
    const chestModule = summary.modules.find(m => m.moduleId === 'box_chest_1')!;

    const shelfBracket = chestModule.hardware.find(h => h.key.includes('rear_shelf_bracket'));
    expect(shelfBracket).toBeDefined();
    expect(shelfBracket?.label).toContain('Suporte Articulado Dobrável Inox c/ Trava Automática 90° e Gatilho');
    expect(shelfBracket?.qty).toBe(1); // 1 par

    const shelfScrews = chestModule.hardware.find(h => h.key.includes('rear_shelf_screws'));
    expect(shelfScrews).toBeDefined();
    expect(shelfScrews?.qty).toBe(12);
  });

  it('deve incluir pistão a gás pneumático no armário aéreo e corrediças no gaveteiro', () => {
    const summary = extractModuleSummaries(mockCutGroups, mockBoxes);
    const drawerModule = summary.modules.find(m => m.moduleId === 'box_cabinet_2')!;

    // Pistão a gás pneumático 80N para porta basculante do armário aéreo
    const gasStrut = drawerModule.hardware.find(h => h.key.includes('upper_gas_strut'));
    expect(gasStrut).toBeDefined();
    expect(gasStrut?.label).toContain('Pistão a Gás Pneumático 80N');

    // Corrediças telescópicas no gaveteiro
    const slides = drawerModule.hardware.find(h => h.key.includes('telescopic_slides'));
    expect(slides).toBeDefined();
    expect(slides?.label).toContain('Corrediças Telescópicas');
  });

  it('deve incluir pistão a gás amortecedor de 100N no baú com tampa basculante', () => {
    const summary = extractModuleSummaries(mockCutGroups, mockBoxes);
    const chestModule = summary.modules.find(m => m.moduleId === 'box_chest_1')!;

    const chestGasStrut = chestModule.hardware.find(h => h.key.includes('chest_gas_strut'));
    expect(chestGasStrut).toBeDefined();
    expect(chestGasStrut?.label).toContain('Pistão a Gás Pneumático 100N');
  });

  it('BoxCornerBracketBuilder deve gerar malha 3D da cantoneira para abas verticais com nervura e 4 furos/parafusos', () => {
    const meshGroup = BoxCornerBracketBuilder.createVerticalCornerBracketMesh();
    expect(meshGroup).toBeInstanceOf(THREE.Group);
    expect(meshGroup.children.length).toBeGreaterThanOrEqual(4); // aba vertical 1, aba vertical 2, nervura, parafusos
  });

  it('GasStrutBuilder deve gerar malha 3D do pistão a gás com cilindro, haste e terminais', () => {
    const strutGroup = GasStrutBuilder.createGasStrutMesh(mockBoxes[0], {
      forceN: 80,
      isOpen: true
    });
    expect(strutGroup).toBeInstanceOf(THREE.Group);
    expect(strutGroup.userData.isHardware).toBe(true);
    expect(strutGroup.userData.partLabel).toContain('80N');
    expect(strutGroup.children.length).toBeGreaterThanOrEqual(4);
  });

  it('deve incluir Fecho Rápido Toggle Clamp GH-4001 na fixação inferior sem ferramentas de cada módulo', () => {
    const summary = extractModuleSummaries(mockCutGroups, mockBoxes);
    const chestModule = summary.modules.find(m => m.moduleId === 'box_chest_1')!;
    const clampHardware = chestModule.hardware.find(h => h.key.includes('floor_toggle_clamps'));

    expect(clampHardware).toBeDefined();
    expect(clampHardware?.label).toContain('Toggle Clamp');
    expect(clampHardware?.qty).toBeGreaterThanOrEqual(4);

    const clampMesh = BoxToggleClampBuilder.createToggleClampMesh();
    expect(clampMesh).toBeInstanceOf(THREE.Group);
    expect(clampMesh.children.length).toBeGreaterThanOrEqual(4); // base, alavanca c/ manopla vermelha, haste, contra-fecho

    // Testa posicionamento nas quinas de todas as 4 paredes e desobstrução da área central (z = 0) do pistão a gás
    const container = new THREE.Group();
    BoxToggleClampBuilder.buildModuleFloorToggleClamps(container, 0.45, 1.10, 0.40, mockBoxes[0], true);
    const clampsGroup = container.getObjectByName(`FloorToggleClamps_${mockBoxes[0].id}`);
    expect(clampsGroup).toBeDefined();
    expect(clampsGroup?.children.length).toBe(8); // 2 em cada uma das 4 paredes

    // Todas as presilhas das paredes laterais devem estar afastadas da região central do pistão (|z| > 0.15m)
    clampsGroup?.children.forEach((c) => {
      if (c.userData.partLabel.includes('Lateral')) {
        expect(Math.abs(c.position.z)).toBeGreaterThan(0.25);
      }
      expect(c.userData.isHardware).toBe(true);
      expect(c.userData.cornerLocation).toBeDefined();
    });
  });

  it('não deve gerar presilhas Toggle Clamp para bandeja corrediça (slide_tray)', () => {
    const slideTrayBox: InternalBoxItem = {
      id: 'box_tray_test',
      name: 'Bandeja Corrediça Rasa Fogão',
      type: 'slide_tray',
      colStart: 0,
      colSpan: 1,
      rowStart: 0,
      rowSpan: 2,
      panels: { top: false, bottom: true, front: true, rear: true, left: true, right: true }
    };

    // 1. No 3D
    const container = new THREE.Group();
    BoxToggleClampBuilder.buildModuleFloorToggleClamps(container, 0.40, 0.60, 0.15, slideTrayBox, false);
    const clampsGroup = container.getObjectByName(`FloorToggleClamps_${slideTrayBox.id}`);
    expect(clampsGroup).toBeUndefined();

    // 2. Na lista de ferragens (woodUtils)
    const summary = extractModuleSummaries([], [slideTrayBox]);
    const trayModule = summary.modules.find(m => m.moduleId === 'box_tray_test')!;
    const clampHardware = trayModule.hardware.find(h => h.key.includes('floor_toggle_clamps'));
    expect(clampHardware).toBeUndefined();
  });

  it('não deve colocar presilha ou cantoneira nos lados que não possuem parede', () => {
    // Módulo com lateral esquerda aberta (panels.left = false)
    const openLeftBox: InternalBoxItem = {
      id: 'box_open_left',
      name: 'Módulo Nicho sem Parede Esquerda',
      type: 'chest',
      colStart: 0,
      colSpan: 2,
      rowStart: 0,
      rowSpan: 2,
      panels: { top: true, bottom: true, front: true, rear: true, left: false, right: true }
    };

    // 1. Presilhas: Nenhuma presilha na lateral esquerda (+X)
    const container = new THREE.Group();
    BoxToggleClampBuilder.buildModuleFloorToggleClamps(container, 0.45, 0.90, 0.40, openLeftBox, false);
    const clampsGroup = container.getObjectByName(`FloorToggleClamps_${openLeftBox.id}`);
    expect(clampsGroup).toBeDefined();
    expect(clampsGroup?.children.length).toBe(6); // 2 na lateral direita, 2 na frontal, 2 na traseira (0 na esquerda vazada)
    clampsGroup?.children.forEach((c) => {
      // NUNCA deve conter presilha na lateral esquerda aberta
      expect(c.userData.partLabel).not.toContain('Lateral Esquerda');
    });

    // 2. Cantoneiras verticais: apenas nas quinas onde AMBAS as paredes existem (traseira-direita e frontal-direita = 2 quinas × 2 níveis [cima/baixo] = 4)
    const bracketContainer = new THREE.Group();
    BoxCornerBracketBuilder.buildModuleCornerBrackets(bracketContainer, 0.45, 0.90, 0.40, openLeftBox, false);
    const bracketsGroup = bracketContainer.getObjectByName(`CornerBrackets_${openLeftBox.id}`);
    expect(bracketsGroup).toBeDefined();
    expect(bracketsGroup?.children.length).toBe(4); // 2 quinas válidas × 2 cantoneiras (1 em baixo e 1 em cima)
    const labels = bracketsGroup?.children.map(c => c.userData.partLabel || '');
    expect(labels.some(l => l.includes('Inferior'))).toBe(true);
    expect(labels.some(l => l.includes('Superior'))).toBe(true);
  });

  it('BoxCornerBracketBuilder deve gerar cantoneiras horizontais para fixação oculta do tampo superior quando houver tampo fixo normal', () => {
    // 1. Testa a malha unitária da cantoneira horizontal de fixação do tampo
    const topBracketMesh = BoxCornerBracketBuilder.createHorizontalTopBracketMesh();
    expect(topBracketMesh).toBeInstanceOf(THREE.Group);
    expect(topBracketMesh.children.length).toBeGreaterThanOrEqual(4); // aba horiz, aba vert, nervura, parafusos

    // 2. Módulo de bancada com tampo fixo normal (não baú)
    const fixedTopBox: InternalBoxItem = {
      id: 'box_countertop_test',
      name: 'Módulo Bancada Pia / Armário c/ Tampo Fixo',
      type: 'open',
      colStart: 0,
      colSpan: 2,
      rowStart: 0,
      rowSpan: 2,
      panels: { top: true, bottom: true, front: true, rear: true, left: true, right: true }
    };

    const container = new THREE.Group();
    BoxCornerBracketBuilder.buildModuleCornerBrackets(container, 0.40, 0.60, 0.40, fixedTopBox, false);
    const bracketsGroup = container.getObjectByName(`CornerBrackets_${fixedTopBox.id}`);
    expect(bracketsGroup).toBeDefined();

    // Deve conter cantoneiras verticais de quina E cantoneiras horizontais do tampo
    const children = bracketsGroup?.children || [];
    const cornerBrackets = children.filter(c => c.userData.hardwareType === 'corner_bracket');
    const topLidBrackets = children.filter(c => c.userData.hardwareType === 'top_lid_bracket');

    expect(cornerBrackets.length).toBe(8); // 4 quinas × 2 níveis (cima e baixo)
    expect(topLidBrackets.length).toBeGreaterThan(0); // Cantoneiras sob o tampo distribuídas nas 4 paredes

    // Cada cantoneira do tampo deve estar posicionada rente sob o tampo (Y perto de topY)
    topLidBrackets.forEach(b => {
      expect(b.userData.name).toContain('Fixação Tampo Superior');
      expect(b.userData.screwSpec).toContain('4.0×14mm');
    });

    // 3. Na lista de peças (woodUtils)
    const summary = extractModuleSummaries([], [fixedTopBox]);
    const moduleItem = summary.modules.find(m => m.moduleId === 'box_countertop_test')!;
    const topConnector = moduleItem.connectors.find(c => c.key.includes('top_lid_brackets'));
    expect(topConnector).toBeDefined();
    expect(topConnector?.label).toContain('Fixação Oculta do Tampo Superior');
    expect(topConnector?.qty).toBe(topLidBrackets.length);
  });

  it('não deve colocar nenhuma cantoneira (quina ou tampo) no módulo elevatório extensível para cima (vertical_lift) para não colidir com o ferro de correr', () => {
    const verticalLiftBox: InternalBoxItem = {
      id: 'box_lift_test',
      name: 'Módulo Elevatório Pantográfico',
      type: 'vertical_lift',
      colStart: 0,
      colSpan: 2,
      rowStart: 0,
      rowSpan: 2,
      panels: { top: true, bottom: true, front: true, rear: true, left: true, right: true }
    };

    // 1. No 3D: nenhuma cantoneira interna gerada (para não colidir com os ferros de correr)
    const container = new THREE.Group();
    BoxCornerBracketBuilder.buildModuleCornerBrackets(container, 0.40, 0.60, 0.40, verticalLiftBox, false);
    const bracketsGroup = container.getObjectByName(`CornerBrackets_${verticalLiftBox.id}`);
    expect(bracketsGroup).toBeUndefined();

    // 2. Na lista de peças: sem conectores / cantoneiras (0 conectores)
    const summary = extractModuleSummaries([], [verticalLiftBox]);
    const liftModule = summary.modules.find(m => m.moduleId === 'box_lift_test')!;
    expect(liftModule.totalConnectors).toBe(0);
    expect(liftModule.connectors.length).toBe(0);
  });

  it('DrawerBuilder e resumo de ferragens devem respeitar a opção de maçaneta/puxador opcional (drawerHandle)', () => {
    // 1. Bandeja com maçaneta desativada (drawerHandle = false)
    const trayNoHandle: InternalBoxItem = {
      id: 'tray_no_handle',
      name: 'Bandeja Fogão 1',
      type: 'slide_tray',
      colStart: 0,
      colSpan: 2,
      rowStart: 0,
      rowSpan: 2,
      drawerHandle: false,
      panels: { top: false, bottom: true, front: true, rear: true, left: true, right: true }
    };

    const containerNo = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial();
    const drawerBuilder = new DrawerBuilder();
    drawerBuilder.buildDrawerModule(containerNo, 0.40, 0.60, 0.20, mat, trayNoHandle, false, false);

    let pullFoundNo = false;
    containerNo.traverse(obj => {
      if (obj.userData?.partLabel?.includes('Puxador Metálico')) pullFoundNo = true;
    });
    expect(pullFoundNo).toBe(false);

    // Na lista de peças: sem drawer_pull
    const summaryNo = extractModuleSummaries([], [trayNoHandle]);
    const trayModNo = summaryNo.modules.find(m => m.moduleId === 'tray_no_handle')!;
    expect(trayModNo.hardware.some(h => h.key.includes('drawer_pull'))).toBe(false);

    // 2. Gavetão com maçaneta ativada (drawerHandle = true)
    const drawerWithHandle: InternalBoxItem = {
      id: 'drawer_with_handle',
      name: 'Gavetão 2',
      type: 'drawer',
      colStart: 0,
      colSpan: 2,
      rowStart: 0,
      rowSpan: 2,
      drawerHandle: true,
      panels: { top: true, bottom: true, front: true, rear: true, left: true, right: true }
    };

    const containerWith = new THREE.Group();
    drawerBuilder.buildDrawerModule(containerWith, 0.40, 0.60, 0.40, mat, drawerWithHandle, false, false);

    let pullFoundWith = false;
    containerWith.traverse(obj => {
      if (obj.userData?.partLabel?.includes('Puxador Metálico')) pullFoundWith = true;
    });
    expect(pullFoundWith).toBe(true);

    const summaryWith = extractModuleSummaries([], [drawerWithHandle]);
    const drawerModWith = summaryWith.modules.find(m => m.moduleId === 'drawer_with_handle')!;
    expect(drawerModWith.hardware.some(h => h.key.includes('drawer_pull'))).toBe(true);
  });

  it('DrawerBuilder deve aplicar rigorosamente a folga técnica de 13mm por lado (26mm total) para corrediças telescópicas', () => {
    const slideTrayBox: InternalBoxItem = {
      id: 'box_tray_clearance',
      name: 'Bandeja Corrediça Rasa Geladeira',
      type: 'slide_tray',
      colStart: 0,
      colSpan: 2,
      rowStart: 0,
      rowSpan: 3,
      material: 'plywood',
      panels: { top: false, bottom: true, front: true, rear: true, left: true, right: true }
    };

    const w = 0.50; // 500mm
    const l = 0.70; // 700mm
    const h = 0.40; // 400mm
    const tConfig = { left: 0.015, right: 0.015 }; // 15mm de compensado em cada lateral
    const cabInnerW = w - tConfig.left - tConfig.right; // 470mm vão interno da carcaça

    const container = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial();
    const drawerBuilder = new DrawerBuilder();
    drawerBuilder.buildDrawerModule(container, w, l, h, mat, slideTrayBox, false, false);

    const drawerSlide = container.getObjectByName('DrawerSlide');
    expect(drawerSlide).toBeDefined();

    // Largura útil dW deve descontar exatamente 26mm (13mm de cada lado)
    const expectedDW = cabInnerW - 0.026; // 470 - 26 = 444mm
    expect(drawerSlide?.userData.dW).toBeCloseTo(expectedDW, 4);

    // O vão de cada lado entre a bandeja e a carcaça deve ser exatamente 13mm
    const gapPerSide = (cabInnerW - drawerSlide?.userData.dW) / 2;
    expect(gapPerSide).toBeCloseTo(0.013, 4);

    // Deve conter os trilhos de corrediça telescópica alojados no vão de 13mm
    const rails = container.getObjectsByProperty('name', 'TelescopicSlide_Left');
    expect(rails.length).toBeGreaterThan(0);
    expect(rails[0].userData.partLabel).toContain('13mm');
  });
});
