import type { Edge, Node } from '@xyflow/react';
import {
  ElectricalEdgeData,
  ElectricalNodeData,
  ElectricalPort,
  POLARITY_META,
  suggestBladeFuseAmps
} from '../../types/electricalPlanar';
import {
  calculateWireSpecs,
  getWireMaxAmps,
  normalizeBreakerRating,
  suggestBreakerRating,
  suggestSwitchRating,
  suggestTransferSwitchRating
} from './wireSizing';
import {
  computeSwitchOrBreakerCurrent,
  detectEdgeVoltageMismatch,
  getEdgePolarity,
  getEdgeVoltage,
  getNodeNominalCurrent,
  getPolarityGroup,
  getPortOnNode,
  isAcPolarity,
  isBatteryDisconnectNode,
  isBreakerNode,
  isInlineFuseNode,
  isConverterNode,
  suggestInlineFuseRating,
  isPassThroughNode,
  getConnectedFuseBoxLimitAmps,
  getConnectedOutletLimitAmps,
  isSwitchNode,
  isTransferSwitchNode,
  suggestConnectorForPort
} from './graphHelpers';

/**
 * Propaga as correntes dos equipamentos e cargas através de disjuntores, barramentos e caixas de fusíveis,
 * recalculando bitolas, quedas de tensão e alertas em todas as arestas do diagrama.
 */
