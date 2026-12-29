import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Circle, Search, Wrench } from 'lucide-react';
import { useSolar } from '../../context/SolarContext';
import { useProject } from '../../context/ProjectContext';
import { useIsLightTheme } from '../../hooks/useAppTheme';
import { isPopMotorcycleItem } from '../../three/CabinCargoVisualizer';
import { buildToolsCatalog, TOOL_CATEGORIES, ToolCategory } from './toolsCatalog';

const STORAGE_PREFIX = 'doblo_studio_owned_tools_v1_';

export const ToolsWorkspace: React.FC = () => {
  const {
    structureMaterial,
    internalBoxes,
    awning,
    airConditioner,
    waterTank,
    underbodyWaterTank,
    b2bCharger,
    cabinCargoItems,
  } = useSolar();
  const { currentProject } = useProject();
  const isLight = useIsLightTheme();
  const projectId = currentProject?.id || 'default';
  const storageKey = `${STORAGE_PREFIX}${projectId}`;

  const [categoryFilter, setCategoryFilter] = useState<'Todas' | ToolCategory>('Todas');
  const [search, setSearch] = useState('');
  const [ownedIds, setOwnedIds] = useState<Record<string, boolean>>(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      setOwnedIds(raw ? (JSON.parse(raw) as Record<string, boolean>) : {});
    } catch {
      setOwnedIds({});
    }
  }, [storageKey]);

  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(ownedIds));
    } catch {
      // ignora erro de cota
    }
  }, [storageKey, ownedIds]);

  const isAluminum = structureMaterial === 'aluminum';
  const structureMaterialLabel = isAluminum ? 'Alumínio Estrutural' : 'Metalon (Aço Carbono)';
  const waterSystemEnabled = Boolean(waterTank?.enabled || underbodyWaterTank?.enabled);
  const hasMotoTrailer = useMemo(
    () => (cabinCargoItems || []).some((item) => isPopMotorcycleItem(item)),
    [cabinCargoItems]
  );

  const tools = useMemo(
    () =>
      buildToolsCatalog({
        structureMaterialLabel,
        isAluminum,
        internalBoxCount: internalBoxes.length,
        awningEnabled: Boolean(awning?.enabled),
        airConditionerEnabled: Boolean(airConditioner?.enabled),
        waterSystemEnabled,
        b2bEnabled: Boolean(b2bCharger?.enabled),
        hasMotoTrailer,
      }),
    [
      structureMaterialLabel,
      isAluminum,
      internalBoxes.length,
      awning?.enabled,
      airConditioner?.enabled,
      waterSystemEnabled,
      b2bCharger?.enabled,
      hasMotoTrailer,
    ]
  );

  const filteredTools = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tools.filter((t) => {
      if (categoryFilter !== 'Todas' && t.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.spec.toLowerCase().includes(q) ||
        t.usedIn.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q)
      );
    });
  }, [tools, categoryFilter, search]);

  const ownedCount = tools.filter((t) => ownedIds[t.id]).length;
  const missingCount = tools.length - ownedCount;

  const toggleOwned = (id: string) => {
    setOwnedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const cardBg = isLight ? '#ffffff' : 'rgba(15, 23, 42, 0.78)';
  const borderCol = isLight ? '#cbd5e1' : 'rgba(148, 163, 184, 0.2)';
  const rowHover = isLight ? '#f8fafc' : 'rgba(30, 41, 59, 0.45)';

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        flex: 1,
        width: '100%',
        height: '100%',
        padding: 18,
        gap: 14,
        overflow: 'auto',
        background: 'var(--bg-primary)',
        color: 'var(--text-main)',
      }}
    >
      {/* KPI Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: 12,
        }}
      >
        <div
          style={{
            background: cardBg,
            border: `1px solid ${borderCol}`,
            borderRadius: 10,
            padding: '12px 14px',
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
          }}
        >
          <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
            Ferramentas do Projeto
          </span>
          <span style={{ fontSize: 22, fontWeight: 800, color: 'var(--primary)' }}>
            {tools.length} itens
          </span>
          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
            Lista completa para serralheria, marcenaria, elétrica e hidráulica
          </span>
        </div>

        <div
          style={{
            background: cardBg,
            border: `1px solid ${borderCol}`,
            borderRadius: 10,
            padding: '12px 14px',
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
          }}
        >
          <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
            Já Tenho
          </span>
          <span style={{ fontSize: 22, fontWeight: 800, color: 'var(--accent-green)' }}>
            {ownedCount}
          </span>
          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
            {tools.length > 0 ? `${Math.round((ownedCount / tools.length) * 100)}% do checklist` : '0%'}
          </span>
        </div>

        <div
          style={{
            background: cardBg,
            border: `1px solid ${borderCol}`,
            borderRadius: 10,
            padding: '12px 14px',
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
          }}
        >
          <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
            Faltam / Providenciar
          </span>
          <span
            style={{
              fontSize: 22,
              fontWeight: 800,
              color: missingCount > 0 ? 'var(--accent-solar)' : 'var(--accent-green)',
            }}
          >
            {missingCount}
          </span>
          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
            {missingCount > 0 ? 'Itens pendentes para compra/empréstimo' : 'Tudo pronto para montar'}
          </span>
        </div>

        <div
          style={{
            background: cardBg,
            border: `1px solid ${borderCol}`,
            borderRadius: 10,
            padding: '12px 14px',
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
          }}
        >
          <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
            Configuração Ativa
          </span>
          <span style={{ fontSize: 13, fontWeight: 600, lineHeight: 1.4 }}>
            {[
              structureMaterialLabel,
              internalBoxes.length > 0 ? `${internalBoxes.length} Módulos` : null,
              awning?.enabled ? 'Toldo 270°' : null,
              airConditioner?.enabled ? 'Clima Teto' : null,
              waterSystemEnabled ? 'Hidráulica' : null,
              b2bCharger?.enabled ? 'B2B' : null,
              hasMotoTrailer ? 'Reboque Moto' : null,
            ]
              .filter(Boolean)
              .join(' • ')}
          </span>
        </div>
      </div>

      {/* Main Table Card */}
      <div
        style={{
          background: cardBg,
          border: `1px solid ${borderCol}`,
          borderRadius: 12,
          padding: 16,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
            marginBottom: 14,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 14 }}>
            <Wrench size={16} color="var(--accent-solar)" />
            <span>Lista de Ferramentas para Montagem Completa</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
              {TOOL_CATEGORIES.map((cat) => {
                const active = categoryFilter === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    className={`btn-compact ${active ? 'primary active' : ''}`}
                    onClick={() => setCategoryFilter(cat)}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                background: isLight ? '#f1f5f9' : 'rgba(15, 23, 42, 0.9)',
                border: `1px solid ${borderCol}`,
                borderRadius: 6,
                padding: '4px 9px',
              }}
            >
              <Search size={13} color="var(--text-muted)" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filtrar ferramenta..."
                style={{
                  background: 'transparent',
                  border: 'none',
                  outline: 'none',
                  color: 'var(--text-main)',
                  fontSize: '0.78rem',
                  width: 160,
                }}
              />
            </div>
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: `1px solid ${borderCol}`, textAlign: 'left', color: 'var(--text-muted)', fontSize: 11, textTransform: 'uppercase' }}>
                <th style={{ padding: '8px 10px', width: 72 }}>Tenho</th>
                <th style={{ padding: '8px 10px' }}>Ferramenta</th>
                <th style={{ padding: '8px 10px' }}>Categoria</th>
                <th style={{ padding: '8px 10px' }}>Especificação</th>
                <th style={{ padding: '8px 10px' }}>Onde é Usada</th>
              </tr>
            </thead>
            <tbody>
              {filteredTools.map((tool) => {
                const owned = Boolean(ownedIds[tool.id]);
                return (
                  <tr
                    key={tool.id}
                    onClick={() => toggleOwned(tool.id)}
                    style={{
                      cursor: 'pointer',
                      opacity: owned ? 0.62 : 1,
                      borderBottom: `1px solid ${borderCol}`,
                      transition: 'background 0.15s',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = rowHover;
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = 'transparent';
                    }}
                  >
                    <td style={{ padding: '9px 10px' }}>
                      <button
                        type="button"
                        className="btn-compact"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleOwned(tool.id);
                        }}
                        title={owned ? 'Marcar como pendente' : 'Marcar como já tenho'}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          borderColor: owned ? 'var(--accent-green)' : undefined,
                          color: owned ? 'var(--accent-green)' : undefined,
                        }}
                      >
                        {owned ? <CheckCircle2 size={14} /> : <Circle size={14} />}
                      </button>
                    </td>
                    <td style={{ padding: '9px 10px', fontWeight: 600, textDecoration: owned ? 'line-through' : 'none' }}>
                      {tool.name}
                    </td>
                    <td style={{ padding: '9px 10px' }}>
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 600,
                          padding: '2px 8px',
                          borderRadius: 999,
                          background: isLight ? '#e2e8f0' : 'rgba(56, 189, 248, 0.12)',
                          color: isLight ? '#334155' : '#7dd3fc',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {tool.category}
                      </span>
                    </td>
                    <td style={{ padding: '9px 10px', fontFamily: 'var(--font-mono)', fontSize: '0.76rem' }}>
                      {tool.spec}
                    </td>
                    <td style={{ padding: '9px 10px', color: 'var(--text-muted)', fontSize: '0.78rem' }}>
                      {tool.usedIn}
                    </td>
                  </tr>
                );
              })}
              {filteredTools.length === 0 && (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 24 }}>
                    Nenhuma ferramenta encontrada para este filtro.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
