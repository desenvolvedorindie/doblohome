import React, { useEffect, useState } from 'react';
import { useSolar } from '../../context/SolarContext';
import { dbGet, dbSet } from '../../data/db';
import { SidebarResizer } from '../layout/SidebarResizer';
import { useIsLightTheme } from '../../hooks/useAppTheme';
import { isPopMotorcycleItem, isQuadricicloItem } from '../../three/CabinCargoVisualizer';
import type { PartsGroupFilter } from '../../types';

interface NavCategoryItem {
  id: PartsGroupFilter;
  icon: string;
  label: string;
  badge: string;
  visible: boolean;
  accentAmber?: boolean;
  accentSky?: boolean;
  title?: string;
}

interface LineupRowSummary {
  key: string;
  title: string;
  count: number;
}

export const BarsLineupNavSidebar: React.FC = () => {
  const {
    sceneManager,
    partsFilter,
    setPartsFilter,
    setViewMode,
    waterTank,
    awning,
    showerTent,
    airConditioner,
    cabinCargoItems,
    internalBoxes,
  } = useSolar();
  const isLight = useIsLightTheme();
  const [navWidth, setNavWidth] = useState<number>(270);
  const [woodGroupMode, setWoodGroupMode] = useState<'module' | 'category'>(() => {
    try {
      return localStorage.getItem('doblo_wood_view_mode') === 'category' ? 'category' : 'module';
    } catch {
      return 'module';
    }
  });
  const [activeModuleKey, setActiveModuleKey] = useState<string | null>(null);
  const [availableRows, setAvailableRows] = useState<LineupRowSummary[]>([]);

  useEffect(() => {
    dbGet<number>('doblo_bars_lineup_nav_width').then((saved) => {
      if (typeof saved === 'number' && saved >= 220 && saved <= 480) {
        setNavWidth(saved);
      }
    });
  }, []);

  const handleSetNavWidth = (next: number) => {
    setNavWidth(next);
    void dbSet('doblo_bars_lineup_nav_width', next);
  };

  useEffect(() => {
    setActiveModuleKey(sceneManager?.barsModuleFilter ?? null);
    if (!sceneManager) {
      setAvailableRows([]);
      return;
    }
    if (sceneManager.viewMode === 'bars_lineup' && sceneManager.currentLineupFilter !== partsFilter) {
      sceneManager.setBarsLineupFilter(partsFilter);
    }
    const rows = sceneManager.barsLineupGroup?.userData?.availableRows;
    setAvailableRows(Array.isArray(rows) ? [...rows] : []);
  }, [sceneManager, partsFilter, woodGroupMode, internalBoxes, waterTank.enabled, awning.enabled, showerTent.enabled, airConditioner.enabled, cabinCargoItems]);

  const handleGroupModeChange = (mode: 'module' | 'category') => {
    setWoodGroupMode(mode);
    setActiveModuleKey(null);
    try {
      localStorage.setItem('doblo_wood_view_mode', mode);
      localStorage.removeItem('doblo_bars_module_filter');
    } catch { }
    void dbSet('doblo_wood_view_mode', mode);
    void dbSet('doblo_bars_module_filter', null);
    if (sceneManager) {
      sceneManager.setWoodLineupGroupMode(mode);
      const rows = sceneManager.barsLineupGroup?.userData?.availableRows;
      setAvailableRows(Array.isArray(rows) ? [...rows] : []);
    }
  };

  const handleSelectModule = (moduleKey: string | null) => {
    setActiveModuleKey(moduleKey);
    try {
      if (moduleKey) {
        localStorage.setItem('doblo_bars_module_filter', moduleKey);
      } else {
        localStorage.removeItem('doblo_bars_module_filter');
      }
    } catch { }
    void dbSet('doblo_bars_module_filter', moduleKey);
    sceneManager?.setBarsModuleFilter(moduleKey);
  };

  const trailerEnabled = cabinCargoItems.some(
    (item) => isPopMotorcycleItem(item) || isQuadricicloItem(item),
  );

  const items: NavCategoryItem[] = [
    { id: 'all', icon: '🧩', label: 'Todas as Peças', badge: 'Geral 3D', visible: true },
    { id: 'wood', icon: '🪵', label: 'Madeira', badge: 'Módulos / Móveis', visible: true },
    { id: 'upholstery', icon: '🛏️', label: 'Colchão', badge: 'Espumas D33', visible: true },
    { id: 'metal', icon: '🔩', label: 'Rack', badge: 'Perfis Metálicos', visible: true },
    {
      id: 'pvc',
      icon: '💧',
      label: 'Canos PVC',
      badge: "Caixa d'Água U",
      visible: waterTank.enabled,
    },
    {
      id: 'awning',
      icon: '⛺',
      label: 'Toldo',
      badge: 'Overland 270°',
      visible: awning.enabled,
      accentAmber: true,
    },
    {
      id: 'shower_tent',
      icon: '🚿',
      label: 'Banheiro',
      badge: 'Lado Oposto',
      visible: showerTent.enabled,
      accentSky: true,
    },
    {
      id: 'air_conditioner',
      icon: '❄️',
      label: 'Ar Condicionado',
      badge: 'Alum. 10×10 + ACM',
      visible: airConditioner.enabled,
    },
    {
      id: 'trailer',
      icon: '🏍️',
      label: 'Reboque Misto',
      badge: 'Quad + Moto',
      visible: trailerEnabled,
    },
    {
      id: 'cork',
      icon: '🪵',
      label: 'Cortiça',
      badge: 'Filetes 1mm',
      visible: true,
      accentAmber: true,
    },
  ];

  const rowStyle: React.CSSProperties = {
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    fontSize: '11px',
    padding: '6px 10px',
    fontWeight: 700,
    borderRadius: '6px',
  };

  const badgeStyle: React.CSSProperties = {
    fontSize: '9.5px',
    opacity: 0.9,
    background: 'rgba(0, 0, 0, 0.25)',
    padding: '1px 6px',
    borderRadius: '10px',
  };

  return (
    <aside
      style={{
        position: 'relative',
        width: navWidth,
        flexShrink: 0,
        borderRight: isLight ? '1px solid #cbd5e1' : '1px solid var(--border-color)',
        background: isLight ? '#f8fafc' : 'var(--bg-surface)',
        display: 'flex',
        flexDirection: 'column',
        minHeight: 0,
      }}
    >
      <SidebarResizer
        side="left"
        width={navWidth}
        setWidth={handleSetNavWidth}
        minWidth={220}
        maxWidth={480}
      />
      <div
        style={{
          padding: '10px 12px',
          borderBottom: isLight ? '1px solid #cbd5e1' : '1px solid var(--border-color)',
        }}
      >
        <div
          style={{
            fontSize: 11,
            fontWeight: 700,
            color: 'var(--text-muted)',
            textTransform: 'uppercase',
            letterSpacing: '0.04em',
          }}
        >
          Separar Peças 3D
        </div>
      </div>

      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '10px',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '4px',
            background: isLight ? '#f1f5f9' : 'rgba(15, 23, 42, 0.7)',
            border: isLight ? '1px solid #cbd5e1' : 'none',
            padding: '5px',
            borderRadius: '8px',
          }}
        >
          {items
            .filter((item) => item.visible)
            .map((item) => {
              const isActive = partsFilter === item.id;
              const activeClass =
                isActive && item.accentAmber ? 'active accent-amber' : isActive ? 'active primary' : '';
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`btn-compact ${activeClass}`}
                  onClick={() => {
                    setActiveModuleKey(null);
                    setPartsFilter(item.id);
                  }}
                  style={{
                    ...rowStyle,
                    borderColor: isActive && item.accentAmber
                      ? '#f59e0b'
                      : isActive && item.accentSky
                        ? '#38bdf8'
                        : undefined,
                    color: isActive && item.accentAmber
                      ? '#fbbf24'
                      : isActive && item.accentSky
                        ? '#7dd3fc'
                        : undefined,
                  }}
                  title={item.title}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <span>{item.icon}</span>
                    <span>{item.label}</span>
                  </span>
                  <span style={badgeStyle}>{item.badge}</span>
                </button>
              );
            })}
        </div>

        {/* Agrupamento por Módulo vs Espessura */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <div
            style={{
              fontSize: 10.5,
              fontWeight: 700,
              color: 'var(--text-muted)',
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
              padding: '0 2px',
            }}
          >
            Agrupamento na Bancada
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '5px' }}>
            <button
              type="button"
              className={`btn-compact ${woodGroupMode === 'module' ? 'active primary' : ''}`}
              onClick={() => handleGroupModeChange('module')}
              style={{ fontSize: '10.5px', padding: '5px 6px', fontWeight: 700, justifyContent: 'center' }}
            >
              📦 Por Módulo
            </button>
            <button
              type="button"
              className={`btn-compact ${woodGroupMode === 'category' ? 'active primary' : ''}`}
              onClick={() => handleGroupModeChange('category')}
              style={{ fontSize: '10.5px', padding: '5px 6px', fontWeight: 700, justifyContent: 'center' }}
            >
              🪵 Por Espessura
            </button>
          </div>
        </div>

        {/* Navegação rápida por Módulo / Fileira */}
        {availableRows.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
            <div
              style={{
                fontSize: 10.5,
                fontWeight: 700,
                color: 'var(--text-muted)',
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                padding: '0 2px',
              }}
            >
              {woodGroupMode === 'module' ? 'Separar por Módulo' : 'Separar por Grupo'} ({availableRows.length})
            </div>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '3px',
                background: isLight ? '#f1f5f9' : 'rgba(15, 23, 42, 0.7)',
                border: isLight ? '1px solid #cbd5e1' : 'none',
                padding: '5px',
                borderRadius: '8px',
              }}
            >
              <button
                type="button"
                className={`btn-compact ${activeModuleKey === null ? 'active primary' : ''}`}
                onClick={() => handleSelectModule(null)}
                style={{ ...rowStyle, padding: '5px 8px', fontSize: '10.5px' }}
              >
                <span>📋 Todos ({availableRows.reduce((s, r) => s + r.count, 0)})</span>
                <span style={badgeStyle}>Visão Geral</span>
              </button>
              {availableRows.map((row) => {
                const isRowActive = activeModuleKey === row.key;
                return (
                  <button
                    key={row.key}
                    type="button"
                    className={`btn-compact ${isRowActive ? 'active primary' : ''}`}
                    onClick={() => handleSelectModule(isRowActive ? null : row.key)}
                    style={{ ...rowStyle, padding: '5px 8px', fontSize: '10.5px', textAlign: 'left' }}
                    title={row.title}
                  >
                    <span
                      style={{
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        minWidth: 0,
                      }}
                    >
                      {row.title}
                    </span>
                    <span style={{ ...badgeStyle, flexShrink: 0 }}>{row.count}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <button
          type="button"
          className="btn-compact primary"
          onClick={() => setViewMode('cutting_plan')}
          style={{
            width: '100%',
            fontSize: '11px',
            padding: '7px 10px',
            fontWeight: 700,
            justifyContent: 'center',
          }}
        >
          📐 Abrir Plano de Corte
        </button>
      </div>
    </aside>
  );
};
