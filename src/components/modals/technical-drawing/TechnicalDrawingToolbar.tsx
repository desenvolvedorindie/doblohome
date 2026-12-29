import React from 'react';
import { ModulePiecesSummary } from '../../../utils/woodUtils';

interface TechnicalDrawingToolbarProps {
  isWorkspace: boolean;
  onClose?: () => void;
  activeSheet: string;
  setActiveSheet: (s: string) => void;
  awningTypeLabel: string;
  isBatwing: boolean;
  fabricNetAreaM2: number;
  awningWidthMm: number;
  awningDepthMm: number;
  activeModule: ModulePiecesSummary | undefined;
  activeModuleIndex: number;
  paddedTotalSheets: string;
  hasAwningSheet: boolean;
  awningSheetNum: number;
  awningBagSheetNum: number;
  hasShowerTentSheet: boolean;
  showerTentSheetNum: number;
  moduleSummaries: { modules: ModulePiecesSummary[] };
  moduleBaseSheetNum: number;
  drawerOpen: boolean;
  setDrawerOpen: (v: boolean) => void;
  slideStrokeMm: number;
  isWhite: boolean;
  setThemeMode: (m: 'blueprint' | 'white') => void;
  zoomScale: number;
  setZoomScale: React.Dispatch<React.SetStateAction<number>>;
  handlePrint: () => void;
}

