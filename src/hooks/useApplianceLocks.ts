import { useCallback, useEffect, useState } from 'react';
import { useSolar } from '../context/SolarContext';
import { dbGet } from '../data/db';
import { isSchematicConsumerNode, matchesApplianceForSchematicNode } from '../utils/electricalCatalog';
import type { ApplianceItem } from '../types';

interface SchematicNodeLite {
  data?: { catalogId?: string; label?: string; watts?: number; isSource?: boolean; isEnabled?: boolean };
}

/**
 * Impede excluir itens de consumo que já foram usados na Elétrica (esquema)
 * ou instalados nos módulos. Retorna o motivo do bloqueio (ou null se livre).
 */
export function useApplianceLocks(active = true) {
  const { internalBoxes, appliances } = useSolar();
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
      const name = app.name.trim().toLowerCase();

      // 1. Elétrica: nó do esquema vinculado a esta carga
      for (const node of nodes) {
        const d = node.data;
        if (!d?.label) continue;
        if (d.catalogId === `load_${app.id}` && d.isEnabled !== false) {
          return 'Em uso na Elétrica — remova do esquema elétrico antes de excluir.';
        }
        if (
          isSchematicConsumerNode(d) &&
          matchesApplianceForSchematicNode(app.name, d.catalogId, d.label)
        ) {
          return 'Em uso na Elétrica — remova do esquema elétrico antes de excluir.';
        }
      }

      // 2. Módulos: equipamentos instalados
      for (const box of internalBoxes || []) {
        if (box.hasFridge && (name.includes('geladeira') || name.includes('resfri') || name.includes('frigobar'))) {
          return `Instalado no módulo "${box.name ?? box.id}" — remova do módulo antes de excluir.`;
        }
        if (
          box.electronics?.some((e) => e.id === 'seaflo_pump') &&
          (name.includes('bomba') || name.includes('seaflo'))
        ) {
          return `Instalado no módulo "${box.name ?? box.id}" — remova do módulo antes de excluir.`;
        }
      }
      return null;
    },
    [nodes, internalBoxes],
  );

  return { getLockReason };
}
