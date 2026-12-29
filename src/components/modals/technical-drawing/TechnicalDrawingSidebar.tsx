import React from 'react';
import { ModulePiecesSummary } from '../../../utils/woodUtils';
import { ChevronsLeftIcon } from '../../layout/IdeIcons';

export interface TechnicalDrawingSidebarProps {
  isLight: boolean;
  isWhite: boolean;
  sbBg: string;
  sbBorderRight: string;
  sbCardBg: string;
  sbInsetBg: string;
  sbText: string;
  sbMuted: string;
  sbLabel: string;
  sbAccent: string;
  sbBadge: {
    sky: { bg: string; fg: string };
    amber: { bg: string; fg: string };
    green: { bg: string; fg: string };
    violet: { bg: string; fg: string };
  };
  activeSheet: string;
  setActiveSheet: (s: string) => void;
  totalSheetsCount: number;
  hasAwningSheet: boolean;
  awningSheetNum: number;
  awningBagSheetNum: number;
  hasShowerTentSheet: boolean;
  showerTentSheetNum: number;
  showerTotalWeightKg: number;
  moduleSummaries: { modules: ModulePiecesSummary[] };
  moduleBaseSheetNum: number;
  drawerOpen: boolean;
  setDrawerOpen: (v: boolean) => void;
  slideStrokeMm: number;
  setThemeMode: (m: 'blueprint' | 'white') => void;
  zoomScale: number;
  setZoomScale: React.Dispatch<React.SetStateAction<number>>;
  toggleLeft: () => void;
  handlePrint: () => void;
  rackWidthMm: number;
  totalHeightMm: number;
  calhaSpanMm: number;
  materialName: string;
  panelLengthMm: number;
  panelWidthMm: number;
  structureWeightKg: number;
}