export const TechnicalDrawingToolbar: React.FC<TechnicalDrawingToolbarProps> = ({
  isWorkspace,
  onClose,
  activeSheet,
  setActiveSheet,
  awningTypeLabel,
  isBatwing,
  fabricNetAreaM2,
  awningWidthMm,
  awningDepthMm,
  activeModule,
  activeModuleIndex,
  paddedTotalSheets,
  hasAwningSheet,
  awningSheetNum,
  awningBagSheetNum,
  hasShowerTentSheet,
  showerTentSheetNum,
  moduleSummaries,
  moduleBaseSheetNum,
  drawerOpen,
  setDrawerOpen,
  slideStrokeMm,
  isWhite,
  setThemeMode,
  zoomScale,
  setZoomScale,
  handlePrint,
}) => (
  <div
    className="technical-drawing-toolbar"
    style={{
      width: '100%',
      maxWidth: '1440px',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: '12px',
      padding: '10px 16px',
      marginBottom: '16px',
      background: 'rgba(15, 23, 42, 0.90)',
      backdropFilter: 'blur(14px)',
      border: '1px solid rgba(56, 189, 248, 0.28)',
      borderRadius: '12px',
      boxShadow: '0 12px 32px rgba(0, 0, 0, 0.55), 0 0 16px rgba(56, 189, 248, 0.1)',
      color: '#f8fafc',
      position: isWorkspace ? 'sticky' : 'relative',
      top: isWorkspace ? '0px' : undefined,
      zIndex: 30,
    }}
  >
    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
      <div
        style={{
          width: '40px',
          height: '40px',
          borderRadius: '9px',
          background: 'linear-gradient(135deg, rgba(14, 165, 233, 0.25), rgba(2, 132, 199, 0.1))',
          border: '1.5px solid rgba(56, 189, 248, 0.45)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '20px',
          boxShadow: '0 0 12px rgba(56, 189, 248, 0.25)',
        }}
      >
        📐
      </div>
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <h2 style={{ margin: 0, fontSize: '14.5px', fontWeight: 800, color: '#f8fafc', letterSpacing: '-0.01em' }}>
            {activeSheet === 'rack'
              ? 'Rack de Teto & Bandeja Deslizante'
              : activeSheet === 'awning'
                ? `Toldo Retrátil Overland & Plano de Corte (${awningTypeLabel})`
                : activeSheet === 'awning_bag'
                  ? 'Bolsa Protetora do Toldo — Planificação & Roteiro de Costura'
                  : activeSheet === 'shower_tent'
                    ? 'Banheiro Dobrável Overland — Articulação Bilateral, Cortina & Bolsa'
                    : `Montagem do Módulo: ${activeModule?.moduleName || ''}`}
          </h2>
          <span
            style={{
              fontSize: '9.5px',
              fontWeight: 800,
              padding: '2px 7px',
              borderRadius: '5px',
              background: 'rgba(56, 189, 248, 0.15)',
              border: '1px solid rgba(56, 189, 248, 0.35)',
              color: '#38bdf8',
              letterSpacing: '0.04em',
            }}
          >
            1º DIEDRO • NBR 10067
          </span>
        </div>
        <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '2px' }}>
          {activeSheet === 'rack'
            ? `Folha 01/${paddedTotalSheets} • Isométrica Cotada, Corte A-A, Elevação Lateral, Planta Baixa e Trilhos`
            : activeSheet === 'awning' && hasAwningSheet
              ? `Folha ${String(awningSheetNum).padStart(2, '0')}/${paddedTotalSheets} • Isométrica Cotada, Planta de Abertura, Postes de Solo e Gabarito de Corte 2D`
              : activeSheet === 'awning_bag' && hasAwningSheet
                ? `Folha ${String(awningBagSheetNum).padStart(2, '0')}/${paddedTotalSheets} • Planificação da Capa, Corte Transversal, Cabeceiras, Zíper e Costura`
                : activeSheet === 'shower_tent' && hasShowerTentSheet
                  ? `Folha ${String(showerTentSheetNum).padStart(2, '0')}/${paddedTotalSheets} • Dobra dos 2 Lados, Cortina c/ Alças 150mm, Lista de Peças e Bolsa`
                  : `Folha ${String(moduleBaseSheetNum + activeModuleIndex).padStart(2, '0')}/${paddedTotalSheets} • Isométrica, Sequência de Montagem, Lista de Madeira e Ferragens`}
        </div>
      </div>
    </div>

    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
      <div
        style={{
          display: 'inline-flex',
          background: 'rgba(2, 6, 23, 0.65)',
          borderRadius: '8px',
          padding: '3px',
          border: '1px solid rgba(56, 189, 248, 0.25)',
          gap: '2px',
        }}
      >
        <button
          onClick={() => setActiveSheet('rack')}
          style={{
            background: activeSheet === 'rack' ? 'linear-gradient(135deg, #0284c7, #0369a1)' : 'transparent',
            color: activeSheet === 'rack' ? '#ffffff' : '#94a3b8',
            border: 'none',
            borderRadius: '6px',
            padding: '6px 12px',
            fontSize: '11.5px',
            fontWeight: 800,
            cursor: 'pointer',
            boxShadow: activeSheet === 'rack' ? '0 2px 8px rgba(2, 132, 199, 0.45)' : 'none',
            transition: 'all 0.15s ease',
          }}
          title="Folha 01: Rack de Teto & Bandeja Deslizante"
        >
          🏢 Folha 01: Rack
        </button>
        {hasAwningSheet && (
          <>
            <button
              onClick={() => setActiveSheet('awning')}
              style={{
                background: activeSheet === 'awning' ? 'linear-gradient(135deg, #f59e0b, #d97706)' : 'transparent',
                color: activeSheet === 'awning' ? '#ffffff' : '#94a3b8',
                border: 'none',
                borderRadius: '6px',
                padding: '6px 12px',
                fontSize: '11.5px',
                fontWeight: 800,
                cursor: 'pointer',
                boxShadow: activeSheet === 'awning' ? '0 2px 8px rgba(245, 158, 11, 0.45)' : 'none',
                transition: 'all 0.15s ease',
              }}
              title={`Folha ${String(awningSheetNum).padStart(2, '0')}: Toldo Retrátil Overland & Plano de Corte de Tecido`}
            >
              ⛺ Folha {String(awningSheetNum).padStart(2, '0')}: Toldo
            </button>
            <button
              onClick={() => setActiveSheet('awning_bag')}
              style={{
                background: activeSheet === 'awning_bag' ? 'linear-gradient(135deg, #10b981, #059669)' : 'transparent',
                color: activeSheet === 'awning_bag' ? '#ffffff' : '#94a3b8',
                border: 'none',
                borderRadius: '6px',
                padding: '6px 12px',
                fontSize: '11.5px',
                fontWeight: 800,
                cursor: 'pointer',
                boxShadow: activeSheet === 'awning_bag' ? '0 2px 8px rgba(16, 185, 129, 0.45)' : 'none',
                transition: 'all 0.15s ease',
              }}
              title={`Folha ${String(awningBagSheetNum).padStart(2, '0')}: Bolsa Protetora do Toldo (Corte & Costura)`}
            >
              🎒 Folha {String(awningBagSheetNum).padStart(2, '0')}: Bolsa
            </button>
          </>
        )}
        {hasShowerTentSheet && (
          <button
            onClick={() => setActiveSheet('shower_tent')}
            style={{
              background: activeSheet === 'shower_tent' ? 'linear-gradient(135deg, #0ea5e9, #0284c7)' : 'transparent',
              color: activeSheet === 'shower_tent' ? '#ffffff' : '#94a3b8',
              border: 'none',
              borderRadius: '6px',
              padding: '6px 12px',
              fontSize: '11.5px',
              fontWeight: 800,
              cursor: 'pointer',
              boxShadow: activeSheet === 'shower_tent' ? '0 2px 8px rgba(14, 165, 233, 0.45)' : 'none',
              transition: 'all 0.15s ease',
            }}
            title={`Folha ${String(showerTentSheetNum).padStart(2, '0')}: Banheiro Dobrável Overland (Lado Oposto)`}
          >
            🚿 Folha {String(showerTentSheetNum).padStart(2, '0')}: Banheiro
          </button>
        )}
        {moduleSummaries.modules.length > 0 && (
          <select
            value={activeSheet.startsWith('module:') ? activeSheet : ''}
            onChange={(e) => {
              if (e.target.value) setActiveSheet(e.target.value);
            }}
            style={{
              background: activeSheet.startsWith('module:')
                ? 'linear-gradient(135deg, #8b5cf6, #6d28d9)'
                : 'rgba(15, 23, 42, 0.9)',
              color: activeSheet.startsWith('module:') ? '#ffffff' : '#cbd5e1',
              border: '1px solid rgba(167, 139, 250, 0.35)',
              borderRadius: '6px',
              padding: '6px 10px',
              fontSize: '11.5px',
              fontWeight: 800,
              cursor: 'pointer',
              maxWidth: '190px',
            }}
            title="Selecionar Prancha Técnica de um Módulo"
          >
            <option value="" style={{ background: '#0f172a', color: '#94a3b8' }}>
              📦 Módulos ({moduleSummaries.modules.length})
            </option>
            {moduleSummaries.modules.map((mod, mIdx) => (
              <option key={mod.moduleId} value={`module:${mod.moduleId}`} style={{ background: '#0f172a', color: '#f8fafc' }}>
                Folha {String(moduleBaseSheetNum + mIdx).padStart(2, '0')}: {mod.moduleName}
              </option>
            ))}
          </select>
        )}
      </div>

      {activeSheet === 'rack' ? (
        <div
          style={{
            display: 'inline-flex',
            background: 'rgba(2, 6, 23, 0.65)',
            borderRadius: '8px',
            padding: '3px',
            border: '1px solid rgba(251, 146, 60, 0.35)',
            gap: '2px',
          }}
        >
          <button
            onClick={() => setDrawerOpen(false)}
            style={{
              background: !drawerOpen ? 'linear-gradient(135deg, #475569, #334155)' : 'transparent',
              color: !drawerOpen ? '#ffffff' : '#94a3b8',
              border: 'none',
              borderRadius: '6px',
              padding: '6px 10px',
              fontSize: '11px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
            title="Exibir na Posição Recolhida / Transporte"
          >
            🔒 Recolhida
          </button>
          <button
            onClick={() => setDrawerOpen(true)}
            style={{
              background: drawerOpen ? 'linear-gradient(135deg, #ea580c, #c2410c)' : 'transparent',
              color: '#ffffff',
              border: 'none',
              borderRadius: '6px',
              padding: '6px 10px',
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
      ) : (
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            background: 'rgba(245, 158, 11, 0.12)',
            border: '1px solid rgba(245, 158, 11, 0.35)',
            borderRadius: '8px',
            padding: '5px 12px',
            fontSize: '11px',
            fontWeight: 800,
            color: '#fbbf24',
          }}
        >
          <span>⛺</span> {isBatwing ? `Asa de Morcego 270° (${fabricNetAreaM2}m²)` : `Toldo Reto (${awningWidthMm}×${awningDepthMm}mm)`}
        </div>
      )}

      <div
        style={{
          display: 'inline-flex',
          background: 'rgba(2, 6, 23, 0.65)',
          borderRadius: '8px',
          padding: '3px',
          border: '1px solid rgba(56, 189, 248, 0.25)',
          gap: '2px',
        }}
      >
        <button
          onClick={() => setThemeMode('white')}
          style={{
            background: isWhite ? '#ffffff' : 'transparent',
            color: isWhite ? '#0f172a' : '#94a3b8',
            border: 'none',
            borderRadius: '6px',
            padding: '6px 10px',
            fontSize: '11px',
            fontWeight: 800,
            cursor: 'pointer',
            boxShadow: isWhite ? '0 1px 6px rgba(255, 255, 255, 0.3)' : 'none',
          }}
          title="Papel Branco Técnico Padrão NBR 10067"
        >
          📄 Papel Branco
        </button>
        <button
          onClick={() => setThemeMode('blueprint')}
          style={{
            background: !isWhite ? 'linear-gradient(135deg, #0284c7, #0369a1)' : 'transparent',
            color: !isWhite ? '#ffffff' : '#94a3b8',
            border: 'none',
            borderRadius: '6px',
            padding: '6px 10px',
            fontSize: '11px',
            fontWeight: 800,
            cursor: 'pointer',
            boxShadow: !isWhite ? '0 1px 6px rgba(2, 132, 199, 0.4)' : 'none',
          }}
          title="Estilo Blueprint Clássico (Fundo Ciano CAD)"
        >
          🟦 Blueprint
        </button>
      </div>

      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          background: 'rgba(2, 6, 23, 0.65)',
          borderRadius: '8px',
          padding: '3px',
          border: '1px solid rgba(56, 189, 248, 0.25)',
          gap: '2px',
        }}
      >
        <button
          onClick={() => setZoomScale((z) => Math.max(0.7, +(z - 0.1).toFixed(2)))}
          style={{ background: 'transparent', color: '#94a3b8', border: 'none', borderRadius: '5px', padding: '5px 8px', fontSize: '13px', fontWeight: 800, cursor: 'pointer' }}
          title="Diminuir Zoom"
        >
          −
        </button>
        <button
          onClick={() => setZoomScale(1.0)}
          style={{
            background: 'rgba(56, 189, 248, 0.1)',
            color: '#38bdf8',
            border: 'none',
            borderRadius: '5px',
            padding: '4px 8px',
            fontSize: '10.5px',
            fontWeight: 800,
            cursor: 'pointer',
            minWidth: '42px',
            textAlign: 'center',
          }}
          title="Redefinir Zoom para 100%"
        >
          {Math.round(zoomScale * 100)}%
        </button>
        <button
          onClick={() => setZoomScale((z) => Math.min(1.5, +(z + 0.1).toFixed(2)))}
          style={{ background: 'transparent', color: '#94a3b8', border: 'none', borderRadius: '5px', padding: '5px 8px', fontSize: '13px', fontWeight: 800, cursor: 'pointer' }}
          title="Aumentar Zoom"
        >
          +
        </button>
      </div>

      <button
        onClick={handlePrint}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
          background: 'linear-gradient(135deg, #10b981, #059669)',
          color: '#ffffff',
          border: 'none',
          borderRadius: '8px',
          padding: '7px 14px',
          fontSize: '11.5px',
          fontWeight: 800,
          cursor: 'pointer',
          boxShadow: '0 2px 10px rgba(16, 185, 129, 0.4)',
          transition: 'all 0.15s ease',
        }}
        title="Imprimir ou Salvar em PDF na escala real"
      >
        <span>🖨️</span> Imprimir / PDF
      </button>

      {!isWorkspace && onClose && (
        <button
          onClick={onClose}
          style={{
            background: 'rgba(239, 68, 68, 0.2)',
            border: '1px solid #ef4444',
            color: '#f87171',
            borderRadius: '8px',
            width: '32px',
            height: '32px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '15px',
            fontWeight: 800,
            cursor: 'pointer',
          }}
          title="Fechar (ESC)"
        >
          ✕
        </button>
      )}
    </div>
  </div>
);