export function recalculateDiagramEdges(
  nodes: Node<ElectricalNodeData>[],
  edges: Edge<ElectricalEdgeData>[]
): Edge<ElectricalEdgeData>[] {
  const nodeMap = new Map<string, Node<ElectricalNodeData>>();
  nodes.forEach((n) => nodeMap.set(n.id, n));

  // Mapa auxiliar de distância em saltos até a bateria (para orientar fluxo em barramentos)
  const batteryIds = nodes
    .filter((n) => n.data.systemKey === 'battery')
    .map((n) => n.id);

  const distToBattery = new Map<string, number>();
  const queue: string[] = [];
  batteryIds.forEach((id) => {
    distToBattery.set(id, 0);
    queue.push(id);
  });

  while (queue.length > 0) {
    const curr = queue.shift()!;
    const d = distToBattery.get(curr)!;
    for (const e of edges) {
      const neighbor = e.source === curr ? e.target : e.target === curr ? e.source : null;
      if (neighbor && !distToBattery.has(neighbor)) {
        distToBattery.set(neighbor, d + 1);
        queue.push(neighbor);
      }
    }
  }

  // Passo 0: Propagação de tensão AC (127V / 220V) através de disjuntores, barramentos, chaves e conectores
  const acEdgeVoltageMap = new Map<string, number>();
  for (const edge of edges) {
    const sNode = nodeMap.get(edge.source);
    const tNode = nodeMap.get(edge.target);
    const sPort = getPortOnNode(sNode, edge.sourceHandle);
    const tPort = getPortOnNode(tNode, edge.targetHandle);
    const polarity = getEdgePolarity(edge, sNode, tNode);
    if (!isAcPolarity(polarity)) continue;

    if (edge.data?.isManualVoltage && edge.data.voltage > 0) {
      acEdgeVoltageMap.set(edge.id, edge.data.voltage);
    } else if (sPort?.voltage && sPort.voltage > 0) {
      acEdgeVoltageMap.set(edge.id, sPort.voltage);
    } else if (tPort?.voltage && tPort.voltage > 0) {
      acEdgeVoltageMap.set(edge.id, tPort.voltage);
    } else if (sNode && !isPassThroughNode(sNode) && sNode.data.voltage >= 100) {
      acEdgeVoltageMap.set(edge.id, sNode.data.voltage);
    } else if (tNode && !isPassThroughNode(tNode) && tNode.data.voltage >= 100) {
      acEdgeVoltageMap.set(edge.id, tNode.data.voltage);
    }
  }

  for (let pass = 0; pass < 4; pass++) {
    for (const node of nodes) {
      if (!isPassThroughNode(node)) continue;
      const acEdges = edges.filter((e) => {
        if (e.source !== node.id && e.target !== node.id) return false;
        const pol = getEdgePolarity(e, nodeMap.get(e.source), nodeMap.get(e.target));
        return isAcPolarity(pol);
      });
      const knownEdge = acEdges.find((e) => acEdgeVoltageMap.has(e.id));
      if (!knownEdge) continue;
      const knownV = acEdgeVoltageMap.get(knownEdge.id)!;
      acEdges.forEach((e) => {
        if (!acEdgeVoltageMap.has(e.id)) {
          acEdgeVoltageMap.set(e.id, knownV);
        }
      });
    }
  }

  // Fallback para Usina com tensão AC explicitamente escolhida (127V/220V) quando não há Tomada Externa determinando a rede
  for (const edge of edges) {
    if (acEdgeVoltageMap.has(edge.id)) continue;
    const sNode = nodeMap.get(edge.source);
    const tNode = nodeMap.get(edge.target);
    const polarity = getEdgePolarity(edge, sNode, tNode);
    if (!isAcPolarity(polarity)) continue;
    const usinaV =
      (sNode?.data.systemKey === 'usina' || sNode?.data.catalogId === 'sys_usina'
        ? sNode.data.acInputVoltage
        : undefined) ??
      (tNode?.data.systemKey === 'usina' || tNode?.data.catalogId === 'sys_usina'
        ? tNode.data.acInputVoltage
        : undefined);
    if (usinaV) {
      acEdgeVoltageMap.set(edge.id, usinaV);
    }
  }

  // Passo 0B: Propagação de tensão DC / PV (ex.: Placas Solares -> Conector MC4 -> Disjuntor DC -> MPPT PV IN, ou 19V/24V)
  const dcEdgeVoltageMap = new Map<string, number>();
  const getSeedDcVoltageForEndpoint = (
    node: Node<ElectricalNodeData> | undefined,
    port: ElectricalPort | undefined
  ): number | undefined => {
    if (!node) return undefined;
    if (port?.voltage && port.voltage > 0) return port.voltage;
    if (node.data.systemKey === 'solar_panels' || node.data.catalogId === 'sys_solar_panels') {
      return node.data.voltage > 0 ? node.data.voltage : undefined;
    }
    if (node.data.catalogId === 'dcdc_step_12_19') {
      if (port?.id.startsWith('out_')) return node.data.voltage || 19;
      if (port?.id.startsWith('in_')) return 12.8;
    }
    if (
      (node.data.catalogId === 'inverter_2500' ||
        node.data.catalogId === 'sys_inverter' ||
        node.data.systemKey === 'inverter') &&
      port?.id.startsWith('dc_')
    ) {
      return node.data.voltage || 12.8;
    }
    if (node.data.systemKey === 'mppt') {
      // Lado PV do MPPT recebe a tensão das placas solares; lado BAT é 12.8V
      return port?.id.startsWith('pv_') ? undefined : 12.8;
    }
    if (!isPassThroughNode(node) && node.data.voltage > 0) {
      return node.data.voltage;
    }
    return undefined;
  };

  for (const edge of edges) {
    const sNode = nodeMap.get(edge.source);
    const tNode = nodeMap.get(edge.target);
    const sPort = getPortOnNode(sNode, edge.sourceHandle);
    const tPort = getPortOnNode(tNode, edge.targetHandle);
    const polarity = getEdgePolarity(edge, sNode, tNode);
    if (isAcPolarity(polarity) || polarity === 'signal') continue;

    if (edge.data?.isManualVoltage && edge.data.voltage > 0) {
      dcEdgeVoltageMap.set(edge.id, edge.data.voltage);
      continue;
    }
    const sV = getSeedDcVoltageForEndpoint(sNode, sPort);
    const tV = getSeedDcVoltageForEndpoint(tNode, tPort);
    const seededV = sV ?? tV;
    if (seededV && seededV > 0) {
      dcEdgeVoltageMap.set(edge.id, seededV);
    }
  }

  for (let pass = 0; pass < 5; pass++) {
    for (const node of nodes) {
      if (!isPassThroughNode(node)) continue;
      const dcEdges = edges.filter((e) => {
        if (e.source !== node.id && e.target !== node.id) return false;
        const pol = getEdgePolarity(e, nodeMap.get(e.source), nodeMap.get(e.target));
        return !isAcPolarity(pol) && pol !== 'signal';
      });
      const knownEdge = dcEdges.find((e) => dcEdgeVoltageMap.has(e.id));
      if (!knownEdge) continue;
      const knownV = dcEdgeVoltageMap.get(knownEdge.id)!;
      dcEdges.forEach((e) => {
        if (!dcEdgeVoltageMap.has(e.id)) {
          dcEdgeVoltageMap.set(e.id, knownV);
        }
      });
    }
  }

  // Armazena corrente calculada por edge id
  const edgeCurrentMap = new Map<string, number>();

  const resolveTerminalPortAmps = (
    node: Node<ElectricalNodeData>,
    port: ElectricalPort | undefined,
    edge: Edge<ElectricalEdgeData>,
    polarity: ReturnType<typeof getEdgePolarity>
  ): number => {
    const d = node.data;
    // Caso especial: Usina tem lado AC (bivolt 127V/220V) e lado DC (12V)
    if (d.systemKey === 'usina' && (polarity === 'ac_phase' || polarity === 'ac_neutral')) {
      const dcWatts = d.watts || d.amps * 14.4;
      const acV = acEdgeVoltageMap.get(edge.id) || d.acInputVoltage || 220;
      return +(dcWatts / acV).toFixed(1);
    }
    if (d.systemKey === 'mppt' && port?.id.startsWith('pv_')) {
      // Lado solar do MPPT espera a corrente das placas; se não houver placas, 0
      return 0;
    }

    const isSolarPanels = d.systemKey === 'solar_panels' || d.catalogId === 'sys_solar_panels';
    if (isSolarPanels) {
      if (d.isEnabled === false) return 0;
      const targetPolarity = port?.polarity || (polarity === 'neg' ? 'neg' : 'pos');
      const samePolarityCount = d.ports.filter((p) => p.polarity === targetPolarity).length;
      const isIndividual = d.solarOutputMode === 'individual' || samePolarityCount > 1;
      const splitCount = isIndividual
        ? Math.max(samePolarityCount, d.solarPanelQty || 1)
        : 1;

      if (splitCount > 1) {
        const isParallel = d.solarPanelWiring !== 'series';
        const looksLikeTotalAmps =
          isParallel && d.amps > 0 && port?.amps !== undefined && port.amps >= d.amps * 0.95;
        if (port?.amps && port.amps > 0 && !looksLikeTotalAmps) {
          return port.amps;
        }
        const looksLikeTotalWatts =
          d.watts > 0 && port?.watts !== undefined && port.watts >= d.watts * 0.95;
        const unitV = port?.voltage && port.voltage > 0
          ? port.voltage
          : d.solarPanelWiring === 'series' && d.voltage > 0
            ? d.voltage / splitCount
            : d.voltage > 0
              ? d.voltage
              : 18;
        if (port?.watts && port.watts > 0 && !looksLikeTotalWatts && unitV > 0) {
          return +(port.watts / unitV).toFixed(1);
        }
        if (d.watts > 0 && unitV > 0) {
          return +(d.watts / splitCount / unitV).toFixed(1);
        }
        const nominal = getNodeNominalCurrent(node);
        return isParallel ? +(nominal / splitCount).toFixed(1) : nominal;
      }
    }

    if (port?.amps && port.amps > 0) {
      return port.amps;
    }
    if (port?.watts && port.watts > 0 && (port.voltage || d.voltage) > 0) {
      return +(port.watts / (port.voltage || d.voltage)).toFixed(1);
    }
    if (port?.voltage && port.voltage > 0 && d.watts > 0 && d.isEnabled !== false) {
      return +(d.watts / port.voltage).toFixed(1);
    }
    return getNodeNominalCurrent(node);
  };

  const isSenseOrControlPort = (port: ElectricalPort | undefined): boolean => {
    if (!port) return false;
    return (
      port.polarity === 'signal' ||
      port.id === 'ss_pos' ||
      port.id === 'ss_neg' ||
      port.id === 'led_neg' ||
      /^ss[+-]?$/i.test((port.label || '').trim())
    );
  };

  // Passo 1: Inicializar arestas ligadas diretamente a fontes/cargas terminais ou manuais
  for (const edge of edges) {
    if (edge.data?.isManualAmps) {
      edgeCurrentMap.set(edge.id, edge.data.currentAmps || 0);
      continue;
    }

    const sNode = nodeMap.get(edge.source);
    const tNode = nodeMap.get(edge.target);
    const sPort = getPortOnNode(sNode, edge.sourceHandle);
    const tPort = getPortOnNode(tNode, edge.targetHandle);
    const polarity = getEdgePolarity(edge, sNode, tNode);

    if (polarity === 'signal' || isSenseOrControlPort(sPort) || isSenseOrControlPort(tPort)) {
      edgeCurrentMap.set(edge.id, 0.2);
      continue;
    }

    let initialAmps = 0;

    // Caso 1: Bateria é um hub central (não impõe 200A do BMS nos ramais)
    const sIsTerminal = sNode && !isPassThroughNode(sNode) && !isConverterNode(sNode) && sNode.data.systemKey !== 'battery';
    const tIsTerminal = tNode && !isPassThroughNode(tNode) && !isConverterNode(tNode) && tNode.data.systemKey !== 'battery';

    if (sIsTerminal && sNode) {
      initialAmps = resolveTerminalPortAmps(sNode, sPort, edge, polarity);
    }

    if (tIsTerminal && tNode) {
      const tAmps = resolveTerminalPortAmps(tNode, tPort, edge, polarity);
      initialAmps = Math.max(initialAmps, tAmps);
    }

    edgeCurrentMap.set(edge.id, initialAmps);
  }

  // Passo 2: Propagação iterativa através de conversores, caixas de fusíveis, disjuntores, interruptores e barramentos
  for (let pass = 0; pass < 6; pass++) {
    for (const node of nodes) {
      const connectedEdges = edges.filter((e) => e.source === node.id || e.target === node.id);
      if (connectedEdges.length === 0) continue;

      // A) Conversores (Inversor e DC-DC 12->19V): somar saída e refletir na entrada DC
      if (isConverterNode(node)) {
        const isInverter =
          node.data.catalogId === 'inverter_2500' ||
          node.data.catalogId === 'sys_inverter' ||
          node.data.systemKey === 'inverter';
        const outputEdges = connectedEdges.filter((e) => {
          const portId = e.source === node.id ? e.sourceHandle : e.targetHandle;
          return isInverter
            ? portId === 'ac_phase'
            : portId?.startsWith('out_pos');
        });
        const inputEdges = connectedEdges.filter((e) => {
          const portId = e.source === node.id ? e.sourceHandle : e.targetHandle;
          return isInverter
            ? portId === 'dc_pos' || portId === 'dc_neg'
            : portId?.startsWith('in_');
        });

        let outWatts = 0;
        const outVoltage = isInverter ? 220 : (node.data.voltage || 19);
        outputEdges.forEach((e) => {
          outWatts += (edgeCurrentMap.get(e.id) || 0) * outVoltage;
        });

        // Garante que a entrada DC (cabos, chaves e proteções) seja dimensionada
        // pelo maior valor entre a demanda real das cargas na saída e a corrente nominal do conversor
        const loadDcAmps = outWatts > 0 ? +(outWatts / (12.8 * 0.9)).toFixed(1) : 0;
        const nominalDcAmps = getNodeNominalCurrent(node);
        const targetDcAmps = Math.max(loadDcAmps, nominalDcAmps);

        inputEdges.forEach((e) => {
          if (!e.data?.isManualAmps) {
            edgeCurrentMap.set(e.id, targetDcAmps);
          }
        });
        continue;
      }

      if (!isPassThroughNode(node)) continue;

      // B) Caixa de Fusíveis: entrada + geral = soma das saídas F1..FN; entrada - = soma das saídas -N1..NN
      if (node.data.kind === 'fuse_box') {
        const posOutEdges = connectedEdges.filter((e) => {
          const portId = e.source === node.id ? e.sourceHandle : e.targetHandle;
          return portId?.startsWith('fuse_');
        });
        const negOutEdges = connectedEdges.filter((e) => {
          const portId = e.source === node.id ? e.sourceHandle : e.targetHandle;
          return portId?.startsWith('neg_');
        });
        const inPosEdges = connectedEdges.filter((e) => {
          const portId = e.source === node.id ? e.sourceHandle : e.targetHandle;
          return portId === 'in_pos';
        });
        const inNegEdges = connectedEdges.filter((e) => {
          const portId = e.source === node.id ? e.sourceHandle : e.targetHandle;
          return portId === 'in_neg';
        });

        const totalPosOut = posOutEdges.reduce((s, e) => s + (edgeCurrentMap.get(e.id) || 0), 0);
        const totalNegOut = negOutEdges.reduce((s, e) => s + (edgeCurrentMap.get(e.id) || 0), 0);

        inPosEdges.forEach((inPosEdge) => {
          if (!inPosEdge.data?.isManualAmps) {
            edgeCurrentMap.set(inPosEdge.id, +totalPosOut.toFixed(1));
          }
        });
        inNegEdges.forEach((inNegEdge) => {
          if (!inNegEdge.data?.isManualAmps) {
            edgeCurrentMap.set(inNegEdge.id, +(totalNegOut > 0 ? totalNegOut : totalPosOut).toFixed(1));
          }
        });
        continue;
      }

      // C) Disjuntores, Interruptores, Chave Geral, Shunt, Chave Comutadora, Conectores (agrupado por polaridade)
      if (
        isBreakerNode(node.data) ||
        isInlineFuseNode(node.data) ||
        isSwitchNode(node.data) ||
        isTransferSwitchNode(node.data) ||
        node.data.kind === 'connector' ||
        node.data.catalogId === 'shunt_monitor' ||
        node.data.catalogId === 'outlet_12v_usb' ||
        node.data.catalogId === 'outlet_usb'
      ) {
        const isTransfer = isTransferSwitchNode(node.data);
        const isSwitch = isSwitchNode(node.data);
        const isOutlet =
          node.data.catalogId === 'outlet_12v_usb' || node.data.catalogId === 'outlet_usb';
        const groups = new Map<string, Edge<ElectricalEdgeData>[]>();
        connectedEdges.forEach((e) => {
          const handleId = e.source === node.id ? e.sourceHandle : e.targetHandle;
          const port = getPortOnNode(node, handleId);
          if (isSwitch && port?.id === 'led_neg') return;
          const pol = getEdgePolarity(e, nodeMap.get(e.source), nodeMap.get(e.target));
          const grp = getPolarityGroup(pol);
          if (!groups.has(grp)) groups.set(grp, []);
          groups.get(grp)!.push(e);
        });

        groups.forEach((grpEdges) => {
          // Tomada 12V/USB sem carga conectada na saída usa sua própria potência nominal na entrada
          if (isOutlet) {
            const inEdges = grpEdges.filter((e) => {
              const p = getPortOnNode(node, e.source === node.id ? e.sourceHandle : e.targetHandle);
              return p?.direction === 'in';
            });
            const outEdges = grpEdges.filter((e) => {
              const p = getPortOnNode(node, e.source === node.id ? e.sourceHandle : e.targetHandle);
              return p?.direction === 'out';
            });
            const sumOut = outEdges.reduce((s, e) => s + (edgeCurrentMap.get(e.id) || 0), 0);
            const fallbackAmps =
              node.data.voltage > 0 && node.data.watts > 0
                ? +(node.data.watts / node.data.voltage).toFixed(1)
                : node.data.amps || 0;
            const targetInAmps = +Math.max(fallbackAmps, sumOut).toFixed(1);
            if (targetInAmps > 0) {
              inEdges.forEach((e) => {
                if (!e.data?.isManualAmps && (edgeCurrentMap.get(e.id) || 0) < targetInAmps) {
                  edgeCurrentMap.set(e.id, targetInAmps);
                }
              });
            }
            return;
          }
          if (grpEdges.length < 2) return;
          // Identifica lados in vs out pela porta
          const inEdges = grpEdges.filter((e) => {
            const p = getPortOnNode(node, e.source === node.id ? e.sourceHandle : e.targetHandle);
            return p?.direction === 'in' || p?.id.startsWith('bat_');
          });
          const outEdges = grpEdges.filter((e) => {
            const p = getPortOnNode(node, e.source === node.id ? e.sourceHandle : e.targetHandle);
            return p?.direction === 'out' || p?.id.startsWith('load_');
          });

          if (inEdges.length > 0 && outEdges.length > 0) {
            const sumOut = outEdges.reduce((s, e) => s + (edgeCurrentMap.get(e.id) || 0), 0);

            if (isTransfer) {
              // Chave Comutadora seleciona UMA fonte por vez (Rede Externa OU Inversor)
              const maxIn = Math.max(0, ...inEdges.map((e) => edgeCurrentMap.get(e.id) || 0));
              if (sumOut > 0) {
                inEdges.forEach((e) => {
                  if (!e.data?.isManualAmps && (edgeCurrentMap.get(e.id) || 0) < sumOut) {
                    edgeCurrentMap.set(e.id, +sumOut.toFixed(1));
                  }
                });
              }
              if (pass >= 4 && outEdges.length === 1 && sumOut === 0 && maxIn > 0) {
                const outEdge = outEdges[0];
                if (!outEdge.data?.isManualAmps) {
                  edgeCurrentMap.set(outEdge.id, +maxIn.toFixed(1));
                }
              }
            } else {
              const sumIn = inEdges.reduce((s, e) => s + (edgeCurrentMap.get(e.id) || 0), 0);
              // Evita amplificação exponencial quando há múltiplos ramais em paralelo em um dos lados
              if (inEdges.length === 1 && sumOut > 0) {
                const inEdge = inEdges[0];
                if (!inEdge.data?.isManualAmps && (edgeCurrentMap.get(inEdge.id) || 0) < sumOut) {
                  edgeCurrentMap.set(inEdge.id, +sumOut.toFixed(1));
                }
              }
              if (outEdges.length === 1 && sumIn > 0) {
                const outEdge = outEdges[0];
                if (!outEdge.data?.isManualAmps && (edgeCurrentMap.get(outEdge.id) || 0) < sumIn) {
                  edgeCurrentMap.set(outEdge.id, +sumIn.toFixed(1));
                }
              }
            }
          } else {
            const maxVal = Math.max(...grpEdges.map((e) => edgeCurrentMap.get(e.id) || 0));
            grpEdges.forEach((e) => {
              if (!e.data?.isManualAmps && (edgeCurrentMap.get(e.id) || 0) === 0 && maxVal > 0) {
                edgeCurrentMap.set(e.id, +maxVal.toFixed(1));
              }
            });
          }
        });
        continue;
      }

      // D) Divisor MC4 Ramo Y: soma todas as entradas (inclusive pinos adicionados manualmente) e coloca na saída
      if (
        node.data.catalogId === 'mc4_splitter' ||
        node.data.catalogId === 'mc4_splitter_8' ||
        node.data.catalogId?.startsWith('mc4_splitter')
      ) {
        const isSplitterOutputPort = (p: ElectricalPort | undefined) =>
          Boolean(
            p &&
              (p.direction === 'out' ||
                p.id === 'out_main' ||
                p.side === 'top' ||
                /sa[ií]da/i.test(p.label || ''))
          );
        const outEdges = connectedEdges.filter((e) => {
          const p = getPortOnNode(node, e.source === node.id ? e.sourceHandle : e.targetHandle);
          return isSplitterOutputPort(p);
        });
        const outEdgeIds = new Set(outEdges.map((e) => e.id));
        const inEdges = connectedEdges.filter((e) => !outEdgeIds.has(e.id));
        const totalIn = inEdges.reduce((s, e) => s + (edgeCurrentMap.get(e.id) || 0), 0);
        if (totalIn > 0) {
          outEdges.forEach((e) => {
            if (!e.data?.isManualAmps) {
              edgeCurrentMap.set(e.id, +totalIn.toFixed(1));
            }
          });
        }
        continue;
      }

      // E) Barramento (+/- / AC): o cabo tronco voltado para a Bateria carrega a soma dos outros ramais
      if (node.data.kind === 'busbar') {
        const myDist = distToBattery.get(node.id) ?? 999;
        const groups = new Map<string, Edge<ElectricalEdgeData>[]>();
        connectedEdges.forEach((e) => {
          const pol = getEdgePolarity(e, nodeMap.get(e.source), nodeMap.get(e.target));
          const grp = getPolarityGroup(pol);
          if (!groups.has(grp)) groups.set(grp, []);
          groups.get(grp)!.push(e);
        });

        groups.forEach((grpEdges) => {
          if (grpEdges.length < 2) return;
          // Procura o cabo tronco mais próximo da bateria (ou marcado como entrada)
          const trunkCandidates = grpEdges.filter((e) => {
            const otherId = e.source === node.id ? e.target : e.source;
            const otherDist = distToBattery.get(otherId) ?? 999;
            return otherDist < myDist;
          });

          const trunkEdge =
            trunkCandidates[0] ||
            grpEdges.find((e) => {
              const other = nodeMap.get(e.source === node.id ? e.target : e.source);
              return other?.data.systemKey === 'battery';
            }) ||
            grpEdges.find((e) => {
              const otherId = e.source === node.id ? e.target : e.source;
              const otherHandle = e.source === node.id ? e.targetHandle : e.sourceHandle;
              const other = nodeMap.get(otherId);
              return other?.data.systemKey === 'mppt' && otherHandle?.startsWith('pv_');
            });

          if (trunkEdge && !trunkEdge.data?.isManualAmps) {
            const resolveBranchSourceType = (
              startNode: Node<ElectricalNodeData> | undefined,
              viaEdgeId: string
            ): 'shore' | 'solar_b2b' | 'load' => {
              if (!startNode) return 'load';
              const isSourceNode = (n: Node<ElectricalNodeData>) =>
                (n.data.isSource ||
                  n.data.systemKey === 'usina' ||
                  n.data.systemKey === 'mppt' ||
                  n.data.systemKey === 'b2b' ||
                  n.data.systemKey === 'alternator' ||
                  n.data.systemKey === 'solar_panels') &&
                n.data.systemKey !== 'battery' &&
                !isConverterNode(n);

              const classifySource = (n: Node<ElectricalNodeData>): 'shore' | 'solar_b2b' =>
                n.data.systemKey === 'usina' || n.data.catalogId === 'sys_usina'
                  ? 'shore'
                  : 'solar_b2b';

              if (isSourceNode(startNode)) {
                return classifySource(startNode);
              }

              // Percorre até 5 saltos por proteções/chaves/shunt entre a fonte e o barramento
              const visited = new Set<string>([node.id]);
              const queue: Array<{ cur: Node<ElectricalNodeData>; fromEdgeId: string; depth: number }> = [
                { cur: startNode, fromEdgeId: viaEdgeId, depth: 0 }
              ];
              while (queue.length > 0) {
                const { cur, fromEdgeId, depth } = queue.shift()!;
                if (visited.has(cur.id) || depth >= 5) continue;
                visited.add(cur.id);
                if (cur.data.catalogId?.startsWith('mc4_splitter')) {
                  return 'solar_b2b';
                }
                if (
                  !isPassThroughNode(cur) ||
                  cur.data.kind === 'busbar' ||
                  cur.data.kind === 'fuse_box'
                ) {
                  continue;
                }
                const otherEdges = edges.filter(
                  (oe) => oe.id !== fromEdgeId && (oe.source === cur.id || oe.target === cur.id)
                );
                for (const oe of otherEdges) {
                  const nextId = oe.source === cur.id ? oe.target : oe.source;
                  const nextNode = nodeMap.get(nextId);
                  if (!nextNode) continue;
                  if (isSourceNode(nextNode)) {
                    return classifySource(nextNode);
                  }
                  queue.push({ cur: nextNode, fromEdgeId: oe.id, depth: depth + 1 });
                }
              }
              return 'load';
            };

            let loadSum = 0;
            let loadBranchCount = 0;
            let maxSingleLoad = 0;
            let shoreSourceSum = 0; // Usina (rede AC / camping)
            let solarB2bSourceSum = 0; // Placas Solares (MPPT) + Alternador (B2B)
            grpEdges.forEach((e) => {
              if (e.id === trunkEdge.id) return;
              const other = nodeMap.get(e.source === node.id ? e.target : e.source);
              const val = edgeCurrentMap.get(e.id) || 0;
              const branchKind = resolveBranchSourceType(other, e.id);
              if (branchKind === 'shore') {
                shoreSourceSum += val;
              } else if (branchKind === 'solar_b2b') {
                solarB2bSourceSum += val;
              } else {
                loadSum += val;
                if (val > 0) {
                  loadBranchCount += 1;
                  if (val > maxSingleLoad) maxSingleLoad = val;
                }
              }
            });
            const simultaneityFactor =
              Math.max(20, Math.min(100, node.data.busbarSimultaneityPct ?? 75)) / 100;
            const effectiveLoadSum =
              loadBranchCount > 1
                ? Math.max(maxSingleLoad, loadSum * simultaneityFactor)
                : loadSum;
            // Fontes exclusivas (Usina OU Solar+B2B) nunca somam entre si
            const effectiveSourceSum = Math.max(shoreSourceSum, solarB2bSourceSum);
            let trunkAmps = Math.max(effectiveLoadSum, effectiveSourceSum);

            // A corrente contínua fornecida pela bateria é limitada pela sua BMS (ex: 200A),
            // exceto se uma única carga ou fonte isolada já ultrapassar a BMS.
            const findTrunkBattery = (): Node<ElectricalNodeData> | undefined => {
              const directOther = nodeMap.get(
                trunkEdge.source === node.id ? trunkEdge.target : trunkEdge.source
              );
              if (!directOther) return undefined;
              if (directOther.data.systemKey === 'battery') return directOther;
              if (isPassThroughNode(directOther) && directOther.data.kind !== 'busbar') {
                const viaEdges = edges.filter(
                  (oe) => oe.id !== trunkEdge.id && (oe.source === directOther.id || oe.target === directOther.id)
                );
                for (const ve of viaEdges) {
                  const next = nodeMap.get(ve.source === directOther.id ? ve.target : ve.source);
                  if (next?.data.systemKey === 'battery') return next;
                }
              }
              return undefined;
            };
            const trunkBattery = findTrunkBattery();
            if (trunkBattery) {
              const bmsAmps = trunkBattery.data.amps || getNodeNominalCurrent(trunkBattery);
              if (bmsAmps > 0 && maxSingleLoad <= bmsAmps && effectiveSourceSum <= bmsAmps) {
                trunkAmps = Math.min(trunkAmps, bmsAmps);
              }
            }

            if (trunkAmps > 0) {
              edgeCurrentMap.set(trunkEdge.id, +trunkAmps.toFixed(1));
            }
          }
        });
      }
    }
  }

  // Passo 3: Cabos da Bateria — dimensionados pela corrente MÁXIMA da bateria (BMS),
  // e não pela soma do barramento / consumo. Vale para os cabos ligados à bateria e
  // para a cadeia de chaves/fusíveis/shunt em série até chegar ao barramento ou caixa.
  for (const battery of nodes) {
    if (battery.data.systemKey !== 'battery') continue;
    const maxAmps = battery.data.amps || getNodeNominalCurrent(battery);
    if (!(maxAmps > 0)) continue;

    const isTrunkEligibleEdge = (e: Edge<ElectricalEdgeData>): boolean => {
      const sN = nodeMap.get(e.source);
      const tN = nodeMap.get(e.target);
      const sP = getPortOnNode(sN, e.sourceHandle);
      const tP = getPortOnNode(tN, e.targetHandle);
      const pol = getEdgePolarity(e, sN, tN);
      return !(
        pol === 'signal' ||
        isAcPolarity(pol) ||
        isSenseOrControlPort(sP) ||
        isSenseOrControlPort(tP)
      );
    };

    edges
      .filter((e) => e.source === battery.id || e.target === battery.id)
      .forEach((e) => {
        if (!isTrunkEligibleEdge(e)) return;
        const otherId = e.source === battery.id ? e.target : e.source;
        const otherNode = nodeMap.get(otherId);
        // Só impõe a corrente máxima (BMS) nos cabos tronco cuja cadeia efetivamente chega
        // a um barramento ou caixa de fusíveis; ramais dedicados a equipamentos/sensores
        // (ex.: B2B Ss-/Ss+, MPPT) mesmo passando por fusível/chave mantêm sua própria corrente.
        if (!otherNode || !isPassThroughNode(otherNode)) return;

        const chainEdges: Edge<ElectricalEdgeData>[] = [e];
        let curId = otherId;
        let prevEdgeId = e.id;
        let reachesDistributionTrunk = false;
        const visited = new Set<string>([battery.id]);

        for (let depth = 0; depth <= 5; depth++) {
          if (visited.has(curId)) break;
          visited.add(curId);
          const n = nodeMap.get(curId);
          if (!n || !isPassThroughNode(n)) break;
          if (n.data.kind === 'busbar' || n.data.kind === 'fuse_box') {
            reachesDistributionTrunk = true;
            break;
          }
          const nextEdges = edges.filter(
            (oe) => oe.id !== prevEdgeId && (oe.source === n.id || oe.target === n.id)
          );
          // Só segue em cadeia simples (um único caminho de passagem)
          if (nextEdges.length !== 1) break;
          const ne = nextEdges[0];
          if (!isTrunkEligibleEdge(ne)) break;
          chainEdges.push(ne);
          curId = ne.source === n.id ? ne.target : ne.source;
          prevEdgeId = ne.id;
        }

        if (reachesDistributionTrunk) {
          chainEdges.forEach((ce) => {
            if (!ce.data?.isManualAmps) edgeCurrentMap.set(ce.id, +maxAmps.toFixed(1));
          });
        }
      });
  }

  const resolvePortLimits = (
    node: Node<ElectricalNodeData> | undefined,
    port: ElectricalPort | undefined
  ): { fuseAmps?: number; maxAmps?: number; protectionAmps?: number } => {
    if (!node || !port) return {};
    if (node.data.kind === 'fuse_box' && port.id.startsWith('fuse_')) {
      if (port.isManualFuse && port.fuseAmps) {
        return { fuseAmps: port.fuseAmps, maxAmps: port.fuseAmps, protectionAmps: port.fuseAmps };
      }
      const wayAmps = edges
        .filter(
          (e) =>
            (e.source === node.id && e.sourceHandle === port.id) ||
            (e.target === node.id && e.targetHandle === port.id)
        )
        .reduce((sum, e) => sum + (edgeCurrentMap.get(e.id) ?? 0), 0);
      const autoFuse = suggestBladeFuseAmps(wayAmps);
      return { fuseAmps: autoFuse, maxAmps: autoFuse, protectionAmps: autoFuse };
    }
    if (node.data.catalogId === 'outlet_12v_usb' || node.data.catalogId === 'outlet_usb') {
      const outletMaxAmps =
        node.data.voltage > 0 && node.data.watts > 0
          ? +(node.data.watts / node.data.voltage).toFixed(1)
          : node.data.amps || 0;
      return {
        fuseAmps: port.fuseAmps,
        maxAmps: Math.max(port.maxAmps || 20, outletMaxAmps)
      };
    }
    if (isSwitchNode(node.data)) {
      if (port.id === 'led_neg' || port.polarity === 'signal') return {};
      if (node.data.isManualSwitchAmps && node.data.switchAmps && node.data.switchAmps > 0) {
        return { maxAmps: node.data.switchAmps };
      }
      const circuitAmps = computeSwitchOrBreakerCurrent(
        node,
        edges,
        (e) => edgeCurrentMap.get(e.id) ?? 0,
        nodeMap
      );
      if (circuitAmps > 0) {
        return { maxAmps: suggestSwitchRating(circuitAmps, isBatteryDisconnectNode(node.data)) };
      }
      return {};
    }
    if (isTransferSwitchNode(node.data)) {
      if (port.polarity === 'signal' || port.polarity === 'ac_ground') return {};
      if (node.data.isManualSwitchAmps && node.data.switchAmps && node.data.switchAmps > 0) {
        return { maxAmps: node.data.switchAmps };
      }
      const circuitAmps = computeSwitchOrBreakerCurrent(
        node,
        edges,
        (e) => edgeCurrentMap.get(e.id) ?? 0,
        nodeMap
      );
      if (circuitAmps > 0) {
        return { maxAmps: suggestTransferSwitchRating(circuitAmps) };
      }
      return {};
    }
    if (isInlineFuseNode(node.data)) {
      if (node.data.isManualBreaker && node.data.breakerAmps && node.data.breakerAmps > 0) {
        return { maxAmps: node.data.breakerAmps, protectionAmps: node.data.breakerAmps };
      }
      const circuitAmps = computeSwitchOrBreakerCurrent(
        node,
        edges,
        (e) => edgeCurrentMap.get(e.id) ?? 0,
        nodeMap
      );
      if (circuitAmps > 0) {
        const wireAmpacities = edges
          .filter((e) => (e.source === node.id || e.target === node.id) && e.data?.isManualGauge)
          .map((e) => e.data?.gaugeMm2)
          .filter((g): g is number => typeof g === 'number' && g > 0)
          .map((g) => getWireMaxAmps(g));
        const maxWireAmpacity =
          wireAmpacities.length > 0 ? Math.min(...wireAmpacities) : undefined;
        const fuseRating = suggestInlineFuseRating(
          circuitAmps,
          node.data.inlineFuseType || 'midi',
          maxWireAmpacity
        );
        return { maxAmps: fuseRating, protectionAmps: fuseRating };
      }
      return {};
    }
    if (isBreakerNode(node.data)) {
      const isAc =
        node.data.catalogId === 'breaker_ac' ||
        node.data.ports.some((p) => isAcPolarity(p.polarity));
      if (node.data.isManualBreaker && node.data.breakerAmps && node.data.breakerAmps > 0) {
        const normalized = normalizeBreakerRating(node.data.breakerAmps, isAc);
        return { maxAmps: normalized, protectionAmps: normalized };
      }
      const circuitAmps = computeSwitchOrBreakerCurrent(
        node,
        edges,
        (e) => edgeCurrentMap.get(e.id) ?? 0,
        nodeMap
      );
      if (circuitAmps > 0) {
        const wireAmpacities = edges
          .filter((e) => (e.source === node.id || e.target === node.id) && e.data?.isManualGauge)
          .map((e) => e.data?.gaugeMm2)
          .filter((g): g is number => typeof g === 'number' && g > 0)
          .map((g) => getWireMaxAmps(g));
        const maxWireAmpacity =
          wireAmpacities.length > 0 ? Math.min(...wireAmpacities) : undefined;
        const rawRating = suggestBreakerRating(circuitAmps, isAc, maxWireAmpacity);
        const fuseBoxLimit = getConnectedFuseBoxLimitAmps(node.id, edges, nodeMap);
        const outletLimit = isAc ? getConnectedOutletLimitAmps(node.id, edges, nodeMap) : undefined;
        let breakerRating = rawRating;
        if (fuseBoxLimit !== undefined) breakerRating = Math.min(breakerRating, fuseBoxLimit);
        if (outletLimit !== undefined) breakerRating = Math.min(breakerRating, outletLimit);
        return { maxAmps: breakerRating, protectionAmps: breakerRating };
      }
      return {};
    }
    return { fuseAmps: port.fuseAmps, maxAmps: port.maxAmps };
  };

  // Passo 3: Monta os dados finais calculados de cada Edge
  const computedEdges = edges.map((edge) => {
    const sNode = nodeMap.get(edge.source);
    const tNode = nodeMap.get(edge.target);
    const sPort = getPortOnNode(sNode, edge.sourceHandle);
    const tPort = getPortOnNode(tNode, edge.targetHandle);

    const polarity = getEdgePolarity(edge, sNode, tNode);
    const color = edge.data?.color || POLARITY_META[polarity].color;
    const lengthMeters = edge.data?.lengthMeters ?? 1.5;
    const currentAmps = +(edgeCurrentMap.get(edge.id) ?? edge.data?.currentAmps ?? 0).toFixed(1);
    const isManualVoltage = Boolean(edge.data?.isManualVoltage);
    const voltage =
      isManualVoltage && edge.data?.voltage && edge.data.voltage > 0
        ? edge.data.voltage
        : (isAcPolarity(polarity) ? acEdgeVoltageMap.get(edge.id) : dcEdgeVoltageMap.get(edge.id)) ??
          getEdgeVoltage(polarity, sNode, tNode, sPort, tPort);

    const sLimits = resolvePortLimits(sNode, sPort);
    const tLimits = resolvePortLimits(tNode, tPort);
    const connectedFuseAmps = sLimits.fuseAmps ?? tLimits.fuseAmps;
    const protAmps = [sLimits.protectionAmps, tLimits.protectionAmps].filter(
      (v): v is number => typeof v === 'number' && v > 0
    );
    const connectedProtectionAmps = protAmps.length > 0 ? Math.min(...protAmps) : undefined;
    const portMax = [sLimits.maxAmps, tLimits.maxAmps].filter(
      (v): v is number => typeof v === 'number' && v > 0
    );
    const connectedMaxAmps = portMax.length > 0 ? Math.min(...portMax) : undefined;

    const isSolarPvEndpoint = (
      node: Node<ElectricalNodeData> | undefined,
      port: ElectricalPort | undefined
    ): boolean => {
      if (!node) return false;
      if (node.data.systemKey === 'solar_panels' || node.data.catalogId === 'sys_solar_panels') {
        return true;
      }
      if (node.data.catalogId?.startsWith('mc4_')) {
        return true;
      }
      if (
        (node.data.systemKey === 'mppt' || node.data.catalogId === 'sys_mppt') &&
        port?.id.startsWith('pv_')
      ) {
        return true;
      }
      if (node.data.kind === 'busbar' && /solar/i.test(node.data.label || '')) {
        return true;
      }
      return false;
    };
    const minGaugeMm2 =
      isSolarPvEndpoint(sNode, sPort) || isSolarPvEndpoint(tNode, tPort) ? 4 : undefined;

    const fuseBoxLimitAmps = (() => {
      const limits: number[] = [];
      if (sNode?.data.kind === 'fuse_box' && !sPort?.id.startsWith('fuse_') && sPort?.maxAmps) {
        limits.push(sPort.maxAmps);
      }
      if (tNode?.data.kind === 'fuse_box' && !tPort?.id.startsWith('fuse_') && tPort?.maxAmps) {
        limits.push(tPort.maxAmps);
      }
      if (sNode && isBreakerNode(sNode.data)) {
        const bLim = getConnectedFuseBoxLimitAmps(sNode.id, edges, nodeMap);
        if (bLim) limits.push(bLim);
      }
      if (tNode && isBreakerNode(tNode.data)) {
        const bLim = getConnectedFuseBoxLimitAmps(tNode.id, edges, nodeMap);
        if (bLim) limits.push(bLim);
      }
      return limits.length > 0 ? Math.min(...limits) : undefined;
    })();

    const calc = calculateWireSpecs({
      currentAmps,
      voltage,
      lengthMeters,
      polarity,
      manualGaugeMm2: edge.data?.gaugeMm2,
      isManualGauge: edge.data?.isManualGauge,
      connectedFuseAmps,
      connectedMaxAmps,
      connectedProtectionAmps,
      minGaugeMm2,
      endpointLimitAmps: fuseBoxLimitAmps
    });

    const voltageCheck = detectEdgeVoltageMismatch({
      polarity,
      wireVoltage: voltage,
      isManualVoltage,
      sourceNode: sNode,
      targetNode: tNode,
      sourcePort: sPort,
      targetPort: tPort
    });

    const combinedWarnings = [voltageCheck.voltageWarning, calc.overloadWarning].filter(Boolean);
    const isOverloaded = calc.isOverloaded || voltageCheck.hasVoltageMismatch;
    const overloadWarning =
      combinedWarnings.length > 0 ? combinedWarnings.join(' • ') : undefined;

    const sourceConnector =
      edge.data?.isManualSourceConnector && edge.data.sourceConnector
        ? edge.data.sourceConnector
        : suggestConnectorForPort(sNode, sPort);
    const targetConnector =
      edge.data?.isManualTargetConnector && edge.data.targetConnector
        ? edge.data.targetConnector
        : suggestConnectorForPort(tNode, tPort);

    const isBatteryTrunk =
      sNode?.data.systemKey === 'battery' || tNode?.data.systemKey === 'battery';
    const batteryBmsAmps =
      sNode?.data.systemKey === 'battery'
        ? sNode.data.amps
        : tNode?.data.systemKey === 'battery'
          ? tNode.data.amps
          : undefined;
    const suggestedProtectionAmps =
      isBatteryTrunk && batteryBmsAmps && batteryBmsAmps > 0
        ? Math.min(calc.suggestedProtectionAmps, batteryBmsAmps)
        : calc.suggestedProtectionAmps;

    const newData: ElectricalEdgeData = {
      ...edge.data,
      polarity,
      color,
      lengthMeters,
      currentAmps,
      voltage,
      isManualVoltage,
      suggestedGaugeMm2: calc.suggestedGaugeMm2,
      gaugeMm2: calc.gaugeMm2,
      isManualGauge: edge.data?.isManualGauge ?? false,
      isManualAmps: edge.data?.isManualAmps ?? false,
      suggestedProtectionAmps,
      voltageDropVolts: calc.voltageDropVolts,
      voltageDropPercent: calc.voltageDropPercent,
      isOverloaded,
      overloadWarning,
      hasVoltageMismatch: voltageCheck.hasVoltageMismatch,
      voltageWarning: voltageCheck.voltageWarning,
      sourceConnector,
      targetConnector,
      isManualSourceConnector: edge.data?.isManualSourceConnector ?? false,
      isManualTargetConnector: edge.data?.isManualTargetConnector ?? false
    };

    return {
      ...edge,
      data: newData
    };
  });

  // Passo 4: Quando 2+ cabos com ilhós convergem no mesmo borne (nodeId::handleId), promove para Ilhós Duplo (ferrule_twin)
  const ferrulePortCount = new Map<string, number>();
  const ferrulePortMaxGauge = new Map<string, number>();
  for (const edge of computedEdges) {
    const d = edge.data;
    if (!d) continue;
    if (d.sourceConnector === 'ferrule' && edge.sourceHandle) {
      const k = `${edge.source}::${edge.sourceHandle}`;
      ferrulePortCount.set(k, (ferrulePortCount.get(k) || 0) + 1);
      ferrulePortMaxGauge.set(k, Math.max(ferrulePortMaxGauge.get(k) || 0, d.gaugeMm2));
    }
    if (d.targetConnector === 'ferrule' && edge.targetHandle) {
      const k = `${edge.target}::${edge.targetHandle}`;
      ferrulePortCount.set(k, (ferrulePortCount.get(k) || 0) + 1);
      ferrulePortMaxGauge.set(k, Math.max(ferrulePortMaxGauge.get(k) || 0, d.gaugeMm2));
    }
  }

  return computedEdges.map((edge) => {
    const d = edge.data;
    if (!d) return edge;
    const srcKey = edge.sourceHandle ? `${edge.source}::${edge.sourceHandle}` : '';
    const tgtKey = edge.targetHandle ? `${edge.target}::${edge.targetHandle}` : '';
    const srcTwin =
      !d.isManualSourceConnector &&
      d.sourceConnector === 'ferrule' &&
      Boolean(srcKey) &&
      (ferrulePortCount.get(srcKey) || 0) >= 2;
    const tgtTwin =
      !d.isManualTargetConnector &&
      d.targetConnector === 'ferrule' &&
      Boolean(tgtKey) &&
      (ferrulePortCount.get(tgtKey) || 0) >= 2;
    if (!srcTwin && !tgtTwin) return edge;
    return {
      ...edge,
      data: {
        ...d,
        ...(srcTwin
          ? {
              sourceConnector: 'ferrule_twin' as const,
              sourceConnectorGaugeMm2: ferrulePortMaxGauge.get(srcKey) || d.gaugeMm2
            }
          : {}),
        ...(tgtTwin
          ? {
              targetConnector: 'ferrule_twin' as const,
              targetConnectorGaugeMm2: ferrulePortMaxGauge.get(tgtKey) || d.gaugeMm2
            }
          : {})
      }
    };
  });
}
