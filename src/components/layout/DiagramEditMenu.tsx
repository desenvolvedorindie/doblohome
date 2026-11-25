import React, { useEffect, useRef, useState } from 'react';

export interface DiagramEditMenuProps {
  canUndo: boolean;
  canRedo: boolean;
  hasSelection: boolean;
  hasClipboard: boolean;
  hasNodes: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onCopy: () => void;
  onCut: () => void;
  onPaste: () => void;
  onSelectAll: () => void;
}

const UndoSvg = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 14L4 9l5-5" />
    <path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5v0a5.5 5.5 0 0 1-5.5 5.5H11" />
  </svg>
);

const RedoSvg = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
    <path d="M15 14l5-5-5-5" />
    <path d="M20 9H9.5A5.5 5.5 0 0 0 4 14.5v0A5.5 5.5 0 0 0 9.5 20H13" />
  </svg>
);

const CopySvg = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
  </svg>
);

const CutSvg = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="6" cy="6" r="3" />
    <circle cx="6" cy="18" r="3" />
    <line x1="20" y1="4" x2="8.12" y2="15.88" />
    <line x1="14.47" y1="14.48" x2="20" y2="20" />
    <line x1="8.12" y1="8.12" x2="12" y2="12" />
  </svg>
);

const PasteSvg = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
    <rect x="8" y="2" width="8" height="4" rx="1" ry="1" />
    <path d="M11 14h5" />
    <path d="M14 11l3 3-3 3" />
  </svg>
);

const SelectAllSvg = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="3" width="18" height="18" rx="2" strokeDasharray="3 2" />
    <polyline points="9 12 11 14 15 10" />
  </svg>
);

export const DiagramEditMenu: React.FC<DiagramEditMenuProps> = ({
  canUndo,
  canRedo,
  hasSelection,
  hasClipboard,
  hasNodes,
  onUndo,
  onRedo,
  onCopy,
  onCut,
  onPaste,
  onSelectAll
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const runAction = (fn: () => void, disabled: boolean) => {
    if (disabled) return;
    fn();
    setOpen(false);
  };

  const renderMenuItem = (
    label: string,
    shortcut: string,
    icon: React.ReactNode,
    onClick: () => void,
    disabled: boolean
  ) => (
    <button
      type="button"
      disabled={disabled}
      onClick={() => runAction(onClick, disabled)}
      style={{
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '16px',
        padding: '7px 11px',
        background: 'transparent',
        border: 'none',
        borderRadius: '6px',
        color: disabled ? 'rgba(148, 163, 184, 0.42)' : '#e2e8f0',
        cursor: disabled ? 'not-allowed' : 'pointer',
        fontSize: '12px',
        fontWeight: 500,
        textAlign: 'left',
        transition: 'background 0.12s ease'
      }}
      onMouseEnter={(e) => {
        if (!disabled) {
          e.currentTarget.style.background = 'rgba(56, 189, 248, 0.14)';
        }
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = 'transparent';
      }}
    >
      <span style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', opacity: disabled ? 0.5 : 0.9 }}>
          {icon}
        </span>
        <span>{label}</span>
      </span>
      <span
        style={{
          fontSize: '10.5px',
          fontFamily: 'var(--font-mono)',
          color: disabled ? 'rgba(148, 163, 184, 0.35)' : '#94a3b8'
        }}
      >
        {shortcut}
      </span>
    </button>
  );

  return (
    <div
      ref={containerRef}
      style={{
        position: 'relative',
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px'
      }}
    >
      <button
        type="button"
        className={`btn-compact ${open ? 'active primary' : ''}`}
        onClick={() => setOpen((prev) => !prev)}
        style={{
          fontSize: '10.5px',
          padding: '4px 9px',
          display: 'inline-flex',
          alignItems: 'center',
          gap: '4px',
          fontWeight: 600
        }}
        title="Menu Editar (Desfazer, Refazer, Copiar, Recortar, Colar)"
      >
        <span>Editar</span>
        <span style={{ fontSize: '9px', opacity: 0.75 }}>{open ? '▴' : '▾'}</span>
      </button>

      <button
        type="button"
        className="btn-compact"
        disabled={!canUndo}
        onClick={onUndo}
        style={{
          padding: '4px 6px',
          display: 'inline-flex',
          alignItems: 'center',
          opacity: canUndo ? 1 : 0.38,
          cursor: canUndo ? 'pointer' : 'not-allowed'
        }}
        title="Desfazer (Ctrl+Z)"
      >
        <UndoSvg />
      </button>

      <button
        type="button"
        className="btn-compact"
        disabled={!canRedo}
        onClick={onRedo}
        style={{
          padding: '4px 6px',
          display: 'inline-flex',
          alignItems: 'center',
          opacity: canRedo ? 1 : 0.38,
          cursor: canRedo ? 'pointer' : 'not-allowed'
        }}
        title="Refazer (Ctrl+Shift+Z)"
      >
        <RedoSvg />
      </button>

      {open && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 6px)',
            left: 0,
            minWidth: '215px',
            padding: '5px',
            borderRadius: '10px',
            background: 'rgba(15, 23, 42, 0.97)',
            border: '1px solid rgba(148, 163, 184, 0.25)',
            boxShadow: '0 12px 30px rgba(0, 0, 0, 0.45)',
            backdropFilter: 'blur(12px)',
            zIndex: 100
          }}
        >
          {renderMenuItem('Desfazer', 'Ctrl+Z', <UndoSvg />, onUndo, !canUndo)}
          {renderMenuItem('Refazer', 'Ctrl+Shift+Z', <RedoSvg />, onRedo, !canRedo)}

          <div
            style={{
              height: '1px',
              background: 'rgba(148, 163, 184, 0.18)',
              margin: '4px 6px'
            }}
          />

          {renderMenuItem('Copiar', 'Ctrl+C', <CopySvg />, onCopy, !hasSelection)}
          {renderMenuItem('Recortar', 'Ctrl+X', <CutSvg />, onCut, !hasSelection)}
          {renderMenuItem('Colar', 'Ctrl+V', <PasteSvg />, onPaste, !hasClipboard)}

          <div
            style={{
              height: '1px',
              background: 'rgba(148, 163, 184, 0.18)',
              margin: '4px 6px'
            }}
          />

          {renderMenuItem('Selecionar Tudo', 'Ctrl+A', <SelectAllSvg />, onSelectAll, !hasNodes)}
        </div>
      )}
    </div>
  );
};