export const TechnicalDrawingSidebar: React.FC<TechnicalDrawingSidebarProps> = ({
  isLight,
  isWhite,
  sbBg,
  sbBorderRight,
  sbCardBg,
  sbInsetBg,
  sbText,
  sbMuted,
  sbLabel,
  sbAccent,
  sbBadge,
  activeSheet,
  setActiveSheet,
  totalSheetsCount,
  hasAwningSheet,
  awningSheetNum,
  awningBagSheetNum,
  hasShowerTentSheet,
  showerTentSheetNum,
  showerTotalWeightKg,
  moduleSummaries,
  moduleBaseSheetNum,
  drawerOpen,
  setDrawerOpen,
  slideStrokeMm,
  setThemeMode,
  zoomScale,
  setZoomScale,
  toggleLeft,
  handlePrint,
  rackWidthMm,
  totalHeightMm,
  calhaSpanMm,
  materialName,
  panelLengthMm,
  panelWidthMm,
  structureWeightKg,
}) => (
  <aside
    className="technical-drawing-sidebar"
    style={{
      width: '320px',
      minWidth: '320px',
      maxWidth: '360px',
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      background: sbBg,
      backdropFilter: 'blur(16px)',
      borderRight: sbBorderRight,
      boxShadow: isLight ? '4px 0 16px rgba(15, 23, 42, 0.08)' : '8px 0 24px rgba(0, 0, 0, 0.45)',
      overflowY: 'auto',
      padding: '14px 12px',
      gap: '12px',
      boxSizing: 'border-box',
      zIndex: 20,
    }}
  >
    {/* 1. Header do Painel */}
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingBottom: '12px',
        borderBottom: '1px solid rgba(56, 189, 248, 0.2)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <div
          style={{
            width: '34px',
            height: '34px',
            borderRadius: '8px',
            background: 'linear-gradient(135deg, rgba(14, 165, 233, 0.25), rgba(2, 132, 199, 0.1))',
            border: '1.5px solid rgba(56, 189, 248, 0.45)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '18px',
            boxShadow: '0 0 10px rgba(56, 189, 248, 0.25)',
          }}
        >
          📐
        </div>
        <div>
          <div style={{ fontSize: '13px', fontWeight: 800, color: sbText }}>Prancha Técnica CAD</div>
          <div style={{ fontSize: '9.5px', color: sbAccent, fontWeight: 700 }}>NBR 10067 • 1º DIEDRO ISO 128</div>
        </div>
      </div>
      <button
        type="button"
        onClick={toggleLeft}
        className="ide-activity-collapse-btn open"
        title="Recolher Painel Lateral"
        style={{
          background: 'rgba(255, 255, 255, 0.05)',
          border: '1px solid rgba(148, 163, 184, 0.2)',
          color: sbMuted,
          cursor: 'pointer',
          padding: '5px 7px',
          borderRadius: '6px',
        }}
      >
        <ChevronsLeftIcon size={14} />
      </button>
    </div>

    {/* 2. Seleção de Folha ABNT */}
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
      <span style={{ fontSize: '10px', fontWeight: 800, color: sbLabel, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
        📄 Folhas da Prancha (ABNT)
      </span>
      <button
        type="button"
        onClick={() => setActiveSheet('rack')}
        style={{
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          gap: '3px',
          padding: '8px 10px',
          borderRadius: '8px',
          border: activeSheet === 'rack' ? '1.5px solid #38bdf8' : '1px solid rgba(148, 163, 184, 0.15)',
          background: activeSheet === 'rack' ? 'linear-gradient(135deg, rgba(2, 132, 199, 0.4), rgba(3, 105, 161, 0.6))' : sbCardBg,
          color: activeSheet === 'rack' ? '#ffffff' : sbMuted,
          cursor: 'pointer',
          textAlign: 'left',
          boxShadow: activeSheet === 'rack' ? '0 2px 10px rgba(2, 132, 199, 0.35)' : 'none',
          transition: 'all 0.15s ease',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontWeight: 800, fontSize: '11.5px', color: activeSheet === 'rack' ? '#ffffff' : sbText }}>
            🏢 Folha 01: Rack & Bandeja
          </span>
          <span style={{ fontSize: '9px', padding: '1px 5px', borderRadius: '4px', background: sbBadge.sky.bg, color: sbBadge.sky.fg, fontWeight: 700 }}>
            FOLHA 1/{totalSheetsCount}
          </span>
        </div>
        <span style={{ fontSize: '9.5px', color: activeSheet === 'rack' ? '#bae6fd' : sbLabel, lineHeight: 1.3 }}>
          Isométrica Cotada, Corte A-A, Elevação, Planta Baixa e Trilhos
        </span>
      </button>

      {hasAwningSheet && (
        <>
          <button
            type="button"
            onClick={() => setActiveSheet('awning')}
            style={{
              width: '100%',
              display: 'flex',
              flexDirection: 'column',
              gap: '3px',
              padding: '8px 10px',
              borderRadius: '8px',
              border: activeSheet === 'awning' ? '1.5px solid #f59e0b' : '1px solid rgba(148, 163, 184, 0.15)',
              background: activeSheet === 'awning' ? 'linear-gradient(135deg, rgba(245, 158, 11, 0.35), rgba(217, 119, 6, 0.55))' : sbCardBg,
              color: activeSheet === 'awning' ? '#ffffff' : sbMuted,
              cursor: 'pointer',
              textAlign: 'left',
              boxShadow: activeSheet === 'awning' ? '0 2px 10px rgba(245, 158, 11, 0.35)' : 'none',
              transition: 'all 0.15s ease',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontWeight: 800, fontSize: '11.5px', color: activeSheet === 'awning' ? '#ffffff' : sbText }}>
                ⛺ Folha {String(awningSheetNum).padStart(2, '0')}: Toldo & Tecido
              </span>
              <span style={{ fontSize: '9px', padding: '1px 5px', borderRadius: '4px', background: sbBadge.amber.bg, color: sbBadge.amber.fg, fontWeight: 700 }}>
                FOLHA {awningSheetNum}/{totalSheetsCount}
              </span>
            </div>
            <span style={{ fontSize: '9.5px', color: activeSheet === 'awning' ? '#fde68a' : sbLabel, lineHeight: 1.3 }}>
              Toldo Retrátil 270°, Postes de Solo e Gabarito de Corte da Lona
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSheet('awning_bag')}
            style={{
              width: '100%',
              display: 'flex',
              flexDirection: 'column',
              gap: '3px',
              padding: '8px 10px',
              borderRadius: '8px',
              border: activeSheet === 'awning_bag' ? '1.5px solid #10b981' : '1px solid rgba(148, 163, 184, 0.15)',
              background: activeSheet === 'awning_bag' ? 'linear-gradient(135deg, rgba(16, 185, 129, 0.35), rgba(5, 150, 105, 0.55))' : sbCardBg,
              color: activeSheet === 'awning_bag' ? '#ffffff' : sbMuted,
              cursor: 'pointer',
              textAlign: 'left',
              boxShadow: activeSheet === 'awning_bag' ? '0 2px 10px rgba(16, 185, 129, 0.35)' : 'none',
              transition: 'all 0.15s ease',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontWeight: 800, fontSize: '11.5px', color: activeSheet === 'awning_bag' ? '#ffffff' : sbText }}>
                🎒 Folha {String(awningBagSheetNum).padStart(2, '0')}: Bolsa do Toldo
              </span>
              <span style={{ fontSize: '9px', padding: '1px 5px', borderRadius: '4px', background: sbBadge.green.bg, color: sbBadge.green.fg, fontWeight: 700 }}>
                FOLHA {awningBagSheetNum}/{totalSheetsCount}
              </span>
            </div>
            <span style={{ fontSize: '9.5px', color: activeSheet === 'awning_bag' ? '#a7f3d0' : sbLabel, lineHeight: 1.3 }}>
              Planificação da Capa, Cabeceiras, Zíper e Roteiro de Costura
            </span>
          </button>
        </>
      )}

      {hasShowerTentSheet && (
        <button
          type="button"
          onClick={() => setActiveSheet('shower_tent')}
          style={{
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            gap: '3px',
            padding: '8px 10px',
            borderRadius: '8px',
            border: activeSheet === 'shower_tent' ? '1.5px solid #38bdf8' : '1px solid rgba(148, 163, 184, 0.15)',
            background: activeSheet === 'shower_tent' ? 'linear-gradient(135deg, rgba(14, 165, 233, 0.35), rgba(2, 132, 199, 0.55))' : sbCardBg,
            color: activeSheet === 'shower_tent' ? '#ffffff' : sbMuted,
            cursor: 'pointer',
            textAlign: 'left',
            boxShadow: activeSheet === 'shower_tent' ? '0 2px 10px rgba(14, 165, 233, 0.35)' : 'none',
            transition: 'all 0.15s ease',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontWeight: 800, fontSize: '11.5px', color: activeSheet === 'shower_tent' ? '#ffffff' : sbText }}>
              🚿 Folha {String(showerTentSheetNum).padStart(2, '0')}: Banheiro Dobrável
            </span>
            <span style={{ fontSize: '9px', padding: '1px 5px', borderRadius: '4px', background: sbBadge.sky.bg, color: sbBadge.sky.fg, fontWeight: 700 }}>
              FOLHA {showerTentSheetNum}/{totalSheetsCount}
            </span>
          </div>
          <span style={{ fontSize: '9.5px', color: activeSheet === 'shower_tent' ? '#bae6fd' : sbLabel, lineHeight: 1.3 }}>
            2 Braços Dobráveis 90°, Cortina c/ Alças, Bolsa e Peças ({showerTotalWeightKg} kg)
          </span>
        </button>
      )}

      {moduleSummaries.modules.map((mod, mIdx) => {
        const sheetKey = `module:${mod.moduleId}`;
        const isAct = activeSheet === sheetKey;
        const sheetNum = moduleBaseSheetNum + mIdx;
        const paddedNum = String(sheetNum).padStart(2, '0');
        return (
          <button
            key={mod.moduleId}
            type="button"
            onClick={() => setActiveSheet(sheetKey)}
            style={{
              width: '100%',
              display: 'flex',
              flexDirection: 'column',
              gap: '3px',
              padding: '7px 10px',
              borderRadius: '8px',
              border: isAct ? '1.5px solid #a78bfa' : '1px solid rgba(148, 163, 184, 0.15)',
              background: isAct ? 'linear-gradient(135deg, rgba(139, 92, 246, 0.35), rgba(109, 40, 217, 0.55))' : sbCardBg,
              color: isAct ? '#ffffff' : sbMuted,
              cursor: 'pointer',
              textAlign: 'left',
              boxShadow: isAct ? '0 2px 10px rgba(139, 92, 246, 0.35)' : 'none',
              transition: 'all 0.15s ease',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '4px' }}>
              <span style={{ fontWeight: 800, fontSize: '11px', color: isAct ? '#ffffff' : sbText, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                📦 Folha {paddedNum}: {mod.moduleName}
              </span>
              <span style={{ fontSize: '8.5px', padding: '1px 5px', borderRadius: '4px', background: sbBadge.violet.bg, color: sbBadge.violet.fg, fontWeight: 700, flexShrink: 0 }}>
                {sheetNum}/{totalSheetsCount}
              </span>
            </div>
            <span style={{ fontSize: '9px', color: isAct ? '#ddd6fe' : sbLabel, lineHeight: 1.25 }}>
              {mod.dimensions ? `${mod.dimensions.widthMm}×${mod.dimensions.lengthMm}×${mod.dimensions.heightMm}mm • ` : ''}
              {mod.totalWoodPieces} pç madeira • {mod.totalConnectors} cant.
            </span>
          </button>
        );
      })}
    </div>

    {/* 3. Posição da Bandeja (Folha 1) */}
    {activeSheet === 'rack' && (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
        <span style={{ fontSize: '10px', fontWeight: 800, color: sbLabel, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          🔧 Posição da Bandeja Deslizante
        </span>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '5px',
              padding: '7px 8px',
              borderRadius: '6px',
              border: !drawerOpen ? '1.5px solid #64748b' : '1px solid rgba(148, 163, 184, 0.2)',
              background: !drawerOpen ? 'linear-gradient(135deg, #475569, #334155)' : sbCardBg,
              color: !drawerOpen ? '#ffffff' : sbMuted,
              fontSize: '11px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
            title="Exibir na Posição Recolhida / Transporte"
          >
            🔒 Recolhida
          </button>
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '5px',
              padding: '7px 8px',
              borderRadius: '6px',
              border: drawerOpen ? '1.5px solid #ea580c' : '1px solid rgba(148, 163, 184, 0.2)',
              background: drawerOpen ? 'linear-gradient(135deg, #ea580c, #c2410c)' : sbCardBg,
              color: drawerOpen ? '#ffffff' : sbMuted,
              fontSize: '11px',
              fontWeight: 800,
              cursor: 'pointer',
              boxShadow: drawerOpen ? '0 2px 8px rgba(234, 88, 12, 0.45)' : 'none',
            }}
            title="Exibir na Posição Aberta (Uso Solar no Camping)"
          >
            🔓 Aberta ({slideStrokeMm}mm)
          </button>
        </div>
      </div>
    )}

    {/* 4. Estilo / Tema da Prancha */}
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
      <span style={{ fontSize: '10px', fontWeight: 800, color: sbLabel, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
        🎨 Tema da Prancha
      </span>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
        <button
          type="button"
          onClick={() => setThemeMode('white')}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '5px',
            padding: '7px 8px',
            borderRadius: '6px',
            border: isWhite ? '1.5px solid #38bdf8' : '1px solid rgba(148, 163, 184, 0.2)',
            background: isWhite ? '#ffffff' : sbCardBg,
            color: isWhite ? '#0f172a' : sbMuted,
            fontSize: '11px',
            fontWeight: 800,
            cursor: 'pointer',
            boxShadow: isWhite ? '0 1px 6px rgba(255, 255, 255, 0.3)' : 'none',
          }}
          title="Papel Branco Técnico Padrão NBR 10067"
        >
          📄 Branco
        </button>
        <button
          type="button"
          onClick={() => setThemeMode('blueprint')}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '5px',
            padding: '7px 8px',
            borderRadius: '6px',
            border: !isWhite ? '1.5px solid #38bdf8' : '1px solid rgba(148, 163, 184, 0.2)',
            background: !isWhite ? 'linear-gradient(135deg, #0284c7, #0369a1)' : sbCardBg,
            color: !isWhite ? '#ffffff' : sbMuted,
            fontSize: '11px',
            fontWeight: 800,
            cursor: 'pointer',
            boxShadow: !isWhite ? '0 1px 6px rgba(2, 132, 199, 0.4)' : 'none',
          }}
          title="Blueprint Ciano CAD Noturno"
        >
          🟦 Blueprint
        </button>
      </div>
    </div>

    {/* 5. Zoom & Escala */}
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontSize: '10px', fontWeight: 800, color: sbLabel, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          🔍 Zoom da Prancha
        </span>
        <button
          type="button"
          onClick={() => setZoomScale(1.0)}
          style={{ fontSize: '9.5px', color: sbAccent, background: 'transparent', border: 'none', cursor: 'pointer', fontWeight: 700 }}
          title="Redefinir Zoom para 100%"
        >
          Reset (100%)
        </button>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '4px', background: sbInsetBg, padding: '3px', borderRadius: '7px', border: '1px solid rgba(56, 189, 248, 0.25)' }}>
        <button
          type="button"
          onClick={() => setZoomScale((z) => Math.max(0.6, +(z - 0.1).toFixed(2)))}
          style={{ flex: 1, padding: '5px', borderRadius: '5px', border: 'none', background: 'transparent', color: sbText, fontWeight: 800, cursor: 'pointer' }}
          title="Diminuir Zoom"
        >
          −
        </button>
        <span style={{ minWidth: '45px', textAlign: 'center', fontSize: '11px', fontWeight: 800, color: sbAccent }}>
          {Math.round(zoomScale * 100)}%
        </span>
        <button
          type="button"
          onClick={() => setZoomScale((z) => Math.min(1.8, +(z + 0.1).toFixed(2)))}
          style={{ flex: 1, padding: '5px', borderRadius: '5px', border: 'none', background: 'transparent', color: sbText, fontWeight: 800, cursor: 'pointer' }}
          title="Aumentar Zoom"
        >
          +
        </button>
      </div>
    </div>

    {/* 6. Exportação / PDF */}
    <button
      type="button"
      onClick={handlePrint}
      style={{
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '8px',
        background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
        color: '#ffffff',
        border: '1.5px solid #34d399',
        borderRadius: '8px',
        padding: '9px 12px',
        fontSize: '11.5px',
        fontWeight: 800,
        cursor: 'pointer',
        boxShadow: '0 4px 14px rgba(16, 185, 129, 0.35)',
        transition: 'all 0.15s ease',
      }}
      title="Imprimir ou Salvar Prancha Técnica em PDF (A3/A4 Paisagem)"
    >
      <span style={{ fontSize: '15px' }}>🖨️</span> Imprimir / PDF
    </button>

    {/* 7. Telemetria e Especificações Técnicas */}
    <div
      style={{
        marginTop: 'auto',
        display: 'flex',
        flexDirection: 'column',
        gap: '7px',
        background: sbInsetBg,
        padding: '10px 12px',
        borderRadius: '8px',
        border: '1px solid rgba(56, 189, 248, 0.18)',
        fontSize: '10.5px',
      }}
    >
      <div style={{ fontWeight: 800, fontSize: '10px', color: sbLabel, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
        📊 Dados Técnicos do Projeto
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '3px' }}>
        <span style={{ color: sbMuted }}>Rack de Teto:</span>
        <strong style={{ color: sbText }}>1800×{rackWidthMm}×{totalHeightMm}mm</strong>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '3px' }}>
        <span style={{ color: sbMuted }}>Vão Calhas:</span>
        <strong style={{ color: sbAccent }}>{calhaSpanMm} mm</strong>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '3px' }}>
        <span style={{ color: sbMuted }}>Estrutura:</span>
        <strong style={{ color: isLight ? '#b45309' : '#f59e0b', maxWidth: '140px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={materialName}>
          {materialName.split('(')[0].trim()}
        </strong>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '3px' }}>
        <span style={{ color: sbMuted }}>Placas:</span>
        <strong style={{ color: isLight ? '#047857' : '#10b981' }}>{panelLengthMm}×{panelWidthMm}mm</strong>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <span style={{ color: sbMuted }}>Peso Estimado:</span>
        <strong style={{ color: isLight ? '#7c3aed' : '#c084fc' }}>~{structureWeightKg || 38} kg</strong>
      </div>
    </div>
  </aside>
);
