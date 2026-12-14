import { useCallback, useEffect, useState } from 'react';
import { useSolar } from '../context/SolarContext';
import { dbGet } from '../data/db';
import { isSchematicConsumerNode, matchesApplianceForSchematicNode } from '../utils/electricalCatalog';
import type { ApplianceItem } from '../types';

interface SchematicNodeLite {
  data?: {
    catalogId?: string;
    applianceId?: string;
    label?: string;
    watts?: number;
    isSource?: boolean;
    isEnabled?: boolean;
  };
}

function normText(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[-_]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripParens(s: string): string {
  return s.replace(/\s*\([^)]*\)/g, '').replace(/\s+/g, ' ').trim();
}

function namesMatchProjectItem(appName: string, itemName: string): boolean {
  const a = normText(appName);
  const b = normText(itemName);
  if (!a || !b) return false;
  if (a === b) return true;
  const [short, long] = a.length <= b.length ? [a, b] : [b, a];
  if (short.length >= 5 && long.includes(short)) return true;
  const baseA = stripParens(a);
  const baseB = stripParens(b);
  if (baseA.length >= 10 && baseB.length >= 10 && (baseA.startsWith(baseB) || baseB.startsWith(baseA))) {
    return true;
  }
  return false;
}

/**
 * Impede excluir itens de consumo que já foram adicionados no projeto
 * (Elétrica, Ar Condicionado, Módulos, Baús internos, Cabine ou Baú de Teto).
 * Retorna o motivo do bloqueio (ou null se livre).
 */
export function useApplianceLocks(active = true) {
  const { internalBoxes, appliances, airConditioner, cabinCargoItems, cargoBox } = useSolar();
  const [nodes, setNodes] = useState<SchematicNodeLite[]>([]);

  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    dbGet<{ nodes?: SchematicNodeLite[] }>('doblo_electrical_planar_v1').then((saved) => {
      if (!cancelled) setNodes(saved?.nodes ?? []);
    });
    return () => {
      cancelled = true;
    };
  }, [active, appliances]);

  const getLockReason = useCallback(
    (app: ApplianceItem): string | null => {
      const name = normText(app.name);
      const isOutletApp = name.includes('tomada') || name.includes('usb');
      const isLedApp = name.includes('led') || name.includes('iluminac');

      // 1. Elétrica: nó do esquema vinculado a esta carga
      for (const node of nodes) {
        const d = node.data;
        if (!d?.label || d.isEnabled === false) continue;
        if (d.applianceId === app.id || d.catalogId === `load_${app.id}`) {
          return 'Em uso na Elétrica — remova do esquema elétrico antes de excluir.';
        }
        if (
          isSchematicConsumerNode(d) &&
          matchesApplianceForSchematicNode(app.name, d.catalogId, d.label)
        ) {
          return 'Em uso na Elétrica — remova do esquema elétrico antes de excluir.';
        }
        if (namesMatchProjectItem(app.name, d.label)) {
          return 'Em uso na Elétrica — remova do esquema elétrico antes de excluir.';
        }
        if (isOutletApp && (d.catalogId === 'outlet_12v_usb' || d.catalogId === 'outlet_usb')) {
          return 'Em uso na Elétrica (Tomadas 12V/USB) — remova do esquema elétrico antes de excluir.';
        }
        const nLabel = normText(d.label);
        if (isLedApp && (nLabel.includes('led') || nLabel.includes('iluminac') || nLabel.includes('spot'))) {
          return 'Em uso na Elétrica (Iluminação LED) — remova do esquema elétrico antes de excluir.';
        }
      }

      // 2. Ar Condicionado ativo no projeto 3D
      if (
        airConditioner?.enabled &&
        (name.includes('ar condicionado') || name.includes('climatizador') || name.includes('aspligo'))
      ) {
        return 'Ativo no projeto 3D (Ar Condicionado) — desative no projeto antes de excluir.';
      }

      // 3. Módulos: equipamentos instalados e itens cadastrados dentro dos baús/módulos
      for (const box of internalBoxes || []) {
        const boxLabel = box.name ?? box.id;
        if (box.hasFridge && (name.includes('geladeira') || name.includes('resfri') || name.includes('frigobar'))) {
          return `Instalado no módulo "${boxLabel}" — remova do módulo antes de excluir.`;
        }
        if (
          box.electronics?.some((e) => e.id === 'seaflo_pump') &&
          (name.includes('bomba') || name.includes('seaflo'))
        ) {
          return `Instalado no módulo "${boxLabel}" — remova do módulo antes de excluir.`;
        }
        if (
          isLedApp &&
          ((box as any).isCeiling ||
            (box as any).hasCeilingLed ||
            (box as any).ceilingCladding?.enabled ||
            (box as any).ceilingConfig?.hasLed)
        ) {
          return `Instalado no módulo "${boxLabel}" (Iluminação LED) — remova do módulo antes de excluir.`;
        }
        if (box.chestItems?.some((ci) => ci.enabled !== false && namesMatchProjectItem(app.name, ci.name))) {
          return `Cadastrado no módulo "${boxLabel}" — remova do módulo antes de excluir.`;
        }
      }

      // 4. Itens cadastrados na Cabine (3D)
      if ((cabinCargoItems || []).some((ci) => ci.enabled !== false && namesMatchProjectItem(app.name, ci.name))) {
        return 'Cadastrado na Cabine (Projeto 3D) — remova do projeto antes de excluir.';
      }

      // 5. Itens cadastrados no Baú de Teto
      if (
        cargoBox?.enabled &&
        (cargoBox.items || []).some((ci) => ci.enabled !== false && namesMatchProjectItem(app.name, ci.name))
      ) {
        return 'Cadastrado no Baú de Teto — remova do baú antes de excluir.';
      }

      return null;
    },
    [nodes, internalBoxes, airConditioner, cabinCargoItems, cargoBox],
  );

  return { getLockReason };
}
