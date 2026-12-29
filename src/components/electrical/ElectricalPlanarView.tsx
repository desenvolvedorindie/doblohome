import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Background,
  BackgroundVariant,
  ConnectionMode,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  SelectionMode,
  useReactFlow
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useSolar } from '../../context/SolarContext';
import { ElectricalCatalogTemplate, POLARITY_META } from '../../types/electricalPlanar';
import { calculateElectricalBom } from '../../utils/electricalCalculations';
import { SchematicNode } from './SchematicNode';
import { WireEdge } from './WireEdge';
import { ElectricalPaletteSidebar } from './ElectricalPaletteSidebar';
import { ElectricalInspectorPanel } from './ElectricalInspectorPanel';
import { PlanarIdeLayout } from '../layout/PlanarIdeLayout';
import {
  ActiveEdgeHighlight,
  PlanarEdgeHoverProvider
} from '../layout/PlanarEdgeHoverContext';
import { ZapIcon } from '../layout/IdeIcons';
import {
  PlanarCanvasToolbar,
  PlanarEmptyStateOverlay,
  getPlanarMiniMapNodeColor
} from './planar/PlanarCanvasToolbar';
import { useElectricalPlanarState } from './planar/useElectricalPlanarState';
import { ElectricalIconScaleProvider } from './planar/ElectricalIconScaleContext';
import { BottomToolbar } from '../layout/BottomToolbar';
import { useIsLightTheme } from '../../hooks/useAppTheme';

const nodeTypes = {
  schematic: SchematicNode
};

const edgeTypes = {
  wire: WireEdge
};

export interface PlanarSidebarControlProps {
  leftSidebarVisible: boolean;
  rightSidebarVisible: boolean;
  onToggleLeftSidebar: () => void;
  onToggleRightSidebar: () => void;
}

