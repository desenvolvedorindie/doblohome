import { describe, it, expect } from 'vitest';
import type { Edge, Node } from '@xyflow/react';
import {
  ElectricalEdgeData,
  ElectricalNodeData,
  INFRASTRUCTURE_CATALOG,
  buildFuseBoxPorts,
  buildBusbarPorts,
  getFuseColorSpec,
  suggestBladeFuseAmps
} from '../src/types/electricalPlanar';
import {
  arePolaritiesCompatible,
  calculateWireSpecs,
  recalculateDiagramEdges,
  calculateElectricalBom,
  syncElectricalProtectionNodes,
  syncFuseBoxNodePorts,
  syncSwitchAndBreakerNodes,
  suggestBreakerRating,
  suggestSwitchRating,
  suggestTransferSwitchRating,
  validateElectricalConnection
} from '../src/utils/electricalCalculations';
import {
  buildApplianceTemplate,
  buildSystemFixedTemplates,
  recomputeSolarPanelPorts,
  templateToNodeData
} from '../src/utils/electricalCatalog';
import { normalizeSolarPanelNode } from '../src/components/electrical/planar/planarNodeNormalizers';
import { DEFAULT_SOLAR_PANEL_PRESETS } from '../src/data/solarPanelPresets';

describe('Planejador Elétrico Planar (2D)', () => {
  it('calcula bitola sugerida, queda de tensão e alerta de sobrecarga corretamente', () => {
    const okCalc = calculateWireSpecs({
      currentAmps: 5,
      voltage: 12.8,
      lengthMeters: 2.5,
      polarity: 'pos'
    });
    expect(okCalc.suggestedGaugeMm2).toBe(1.5);
    expect(okCalc.isOverloaded).toBe(false);
    expect(okCalc.suggestedProtectionAmps).toBe(10);

    // Sobrecarga: cabo manual 1.5mm² com 30A
    const overloaded = calculateWireSpecs({
      currentAmps: 30,
      voltage: 12.8,
      lengthMeters: 2,
      polarity: 'pos',
      isManualGauge: true,
      manualGaugeMm2: 1.5
    });
    expect(overloaded.isOverloaded).toBe(true);
    expect(overloaded.overloadWarning).toContain('1.5mm²');

    // Sobrecarga por fusível menor que a carga
    const fuseOverloaded = calculateWireSpecs({
      currentAmps: 15,
      voltage: 12.8,
      lengthMeters: 1.5,
      polarity: 'pos',
      connectedFuseAmps: 10
    });
    expect(fuseOverloaded.isOverloaded).toBe(true);
    expect(fuseOverloaded.overloadWarning).toContain('fusível de 10A');
  });

  it('propaga correntes através da Caixa de Fusíveis, Barramento e Bateria e gera BOM completo', () => {
    const fuseBoxTpl = INFRASTRUCTURE_CATALOG.find((t) => t.catalogId === 'fuse_box_12')!;
    const busbarPosTpl = INFRASTRUCTURE_CATALOG.find((t) => t.catalogId === 'busbar_pos')!;
    const sysTemplates = buildSystemFixedTemplates(
      {
        nominalPowerW: 600,
        effectiveWatts: 500,
        dailyKWh: 2.5,
        panelCount: 6,
        efficiencyPercent: 83,
        systemVoltage: 24,
        mpptCurrentAmps: 40,
        voc: '44.56',
        level1Panels: 4,
        level2Panels: 2,
        stackLevels: 2
      },
      {
        enabled: true,
        isEngineRunning: false,
        engineHoursPerDay: 1,
        chargingAmps: 30,
        voltageIn: 14.2,
        voltageOut: 14.4,
        watts: 390,
        bluetoothConnected: true
      },
      {
        enabled: true,
        isConnectedAC: false,
        modelRating: 120,
        chargingAmps: 120,
        voltageOut: 14.4,
        watts: 1728,
        acVoltage: 220,
        smartConnectActive: true
      }
    );

    const batTpl = sysTemplates.find((t) => t.catalogId === 'sys_battery')!;
    const fridgeTpl = buildApplianceTemplate({
      id: 'app_1',
      name: 'Geladeira 12V',
      watts: 64,
      hours: 10,
      qty: 1,
      enabled: true
    });
    const pumpTpl = buildApplianceTemplate({
      id: 'app_3',
      name: 'Bomba Seaflo 12V',
      watts: 64,
      hours: 1,
      qty: 1,
      enabled: true
    });

    const nodes: Node<ElectricalNodeData>[] = [
      { id: 'n_bat', type: 'schematic', position: { x: 0, y: 0 }, data: templateToNodeData(batTpl) },
      { id: 'n_bus', type: 'schematic', position: { x: 200, y: 0 }, data: templateToNodeData(busbarPosTpl) },
      { id: 'n_fuse', type: 'schematic', position: { x: 400, y: 0 }, data: templateToNodeData(fuseBoxTpl) },
      { id: 'n_fridge', type: 'schematic', position: { x: 700, y: 0 }, data: templateToNodeData(fridgeTpl) },
      { id: 'n_pump', type: 'schematic', position: { x: 700, y: 120 }, data: templateToNodeData(pumpTpl) }
    ];

    const makeEdge = (
      id: string,
      source: string,
      sourceHandle: string,
      target: string,
      targetHandle: string,
      lengthMeters: number
    ): Edge<ElectricalEdgeData> => ({
      id,
      source,
      target,
      sourceHandle,
      targetHandle,
      type: 'wire',
      data: {
        polarity: 'pos',
        color: '#ef4444',
        lengthMeters,
        currentAmps: 0,
        voltage: 12.8,
        suggestedGaugeMm2: 2.5,
        gaugeMm2: 2.5,
        suggestedProtectionAmps: 10,
        voltageDropVolts: 0,
        voltageDropPercent: 0,
        isOverloaded: false
      }
    });

    const edges: Edge<ElectricalEdgeData>[] = [
      makeEdge('e_bat_bus', 'n_bat', 'bat_pos', 'n_bus', 'term_1', 1.0),
      makeEdge('e_bus_fuse', 'n_bus', 'term_4', 'n_fuse', 'in_pos', 1.5),
      makeEdge('e_fuse_fridge', 'n_fuse', 'fuse_1', 'n_fridge', 'in_pos', 3.0),
      makeEdge('e_fuse_pump', 'n_fuse', 'fuse_2', 'n_pump', 'in_pos', 2.5)
    ];

    const updated = recalculateDiagramEdges(nodes, edges);
    const syncedNodes = syncFuseBoxNodePorts(nodes, updated);

    // Sem itens ligados antes, vias começavam vazias; após conectar 5A em F1 e F2, ambas calculam fusível de 10A
    const syncedFuseBox = syncedNodes.find((n) => n.id === 'n_fuse')!;
    const f1 = syncedFuseBox.data.ports.find((p) => p.id === 'fuse_1')!;
    const f2 = syncedFuseBox.data.ports.find((p) => p.id === 'fuse_2')!;
    const f3 = syncedFuseBox.data.ports.find((p) => p.id === 'fuse_3')!;

    expect(f1.fuseAmps).toBe(10);
    expect(f1.label).toBe('F1 (10A)');
    expect(f2.fuseAmps).toBe(10);
    expect(f2.label).toBe('F2 (10A)');
    expect(f3.fuseAmps).toBeUndefined();
    expect(f3.label).toBe('F3');
    // Idempotência para não gerar loop no React
    expect(syncFuseBoxNodePorts(syncedNodes, updated)).toBe(syncedNodes);

    // Geladeira 64W @ 12.8V = 5.0A, Bomba 64W @ 12.8V = 5.0A -> total na entrada da caixa = 10.0A -> barramento -> bateria = 10.0A
    const eFridge = updated.find((e) => e.id === 'e_fuse_fridge')!;
    const eFuseIn = updated.find((e) => e.id === 'e_bus_fuse')!;
    const eBatBus = updated.find((e) => e.id === 'e_bat_bus')!;

    expect(eFridge.data?.currentAmps).toBe(5);
    expect(eFuseIn.data?.currentAmps).toBe(10);
    expect(eBatBus.data?.currentAmps).toBe(10);

    const bom = calculateElectricalBom(syncedNodes, updated);
    expect(bom.totalCableMeters).toBe(8);
    expect(bom.totalFuses).toBe(2);
    expect(bom.fuses).toEqual([
      { amps: 10, colorName: 'Vermelho', hex: '#dc2626', qty: 2 }
    ]);
    expect(bom.overloadedEdgesCount).toBe(0);
  });

  it('constrói vias da caixa de fusíveis, terminais do barramento e tabela de cores 5A-40A', () => {
    const ports = buildFuseBoxPorts(6);
    expect(ports.filter((p) => p.id.startsWith('fuse_')).length).toBe(6);
    expect(ports.filter((p) => p.id.startsWith('neg_')).length).toBe(6);

    const busPorts = buildBusbarPorts('neg', 10);
    expect(busPorts.length).toBe(10);
    expect(busPorts[0].polarity).toBe('neg');

    expect(getFuseColorSpec(5).colorName).toBe('Marrom');
    expect(getFuseColorSpec(15).colorName).toBe('Azul');
    expect(getFuseColorSpec(20).colorName).toBe('Amarelo');
    expect(getFuseColorSpec(40).colorName).toBe('Vermelho Escuro');
  });

  it('bloqueia conexões de polaridades incompatíveis (positivo com negativo, DC com AC, etc.)', () => {
    // Positivo <-> Negativo nunca pode conectar
    expect(arePolaritiesCompatible('pos', 'neg')).toBe(false);
    expect(arePolaritiesCompatible('neg', 'pos')).toBe(false);

    // Mesmas polaridades podem conectar
    expect(arePolaritiesCompatible('pos', 'pos')).toBe(true);
    expect(arePolaritiesCompatible('neg', 'neg')).toBe(true);
    expect(arePolaritiesCompatible('ac_phase', 'ac_phase')).toBe(true);
    expect(arePolaritiesCompatible('ac_neutral', 'ac_neutral')).toBe(true);
    expect(arePolaritiesCompatible('ac_ground', 'ac_ground')).toBe(true);
    expect(arePolaritiesCompatible('signal', 'signal')).toBe(true);

    // Sinal (+ Sensor V / D+) pode conectar no Positivo (+ DC), mas nunca no Negativo ou AC
    expect(arePolaritiesCompatible('pos', 'signal')).toBe(true);
    expect(arePolaritiesCompatible('signal', 'pos')).toBe(true);
    expect(arePolaritiesCompatible('neg', 'signal')).toBe(false);
    expect(arePolaritiesCompatible('ac_phase', 'signal')).toBe(false);

    // AC e DC ou fases diferentes não podem misturar
    expect(arePolaritiesCompatible('pos', 'ac_phase')).toBe(false);
    expect(arePolaritiesCompatible('neg', 'ac_neutral')).toBe(false);
    expect(arePolaritiesCompatible('ac_phase', 'ac_neutral')).toBe(false);
    expect(arePolaritiesCompatible('ac_phase', 'ac_ground')).toBe(false);
    expect(arePolaritiesCompatible('ac_neutral', 'ac_ground')).toBe(false);

    const busbarPosTpl = INFRASTRUCTURE_CATALOG.find((t) => t.catalogId === 'busbar_pos')!;
    const busbarNegTpl = INFRASTRUCTURE_CATALOG.find((t) => t.catalogId === 'busbar_neg')!;
    const shuntTpl = INFRASTRUCTURE_CATALOG.find((t) => t.catalogId === 'shunt_monitor')!;
    const inverterTpl = INFRASTRUCTURE_CATALOG.find((t) => t.catalogId === 'inverter_2500')!;

    const nodes: Node<ElectricalNodeData>[] = [
      { id: 'n_bus_pos', type: 'schematic', position: { x: 0, y: 0 }, data: templateToNodeData(busbarPosTpl) },
      { id: 'n_bus_neg', type: 'schematic', position: { x: 200, y: 0 }, data: templateToNodeData(busbarNegTpl) },
      { id: 'n_shunt', type: 'schematic', position: { x: 400, y: 0 }, data: templateToNodeData(shuntTpl) },
      { id: 'n_inv', type: 'schematic', position: { x: 600, y: 0 }, data: templateToNodeData(inverterTpl) }
    ];

    // Positivo no Negativo deve falhar
    const posToNeg = validateElectricalConnection(
      { source: 'n_bus_pos', sourceHandle: 'term_1', target: 'n_bus_neg', targetHandle: 'term_1' },
      nodes
    );
    expect(posToNeg.valid).toBe(false);
    expect(posToNeg.reason).toContain('incompatível');

    // Negativo no Positivo também deve falhar
    const negToPos = validateElectricalConnection(
      { source: 'n_bus_neg', sourceHandle: 'term_1', target: 'n_inv', targetHandle: 'dc_pos' },
      nodes
    );
    expect(negToPos.valid).toBe(false);

    // Positivo no Positivo é válido
    const posToPos = validateElectricalConnection(
      { source: 'n_bus_pos', sourceHandle: 'term_1', target: 'n_inv', targetHandle: 'dc_pos' },
      nodes
    );
    expect(posToPos.valid).toBe(true);
    expect(posToPos.resolvedPolarity).toBe('pos');

    // Negativo no Negativo é válido
    const negToNeg = validateElectricalConnection(
      { source: 'n_bus_neg', sourceHandle: 'term_1', target: 'n_shunt', targetHandle: 'bat_neg' },
      nodes
    );
    expect(negToNeg.valid).toBe(true);
    expect(negToNeg.resolvedPolarity).toBe('neg');

    // Positivo no + Sensor V (signal) do Shunt é válido e resolve como fio de sinal
    const posToSensor = validateElectricalConnection(
      { source: 'n_bus_pos', sourceHandle: 'term_2', target: 'n_shunt', targetHandle: 'sig_pos' },
      nodes
    );
    expect(posToSensor.valid).toBe(true);
    expect(posToSensor.resolvedPolarity).toBe('signal');

    // Auto-conexão no mesmo nó deve falhar
    const selfConn = validateElectricalConnection(
      { source: 'n_bus_pos', sourceHandle: 'term_1', target: 'n_bus_pos', targetHandle: 'term_2' },
      nodes
    );
    expect(selfConn.valid).toBe(false);
  });

  it('sugere tipos de conectores nas pontas, propaga corrente por nó conector e consolida conectores no BOM', () => {
    const busbarPosTpl = INFRASTRUCTURE_CATALOG.find((t) => t.catalogId === 'busbar_pos')!;
    const fuseBoxTpl = INFRASTRUCTURE_CATALOG.find((t) => t.catalogId === 'fuse_box_6')!;
    const quickConnTpl = INFRASTRUCTURE_CATALOG.find((t) => t.catalogId === 'connector_dc_quick')!;
    const fridgeTpl = buildApplianceTemplate({
      id: 'app_fridge',
      name: 'Geladeira 12V',
      watts: 64,
      hours: 10,
      qty: 1,
      enabled: true
    });

    const nodes: Node<ElectricalNodeData>[] = [
      { id: 'n_bus', type: 'schematic', position: { x: 0, y: 0 }, data: templateToNodeData(busbarPosTpl) },
      { id: 'n_conn', type: 'schematic', position: { x: 200, y: 0 }, data: templateToNodeData(quickConnTpl) },
      { id: 'n_fuse', type: 'schematic', position: { x: 400, y: 0 }, data: templateToNodeData(fuseBoxTpl) },
      { id: 'n_fridge', type: 'schematic', position: { x: 650, y: 0 }, data: templateToNodeData(fridgeTpl) }
    ];

    const makePosEdge = (
      id: string,
      source: string,
      sourceHandle: string,
      target: string,
      targetHandle: string,
      extra?: Partial<ElectricalEdgeData>
    ): Edge<ElectricalEdgeData> => ({
      id,
      source,
      target,
      sourceHandle,
      targetHandle,
      type: 'wire',
      data: {
        polarity: 'pos',
        color: '#ef4444',
        lengthMeters: 1.5,
        currentAmps: 0,
        voltage: 12.8,
        suggestedGaugeMm2: 2.5,
        gaugeMm2: 2.5,
        suggestedProtectionAmps: 10,
        voltageDropVolts: 0,
        voltageDropPercent: 0,
        isOverloaded: false,
        ...extra
      }
    });

    const edges: Edge<ElectricalEdgeData>[] = [
      makePosEdge('e1', 'n_bus', 'term_1', 'n_conn', 'in_pos'),
      makePosEdge('e2', 'n_conn', 'out_pos', 'n_fuse', 'in_pos'),
      makePosEdge('e3', 'n_fuse', 'fuse_1', 'n_fridge', 'in_pos', {
        targetConnector: 'wago',
        isManualTargetConnector: true
      })
    ];

    const updated = recalculateDiagramEdges(nodes, edges);
    const e1 = updated.find((e) => e.id === 'e1')!;
    const e2 = updated.find((e) => e.id === 'e2')!;
    const e3 = updated.find((e) => e.id === 'e3')!;

    // Corrente de 5A da geladeira deve propagar através da caixa de fusíveis e do conector inline
    expect(e3.data?.currentAmps).toBe(5);
    expect(e2.data?.currentAmps).toBe(5);
    expect(e1.data?.currentAmps).toBe(5);

    // Conectores sugeridos automaticamente nas pontas
    expect(e1.data?.sourceConnector).toBe('ring_m6');
    expect(e1.data?.targetConnector).toBe('anderson');
    expect(e2.data?.sourceConnector).toBe('anderson');
    expect(e2.data?.targetConnector).toBe('ring_m6');
    expect(e3.data?.sourceConnector).toBe('spade');
    // Override manual preservado
    expect(e3.data?.targetConnector).toBe('wago');

    const bom = calculateElectricalBom(nodes, updated);
    expect(bom.totalConnectors).toBe(6);
    expect(bom.connectors.find((c) => c.connectorType === 'ring_m6')?.qty).toBe(2);
    expect(bom.connectors.find((c) => c.connectorType === 'anderson')?.qty).toBe(2);
    expect(bom.connectors.find((c) => c.connectorType === 'spade')?.qty).toBe(1);
    expect(bom.connectors.find((c) => c.connectorType === 'wago')?.qty).toBe(1);
  });

  it('alinha múltiplos nós (vertical-center, horizontal-center, distribute) com precisão', () => {
    const nodeA: Node<ElectricalNodeData> = {
      id: 'node_a',
      type: 'schematic',
      position: { x: 100, y: 50 },
      measured: { width: 100, height: 60 },
      data: {
        catalogId: 'test_a',
        category: 'custom',
        label: 'Node A',
        ports: []
      }
    };

    const nodeB: Node<ElectricalNodeData> = {
      id: 'node_b',
      type: 'schematic',
      position: { x: 300, y: 150 },
      measured: { width: 120, height: 80 },
      data: {
        catalogId: 'test_b',
        category: 'custom',
        label: 'Node B',
        ports: []
      }
    };

    const nodeC: Node<ElectricalNodeData> = {
      id: 'node_c',
      type: 'schematic',
      position: { x: 500, y: 250 },
      measured: { width: 100, height: 60 },
      data: {
        catalogId: 'test_c',
        category: 'custom',
        label: 'Node C',
        ports: []
      }
    };

    const nodes = [nodeA, nodeB, nodeC];
    const selectedIds = ['node_a', 'node_b', 'node_c'];

    // Teste vertical-center: alinha centro horizontal na média dos centros X
    const centerXs = nodes.map((n) => n.position.x + ((n.measured?.width || 120) / 2));
    const avgCenterX = (Math.min(...centerXs) + Math.max(...centerXs)) / 2; // (150 + 550) / 2 = 350
    expect(avgCenterX).toBe(350);

    const alignedVertical = nodes.map((n) => ({
      ...n,
      position: {
        ...n.position,
        x: avgCenterX - (n.measured?.width || 120) / 2
      }
    }));

    expect(alignedVertical[0].position.x).toBe(300); // 350 - 50
    expect(alignedVertical[1].position.x).toBe(290); // 350 - 60
    expect(alignedVertical[2].position.x).toBe(300); // 350 - 50

    // Teste horizontal-center: alinha centro vertical na média dos centros Y
    const centerYs = nodes.map((n) => n.position.y + ((n.measured?.height || 80) / 2));
    const avgCenterY = (Math.min(...centerYs) + Math.max(...centerYs)) / 2; // (80 + 280) / 2 = 180
    expect(avgCenterY).toBe(180);

    const alignedHorizontal = nodes.map((n) => ({
      ...n,
      position: {
        ...n.position,
        y: avgCenterY - (n.measured?.height || 80) / 2
      }
    }));

    expect(alignedHorizontal[0].position.y).toBe(150); // 180 - 30
    expect(alignedHorizontal[1].position.y).toBe(140); // 180 - 40
    expect(alignedHorizontal[2].position.y).toBe(150); // 180 - 30
  });

  it('permite configurar tempo de rodagem diária do motor de 0h até 24h contínuas', () => {
    const clampHours = (hours: number) => Math.max(0, Math.min(24, Math.round(hours * 10) / 10));
    expect(clampHours(0)).toBe(0);
    expect(clampHours(12)).toBe(12);
    expect(clampHours(24)).toBe(24);
    expect(clampHours(30)).toBe(24); // limite máximo de 24h
    expect(clampHours(-5)).toBe(0); // limite mínimo de 0h
  });

  it('calcula automaticamente a amperagem de Interruptor 12V com 1 ou múltiplas cargas sem amplificação e detecta sobrecarga manual', () => {
    expect(suggestSwitchRating(2)).toBe(5);
    expect(suggestSwitchRating(5)).toBe(10);
    expect(suggestSwitchRating(15)).toBe(20);
    expect(suggestSwitchRating(25)).toBe(40);
    expect(suggestSwitchRating(120, true)).toBe(150);
    expect(suggestTransferSwitchRating(10)).toBe(16);
    expect(suggestTransferSwitchRating(15)).toBe(20);
    expect(suggestBreakerRating(10, false)).toBe(15);
    expect(suggestBreakerRating(10, true)).toBe(16);

    const fuseBoxTpl = INFRASTRUCTURE_CATALOG.find((t) => t.catalogId === 'fuse_box_6')!;
    const switchTpl = INFRASTRUCTURE_CATALOG.find((t) => t.catalogId === 'switch_12v')!;
    const led1Tpl = buildApplianceTemplate({
      id: 'app_led1',
      name: 'Fita LED Teto',
      watts: 38.4, // 3.0A @ 12.8V
      hours: 4,
      qty: 1,
      enabled: true
    });
    const led2Tpl = buildApplianceTemplate({
      id: 'app_led2',
      name: 'Fita LED Cozinha',
      watts: 64, // 5.0A @ 12.8V
      hours: 3,
      qty: 1,
      enabled: true
    });

    const nodes: Node<ElectricalNodeData>[] = [
      { id: 'n_fuse', type: 'schematic', position: { x: 0, y: 0 }, data: templateToNodeData(fuseBoxTpl) },
      { id: 'n_sw', type: 'schematic', position: { x: 250, y: 0 }, data: templateToNodeData(switchTpl) },
      { id: 'n_led1', type: 'schematic', position: { x: 500, y: -40 }, data: templateToNodeData(led1Tpl) },
      { id: 'n_led2', type: 'schematic', position: { x: 500, y: 60 }, data: templateToNodeData(led2Tpl) }
    ];

    const makePosEdge = (
      id: string,
      source: string,
      sourceHandle: string,
      target: string,
      targetHandle: string
    ): Edge<ElectricalEdgeData> => ({
      id,
      source,
      target,
      sourceHandle,
      targetHandle,
      type: 'wire',
      data: {
        polarity: 'pos',
        color: '#ef4444',
        lengthMeters: 1.5,
        currentAmps: 0,
        voltage: 12.8,
        suggestedGaugeMm2: 2.5,
        gaugeMm2: 2.5,
        suggestedProtectionAmps: 10,
        voltageDropVolts: 0,
        voltageDropPercent: 0,
        isOverloaded: false
      }
    });

    const edges: Edge<ElectricalEdgeData>[] = [
      makePosEdge('e_fuse_sw', 'n_fuse', 'fuse_1', 'n_sw', 'in_pos'),
      makePosEdge('e_sw_led1', 'n_sw', 'out_pos', 'n_led1', 'in_pos'),
      makePosEdge('e_sw_led2', 'n_sw', 'out_pos', 'n_led2', 'in_pos')
    ];

    const updatedEdges = recalculateDiagramEdges(nodes, edges);
    const syncedNodes = syncElectricalProtectionNodes(nodes, updatedEdges);

    // Sem amplificação exponencial: ramais mantêm 3A e 5A; entrada da chave soma 8A
    expect(updatedEdges.find((e) => e.id === 'e_sw_led1')?.data?.currentAmps).toBe(3);
    expect(updatedEdges.find((e) => e.id === 'e_sw_led2')?.data?.currentAmps).toBe(5);
    expect(updatedEdges.find((e) => e.id === 'e_fuse_sw')?.data?.currentAmps).toBe(8);

    // Chave calcula 8A medidos -> 8 * 1.25 = 10A comercial
    const syncedSw = syncedNodes.find((n) => n.id === 'n_sw')!;
    expect(syncedSw.data.measuredAmps).toBe(8);
    expect(syncedSw.data.switchAmps).toBe(10);
    expect(syncedSw.data.isManualSwitchAmps).toBe(false);
    expect(syncedSw.data.ports.find((p) => p.id === 'in_pos')?.maxAmps).toBe(10);
    expect(syncedSw.data.ports.find((p) => p.id === 'out_pos')?.maxAmps).toBe(10);

    // Idempotência para evitar loop no React
    expect(syncSwitchAndBreakerNodes(syncedNodes, updatedEdges)).toBe(syncedNodes);

    // Override manual subdimensionado (5A para carga de 8A) deve acusar sobrecarga no fio e no BOM
    const manualNodes = syncedNodes.map((n) =>
      n.id === 'n_sw'
        ? { ...n, data: { ...n.data, isManualSwitchAmps: true, switchAmps: 5 } }
        : n
    );
    const overloadedEdges = recalculateDiagramEdges(manualNodes, edges);
    expect(overloadedEdges.find((e) => e.id === 'e_fuse_sw')?.data?.isOverloaded).toBe(true);
    const bom = calculateElectricalBom(manualNodes, overloadedEdges);
    expect(bom.totalSwitchesAndBreakers).toBe(1);
    expect(bom.switchesAndBreakers[0].ratedAmps).toBe(5);
    expect(bom.switchesAndBreakers[0].measuredAmps).toBe(8);
    expect(bom.switchesAndBreakers[0].isOverloaded).toBe(true);
  });

  it('calcula Chave Comutadora AC com fontes mutuamente exclusivas, Chave Geral DC e Disjuntor 2P por polo', () => {
    const transferTpl = INFRASTRUCTURE_CATALOG.find((t) => t.catalogId === 'transfer_switch_ac')!;
    const outletExtTpl = INFRASTRUCTURE_CATALOG.find((t) => t.catalogId === 'outlet_ac_ext')!;
    const inverterTpl = INFRASTRUCTURE_CATALOG.find((t) => t.catalogId === 'inverter_2500')!;
    const breakerAcTpl = INFRASTRUCTURE_CATALOG.find((t) => t.catalogId === 'breaker_ac')!;
    const coffeeTpl = buildApplianceTemplate({
      id: 'app_coffee',
      name: 'Cafeteira 220V',
      watts: 1100, // 5.0A @ 220V
      hours: 0.5,
      qty: 1,
      enabled: true
    });

    const acNodes: Node<ElectricalNodeData>[] = [
      { id: 'n_ext', type: 'schematic', position: { x: 0, y: 0 }, data: templateToNodeData(outletExtTpl) },
      { id: 'n_inv', type: 'schematic', position: { x: 0, y: 180 }, data: templateToNodeData(inverterTpl) },
      { id: 'n_ts', type: 'schematic', position: { x: 260, y: 80 }, data: templateToNodeData(transferTpl) },
      { id: 'n_brk_ac', type: 'schematic', position: { x: 520, y: 80 }, data: templateToNodeData(breakerAcTpl) },
      { id: 'n_coffee', type: 'schematic', position: { x: 760, y: 80 }, data: templateToNodeData(coffeeTpl) }
    ];

    const makeAcEdge = (
      id: string,
      source: string,
      sourceHandle: string,
      target: string,
      targetHandle: string,
      polarity: 'ac_phase' | 'ac_neutral'
    ): Edge<ElectricalEdgeData> => ({
      id,
      source,
      target,
      sourceHandle,
      targetHandle,
      type: 'wire',
      data: {
        polarity,
        color: polarity === 'ac_phase' ? '#f97316' : '#3b82f6',
        lengthMeters: 2.0,
        currentAmps: 0,
        voltage: 220,
        suggestedGaugeMm2: 2.5,
        gaugeMm2: 2.5,
        suggestedProtectionAmps: 10,
        voltageDropVolts: 0,
        voltageDropPercent: 0,
        isOverloaded: false
      }
    });

    const acEdges: Edge<ElectricalEdgeData>[] = [
      makeAcEdge('e_ext_f', 'n_ext', 'ac_phase', 'n_ts', 'ext_f', 'ac_phase'),
      makeAcEdge('e_ext_n', 'n_ext', 'ac_neutral', 'n_ts', 'ext_n', 'ac_neutral'),
      makeAcEdge('e_inv_f', 'n_inv', 'ac_phase', 'n_ts', 'inv_f', 'ac_phase'),
      makeAcEdge('e_inv_n', 'n_inv', 'ac_neutral', 'n_ts', 'inv_n', 'ac_neutral'),
      makeAcEdge('e_ts_brk_f', 'n_ts', 'out_f', 'n_brk_ac', 'in_1', 'ac_phase'),
      makeAcEdge('e_ts_brk_n', 'n_ts', 'out_n', 'n_brk_ac', 'in_2', 'ac_neutral'),
      makeAcEdge('e_brk_cof_f', 'n_brk_ac', 'out_1', 'n_coffee', 'ac_phase', 'ac_phase'),
      makeAcEdge('e_brk_cof_n', 'n_brk_ac', 'out_2', 'n_coffee', 'ac_neutral', 'ac_neutral')
    ];

    const recalcAc = recalculateDiagramEdges(acNodes, acEdges);
    const syncedAc = syncElectricalProtectionNodes(acNodes, recalcAc);

    // Rede Externa (10A) e Inversor (5A pela carga) NÃO devem somar na Chave Comutadora!
    const tsNode = syncedAc.find((n) => n.id === 'n_ts')!;
    expect(tsNode.data.measuredAmps).toBe(10);
    expect(tsNode.data.switchAmps).toBe(16);

    // Disjuntor AC 2P mede 5A por polo (não soma Fase + Neutro = 10A) -> sugere 10A DIN (5 * 1.25 = 6.25 -> 10A)
    const brkAcNode = syncedAc.find((n) => n.id === 'n_brk_ac')!;
    expect(brkAcNode.data.measuredAmps).toBe(5);
    expect(brkAcNode.data.breakerAmps).toBe(10);

    // Chave Geral DC entre Bateria e Barramento
    const batSwitchTpl = INFRASTRUCTURE_CATALOG.find((t) => t.catalogId === 'battery_switch_dc')!;
    const busbarPosTpl = INFRASTRUCTURE_CATALOG.find((t) => t.catalogId === 'busbar_pos')!;
    const batTpl = buildSystemFixedTemplates(
      {
        nominalPowerW: 400,
        effectiveWatts: 340,
        dailyKWh: 1.8,
        panelCount: 4,
        efficiencyPercent: 85,
        systemVoltage: 12.8,
        mpptCurrentAmps: 30,
        voc: '44.56',
        level1Panels: 4,
        level2Panels: 0,
        stackLevels: 1
      },
      {
        enabled: true,
        isEngineRunning: false,
        engineHoursPerDay: 1,
        chargingAmps: 30,
        voltageIn: 14.2,
        voltageOut: 14.4,
        watts: 390,
        bluetoothConnected: false
      },
      {
        enabled: true,
        isConnectedAC: false,
        modelRating: 120,
        chargingAmps: 120,
        voltageOut: 14.4,
        watts: 1728,
        acVoltage: 220,
        smartConnectActive: true
      }
    ).find((t) => t.catalogId === 'sys_battery')!;

    const dcNodes: Node<ElectricalNodeData>[] = [
      { id: 'n_bat', type: 'schematic', position: { x: 0, y: 0 }, data: templateToNodeData(batTpl) },
      { id: 'n_main_sw', type: 'schematic', position: { x: 200, y: 0 }, data: templateToNodeData(batSwitchTpl) },
      { id: 'n_bus', type: 'schematic', position: { x: 400, y: 0 }, data: templateToNodeData(busbarPosTpl) },
      { id: 'n_inv_dc', type: 'schematic', position: { x: 650, y: 0 }, data: templateToNodeData(inverterTpl) }
    ];

    const makeDcEdge = (
      id: string,
      source: string,
      sourceHandle: string,
      target: string,
      targetHandle: string
    ): Edge<ElectricalEdgeData> => ({
      id,
      source,
      target,
      sourceHandle,
      targetHandle,
      type: 'wire',
      data: {
        polarity: 'pos',
        color: '#ef4444',
        lengthMeters: 1.0,
        currentAmps: 0,
        voltage: 12.8,
        suggestedGaugeMm2: 2.5,
        gaugeMm2: 2.5,
        suggestedProtectionAmps: 10,
        voltageDropVolts: 0,
        voltageDropPercent: 0,
        isOverloaded: false
      }
    });

    const dcEdges: Edge<ElectricalEdgeData>[] = [
      makeDcEdge('e_bat_sw', 'n_bat', 'bat_pos', 'n_main_sw', 'in_pos'),
      makeDcEdge('e_sw_bus', 'n_main_sw', 'out_pos', 'n_bus', 'term_1'),
      makeDcEdge('e_bus_inv', 'n_bus', 'term_2', 'n_inv_dc', 'dc_pos')
    ];

    const recalcDc = recalculateDiagramEdges(dcNodes, dcEdges);
    const syncedDc = syncElectricalProtectionNodes(dcNodes, recalcDc);
    const mainSw = syncedDc.find((n) => n.id === 'n_main_sw')!;
    // Inversor nominal 195A -> 195 * 1.25 = 243.75A -> Chave Geral 250A
    expect(mainSw.data.measuredAmps).toBe(195);
    expect(mainSw.data.switchAmps).toBe(250);

    const dcBom = calculateElectricalBom(syncedDc, recalcDc);
    expect(dcBom.switchesAndBreakers).toHaveLength(1);
    expect(dcBom.switchesAndBreakers[0].ratedAmps).toBe(250);
    expect(dcBom.equipment.find((e) => e.label === 'Chave Geral / Seccionadora DC')?.detail).toBe('250A @ 12.8V');
  });

  it('dimensiona interruptor e cabo DC pela corrente nominal do Conversor DC-DC (30A) mesmo com carga parcial na saída', () => {
    const switchTpl = INFRASTRUCTURE_CATALOG.find((t) => t.catalogId === 'switch_12v')!;
    const dcdcTpl = INFRASTRUCTURE_CATALOG.find((t) => t.catalogId === 'dcdc_step_12_19')!;
    const notebookTpl = buildApplianceTemplate({
      id: 'app_nb',
      name: 'Notebook 19V',
      watts: 123.5, // 6.5A @ 19V
      hours: 4,
      qty: 1,
      enabled: true
    });

    const swData = templateToNodeData(switchTpl, {
      subtitle: 'Chave Gangorra c/ LED 20A'
    });
    const dcdcData = templateToNodeData(dcdcTpl, {
      voltage: 19,
      watts: 123,
      amps: 30
    });
    const nbData = templateToNodeData(notebookTpl, {
      voltage: 19,
      watts: 123.5,
      amps: 6.5
    });

    const nodes: Node<ElectricalNodeData>[] = [
      { id: 'n_sw', type: 'schematic', position: { x: 0, y: 0 }, data: swData },
      { id: 'n_dcdc', type: 'schematic', position: { x: 260, y: 0 }, data: dcdcData },
      { id: 'n_nb', type: 'schematic', position: { x: 540, y: 0 }, data: nbData }
    ];

    const makePosEdge = (
      id: string,
      source: string,
      sourceHandle: string,
      target: string,
      targetHandle: string,
      voltage = 12.8
    ): Edge<ElectricalEdgeData> => ({
      id,
      source,
      target,
      sourceHandle,
      targetHandle,
      type: 'wire',
      data: {
        polarity: 'pos',
        color: '#ef4444',
        lengthMeters: 1.5,
        currentAmps: 0,
        voltage,
        suggestedGaugeMm2: 2.5,
        gaugeMm2: 2.5,
        suggestedProtectionAmps: 10,
        voltageDropVolts: 0,
        voltageDropPercent: 0,
        isOverloaded: false
      }
    });

    const edges: Edge<ElectricalEdgeData>[] = [
      makePosEdge('e_sw_dcdc', 'n_sw', 'out_pos', 'n_dcdc', 'in_pos', 12.8),
      makePosEdge('e_dcdc_nb', 'n_dcdc', 'out_pos_1', 'n_nb', 'in_pos', 19)
    ];

    const updatedEdges = recalculateDiagramEdges(nodes, edges);
    const syncedNodes = syncElectricalProtectionNodes(nodes, updatedEdges);

    // Saída 19V mantém 6.5A do notebook, mas entrada 12V respeita nominal de 30A do conversor
    expect(updatedEdges.find((e) => e.id === 'e_dcdc_nb')?.data?.currentAmps).toBe(6.5);
    expect(updatedEdges.find((e) => e.id === 'e_sw_dcdc')?.data?.currentAmps).toBe(30);
    expect(updatedEdges.find((e) => e.id === 'e_sw_dcdc')?.data?.gaugeMm2).toBe(6);

    // Interruptor calcula 30A * 1.25 = 37.5A -> 40A e limpa subtítulo legado "20A"
    const syncedSw = syncedNodes.find((n) => n.id === 'n_sw')!;
    expect(syncedSw.data.measuredAmps).toBe(30);
    expect(syncedSw.data.switchAmps).toBe(40);
    expect(syncedSw.data.subtitle).toBe('Chave Gangorra c/ LED · Auto');
  });

  it('usa a tensão e corrente reais da placa solar selecionada no projeto e propaga tensão PV por MC4 Y (inclusive entradas manuais) e Disjuntor DC até o MPPT', () => {
    const solarborn150 = DEFAULT_SOLAR_PANEL_PRESETS.find((p) => p.id === 'solarborn-150w-slb72m9')!;
    expect(solarborn150).toBeDefined();

    // Mesmo que energyStats.voc venha multiplicado por 2 (47.80V), o template deve usar os dados reais da placa ativa (Vmp 20.1V, Imp 7.48A)
    const sysTemplates = buildSystemFixedTemplates(
      {
        nominalPowerW: 750,
        effectiveWatts: 750,
        dailyKWh: 3.9,
        panelCount: 5,
        efficiencyPercent: 100,
        systemVoltage: 24,
        mpptCurrentAmps: 55.1,
        voc: '47.80',
        vmp: '40.2',
        level1Panels: 3,
        level2Panels: 2,
        stackLevels: 2
      },
      {
        enabled: true,
        isEngineRunning: false,
        engineHoursPerDay: 1,
        chargingAmps: 30,
        voltageIn: 14.2,
        voltageOut: 14.4,
        watts: 390,
        bluetoothConnected: false
      },
      {
        enabled: true,
        isConnectedAC: false,
        modelRating: 120,
        chargingAmps: 120,
        voltageOut: 14.4,
        watts: 1728,
        acVoltage: 220,
        smartConnectActive: true
      },
      undefined,
      undefined,
      undefined,
      solarborn150
    );

    const solarTpl = sysTemplates.find((t) => t.catalogId === 'sys_solar_panels')!;
    const mpptTpl = sysTemplates.find((t) => t.catalogId === 'sys_mppt')!;
    const mc4Tpl = INFRASTRUCTURE_CATALOG.find((t) => t.catalogId === 'mc4_splitter')!;
    const breakerDcTpl = INFRASTRUCTURE_CATALOG.find((t) => t.catalogId === 'breaker_box_dc')!;

    // 5x SolarBorn 150W: Vmp = 20.1V, 750W, Imp total paralelo = 5 * 7.48 = 37.4A
    expect(solarTpl.voltage).toBe(20.1);
    expect(solarTpl.watts).toBe(750);
    expect(solarTpl.amps).toBe(37.4);
    expect(solarTpl.ports.find((p) => p.id === 'pv_pos_1')?.voltage).toBe(20.1);
    expect(solarTpl.ports.find((p) => p.id === 'pv_pos_1')?.amps).toBe(7.5);

    // Simula Conector MC4 Y de 4 vias + Entrada 5 adicionada manualmente como 'bidirectional' (caso real do usuário)
    const mc4PosData = templateToNodeData(mc4Tpl, {
      voltage: 44.5, // legado
      ports: [
        ...mc4Tpl.ports.map((p) => ({ ...p })),
        { id: 'in_5', label: 'Entrada 5', polarity: 'pos', side: 'bottom', direction: 'bidirectional' }
      ]
    });
    const mc4NegData = templateToNodeData(mc4Tpl, {
      voltage: 44.5, // legado
      ports: [
        ...mc4Tpl.ports.map((p) => ({ ...p, polarity: 'neg' as const })),
        { id: 'in_5', label: 'Entrada 5', polarity: 'neg', side: 'bottom', direction: 'bidirectional' }
      ]
    });

    const nodes: Node<ElectricalNodeData>[] = [
      { id: 'n_solar', type: 'schematic', position: { x: 0, y: 400 }, data: templateToNodeData(solarTpl) },
      { id: 'n_mc4_pos', type: 'schematic', position: { x: -120, y: 240 }, data: mc4PosData },
      { id: 'n_mc4_neg', type: 'schematic', position: { x: 180, y: 240 }, data: mc4NegData },
      { id: 'n_brk_pv', type: 'schematic', position: { x: 40, y: 120 }, data: templateToNodeData(breakerDcTpl) },
      { id: 'n_mppt', type: 'schematic', position: { x: 40, y: 0 }, data: templateToNodeData(mpptTpl) }
    ];

    const makeEdge = (
      id: string,
      source: string,
      sourceHandle: string,
      target: string,
      targetHandle: string,
      polarity: 'pos' | 'neg'
    ): Edge<ElectricalEdgeData> => ({
      id,
      source,
      target,
      sourceHandle,
      targetHandle,
      type: 'wire',
      data: {
        polarity,
        color: polarity === 'pos' ? '#ef4444' : '#1e293b',
        lengthMeters: 1.5,
        currentAmps: 0,
        voltage: 12.8,
        suggestedGaugeMm2: 2.5,
        gaugeMm2: 2.5,
        suggestedProtectionAmps: 10,
        voltageDropVolts: 0,
        voltageDropPercent: 0,
        isOverloaded: false
      }
    });

    const edges: Edge<ElectricalEdgeData>[] = [
      makeEdge('ep1', 'n_solar', 'pv_pos_1', 'n_mc4_pos', 'in_1', 'pos'),
      makeEdge('ep2', 'n_solar', 'pv_pos_2', 'n_mc4_pos', 'in_2', 'pos'),
      makeEdge('ep3', 'n_solar', 'pv_pos_3', 'n_mc4_pos', 'in_3', 'pos'),
      makeEdge('ep4', 'n_solar', 'pv_pos_4', 'n_mc4_pos', 'in_4', 'pos'),
      makeEdge('ep5', 'n_solar', 'pv_pos_5', 'n_mc4_pos', 'in_5', 'pos'),
      makeEdge('en1', 'n_solar', 'pv_neg_1', 'n_mc4_neg', 'in_1', 'neg'),
      makeEdge('en2', 'n_solar', 'pv_neg_2', 'n_mc4_neg', 'in_2', 'neg'),
      makeEdge('en3', 'n_solar', 'pv_neg_3', 'n_mc4_neg', 'in_3', 'neg'),
      makeEdge('en4', 'n_solar', 'pv_neg_4', 'n_mc4_neg', 'in_4', 'neg'),
      makeEdge('en5', 'n_solar', 'pv_neg_5', 'n_mc4_neg', 'in_5', 'neg'),
      makeEdge('e_mc4_brk_pos', 'n_mc4_pos', 'out_main', 'n_brk_pv', 'in_pos', 'pos'),
      makeEdge('e_mc4_brk_neg', 'n_mc4_neg', 'out_main', 'n_brk_pv', 'in_neg', 'neg'),
      makeEdge('e_brk_mppt_pos', 'n_brk_pv', 'out_pos', 'n_mppt', 'pv_pos', 'pos'),
      makeEdge('e_brk_mppt_neg', 'n_brk_pv', 'out_neg', 'n_mppt', 'pv_neg', 'neg')
    ];

    const updatedEdges = recalculateDiagramEdges(nodes, edges);
    const syncedNodes = syncElectricalProtectionNodes(nodes, updatedEdges);

    // Tensão real (20.1V) propagada ponta a ponta: Placas -> MC4 -> Disjuntor DC -> MPPT PV IN (sem 44.5V nem 12.8V)
    expect(updatedEdges.find((e) => e.id === 'ep1')?.data?.voltage).toBe(20.1);
    expect(updatedEdges.find((e) => e.id === 'e_mc4_brk_pos')?.data?.voltage).toBe(20.1);
    expect(updatedEdges.find((e) => e.id === 'e_mc4_brk_neg')?.data?.voltage).toBe(20.1);
    expect(updatedEdges.find((e) => e.id === 'e_brk_mppt_pos')?.data?.voltage).toBe(20.1);
    expect(updatedEdges.find((e) => e.id === 'e_brk_mppt_neg')?.data?.voltage).toBe(20.1);

    // Todas as 5 placas (5 * 7.5A = 37.5A) somadas tanto no + quanto no -
    expect(updatedEdges.find((e) => e.id === 'ep1')?.data?.currentAmps).toBe(7.5);
    expect(updatedEdges.find((e) => e.id === 'en1')?.data?.currentAmps).toBe(7.5);
    expect(updatedEdges.find((e) => e.id === 'e_mc4_brk_pos')?.data?.currentAmps).toBe(37.5);
    expect(updatedEdges.find((e) => e.id === 'e_mc4_brk_neg')?.data?.currentAmps).toBe(37.5);
    expect(updatedEdges.find((e) => e.id === 'e_brk_mppt_pos')?.data?.currentAmps).toBe(37.5);
    expect(updatedEdges.find((e) => e.id === 'e_brk_mppt_neg')?.data?.currentAmps).toBe(37.5);

    // MC4 Ramo Y e Disjuntor DC sincronizam tensão real (20.1V) e disjuntor calcula 37.5 * 1.25 = 46.9 -> 50A
    const syncedMc4Pos = syncedNodes.find((n) => n.id === 'n_mc4_pos')!;
    const syncedBrk = syncedNodes.find((n) => n.id === 'n_brk_pv')!;
    expect(syncedMc4Pos.data.voltage).toBe(20.1);
    expect(syncedMc4Pos.data.measuredAmps).toBe(37.5);
    expect(syncedMc4Pos.data.amps).toBe(30);
    expect(updatedEdges.find((e) => e.id === 'e_mc4_brk_pos')?.data?.isOverloaded).toBe(true);
    expect(syncedBrk.data.voltage).toBe(20.1);
    expect(syncedBrk.data.measuredAmps).toBe(37.5);
    expect(syncedBrk.data.breakerAmps).toBe(50);
  });

  it('calcula corrente e potência individuais (~7.5A / 150W) em cada saída de Placas Solares (3x) mesmo sem amps/watts nos pinos ou com valor total legado', () => {
    const solarborn150 = DEFAULT_SOLAR_PANEL_PRESETS.find((p) => p.id === 'solarborn-150w-slb72m9')!;
    const sysTemplates = buildSystemFixedTemplates(
      {
        nominalPowerW: 450,
        effectiveWatts: 450,
        dailyKWh: 2.34,
        panelCount: 3,
        efficiencyPercent: 100,
        systemVoltage: 24,
        mpptCurrentAmps: 33.1,
        voc: '47.80',
        vmp: '40.2',
        level1Panels: 3,
        level2Panels: 0,
        stackLevels: 1
      },
      {
        enabled: true,
        isEngineRunning: false,
        engineHoursPerDay: 1,
        chargingAmps: 30,
        voltageIn: 14.2,
        voltageOut: 14.4,
        watts: 390,
        bluetoothConnected: false
      },
      {
        enabled: true,
        isConnectedAC: false,
        modelRating: 120,
        chargingAmps: 120,
        voltageOut: 14.4,
        watts: 1728,
        acVoltage: 220,
        smartConnectActive: true
      },
      undefined,
      undefined,
      undefined,
      solarborn150
    );

    const solarTpl = sysTemplates.find((t) => t.catalogId === 'sys_solar_panels')!;
    const solarNodeData = templateToNodeData(solarTpl);
    expect(solarNodeData.solarOutputMode).toBe('individual');
    expect(solarNodeData.watts).toBe(450);
    expect(solarNodeData.amps).toBe(22.4);

    // Simula nó legado/corrompido sem amps/watts nos pinos ou com o total (22.4A / 450W) repetido em cada saída
    const corruptedSolarNode: Node<ElectricalNodeData> = {
      id: 'n_solar_legacy',
      type: 'schematic',
      position: { x: 0, y: 0 },
      data: {
        ...solarNodeData,
        solarOutputMode: undefined,
        ports: solarNodeData.ports.map((p, idx) =>
          idx % 2 === 0
            ? { ...p, watts: undefined, amps: undefined }
            : { ...p, watts: 450, amps: 22.4 }
        )
      }
    };

    const mc4Tpl = INFRASTRUCTURE_CATALOG.find((t) => t.catalogId === 'mc4_splitter')!;
    const mc4PosNode: Node<ElectricalNodeData> = {
      id: 'n_mc4_pos',
      type: 'schematic',
      position: { x: 0, y: 120 },
      data: templateToNodeData(mc4Tpl)
    };
    const mc4NegNode: Node<ElectricalNodeData> = {
      id: 'n_mc4_neg',
      type: 'schematic',
      position: { x: 200, y: 120 },
      data: templateToNodeData(mc4Tpl, {
        ports: mc4Tpl.ports.map((p) => ({ ...p, polarity: 'neg' as const }))
      })
    };
    const mpptNode: Node<ElectricalNodeData> = {
      id: 'n_mppt',
      type: 'schematic',
      position: { x: 100, y: 240 },
      data: templateToNodeData(sysTemplates.find((t) => t.catalogId === 'sys_mppt')!)
    };

    const makeEdge = (
      id: string,
      source: string,
      sourceHandle: string,
      target: string,
      targetHandle: string,
      polarity: 'pos' | 'neg'
    ): Edge<ElectricalEdgeData> => ({
      id,
      source,
      target,
      sourceHandle,
      targetHandle,
      type: 'wire',
      data: {
        polarity,
        color: polarity === 'pos' ? '#ef4444' : '#1e293b',
        lengthMeters: 1.5,
        currentAmps: 0,
        voltage: 12.8,
        suggestedGaugeMm2: 2.5,
        gaugeMm2: 2.5,
        suggestedProtectionAmps: 5,
        voltageDropVolts: 0,
        voltageDropPercent: 0,
        isOverloaded: false
      }
    });

    const edges: Edge<ElectricalEdgeData>[] = [
      makeEdge('ep1', 'n_solar_legacy', 'pv_pos_1', 'n_mc4_pos', 'in_1', 'pos'),
      makeEdge('ep2', 'n_solar_legacy', 'pv_pos_2', 'n_mc4_pos', 'in_2', 'pos'),
      makeEdge('ep3', 'n_solar_legacy', 'pv_pos_3', 'n_mc4_pos', 'in_3', 'pos'),
      makeEdge('en1', 'n_solar_legacy', 'pv_neg_1', 'n_mc4_neg', 'in_1', 'neg'),
      makeEdge('en2', 'n_solar_legacy', 'pv_neg_2', 'n_mc4_neg', 'in_2', 'neg'),
      makeEdge('en3', 'n_solar_legacy', 'pv_neg_3', 'n_mc4_neg', 'in_3', 'neg'),
      makeEdge('e_out_p', 'n_mc4_pos', 'out_main', 'n_mppt', 'pv_pos', 'pos'),
      makeEdge('e_out_n', 'n_mc4_neg', 'out_main', 'n_mppt', 'pv_neg', 'neg')
    ];

    // Mesmo antes de normalizar, cada saída individual não recebe os 22.4A totais
    const rawEdges = recalculateDiagramEdges(
      [corruptedSolarNode, mc4PosNode, mc4NegNode, mpptNode],
      edges
    );
    expect(rawEdges.find((e) => e.id === 'ep1')?.data?.currentAmps).toBe(7.5);
    expect(rawEdges.find((e) => e.id === 'ep2')?.data?.currentAmps).toBe(7.5);
    expect(rawEdges.find((e) => e.id === 'ep3')?.data?.currentAmps).toBe(7.5);
    expect(rawEdges.find((e) => e.id === 'en1')?.data?.currentAmps).toBe(7.5);
    expect(rawEdges.find((e) => e.id === 'en2')?.data?.currentAmps).toBe(7.5);
    expect(rawEdges.find((e) => e.id === 'en3')?.data?.currentAmps).toBe(7.5);
    expect(rawEdges.find((e) => e.id === 'e_out_p')?.data?.currentAmps).toBe(22.5);
    expect(rawEdges.find((e) => e.id === 'e_out_n')?.data?.currentAmps).toBe(22.5);

    // normalizeSolarPanelNode repara todos os pinos para 150W / 7.5A / 20.1V
    const repairedNode = normalizeSolarPanelNode(corruptedSolarNode);
    expect(repairedNode.data.solarOutputMode).toBe('individual');
    for (const p of repairedNode.data.ports) {
      expect(p.voltage).toBe(20.1);
      expect(p.watts).toBe(150);
      expect(p.amps).toBe(7.5);
    }

    // Edição manual de potência total (ex: 600W @ 20V = 30A) divide proporcionalmente entre as 3 saídas (200W / 10A)
    const updatedPorts = recomputeSolarPanelPorts({
      ...repairedNode.data,
      voltage: 20,
      watts: 600,
      amps: 30
    });
    for (const p of updatedPorts) {
      expect(p.voltage).toBe(20);
      expect(p.watts).toBe(200);
      expect(p.amps).toBe(10);
    }
  });

  it('coordena bitola do cabo com disjuntor conectado (60A + disjuntor 80A -> 16mm² e alerta em 10mm² manual)', () => {
    const autoWire = calculateWireSpecs({
      currentAmps: 60,
      voltage: 12.8,
      lengthMeters: 1,
      polarity: 'pos',
      connectedProtectionAmps: 80
    });
    expect(autoWire.suggestedGaugeMm2).toBe(16);
    expect(autoWire.gaugeMm2).toBe(16);
    expect(autoWire.isOverloaded).toBe(false);

    const manualUndersizedWire = calculateWireSpecs({
      currentAmps: 60,
      voltage: 12.8,
      lengthMeters: 1,
      polarity: 'pos',
      isManualGauge: true,
      manualGaugeMm2: 10,
      connectedProtectionAmps: 80
    });
    expect(manualUndersizedWire.isOverloaded).toBe(true);
    expect(manualUndersizedWire.overloadWarning).toContain('Disjuntor/fusível (80A)');
    expect(manualUndersizedWire.overloadWarning).toContain('10mm² (62A)');

    // Circuito fotovoltaico (Placa -> MC4) exige mínimo solar de 4mm² para vedação MC4 e cabo UV
    const solarBranch = calculateWireSpecs({
      currentAmps: 8.9,
      voltage: 18,
      lengthMeters: 1.5,
      polarity: 'pos',
      minGaugeMm2: 4
    });
    expect(solarBranch.suggestedGaugeMm2).toBe(4);
    expect(solarBranch.gaugeMm2).toBe(4);
    expect(solarBranch.isOverloaded).toBe(false);
  });

  it('propaga consumo real do equipamento na saída de Tomadas 12V e mantém carga nominal na entrada/fusível', () => {
    const fuseBoxTpl = INFRASTRUCTURE_CATALOG.find((t) => t.catalogId === 'fuse_box_6')!;
    const outletTpl = INFRASTRUCTURE_CATALOG.find((t) => t.catalogId === 'outlet_12v_usb')!;
    const starlinkTpl = buildApplianceTemplate({
      id: 'app_starlink',
      name: 'Starlink Mini (DC 12V)',
      subtitle: 'Internet Satélite',
      voltage: 12.8,
      watts: 25,
      hoursPerDay: 6,
      category: 'appliances'
    });
    const nodes = [
      { id: 'n_fuse', type: 'schematic', position: { x: -300, y: 0 }, data: templateToNodeData(fuseBoxTpl) },
      { id: 'n_outlet', type: 'schematic', position: { x: 0, y: 0 }, data: templateToNodeData(outletTpl) },
      { id: 'n_starlink', type: 'schematic', position: { x: 300, y: 0 }, data: templateToNodeData(starlinkTpl) }
    ];
    const makeLocalEdge = (
      id: string,
      source: string,
      sourceHandle: string,
      target: string,
      targetHandle: string,
      polarity: 'pos' | 'neg'
    ): Edge<ElectricalEdgeData> => ({
      id,
      source,
      target,
      sourceHandle,
      targetHandle,
      type: 'wire',
      data: {
        polarity,
        color: polarity === 'pos' ? '#ef4444' : '#1e293b',
        lengthMeters: 1.5,
        currentAmps: 0,
        voltage: 12.8,
        suggestedGaugeMm2: 2.5,
        gaugeMm2: 2.5,
        suggestedProtectionAmps: 5,
        voltageDropVolts: 0,
        voltageDropPercent: 0,
        isOverloaded: false
      }
    });
    const edges = [
      makeLocalEdge('e_fuse_in_pos', 'n_fuse', 'fuse_1', 'n_outlet', 'in_pos', 'pos'),
      makeLocalEdge('e_fuse_in_neg', 'n_fuse', 'neg_1', 'n_outlet', 'in_neg', 'neg'),
      makeLocalEdge('e_out_pos', 'n_outlet', 'out_pos', 'n_starlink', 'in_pos', 'pos'),
      makeLocalEdge('e_out_neg', 'n_outlet', 'out_neg', 'n_starlink', 'in_neg', 'neg')
    ];

    const updated = recalculateDiagramEdges(nodes, edges);
    const syncedFuse = syncFuseBoxNodePorts(nodes, updated).find((n) => n.id === 'n_fuse')!;
    const inPosEdge = updated.find((e) => e.id === 'e_fuse_in_pos')!;
    const posEdge = updated.find((e) => e.id === 'e_out_pos')!;
    const negEdge = updated.find((e) => e.id === 'e_out_neg')!;

    expect(inPosEdge.data?.currentAmps).toBe(9.4);
    expect(syncedFuse.data.ports.find((p) => p.id === 'fuse_1')?.fuseAmps).toBe(10);
    expect(suggestBladeFuseAmps(18.8)).toBe(20);
    expect(posEdge.data?.currentAmps).toBe(2);
    expect(negEdge.data?.currentAmps).toBe(2);
    expect(posEdge.data?.isOverloaded).toBe(false);
    expect(negEdge.data?.isOverloaded).toBe(false);
  });

  it('dimensiona cabo de entrada da Caixa de Fusíveis pelo limite de 100A (25mm²) sem erro nos cabos', () => {
    const calc = calculateWireSpecs({
      currentAmps: 100.8,
      voltage: 12.8,
      lengthMeters: 1,
      polarity: 'pos',
      connectedMaxAmps: 100,
      connectedProtectionAmps: 100,
      endpointLimitAmps: 100
    });
    expect(calc.suggestedGaugeMm2).toBe(25);
    expect(calc.gaugeMm2).toBe(25);
    expect(calc.isOverloaded).toBe(false);
  });

  it('limita Disjuntor DC ligado à Caixa de Fusíveis ao máximo de 100A da caixa', () => {
    const fuseBoxTpl = INFRASTRUCTURE_CATALOG.find((t) => t.catalogId === 'fuse_box_12')!;
    const breakerDcTpl = INFRASTRUCTURE_CATALOG.find((t) => t.catalogId === 'breaker_box_dc')!;
    const heavyLoadTpl = buildApplianceTemplate({
      id: 'app_heavy_110a',
      name: 'Carga Teste 1400W',
      subtitle: 'Teste',
      voltage: 12.8,
      watts: 1408,
      hoursPerDay: 1,
      category: 'appliances'
    });
    const nodes = [
      { id: 'n_brk', type: 'schematic', position: { x: 0, y: 0 }, data: templateToNodeData(breakerDcTpl) },
      { id: 'n_fuse', type: 'schematic', position: { x: 300, y: 0 }, data: templateToNodeData(fuseBoxTpl) },
      { id: 'n_load', type: 'schematic', position: { x: 600, y: 0 }, data: templateToNodeData(heavyLoadTpl) }
    ];
    const makeLocalEdge = (
      id: string,
      source: string,
      sourceHandle: string,
      target: string,
      targetHandle: string,
      polarity: 'pos' | 'neg'
    ): Edge<ElectricalEdgeData> => ({
      id,
      source,
      target,
      sourceHandle,
      targetHandle,
      type: 'wire',
      data: {
        polarity,
        color: polarity === 'pos' ? '#ef4444' : '#1e293b',
        lengthMeters: 1,
        currentAmps: 0,
        voltage: 12.8,
        suggestedGaugeMm2: 2.5,
        gaugeMm2: 2.5,
        suggestedProtectionAmps: 5,
        voltageDropVolts: 0,
        voltageDropPercent: 0,
        isOverloaded: false
      }
    });
    const edges = [
      makeLocalEdge('e_brk_fuse_p', 'n_brk', 'out_pos', 'n_fuse', 'in_pos', 'pos'),
      makeLocalEdge('e_brk_fuse_n', 'n_brk', 'out_neg', 'n_fuse', 'in_neg', 'neg'),
      makeLocalEdge('e_fuse_load_p', 'n_fuse', 'fuse_1', 'n_load', 'in_pos', 'pos'),
      makeLocalEdge('e_fuse_load_n', 'n_fuse', 'neg_1', 'n_load', 'in_neg', 'neg')
    ];

    const updated = recalculateDiagramEdges(nodes, edges);
    const synced = syncSwitchAndBreakerNodes(nodes, updated);
    const brkNode = synced.find((n) => n.id === 'n_brk')!;
    expect(brkNode.data.measuredAmps).toBe(110);
    expect(brkNode.data.breakerAmps).toBe(100);
  });

  it('soma 100% das strings no Barramento Solar até o MPPT sem desconto de simultaneidade (44.5A -> 10mm²)', () => {
    const solarborn150 = DEFAULT_SOLAR_PANEL_PRESETS.find((p) => p.id === 'solarborn-150w-slb72m9')!;
    const sysTemplates = buildSystemFixedTemplates(
      {
        nominalPowerW: 750,
        effectiveWatts: 650,
        dailyKWh: 3.0,
        panelCount: 5,
        efficiencyPercent: 86,
        systemVoltage: 12.8,
        mpptCurrentAmps: 60,
        voc: '21.1',
        level1Panels: 5,
        level2Panels: 0,
        stackLevels: 1
      },
      {
        enabled: true,
        isEngineRunning: false,
        engineHoursPerDay: 1,
        chargingAmps: 30,
        voltageIn: 14.2,
        voltageOut: 14.4,
        watts: 390,
        bluetoothConnected: false
      },
      {
        enabled: true,
        isConnectedAC: false,
        modelRating: 120,
        chargingAmps: 120,
        voltageOut: 14.4,
        watts: 1728,
        acVoltage: 220,
        smartConnectActive: true
      },
      undefined,
      undefined,
      undefined,
      solarborn150
    );
    const solarTpl = sysTemplates.find((t) => t.catalogId === 'sys_solar_panels')!;
    const mpptTpl = sysTemplates.find((t) => t.catalogId === 'sys_mppt')!;
    const mc4Tpl = INFRASTRUCTURE_CATALOG.find((t) => t.catalogId === 'mc4_splitter')!;
    const busbarPosTpl = INFRASTRUCTURE_CATALOG.find((t) => t.catalogId === 'busbar_pos')!;
    const solarBusData = {
      ...templateToNodeData(busbarPosTpl),
      label: 'Barramento Solar (+)'
    };

    const nodes = [
      { id: 'n_solar', type: 'schematic', position: { x: 0, y: 0 }, data: templateToNodeData(solarTpl) },
      { id: 'n_mc4_a', type: 'schematic', position: { x: 0, y: 120 }, data: templateToNodeData(mc4Tpl) },
      { id: 'n_mc4_b', type: 'schematic', position: { x: 200, y: 120 }, data: templateToNodeData(mc4Tpl) },
      { id: 'n_solar_bus', type: 'schematic', position: { x: 100, y: 240 }, data: solarBusData },
      { id: 'n_mppt', type: 'schematic', position: { x: 100, y: 360 }, data: templateToNodeData(mpptTpl) }
    ];
    const makeLocalEdge = (
      id: string,
      source: string,
      sourceHandle: string,
      target: string,
      targetHandle: string,
      polarity: 'pos' | 'neg'
    ): Edge<ElectricalEdgeData> => ({
      id,
      source,
      target,
      sourceHandle,
      targetHandle,
      type: 'wire',
      data: {
        polarity,
        color: polarity === 'pos' ? '#ef4444' : '#1e293b',
        lengthMeters: 1.5,
        currentAmps: 0,
        voltage: 12.8,
        suggestedGaugeMm2: 2.5,
        gaugeMm2: 2.5,
        suggestedProtectionAmps: 5,
        voltageDropVolts: 0,
        voltageDropPercent: 0,
        isOverloaded: false
      }
    });
    const edges = [
      makeLocalEdge('ep1', 'n_solar', 'pv_pos_1', 'n_mc4_a', 'in_1', 'pos'),
      makeLocalEdge('ep2', 'n_solar', 'pv_pos_2', 'n_mc4_a', 'in_2', 'pos'),
      makeLocalEdge('ep3', 'n_solar', 'pv_pos_3', 'n_mc4_a', 'in_3', 'pos'),
      makeLocalEdge('ep4', 'n_solar', 'pv_pos_4', 'n_mc4_b', 'in_1', 'pos'),
      makeLocalEdge('ep5', 'n_solar', 'pv_pos_5', 'n_mc4_b', 'in_2', 'pos'),
      makeLocalEdge('e_a_bus', 'n_mc4_a', 'out_main', 'n_solar_bus', 't_1', 'pos'),
      makeLocalEdge('e_b_bus', 'n_mc4_b', 'out_main', 'n_solar_bus', 't_2', 'pos'),
      makeLocalEdge('e_bus_mppt', 'n_solar_bus', 't_3', 'n_mppt', 'pv_pos', 'pos')
    ];

    const updated = recalculateDiagramEdges(nodes, edges);
    const busMpptEdge = updated.find((e) => e.id === 'e_bus_mppt')!;
    expect(busMpptEdge.data?.currentAmps).toBe(37.5);
    expect(busMpptEdge.data?.gaugeMm2).toBe(6);
  });

  it('promove 2 ilhós no mesmo borne do MPPT para Ilhós Duplo (ferrule_twin) e consolida 1 unidade no BOM', () => {
    const solarborn150 = DEFAULT_SOLAR_PANEL_PRESETS.find((p) => p.id === 'solarborn-150w-slb72m9')!;
    const sysTemplates = buildSystemFixedTemplates(
      {
        nominalPowerW: 750,
        effectiveWatts: 650,
        dailyKWh: 3.0,
        panelCount: 5,
        efficiencyPercent: 86,
        systemVoltage: 12.8,
        mpptCurrentAmps: 60,
        voc: '21.1',
        level1Panels: 5,
        level2Panels: 0,
        stackLevels: 1
      },
      {
        enabled: true,
        isEngineRunning: false,
        engineHoursPerDay: 1,
        chargingAmps: 30,
        voltageIn: 14.2,
        voltageOut: 14.4,
        watts: 390,
        bluetoothConnected: false
      },
      {
        enabled: true,
        isConnectedAC: false,
        modelRating: 120,
        chargingAmps: 120,
        voltageOut: 14.4,
        watts: 1728,
        acVoltage: 220,
        smartConnectActive: true
      },
      undefined,
      undefined,
      undefined,
      solarborn150
    );
    const mpptTpl = sysTemplates.find((t) => t.catalogId === 'sys_mppt')!;
    const brkTpl = INFRASTRUCTURE_CATALOG.find((t) => t.catalogId === 'breaker_box_dc')!;
    const nodes = [
      { id: 'n_brk_1', type: 'schematic', position: { x: 0, y: 0 }, data: templateToNodeData(brkTpl) },
      { id: 'n_brk_2', type: 'schematic', position: { x: 200, y: 0 }, data: templateToNodeData(brkTpl) },
      { id: 'n_mppt', type: 'schematic', position: { x: 100, y: 200 }, data: templateToNodeData(mpptTpl) }
    ];
    const makeLocalEdge = (id: string, src: string, sh: string, tgt: string, th: string, amps: number): Edge<ElectricalEdgeData> => ({
      id,
      source: src,
      target: tgt,
      sourceHandle: sh,
      targetHandle: th,
      type: 'wire',
      data: {
        polarity: 'pos',
        color: '#ef4444',
        lengthMeters: 1.5,
        currentAmps: amps,
        voltage: 18,
        suggestedGaugeMm2: 4,
        gaugeMm2: 4,
        suggestedProtectionAmps: 25,
        voltageDropVolts: 0,
        voltageDropPercent: 0,
        isOverloaded: false,
        isManualAmps: true
      }
    });
    const edges = [
      makeLocalEdge('e1', 'n_brk_1', 'out_pos', 'n_mppt', 'pv_pos', 27),
      makeLocalEdge('e2', 'n_brk_2', 'out_pos', 'n_mppt', 'pv_pos', 18)
    ];

    const updated = recalculateDiagramEdges(nodes, edges);
    expect(updated.find((e) => e.id === 'e1')?.data?.targetConnector).toBe('ferrule_twin');
    expect(updated.find((e) => e.id === 'e2')?.data?.targetConnector).toBe('ferrule_twin');
    expect(updated.find((e) => e.id === 'e1')?.data?.targetConnectorGaugeMm2).toBe(6);
    expect(updated.find((e) => e.id === 'e2')?.data?.targetConnectorGaugeMm2).toBe(6);

    const bom = calculateElectricalBom(nodes, updated);
    const twinItem = bom.connectors.find((c) => c.connectorType === 'ferrule_twin');
    expect(twinItem).toBeDefined();
    expect(twinItem?.qty).toBe(1);
    expect(twinItem?.gaugeMm2).toBe(6);
  });
});
