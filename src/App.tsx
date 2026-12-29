import React, { Suspense, lazy, useEffect, useState, useCallback } from 'react';
import { useSolar } from './context/SolarContext';
import { useProject } from './context/ProjectContext';
import { useAppTheme } from './hooks/useAppTheme';
import { CanvasViewport } from './components/CanvasViewport';
import { Header } from './components/Header';
import { WorkspaceSwitcher } from './components/layout/WorkspaceSwitcher';
import { StatusBar } from './components/layout/StatusBar';
import { WelcomeScreen } from './components/layout/WelcomeScreen/WelcomeScreen';
import { Sidebar } from './components/Sidebar';
import { RightPanel } from './components/RightPanel';
import { BarTooltip } from './components/BarTooltip';
import { Toast } from './components/Toast';
import { BatteryModal } from './components/modals/BatteryModal';
import { MpptModal } from './components/modals/MpptModal';
import { B2bModal } from './components/modals/B2bModal';
import { UsinaModal } from './components/modals/UsinaModal';
import { PanelPresetsModal } from './components/modals/PanelPresetsModal';
import { CargoBoxPresetsModal } from './components/modals/CargoBoxPresetsModal';
import { CargoBoxItemsModal } from './components/modals/CargoBoxItemsModal';
import { CabinCargoItemsModal } from './components/modals/CabinCargoItemsModal';
import { CargoCategoriesModal } from './components/modals/CargoCategoriesModal';
import { FridgePresetsModal } from './components/modals/FridgePresetsModal';
import { PortaPottiPresetsModal } from './components/modals/PortaPottiPresetsModal';
import { StovePresetsModal } from './components/modals/StovePresetsModal';
import { BatteryPresetsModal } from './components/modals/BatteryPresetsModal';
import { MpptPresetsModal } from './components/modals/MpptPresetsModal';
import { B2bPresetsModal } from './components/modals/B2bPresetsModal';
import { WaterPumpPresetsModal } from './components/modals/WaterPumpPresetsModal';
import { InverterPresetsModal } from './components/modals/InverterPresetsModal';
import { AboutModal } from './components/modals/AboutModal';

const ConsumptionView = lazy(() =>
  import('./components/consumption/ConsumptionView').then((m) => ({ default: m.ConsumptionView }))
);
const TechnicalDrawingModal = lazy(() =>
  import('./components/modals/TechnicalDrawingModal').then((m) => ({ default: m.TechnicalDrawingModal }))
);
const TechnicalDrawingView = lazy(() =>
  import('./components/modals/TechnicalDrawingModal').then((m) => ({ default: m.TechnicalDrawingView }))
);
const ElectricalPlanarView = lazy(() =>
  import('./components/electrical/ElectricalPlanarView').then((m) => ({ default: m.ElectricalPlanarView }))
);
const ModuleWiringView = lazy(() =>
  import('./components/module-wiring/ModuleWiringView').then((m) => ({ default: m.ModuleWiringView }))
);
const HydraulicPlanarView = lazy(() =>
  import('./components/hydraulic/HydraulicPlanarView').then((m) => ({ default: m.HydraulicPlanarView }))
);
const WeightsView = lazy(() =>
  import('./components/weights/WeightsView').then((m) => ({ default: m.WeightsView }))
);
const ExecutionPlanView = lazy(() =>
  import('./components/execution/ExecutionPlanView').then((m) => ({ default: m.ExecutionPlanView }))
);
const ExecutionGuideWorkspace = lazy(() =>
  import('./components/execution/ExecutionGuideWorkspace').then((m) => ({ default: m.ExecutionGuideWorkspace }))
);
const ToolsWorkspace = lazy(() =>
  import('./components/tools/ToolsWorkspace').then((m) => ({ default: m.ToolsWorkspace }))
);
const ProjectConfigView = lazy(() =>
  import('./components/config/ProjectConfigView').then((m) => ({ default: m.ProjectConfigView }))
);
const PurchasesView = lazy(() =>
  import('./components/purchases/PurchasesView').then((m) => ({ default: m.PurchasesView }))
);
const CuttingPlanSidePanel = lazy(() =>
  import('./components/cutting/CuttingPlanSidePanel').then((m) => ({ default: m.CuttingPlanSidePanel }))
);
const BarsLineupNavSidebar = lazy(() =>
  import('./components/cutting/BarsLineupNavSidebar').then((m) => ({ default: m.BarsLineupNavSidebar }))
);

const ViewLoadingFallback: React.FC = () => (
  <div
    style={{
      flex: 1,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontSize: 13,
      color: 'var(--text-muted, #94a3b8)',
    }}
  >
    Carregando módulo...
  </div>
);

