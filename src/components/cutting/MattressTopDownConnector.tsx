import React, { useState } from 'react';
import { useSolar } from '../../context/SolarContext';
import {
  buildGlobalMattressPartitions,
  canConnectGlobalSubparts,
  collectEffectiveGlobalGroups,
  computeAllVehicleMattressSubparts,
  connectGlobalMattressSubparts,
  disconnectGlobalMattressGroup
} from '../../utils/mattressGrouping';
import { MattressPartitionSvgLayer } from './MattressPartitionSvgLayer';

export const MattressTopDownConnector: React.FC = () => {
  const { internalBoxes, internalGrid, setInternalGrid, setInternalBoxes } = useSolar();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const allSubparts = computeAllVehicleMattressSubparts(internalGrid, internalBoxes, 0);
  if (allSubparts.length < 2) return null;

  const cols = Math.max(1, internalGrid.colsX || 3);
  const rows = Math.max(1, internalGrid.rowsZ || 4);
  const widthMm = internalGrid.widthMm || 1200;
  const lengthMm = internalGrid.lengthMm || 1700;
  const cellWMm = widthMm / cols;
  const cellLMm = lengthMm / rows;

  const effectiveGroups = collectEffectiveGlobalGroups(
    allSubparts,
    internalGrid.mattressMergedGroups,
    internalBoxes
  );
  const partitions = buildGlobalMattressPartitions(allSubparts, effectiveGroups);

  // Filtra apenas IDs válidos na seleção atual
  const validIdSet = new Set(allSubparts.map((s) => s.id));
  const cleanSelected = selectedIds.filter((id) => validIdSet.has(id));
  const selectedSet = new Set(cleanSelected);

  const connectCheck = canConnectGlobalSubparts(allSubparts, effectiveGroups, cleanSelected);
  const hasSelectedMergedGroup = effectiveGroups.some((g) => g.some((id) => selectedSet.has(id)));
  const anyBedClosed = allSubparts.some((s) => !s.isBedOpen);

  // Bounding box global em mm (inclui toda a planta da Doblò + abas de caixa de roda)
  const floorMinX = -widthMm / 2;
  const floorMaxX = widthMm / 2;
  const floorMinZ = -lengthMm;
  const floorMaxZ = 0;

  const allMinX = Math.min(floorMinX, ...allSubparts.map((s) => s.minX * 1000));
  const allMaxX = Math.max(floorMaxX, ...allSubparts.map((s) => s.maxX * 1000));
  const allMinZ = Math.min(floorMinZ, ...allSubparts.map((s) => s.minZ * 1000));
  const allMaxZ = Math.max(floorMaxZ, ...allSubparts.map((s) => s.maxZ * 1000));

  const spanX = Math.max(200, allMaxX - allMinX);
  const spanZ = Math.max(200, allMaxZ - allMinZ);

  // Vista de cima da Doblò: +X (Motorista) à esquerda, -X (Passageiro) à direita; +Z (Frente) em cima, -Z (Trás) embaixo
  const padX = 120;
  const padY = 105;
  const vbW = spanX + padX * 2;
  const vbH = spanZ + padY * 2;
  const toSvgX = (xMm: number) => padX + (allMaxX - xMm);
  const toSvgY = (zMm: number) => padY + (allMaxZ - zMm);

  const togglePartitionSelection = (ids: string[]) => {
    setSelectedIds((prev) => {
      const cur = new Set(prev.filter((id) => validIdSet.has(id)));
      const allAlready = ids.every((id) => cur.has(id));
      if (allAlready) {
        ids.forEach((id) => cur.delete(id));
      } else {
        ids.forEach((id) => cur.add(id));
      }
      return Array.from(cur).sort();
    });
  };

  const persistGlobalGroups = (nextGroups: string[][], openBedIds?: Set<string>) => {
    setInternalGrid((prev) => ({
      ...prev,
      mattressMergedGroups: nextGroups.length > 0 ? nextGroups : undefined
    }));
    // Limpa grupos legados por módulo (fonte única de verdade em internalGrid.mattressMergedGroups)
    // e abre automaticamente as camas envolvidas na conexão para mostrar a união no 3D
    setInternalBoxes((prev) =>
      prev.map((b) => {
        const shouldOpen = openBedIds?.has(b.id);
        const hasLegacy = b.mattressMergedGroups !== undefined;
        if (!shouldOpen && !hasLegacy) return b;
        return {
          ...b,
          ...(hasLegacy ? { mattressMergedGroups: undefined } : {}),
          ...(shouldOpen
            ? {
                isBedOpen: true,
                ...(b.type === 'slat_bed' ? { isOpen: true } : {}),
                slatExtensionPercent: 100
              }
            : {})
        };
      })
    );
  };

  const handleConnect = () => {
    const nextGroups = connectGlobalMattressSubparts(allSubparts, effectiveGroups, cleanSelected);
    if (!nextGroups) return;
    const involvedBoxIds = new Set(
      connectCheck.unionIds.map((id) => id.slice(0, id.lastIndexOf('::')))
    );
    persistGlobalGroups(nextGroups, involvedBoxIds);
    setSelectedIds([]);
  };

  const handleDisconnectSelected = () => {
    const nextGroups = disconnectGlobalMattressGroup(allSubparts, effectiveGroups, cleanSelected);
    persistGlobalGroups(nextGroups);
    setSelectedIds([]);
  };

  const handleResetAll = () => {
    persistGlobalGroups([]);
    setSelectedIds([]);
  };

  const handleOpenAllBeds = () => {
    const allBedIds = new Set(allSubparts.map((s) => s.boxId));
    setInternalBoxes((prev) =>
      prev.map((b) => {
        if (allBedIds.has(b.id)) {
          return {
            ...b,
            isBedOpen: true,
            ...(b.type === 'slat_bed' ? { isOpen: true } : {}),
            slatExtensionPercent: 100
          };
        }
        // Regra: ao abrir a cama, recolhe elevatórios
        if (b.type === 'vertical_lift' && b.isOpen) {
          return { ...b, isOpen: false };
        }
        return b;
      })
    );
  };

  // Módulos sem cama (apenas contorno sutil de referência espacial na planta baixa)
  const nonBedBoxes = internalBoxes.filter((b) => b.type !== 'slat_bed' && !b.hasBed);

  return (
    <div
      style={{
        background: 'rgba(15, 23, 42, 0.85)',
        border: '1px solid rgba(56, 189, 248, 0.35)',
        borderRadius: '8px',
        padding: '10px',
        display: 'flex',
        flexDirection: 'column',
        gap: '8px'
      }}
    >
      {/* Cabeçalho */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
        <div>
          <strong style={{ fontSize: '11.5px', color: '#38bdf8' }}>
            🗺️ Vista Superior Unificada dos Colchões — Conectar / Desconectar
          </strong>
          <div style={{ fontSize: '9.5px', color: '#94a3b8' }}>
            Conecte quaisquer partes encostadas lado a lado (mesmo entre módulos diferentes) para formar uma peça inteira.
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
          <span
            style={{
              fontSize: '9.5px',
              fontWeight: 800,
              color: effectiveGroups.length > 0 ? '#34d399' : '#94a3b8',
              background: effectiveGroups.length > 0 ? 'rgba(16, 185, 129, 0.16)' : 'rgba(148, 163, 184, 0.12)',
              border: effectiveGroups.length > 0 ? '1px solid rgba(16, 185, 129, 0.4)' : '1px solid rgba(148, 163, 184, 0.25)',
              padding: '2px 7px',
              borderRadius: '4px'
            }}
          >
            {partitions.length} {partitions.length === 1 ? 'peça final' : 'peças finais'} (de {allSubparts.length} subpartes)
          </span>
          {anyBedClosed && (
            <button
              type="button"
              className="btn-compact"
              onClick={handleOpenAllBeds}
              style={{
                fontSize: '9.5px',
                padding: '2px 7px',
                background: 'rgba(2, 132, 199, 0.25)',
                borderColor: '#38bdf8',
                color: '#38bdf8',
                fontWeight: 700
              }}
              title="Abre as camas no 3D para visualizar os colchões conectados estendidos"
            >
              🛌 Abrir Camas no 3D
            </button>
          )}
        </div>
      </div>

      {/* Planta Baixa SVG Unificada (Vista de Cima da Doblò) */}
      <div
        style={{
          background: 'rgba(2, 6, 23, 0.72)',
          border: '1px solid rgba(148, 163, 184, 0.2)',
          borderRadius: '6px',
          padding: '6px',
          display: 'flex',
          justifyContent: 'center'
        }}
      >
        <svg
          viewBox={`0 0 ${vbW} ${vbH}`}
          style={{ width: '100%', maxHeight: '270px', height: 'auto', userSelect: 'none' }}
        >
          {/* Contorno do Assoalho da Doblò */}
          <rect
            x={toSvgX(floorMaxX)}
            y={toSvgY(floorMaxZ)}
            width={widthMm}
            height={lengthMm}
            rx={16}
            fill="rgba(30, 41, 59, 0.28)"
            stroke="rgba(148, 163, 184, 0.28)"
            strokeWidth={4}
            strokeDasharray="18 12"
          />

          {/* Rótulos de orientação do veículo */}
          <text x={vbW / 2} y={44} textAnchor="middle" fill="#94a3b8" fontSize={40} fontWeight={700}>
            ▲ FRENTE (CABINE) — Planta {widthMm} × {lengthMm} mm
          </text>
          <text x={vbW / 2} y={vbH - 24} textAnchor="middle" fill="#64748b" fontSize={36} fontWeight={700}>
            ▼ TRASEIRA (PORTA-MALAS)
          </text>
          <text
            x={30}
            y={vbH / 2}
            textAnchor="middle"
            fill="#64748b"
            fontSize={34}
            fontWeight={700}
            transform={`rotate(-90 30 ${vbH / 2})`}
          >
            ◀ MOTORISTA
          </text>
          <text
            x={vbW - 30}
            y={vbH / 2}
            textAnchor="middle"
            fill="#64748b"
            fontSize={34}
            fontWeight={700}
            transform={`rotate(90 ${vbW - 30} ${vbH / 2})`}
          >
            PASSAGEIRO ▶
          </text>

          {/* Referência visual sutil dos módulos sem cama */}
          {nonBedBoxes.map((nb) => {
            const cStart = Math.min(cols - 1, Math.max(0, nb.colStart));
            const cSpan = Math.min(cols - cStart, Math.max(1, nb.colSpan));
            const rStart = Math.min(rows - 1, Math.max(0, nb.rowStart));
            const rSpan = Math.min(rows - rStart, Math.max(1, nb.rowSpan));
            const bw = Math.max(50, cSpan * cellWMm + (nb.extraWidthMm || 0));
            const bl = Math.max(50, rSpan * cellLMm + (nb.extraLengthMm || 0));
            const cx = widthMm / 2 - (cStart + cSpan / 2) * cellWMm + (nb.offsetXMm || 0);
            const cz = -(rStart + rSpan / 2) * cellLMm + (nb.offsetZMm || 0);
            const x1 = toSvgX(cx + bw / 2);
            const y1 = toSvgY(cz + bl / 2);
            return (
              <g key={`ref-${nb.id}`} pointerEvents="none">
                <rect
                  x={x1 + 3}
                  y={y1 + 3}
                  width={Math.max(4, bw - 6)}
                  height={Math.max(4, bl - 6)}
                  rx={8}
                  fill="rgba(71, 85, 105, 0.16)"
                  stroke="rgba(100, 116, 139, 0.35)"
                  strokeWidth={3}
                />
                <text
                  x={x1 + bw / 2}
                  y={y1 + bl / 2}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill="rgba(148, 163, 184, 0.45)"
                  fontSize={28}
                  fontWeight={600}
                >
                  {nb.name.slice(0, 14)}
                </text>
              </g>
            );
          })}

          {/* Renderização de TODAS as Partições de Colchão (Individuais ou Grupos Conectados) */}
          <MattressPartitionSvgLayer
            partitions={partitions}
            allSubparts={allSubparts}
            selectedSet={selectedSet}
            toSvgX={toSvgX}
            toSvgY={toSvgY}
            onTogglePartition={togglePartitionSelection}
          />
        </svg>
      </div>

      {/* Barra de Ações Conectar / Desconectar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
          <button
            type="button"
            disabled={!connectCheck.valid}
            onClick={handleConnect}
            className="btn-compact"
            style={{
              fontSize: '10.5px',
              padding: '5px 10px',
              fontWeight: 800,
              background: connectCheck.valid
                ? 'linear-gradient(135deg, #10b981, #059669)'
                : 'rgba(30, 41, 59, 0.5)',
              borderColor: connectCheck.valid ? '#34d399' : 'rgba(148, 163, 184, 0.25)',
              color: connectCheck.valid ? '#ffffff' : '#64748b',
              cursor: connectCheck.valid ? 'pointer' : 'not-allowed'
            }}
            title={connectCheck.valid ? 'Unir as partes adjacentes selecionadas em uma única peça de espuma' : connectCheck.reason}
          >
            🔗 Conectar Partes {connectCheck.valid ? `(${connectCheck.unionIds.length})` : ''}
          </button>

          <button
            type="button"
            disabled={!hasSelectedMergedGroup}
            onClick={handleDisconnectSelected}
            className="btn-compact"
            style={{
              fontSize: '10.5px',
              padding: '5px 10px',
              fontWeight: 800,
              background: hasSelectedMergedGroup
                ? 'linear-gradient(135deg, #d97706, #b45309)'
                : 'rgba(30, 41, 59, 0.5)',
              borderColor: hasSelectedMergedGroup ? '#fbbf24' : 'rgba(148, 163, 184, 0.25)',
              color: hasSelectedMergedGroup ? '#ffffff' : '#64748b',
              cursor: hasSelectedMergedGroup ? 'pointer' : 'not-allowed'
            }}
            title="Desfazer o grupo selecionado de volta às subpartes individuais"
          >
            ✂️ Desconectar Grupo
          </button>

          {effectiveGroups.length > 0 && (
            <button
              type="button"
              onClick={handleResetAll}
              className="btn-compact"
              style={{
                fontSize: '10px',
                padding: '5px 8px',
                fontWeight: 700,
                background: 'rgba(239, 68, 68, 0.14)',
                borderColor: 'rgba(239, 68, 68, 0.4)',
                color: '#f87171'
              }}
              title="Desconectar todos os grupos e restaurar todas as subpartes originais"
            >
              ↺ Desconectar Tudo
            </button>
          )}

          {cleanSelected.length > 0 && (
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="btn-compact"
              style={{
                fontSize: '10px',
                padding: '4px 8px',
                color: '#94a3b8'
              }}
            >
              Limpar ({cleanSelected.length})
            </button>
          )}
        </div>

        {cleanSelected.length >= 2 && !connectCheck.valid && !hasSelectedMergedGroup && (
          <span style={{ fontSize: '9.5px', color: '#fbbf24', fontWeight: 600 }}>
            ⚠️ {connectCheck.reason}
          </span>
        )}
      </div>
    </div>
  );
};
