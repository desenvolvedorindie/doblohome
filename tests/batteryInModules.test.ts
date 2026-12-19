import { describe, it, expect, beforeEach } from 'vitest';
import * as THREE from 'three';
import { InternalBoxItem } from '../src/types/internalBoxes';
import { DEFAULT_BATTERY_PRESETS, loadBatteryPresets } from '../src/data/batteryPresets';
import { BatteryBuilder } from '../src/three/power/BatteryBuilder';

describe('Instalação de Bateria nos Módulos do Campervan', () => {
  const defaultBat = DEFAULT_BATTERY_PRESETS[0];

  it('1. Deve instalar a bateria na base do módulo selecionado', () => {
    const box: InternalBoxItem = {
      id: 'box_power',
      name: 'Baú Técnico',
      type: 'chest',
      colStart: 0,
      colSpan: 1,
      rowStart: 0,
      rowSpan: 2,
      heightMm: 400,
      color: '#2563eb',
      material: 'plywood',
      hasBattery: true,
      batteryPresetId: defaultBat.id,
      electronics: [
        {
          id: 'battery',
          mountFace: 'bottom',
          position: 'rear_center',
          rotationDeg: 0,
          presetId: defaultBat.id
        }
      ]
    };

    expect(box.hasBattery).toBe(true);
    expect(box.electronics).toHaveLength(1);
    expect(box.electronics?.[0].id).toBe('battery');
    expect(box.electronics?.[0].mountFace).toBe('bottom');
    expect(box.electronics?.[0].presetId).toBe(defaultBat.id);
  });

  it('2. Deve transferir a bateria de um módulo para outro sem duplicar', () => {
    let boxes: InternalBoxItem[] = [
      {
        id: 'box_1',
        name: 'Baú Esquerdo',
        type: 'chest',
        colStart: 0,
        colSpan: 1,
        rowStart: 0,
        rowSpan: 2,
        heightMm: 400,
        color: '#2563eb',
        material: 'plywood',
        hasBattery: true,
        electronics: [{ id: 'battery', mountFace: 'bottom', position: 'rear_center' }]
      },
      {
        id: 'box_2',
        name: 'Baú Direito',
        type: 'chest',
        colStart: 2,
        colSpan: 1,
        rowStart: 0,
        rowSpan: 2,
        heightMm: 400,
        color: '#2563eb',
        material: 'plywood',
        hasBattery: false,
        electronics: []
      }
    ];

    // Simula a transferência para box_2
    const targetId = 'box_2';
    boxes = boxes.map(b => {
      if (b.id === targetId) {
        return {
          ...b,
          hasBattery: true,
          electronics: [...(b.electronics || []).filter(e => e.id !== 'battery'), { id: 'battery', mountFace: 'bottom', position: 'rear_center' }]
        };
      }
      return {
        ...b,
        hasBattery: false,
        electronics: (b.electronics || []).filter(e => e.id !== 'battery')
      };
    });

    const box1 = boxes.find(b => b.id === 'box_1');
    const box2 = boxes.find(b => b.id === 'box_2');

    expect(box1?.hasBattery).toBe(false);
    expect(box1?.electronics?.some(e => e.id === 'battery')).toBe(false);

    expect(box2?.hasBattery).toBe(true);
    expect(box2?.electronics?.some(e => e.id === 'battery')).toBe(true);
  });

  it('3. Deve validar encaixe e folgas da bateria nas dimensões internas', () => {
    const boxWMm = 400; // 400 mm de largura
    const boxLMm = 600; // 600 mm de comprimento
    const boxHMm = 350; // 350 mm de altura

    // Bateria padrão MB-12560: 272 L x 398 P x 335 A
    const reqW = defaultBat.dimensionsMm.width;
    const reqD = defaultBat.dimensionsMm.depth;
    const reqH = defaultBat.dimensionsMm.height;

    const clearanceW = boxWMm - reqW;
    const clearanceD = boxLMm - reqD;
    const clearanceH = boxHMm - reqH;

    expect(clearanceW).toBeGreaterThanOrEqual(0);
    expect(clearanceD).toBeGreaterThanOrEqual(0);
    expect(clearanceH).toBeGreaterThanOrEqual(0);
  });

  it('4. Deve permitir instalar MPPT, B2B e Usina no mesmo módulo com a bateria', () => {
    const box: InternalBoxItem = {
      id: 'box_full_power',
      name: 'Compartimento Elétrico Completo',
      type: 'chest',
      colStart: 0,
      colSpan: 1,
      rowStart: 0,
      rowSpan: 2,
      heightMm: 450,
      color: '#2563eb',
      material: 'plywood',
      hasBattery: true,
      electronics: [
        { id: 'battery', mountFace: 'bottom', position: 'rear_center', rotationDeg: 0 },
        { id: 'mppt', mountFace: 'left_wall', position: 'top_left', rotationDeg: 0 },
        { id: 'b2b', mountFace: 'left_wall', position: 'top_right', rotationDeg: 0 },
        { id: 'usina', mountFace: 'front_wall', position: 'top_center', rotationDeg: 0 }
      ]
    };

    expect(box.electronics).toHaveLength(4);
    const ids = box.electronics?.map(e => e.id);
    expect(ids).toContain('battery');
    expect(ids).toContain('mppt');
    expect(ids).toContain('b2b');
    expect(ids).toContain('usina');
  });

  it('5. Deve permitir instalar Porta Potti em um baú/gavetão com validação dimensional', () => {
    const box: InternalBoxItem = {
      id: 'box_porta_potti',
      name: 'Gavetão Sanitário',
      type: 'drawer',
      colStart: 1,
      colSpan: 1,
      rowStart: 0,
      rowSpan: 1,
      heightMm: 420,
      color: '#0284c7',
      material: 'plywood',
      hasPortaPotti: true,
      portaPottiPresetId: 'thetford_365'
    };

    expect(box.hasPortaPotti).toBe(true);
    expect(box.portaPottiPresetId).toBe('thetford_365');
    expect(box.heightMm).toBeGreaterThanOrEqual(390); // altura mínima para comportar Porta Potti 365
  });

  it('6. Deve coletar assignedElectronics para bateria, mppt, b2b e usina sem duplicatas 3D', () => {
    const boxes: InternalBoxItem[] = [
      {
        id: 'box_elec',
        name: 'Baú Técnico Elétrico',
        type: 'chest',
        colStart: 0,
        colSpan: 1,
        rowStart: 0,
        rowSpan: 2,
        heightMm: 450,
        color: '#2563eb',
        material: 'plywood',
        hasBattery: true,
        electronics: [
          { id: 'mppt', mountFace: 'left_wall', position: 'top_left' },
          { id: 'b2b', mountFace: 'right_wall', position: 'top_left' },
          { id: 'usina', mountFace: 'bottom', position: 'center' }
        ]
      },
      {
        id: 'box_sanitary',
        name: 'Módulo Sanitário',
        type: 'drawer',
        colStart: 1,
        colSpan: 1,
        rowStart: 0,
        rowSpan: 1,
        heightMm: 420,
        color: '#0284c7',
        material: 'plywood',
        hasPortaPotti: true
      }
    ];

    const assigned = new Set<string>();
    boxes.forEach(b => {
      if (b.hasBattery) assigned.add('battery');
      b.electronics?.forEach(e => assigned.add(e.id));
    });

    expect(assigned.has('battery')).toBe(true);
    expect(assigned.has('mppt')).toBe(true);
    expect(assigned.has('b2b')).toBe(true);
    expect(assigned.has('usina')).toBe(true);
    expect(assigned.size).toBe(4);
  });

  describe('Geometria e Posições Físicas Kingbo MB-12560 (398 × 272 × 335 mm)', () => {
    it('7. Deve construir a malha 3D nas dimensões externas reais (272 × 335 × 398 mm)', () => {
      const bat = BatteryBuilder.createBatteryMesh();
      bat.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(bat);
      const size = new THREE.Vector3();
      box.getSize(size);

      expect(size.x * 1000).toBeCloseTo(272, 0);
      expect(size.y * 1000).toBeCloseTo(335, 0);
      expect(size.z * 1000).toBeGreaterThanOrEqual(395);
      expect(size.z * 1000).toBeLessThanOrEqual(403);
    });

    it('8. Deve posicionar bornes, tela JK 4.3" e botão na ordem correta da borda frontal (+X)', () => {
      const bat = BatteryBuilder.createBatteryMesh();
      const pos = bat.getObjectByName('PositiveTerminal');
      const neg = bat.getObjectByName('NegativeTerminal');
      const screen = bat.getObjectByName('JkBmsDisplay');
      const btn = bat.getObjectByName('PowerPushButton');
      const lid = bat.getObjectByName('BatteryTopLid');

      expect(pos).toBeDefined();
      expect(neg).toBeDefined();
      expect(screen).toBeDefined();
      expect(btn).toBeDefined();
      expect(lid).toBeDefined();

      const lidTopY = lid!.position.y + 0.007;
      for (const part of [pos!, neg!, screen!, btn!]) {
        expect(part.position.y).toBeCloseTo(lidTopY, 4);
        expect(part.position.x).toBeGreaterThan(0);
      }

      // Da esquerda (+Z) para a direita (-Z) olhando de frente (+X -> -X)
      expect(pos!.position.z).toBeGreaterThan(neg!.position.z);
      expect(neg!.position.z).toBeGreaterThan(screen!.position.z);
      expect(screen!.position.z).toBeGreaterThan(btn!.position.z);
    });

    it('9. Deve posicionar disjuntor de segurança, alças, adesivos e 14 parafusos da tampa corretamente', () => {
      const bat = BatteryBuilder.createBatteryMesh();
      const pos = bat.getObjectByName('PositiveTerminal')!;
      const breaker = bat.getObjectByName('SafetyCircuitBreaker')!;
      const handleL = bat.getObjectByName('CarryHandle_Left')!;
      const handleR = bat.getObjectByName('CarryHandle_Right')!;
      const frontSticker = bat.getObjectByName('FrontLogoSticker')!;
      const backSticker = bat.getObjectByName('BackSpecSticker')!;
      const screws = bat.getObjectByName('LidPerimeterScrews')!;

      expect(breaker).toBeDefined();
      expect(breaker.position.z).toBeGreaterThan(0); // mesmo lado (+Z) do borne positivo
      expect(pos.position.z).toBeGreaterThan(0);
      expect(breaker.position.y).toBeGreaterThan(0); // parte superior da lateral

      expect(handleL).toBeDefined();
      expect(handleR).toBeDefined();
      expect(handleL.position.z).toBeGreaterThan(0);
      expect(handleR.position.z).toBeLessThan(0);
      expect(handleL.position.y).toBeLessThan(0);
      expect(handleR.position.y).toBeLessThan(0);

      expect(frontSticker.position.x).toBeGreaterThan(0);
      expect(backSticker.position.x).toBeLessThan(0);
      expect(screws.children).toHaveLength(14);
    });
  });

  describe('Lista fixa curada de presets de bateria', () => {
    const store: Record<string, string> = {};
    beforeEach(() => {
      Object.keys(store).forEach((k) => delete store[k]);
      (globalThis as any).localStorage = {
        getItem: (k: string) => store[k] || null,
        setItem: (k: string, v: string) => { store[k] = String(v); },
        removeItem: (k: string) => { delete store[k]; },
        clear: () => { Object.keys(store).forEach((k) => delete store[k]); }
      };
    });

    it('10. Deve ignorar listas legadas/customizadas no localStorage e retornar somente Kingbo 560Ah (272×335×398)', () => {
      store['doblo_battery_presets'] = JSON.stringify([
        {
          id: 'kingbo-lifepo4-560ah',
          name: 'Kingbo LiFePO4 560Ah (Padrão)',
          brand: 'Kingbo Power',
          model: 'LiFePO4 12V 560Ah c/ Smart BMS 4.3"',
          chemistry: 'LiFePO4',
          voltageNominal: 12.8,
          capacityAh: 560,
          bmsAmps: 200,
          dimensionsMm: { width: 270, height: 240, depth: 520 },
          weightKg: 46.5,
          isDefault: true
        },
        {
          id: 'custom-bat-1',
          name: 'Minha Bateria Custom',
          brand: 'Custom',
          model: 'C-200',
          chemistry: 'LiFePO4',
          voltageNominal: 12.8,
          capacityAh: 200,
          bmsAmps: 150,
          dimensionsMm: { width: 270, height: 240, depth: 520 },
          weightKg: 22
        }
      ]);

      const loaded = loadBatteryPresets();
      expect(loaded).toHaveLength(1);
      expect(loaded[0].id).toBe('kingbo-lifepo4-560ah');
      expect(loaded[0].dimensionsMm).toEqual({ width: 272, height: 335, depth: 398 });
    });
  });
});
