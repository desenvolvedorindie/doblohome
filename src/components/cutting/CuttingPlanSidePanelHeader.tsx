import React from 'react';
import type { CuttingTabId } from './CuttingPlanSidePanel';

interface CuttingPlanSidePanelHeaderProps {
  activeTab: CuttingTabId;
  isLight: boolean;
  docked?: boolean;
  isDockLeft: boolean;
  isWide: boolean;
  onToggleDock: () => void;
  onToggleWide: () => void;
  onCollapse: () => void;
  onPrintCompletePlan?: () => void;
}

export const CuttingPlanSidePanelHeader: React.FC<CuttingPlanSidePanelHeaderProps> = ({
  activeTab,
  isLight,
  docked,
  isDockLeft,
  isWide,
  onToggleDock,
  onToggleWide,
  onCollapse,
  onPrintCompletePlan
}) => (
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      borderBottom: '1px solid rgba(148, 163, 184, 0.2)',
      paddingBottom: '8px'
    }}
  >
    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
      <span style={{ fontSize: '18px' }}>
        {activeTab === 'upholstery_pieces'
          ? '🛏️'
          : activeTab === 'wood_pieces'
            ? '🪵'
            : activeTab === 'metal_bars'
              ? '🔩'
              : activeTab === 'pvc_pipes'
                ? '💧'
                : activeTab === 'awning_hardware'
                  ? '⛺'
                  : activeTab === 'shower_tent'
                    ? '🚿'
                    : activeTab === 'cork_pieces'
                      ? '🪵'
                      : '📐'}
      </span>
      <div>
        <h3
          style={{
            margin: 0,
            fontSize: '14px',
            fontWeight: 800,
            color: isLight ? '#0f172a' : '#f8fafc',
            letterSpacing: '-0.01em'
          }}
        >
          {activeTab === 'upholstery_pieces'
            ? 'Plano de Corte & Estofaria (Espuma D33)'
            : activeTab === 'wood_pieces'
              ? 'Lista de Peças de Madeira & Marcenaria'
              : activeTab === 'metal_bars'
                ? 'Lista de Corte & Perfis do Rack'
                : activeTab === 'pvc_pipes'
                  ? "Lista de Corte & Tubulação PVC (Caixa d'Água)"
                  : activeTab === 'awning_hardware'
                    ? 'Plano de Corte Separado da Ferragem do Toldo'
                    : activeTab === 'shower_tent'
                      ? 'Banheiro Dobrável Overland (Lado Oposto ao Toldo)'
                      : activeTab === 'cork_pieces'
                        ? 'Lista de Peças & Filetes de Cortiça Emborrachada'
                        : 'Plano de Corte & Otimização 2D'}
        </h3>
        <span style={{ fontSize: '10.5px', color: isLight ? '#475569' : '#94a3b8' }}>
          {activeTab === 'upholstery_pieces'
            ? 'Bloco de Espuma D33 • Faca de Estofador • Cama Campervan'
            : activeTab === 'wood_pieces'
              ? 'Compensado Naval • MDF Branco Ultra • Madeira Nobre Maciça'
              : activeTab === 'metal_bars'
                ? 'Perfis Metálicos Tubulares do Rack • Alumínio & Aço Carbono'
                : activeTab === 'pvc_pipes'
                  ? 'Tubos Soldáveis PVC U • Joelhos 90° • Joelhos & Tampões'
                  : activeTab === 'awning_hardware'
                    ? 'Perfis de Alumínio • Braços Radiais • Postes Telescópicos • Mancal 270°'
                    : activeTab === 'shower_tent'
                      ? '2 Braços Dobráveis 90° • Cortina c/ Alças 150mm • Bolsa PVC 1000D'
                      : activeTab === 'cork_pieces'
                        ? 'Cortiça Emborrachada 1mm • Assentamento de Placas • Isolamento Galvânico & Anti-Atrito'
                        : 'Guillotine 2D • CorteCloud • Perfis do Rack • Canos PVC U • Toldo • Cortiça'}
        </span>
      </div>
    </div>

    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
      {onPrintCompletePlan && (
        <button
          type="button"
          onClick={onPrintCompletePlan}
          className="btn-compact"
          title="Visualizar e Imprimir Plano de Corte Completo em PDF no Navegador"
          style={{
            fontSize: '11px',
            padding: '4px 8px',
            background: isLight ? '#fef3c7' : 'rgba(245, 158, 11, 0.22)',
            border: isLight ? '1px solid #d97706' : '1px solid #f59e0b',
            color: isLight ? '#b45309' : '#fbbf24',
            display: 'flex',
            alignItems: 'center',
            gap: '3px',
            fontWeight: 700,
            cursor: 'pointer'
          }}
        >
          <span>📄 PDF</span>
        </button>
      )}

      {!docked && (
        <>
          <button
            className="btn-compact"
            onClick={onToggleDock}
            style={{ fontSize: '11px', padding: '4px 8px' }}
            title={isDockLeft ? 'Mover painel para a Direita' : 'Mover painel para a Esquerda'}
          >
            {isDockLeft ? '➡️ Dock Dir.' : '⬅️ Dock Esq.'}
          </button>

          <button
            className="btn-compact"
            onClick={onToggleWide}
            style={{ fontSize: '11px', padding: '4px 8px' }}
            title={isWide ? 'Modo Normal (640px)' : 'Modo Expandido Panorâmico (920px)'}
          >
            {isWide ? '🗗 640px' : '🗖 920px'}
          </button>

          <button
            className="btn-compact"
            onClick={onCollapse}
            style={{ fontSize: '12px', padding: '4px 8px', color: '#f87171' }}
            title="Minimizar painel lateral"
          >
            ✕
          </button>
        </>
      )}
    </div>
  </div>
);