const ElectricalPlanarWorkspace: React.FC<PlanarSidebarControlProps> = ({
  leftSidebarVisible,
  rightSidebarVisible,
  onToggleLeftSidebar,
  onToggleRightSidebar
}) => {
  const { screenToFlowPosition, fitView } = useReactFlow();
  const isLight = useIsLightTheme();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [rightTab, setRightTab] = useState<'inspector' | 'bom'>('inspector');

  const {
    nodes,
    edges,
    edgeStyle,
    iconScale,
    setIconScale,
    customTemplates,
    setCustomTemplates,
    selectedNodeId,
    setSelectedNodeId,
    selectedEdgeId,
    setSelectedEdgeId,
    confirmClear,
    canUndo,
    canRedo,
    hasClipboard,
    hasSelection,
    undo,
    redo,
    copySelection,
    cutSelection,
    pasteClipboard,
    selectAll,
    handleNodeDragStart,
    onNodesChange,
    onEdgesChange,
    isValidConnection,
    onConnect,
    insertTemplateAt,
    handleUpdateNodeData,
    handleDeleteNode,
    handleUpdateEdgeData,
    handleDeleteEdge,
    handleEdgeStyleChange,
    handleClearCanvas,
    toolMode,
    setToolMode,
    isSpaceDown,
    setIsSpaceDown,
    isGridSnapEnabled,
    setIsGridSnapEnabled,
    selectedNodeIds,
    alignNodes
  } = useElectricalPlanarState();

  const handleCenterView = useCallback(() => {
    const selectedNodes = nodes.filter((n) => n.selected || n.id === selectedNodeId);
    if (selectedNodes.length > 0) {
      fitView({ nodes: selectedNodes.map((n) => ({ id: n.id })), padding: 0.3, duration: 300 });
    } else {
      fitView({ padding: 0.22, duration: 300 });
    }
  }, [nodes, selectedNodeId, fitView]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      // Space down para pan temporário
      if (e.code === 'Space' && !e.repeat) {
        setIsSpaceDown(true);
      }

      // Atalhos de tecla única (sem modificadores)
      if (!e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey) {
        if (e.key.toLowerCase() === 'h') {
          setToolMode('pan');
        } else if (e.key.toLowerCase() === 'v') {
          setToolMode('select');
        }
      }

      // Atalhos com Alt
      if (e.altKey && !e.ctrlKey && !e.metaKey) {
        if (!e.shiftKey && e.code === 'KeyS') {
          e.preventDefault();
          setIsGridSnapEnabled((prev) => !prev);
        } else if (!e.shiftKey && e.code === 'KeyV') {
          e.preventDefault();
          handleCenterView();
        } else if (e.shiftKey && selectedNodeIds.length > 1) {
          if (e.code === 'KeyM') {
            e.preventDefault();
            alignNodes('vertical-center', selectedNodeIds);
          } else if (e.code === 'KeyC') {
            e.preventDefault();
            alignNodes('horizontal-center', selectedNodeIds);
          } else if (e.code === 'KeyH') {
            e.preventDefault();
            alignNodes('distribute-horizontal', selectedNodeIds);
          } else if (e.code === 'KeyV') {
            e.preventDefault();
            alignNodes('distribute-vertical', selectedNodeIds);
          }
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setIsSpaceDown(false);
      }
    };

    const handleEditorAction = (e: Event) => {
      const custom = e as CustomEvent<{ action: string }>;
      const act = custom.detail?.action;
      if (act === 'centerView') handleCenterView();
      else if (act === 'toggleGrid') setIsGridSnapEnabled((prev) => !prev);
      else if (act === 'align-vertical') alignNodes('vertical-center', selectedNodeIds);
      else if (act === 'align-horizontal') alignNodes('horizontal-center', selectedNodeIds);
      else if (act === 'distribute-horizontal') alignNodes('distribute-horizontal', selectedNodeIds);
      else if (act === 'distribute-vertical') alignNodes('distribute-vertical', selectedNodeIds);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('editor-action', handleEditorAction);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('editor-action', handleEditorAction);
    };
  }, [selectedNodeIds, alignNodes, handleCenterView, setIsGridSnapEnabled, setIsSpaceDown, setToolMode]);

  const handleAddTemplateClick = useCallback(
    (template: ElectricalCatalogTemplate) => {
      const rect = wrapperRef.current?.getBoundingClientRect();
      const offset = (nodes.length % 6) * 28;
      const center = rect
        ? screenToFlowPosition({
          x: rect.left + rect.width / 2 - 90 + offset,
          y: rect.top + rect.height / 2 - 50 + offset
        })
        : { x: 180 + offset, y: 120 + offset };

      insertTemplateAt(template, center);
    },
    [nodes.length, screenToFlowPosition, insertTemplateAt]
  );

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      const raw = e.dataTransfer.getData('application/electrical-template');
      if (!raw) return;
      try {
        const template = JSON.parse(raw) as ElectricalCatalogTemplate;
        const pos = screenToFlowPosition({ x: e.clientX, y: e.clientY });
        insertTemplateAt(template, pos);
      } catch (err) {
        console.warn('Erro ao soltar componente elétrico:', err);
      }
    },
    [screenToFlowPosition, insertTemplateAt]
  );

  const placedCatalogIds = useMemo(
    () => new Set(nodes.map((n) => n.data.catalogId)),
    [nodes]
  );

  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedNodeId) || null,
    [nodes, selectedNodeId]
  );

  const selectedEdge = useMemo(
    () => edges.find((e) => e.id === selectedEdgeId) || null,
    [edges, selectedEdgeId]
  );

  const selectedEdgeHighlight = useMemo<ActiveEdgeHighlight | null>(() => {
    if (!selectedEdge) return null;
    const polarity = selectedEdge.data?.polarity || 'pos';
    const rawColor = selectedEdge.data?.color || POLARITY_META[polarity]?.color || '#ef4444';
    const accentColor = selectedEdge.data?.isOverloaded
      ? '#ef4444'
      : polarity === 'neg' && (rawColor === '#1e293b' || rawColor === '#0f172a')
        ? '#94a3b8'
        : rawColor;
    return {
      edgeId: selectedEdge.id,
      sourceNodeId: selectedEdge.source,
      sourceHandleId: selectedEdge.sourceHandle,
      targetNodeId: selectedEdge.target,
      targetHandleId: selectedEdge.targetHandle,
      accentColor
    };
  }, [selectedEdge]);

  const bomSummary = useMemo(() => calculateElectricalBom(nodes, edges), [nodes, edges]);

  return (
    <ElectricalIconScaleProvider scale={iconScale}>
      <PlanarEdgeHoverProvider selectedEdgeHighlight={selectedEdgeHighlight}>
        <PlanarIdeLayout
          leftSidebarVisible={leftSidebarVisible}
          rightSidebarVisible={rightSidebarVisible}
          onToggleLeftSidebar={onToggleLeftSidebar}
          onToggleRightSidebar={onToggleRightSidebar}
          leftTitle="CATÁLOGO ELÉTRICO 2D"
          leftActivityTitle="Catálogo de Componentes Elétricos"
          leftActivityIcon={<ZapIcon />}
          leftContent={
            <ElectricalPaletteSidebar
              onAddTemplate={handleAddTemplateClick}
              placedCatalogIds={placedCatalogIds}
              customTemplates={customTemplates}
              onCreateCustomTemplate={(tpl) => setCustomTemplates((prev) => [...prev, tpl])}
              onRemoveCustomTemplate={(cid) =>
                setCustomTemplates((prev) => prev.filter((t) => t.catalogId !== cid))
              }
            />
          }
          rightTab={rightTab}
          onRightTabChange={setRightTab}
          rightInspectorTitle="INSPETOR ELÉTRICO 2D"
          rightBomTitle="LISTA DE COMPRAS & CABOS"
          rightContent={
            <ElectricalInspectorPanel
              nodes={nodes}
              edges={edges}
              selectedNode={selectedNode}
              selectedEdge={selectedEdge}
              onUpdateNodeData={handleUpdateNodeData}
              onDeleteNode={handleDeleteNode}
              onUpdateEdgeData={handleUpdateEdgeData}
              onDeleteEdge={handleDeleteEdge}
              onSelectEdge={(edgeId) => {
                setSelectedEdgeId(edgeId);
                setSelectedNodeId(null);
                setRightTab('inspector');
              }}
              activeTab={rightTab}
              onTabChange={setRightTab}
            />
          }
          canvasContent={
            <div
              ref={wrapperRef}
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              style={{
                flex: 1,
                height: '100%',
                minWidth: 0,
                minHeight: 0,
                position: 'relative',
                overflow: 'hidden',
                background: isLight ? '#f1f5f9' : '#090e1a'
              }}
            >
              <PlanarCanvasToolbar
                nodesCount={nodes.length}
                edgesCount={edges.length}
                bomSummary={bomSummary}
                edgeStyle={edgeStyle}
                iconScale={iconScale}
                confirmClear={confirmClear}
                canUndo={canUndo}
                canRedo={canRedo}
                hasSelection={hasSelection}
                hasClipboard={hasClipboard}
                onUndo={undo}
                onRedo={redo}
                onCopy={copySelection}
                onCut={cutSelection}
                onPaste={pasteClipboard}
                onSelectAll={selectAll}
                onEdgeStyleChange={handleEdgeStyleChange}
                onIconScaleChange={setIconScale}
                onFitView={() => fitView({ padding: 0.22, duration: 300 })}
                onClearCanvas={handleClearCanvas}
              />

              {nodes.length === 0 && <PlanarEmptyStateOverlay />}

              <ReactFlow
                nodes={nodes}
                edges={edges}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                onNodeDragStart={handleNodeDragStart}
                isValidConnection={isValidConnection}
                onConnect={onConnect}
                nodeTypes={nodeTypes}
                edgeTypes={edgeTypes}
                connectionMode={ConnectionMode.Loose}
                colorMode={isLight ? 'light' : 'dark'}
                proOptions={{ hideAttribution: true }}
                snapToGrid={isGridSnapEnabled}
                snapGrid={[12, 12]}
                deleteKeyCode={['Delete', 'Backspace']}
                panOnDrag={toolMode === 'pan' || isSpaceDown ? [0, 1, 2] : [1, 2]}
                selectionOnDrag={toolMode === 'select' && !isSpaceDown}
                panOnScroll={toolMode === 'select' && !isSpaceDown}
                selectionMode={SelectionMode.Partial}
                className={toolMode === 'pan' || isSpaceDown ? 'canvas-pan-mode' : 'canvas-select-mode'}
                onNodeClick={(_, node) => {
                  setSelectedNodeId(node.id);
                  setSelectedEdgeId(null);
                }}
                onEdgeClick={(_, edge) => {
                  setSelectedEdgeId(edge.id);
                  setSelectedNodeId(null);
                }}
                onPaneClick={() => {
                  setSelectedNodeId(null);
                  setSelectedEdgeId(null);
                }}
                minZoom={0.08}
                maxZoom={2.5}
                fitView
                fitViewOptions={{ padding: 0.22, minZoom: 0.08 }}
              >
                <Background variant={BackgroundVariant.Dots} gap={18} size={1.2} color={isLight ? '#cbd5e1' : '#1e293b'} />
                <Controls />
                <MiniMap
                  pannable
                  zoomable
                  nodeColor={getPlanarMiniMapNodeColor}
                  maskColor={isLight ? 'rgba(241, 245, 249, 0.7)' : undefined}
                  style={{
                    background: isLight ? '#ffffff' : '#0f172a',
                    border: isLight ? '1px solid rgba(14, 165, 233, 0.35)' : '1px solid rgba(56, 189, 248, 0.3)'
                  }}
                />
              </ReactFlow>

              <BottomToolbar
                toolMode={toolMode}
                setToolMode={setToolMode}
                isSpaceDown={isSpaceDown}
                isGridSnapEnabled={isGridSnapEnabled}
                setIsGridSnapEnabled={setIsGridSnapEnabled}
                selectedNodeIds={selectedNodeIds}
                onCenterView={handleCenterView}
                onAlignNodes={alignNodes}
              />
            </div>
          }
        />
      </PlanarEdgeHoverProvider>
    </ElectricalIconScaleProvider>
  );
};

export const ElectricalPlanarView: React.FC<PlanarSidebarControlProps> = (props) => {
  const { viewMode } = useSolar();
  if (viewMode !== 'electrical_planar') return null;

  return (
    <ReactFlowProvider>
      <ElectricalPlanarWorkspace {...props} />
    </ReactFlowProvider>
  );
};
