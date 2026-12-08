import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

export interface CollapsiblePanelProps {
  /** Identificador opcional para persistir o estado recolhido/expandido no localStorage */
  id?: string;
  /** Título exibido no cabeçalho da seção */
  title: React.ReactNode;
  /** Botões/badges opcionais à direita do título (cliques não alternam o colapso) */
  actions?: React.ReactNode;
  /** Conteúdo interno exibido quando expandido */
  children: React.ReactNode;
  /** Começa recolhido quando não há estado salvo */
  defaultCollapsed?: boolean;
  /** Classe CSS externa (padrão: 'panel-section') */
  className?: string;
  /** Estilo CSS externo aplicado ao contêiner */
  style?: React.CSSProperties;
  /** Estilo extra opcional do cabeçalho */
  headerStyle?: React.CSSProperties;
}

const STORAGE_PREFIX = 'doblo_panel_collapsed_';

export const CollapsiblePanel: React.FC<CollapsiblePanelProps> = ({
  id,
  title,
  actions,
  children,
  defaultCollapsed = false,
  className = 'panel-section',
  style,
  headerStyle,
}) => {
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    if (!id || typeof window === 'undefined') return defaultCollapsed;
    try {
      const saved = window.localStorage.getItem(`${STORAGE_PREFIX}${id}`);
      if (saved === 'true') return true;
      if (saved === 'false') return false;
    } catch {
      // ignora erro de localStorage
    }
    return defaultCollapsed;
  });

  const toggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev;
      if (id && typeof window !== 'undefined') {
        try {
          window.localStorage.setItem(`${STORAGE_PREFIX}${id}`, String(next));
        } catch {
          // ignora erro de localStorage
        }
      }
      return next;
    });
  };

  return (
    <div className={className} style={style}>
      <div
        role="button"
        tabIndex={0}
        aria-expanded={!collapsed}
        onClick={toggleCollapse}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            toggleCollapse();
          }
        }}
        className="section-label collapsible-panel-header"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '6px',
          height: 'auto',
          cursor: 'pointer',
          userSelect: 'none',
          marginBottom: collapsed ? 0 : undefined,
          ...headerStyle,
        }}
        title={collapsed ? 'Clique para expandir esta seção' : 'Clique para minimizar esta seção'}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: '5px', minWidth: '120px', flex: '1 1 auto' }}>
          {title}
        </span>

        <span
          style={{ display: 'inline-flex', flexWrap: 'wrap', alignItems: 'center', gap: '4px', maxWidth: '100%', marginLeft: 'auto' }}
          onClick={(e) => e.stopPropagation()}
        >
          {actions}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleCollapse();
            }}
            aria-label={collapsed ? 'Expandir seção' : 'Minimizar seção'}
            title={collapsed ? 'Expandir' : 'Minimizar'}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '2px',
              borderRadius: '4px',
              border: 'none',
              background: 'transparent',
              color: '#94a3b8',
              cursor: 'pointer',
            }}
          >
            <ChevronDown
              size={14}
              style={{
                transform: collapsed ? 'rotate(-90deg)' : 'rotate(0deg)',
                transition: 'transform 0.18s ease',
              }}
            />
          </button>
        </span>
      </div>

      {!collapsed && children}
    </div>
  );
};
