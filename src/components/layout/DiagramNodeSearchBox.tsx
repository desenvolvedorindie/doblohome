import React, { useMemo, useState } from 'react';
import { useReactFlow } from '@xyflow/react';

interface DiagramNodeSearchBoxProps {
  placeholder?: string;
}

export const DiagramNodeSearchBox: React.FC<DiagramNodeSearchBoxProps> = ({
  placeholder = '🔎 Buscar no diagrama...',
}) => {
  const { getNodes, setNodes, fitView } = useReactFlow();
  const [query, setQuery] = useState('');
  const [matchIdx, setMatchIdx] = useState(0);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return getNodes().filter((n) => {
      const d = (n.data || {}) as {
        label?: string;
        subtitle?: string;
        catalogId?: string;
      };
      const text = `${d.label || ''} ${d.subtitle || ''} ${d.catalogId || ''}`.toLowerCase();
      return text.includes(q);
    });
  }, [query, getNodes]);

  const focusNode = (targetId: string) => {
    setNodes((prev) =>
      prev.map((n) => ({
        ...n,
        selected: n.id === targetId,
      }))
    );
    fitView({
      nodes: [{ id: targetId }],
      duration: 300,
      maxZoom: 1.35,
      padding: 0.45,
    });
  };

  const handleQueryChange = (val: string) => {
    setQuery(val);
    setMatchIdx(0);
    const q = val.trim().toLowerCase();
    if (!q) return;
    const first = getNodes().find((n) => {
      const d = (n.data || {}) as {
        label?: string;
        subtitle?: string;
        catalogId?: string;
      };
      const text = `${d.label || ''} ${d.subtitle || ''} ${d.catalogId || ''}`.toLowerCase();
      return text.includes(q);
    });
    if (first) {
      focusNode(first.id);
    }
  };

  const stepMatch = (delta: number) => {
    if (matches.length === 0) return;
    const nextIdx = (matchIdx + delta + matches.length) % matches.length;
    setMatchIdx(nextIdx);
    focusNode(matches[nextIdx].id);
  };

  const safeIdx = matches.length > 0 ? Math.min(matchIdx, matches.length - 1) : 0;

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
      <input
        type="text"
        value={query}
        onChange={(e) => handleQueryChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            stepMatch(e.shiftKey ? -1 : 1);
          } else if (e.key === 'Escape') {
            setQuery('');
          }
        }}
        placeholder={placeholder}
        style={{
          width: '165px',
          padding: '4px 8px',
          borderRadius: '6px',
          border: '1px solid rgba(148, 163, 184, 0.28)',
          background: 'rgba(15, 23, 42, 0.85)',
          color: '#f8fafc',
          fontSize: '11px',
          outline: 'none',
        }}
      />
      {query.trim() && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
          <span
            style={{
              fontSize: '10px',
              color: matches.length > 0 ? '#38bdf8' : '#f87171',
              fontWeight: 700,
              minWidth: '28px',
              textAlign: 'center',
            }}
          >
            {matches.length > 0 ? `${safeIdx + 1}/${matches.length}` : '0'}
          </span>
          {matches.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => stepMatch(-1)}
                title="Anterior"
                style={navBtnStyle}
              >
                ↑
              </button>
              <button
                type="button"
                onClick={() => stepMatch(1)}
                title="Próximo (Enter)"
                style={navBtnStyle}
              >
                ↓
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setQuery('')}
            title="Limpar busca"
            style={navBtnStyle}
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
};

const navBtnStyle: React.CSSProperties = {
  background: 'rgba(30, 41, 59, 0.85)',
  border: '1px solid rgba(148, 163, 184, 0.25)',
  color: '#cbd5e1',
  borderRadius: '4px',
  padding: '2px 5px',
  fontSize: '10px',
  cursor: 'pointer',
  lineHeight: 1.1,
};
