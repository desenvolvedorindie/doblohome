import React from 'react';
import {
  Hand,
  MousePointer2,
  Grid3X3,
  Crosshair,
  AlignCenterVertical,
  AlignCenterHorizontal,
  AlignHorizontalSpaceAround,
  AlignVerticalSpaceAround
} from 'lucide-react';
import './BottomToolbar.css';

export interface BottomToolbarProps {
  toolMode: 'pan' | 'select';
  setToolMode: (mode: 'pan' | 'select') => void;
  isSpaceDown?: boolean;
  isGridSnapEnabled: boolean;
  setIsGridSnapEnabled: (v: boolean | ((prev: boolean) => boolean)) => void;
  selectedNodeIds?: string[];
  onCenterView?: () => void;
  onAlignNodes?: (
    alignment: 'vertical-center' | 'horizontal-center' | 'distribute-vertical' | 'distribute-horizontal',
    nodeIds: string[]
  ) => void;
  extraTools?: React.ReactNode;
}

export const BottomToolbar: React.FC<BottomToolbarProps> = ({
  toolMode,
  setToolMode,
  isSpaceDown = false,
  isGridSnapEnabled,
  setIsGridSnapEnabled,
  selectedNodeIds = [],
  onCenterView,
  onAlignNodes,
  extraTools
}) => {
  const isPanActive = toolMode === 'pan' || isSpaceDown;
  const isSelectActive = toolMode === 'select' && !isSpaceDown;
  const hasMultiSelection = selectedNodeIds.length > 1;

  return (
    <div id="tour-bottom-toolbar" className="bottom-canvas-toolbar" role="toolbar" aria-label="Ferramentas do Canvas">
      {/* Pan */}
      <button
        type="button"
        onClick={() => setToolMode('pan')}
        className={`bottom-toolbar-btn ${isPanActive ? 'active-orange' : ''}`}
        title="Mover Tela (H)"
        aria-pressed={isPanActive}
      >
        <Hand size={16} />
      </button>

      {/* Select */}
      <button
        type="button"
        onClick={() => setToolMode('select')}
        className={`bottom-toolbar-btn ${isSelectActive ? 'active-orange' : ''}`}
        title="Selecionar Nós (V)"
        aria-pressed={isSelectActive}
      >
        <MousePointer2 size={16} />
      </button>

      {/* Ferramentas de alinhamento quando múltiplos nós estão selecionados */}
      {hasMultiSelection && onAlignNodes && (
        <>
          <div className="bottom-toolbar-divider" />
          <button
            type="button"
            onClick={() => onAlignNodes('vertical-center', selectedNodeIds)}
            className="bottom-toolbar-btn"
            title="Centralizar Verticalmente (Alt+Shift+M)"
          >
            <AlignCenterVertical size={16} />
          </button>
          <button
            type="button"
            onClick={() => onAlignNodes('horizontal-center', selectedNodeIds)}
            className="bottom-toolbar-btn"
            title="Centralizar Horizontalmente (Alt+Shift+C)"
          >
            <AlignCenterHorizontal size={16} />
          </button>
          <button
            type="button"
            onClick={() => onAlignNodes('distribute-horizontal', selectedNodeIds)}
            className="bottom-toolbar-btn"
            title="Distribuir Horizontalmente (Alt+Shift+H)"
          >
            <AlignHorizontalSpaceAround size={16} />
          </button>
          <button
            type="button"
            onClick={() => onAlignNodes('distribute-vertical', selectedNodeIds)}
            className="bottom-toolbar-btn"
            title="Distribuir Verticalmente (Alt+Shift+V)"
          >
            <AlignVerticalSpaceAround size={16} />
          </button>
        </>
      )}

      <div className="bottom-toolbar-divider" />

      {/* Center View */}
      <button
        type="button"
        onClick={onCenterView}
        className="bottom-toolbar-btn"
        title="Centralizar Visualização na Seleção ou Tela Inteira (Alt+V)"
      >
        <Crosshair size={16} />
      </button>

      {/* Grid Snap */}
      <button
        type="button"
        onClick={() => setIsGridSnapEnabled((prev) => !prev)}
        className={`bottom-toolbar-btn ${isGridSnapEnabled ? 'active-indigo' : ''}`}
        title={isGridSnapEnabled ? 'Desativar Encaixe na Grade (Alt+S)' : 'Ativar Encaixe na Grade (Alt+S)'}
        aria-pressed={isGridSnapEnabled}
      >
        <Grid3X3 size={16} />
      </button>

      {extraTools}
    </div>
  );
};