export const App: React.FC = () => {
  const { viewMode, activeModal, closeModal } = useSolar();
  const { currentProject } = useProject();
  const { theme, setTheme } = useAppTheme();
  const [leftSidebarVisible, setLeftSidebarVisible] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem('doblo_left_sidebar_visible');
      return saved === 'false' ? false : true;
    } catch {
      return true;
    }
  });
  const [rightSidebarVisible, setRightSidebarVisible] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem('doblo_right_sidebar_visible');
      return saved === 'false' ? false : true;
    } catch {
      return true;
    }
  });

  const isPlanarMode =
    viewMode === 'project_config' ||
    viewMode === 'cutting_plan' ||
    viewMode === 'consumption' ||
    viewMode === 'electrical_planar' ||
    viewMode === 'module_wiring' ||
    viewMode === 'hydraulic_planar' ||
    viewMode === 'weights' ||
    viewMode === 'purchases' ||
    viewMode === 'technical_drawing' ||
    viewMode === 'execution_plan' ||
    viewMode === 'tools' ||
    viewMode === 'guide_3d';

  const toggleLeftSidebar = useCallback(() => {
    setLeftSidebarVisible((v) => {
      const next = !v;
      try {
        window.localStorage.setItem('doblo_left_sidebar_visible', String(next));
      } catch {
        // ignora erro de localStorage
      }
      return next;
    });
  }, []);

  const toggleRightSidebar = useCallback(() => {
    setRightSidebarVisible((v) => {
      const next = !v;
      try {
        window.localStorage.setItem('doblo_right_sidebar_visible', String(next));
      } catch {
        // ignora erro de localStorage
      }
      return next;
    });
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
        if (e.code === 'Digit1') {
          e.preventDefault();
          toggleLeftSidebar();
        } else if (e.code === 'Digit2') {
          e.preventDefault();
          toggleRightSidebar();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [toggleLeftSidebar, toggleRightSidebar]);

  return (
    <div className="ide-app-shell">
      <Header
        leftSidebarVisible={leftSidebarVisible}
        rightSidebarVisible={rightSidebarVisible}
        onToggleLeftSidebar={toggleLeftSidebar}
        onToggleRightSidebar={toggleRightSidebar}
        theme={theme}
        setTheme={setTheme}
      />

      {!currentProject ? (
        <div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
          <WelcomeScreen />
        </div>
      ) : (
        <>
          <WorkspaceSwitcher />

          <div className="ide-workspace-body">
            {/* Workspace 3D permanece montado para preservar o SceneManager e WebGL */}
            <div
              style={{
                display: isPlanarMode ? 'none' : 'flex',
                flex: 1,
                width: '100%',
                height: '100%',
                minWidth: 0,
                minHeight: 0,
                overflow: 'hidden',
              }}
            >
              <Sidebar
                isVisible={leftSidebarVisible}
                onToggleVisible={toggleLeftSidebar}
              />
              {viewMode === 'bars_lineup' && (
                <Suspense fallback={null}>
                  <BarsLineupNavSidebar />
                </Suspense>
              )}
              <CanvasViewport />
              <RightPanel
                isVisible={rightSidebarVisible}
                onToggleVisible={toggleRightSidebar}
              />
            </div>

            <Suspense fallback={<ViewLoadingFallback />}>
              {viewMode === 'consumption' && <ConsumptionView />}

              {viewMode === 'electrical_planar' && (
                <ElectricalPlanarView
                  leftSidebarVisible={leftSidebarVisible}
                  rightSidebarVisible={rightSidebarVisible}
                  onToggleLeftSidebar={toggleLeftSidebar}
                  onToggleRightSidebar={toggleRightSidebar}
                />
              )}

              {viewMode === 'module_wiring' && <ModuleWiringView />}

              {viewMode === 'hydraulic_planar' && (
                <HydraulicPlanarView
                  leftSidebarVisible={leftSidebarVisible}
                  rightSidebarVisible={rightSidebarVisible}
                  onToggleLeftSidebar={toggleLeftSidebar}
                  onToggleRightSidebar={toggleRightSidebar}
                />
              )}

              {viewMode === 'technical_drawing' && (
                <TechnicalDrawingView
                  leftSidebarVisible={leftSidebarVisible}
                  onToggleLeftSidebar={toggleLeftSidebar}
                />
              )}
              {viewMode === 'cutting_plan' && (
                <div style={{ flex: 1, minHeight: 0, width: '100%', height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                  <CuttingPlanSidePanel docked />
                </div>
              )}
              {viewMode === 'project_config' && <ProjectConfigView />}
              {viewMode === 'weights' && <WeightsView />}
              {viewMode === 'purchases' && <PurchasesView />}
              {viewMode === 'execution_plan' && <ExecutionPlanView />}
              {viewMode === 'tools' && <ToolsWorkspace />}
              {viewMode === 'guide_3d' && <ExecutionGuideWorkspace />}
            </Suspense>
          </div>

          <BarTooltip />

          {/* Modais da IDE */}
          <BatteryModal />
          <MpptModal />
          <B2bModal />
          <UsinaModal />
          <PanelPresetsModal />
          <CargoBoxPresetsModal />
          <CargoBoxItemsModal />
          <CabinCargoItemsModal />
          <CargoCategoriesModal />
          <FridgePresetsModal />
          <PortaPottiPresetsModal />
          <StovePresetsModal />
          <BatteryPresetsModal />
          <MpptPresetsModal />
          <B2bPresetsModal />
        </>
      )}

      <WaterPumpPresetsModal />
      <InverterPresetsModal />
      <StatusBar />
      <Toast />
      <AboutModal isOpen={activeModal === 'about'} onClose={closeModal} />
      <Suspense fallback={null}>
        {activeModal === 'technical-drawing' && (
          <TechnicalDrawingModal isOpen onClose={closeModal} />
        )}
      </Suspense>
    </div>
  );
};
