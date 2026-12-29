import React, { useEffect, useMemo, useState } from 'react';
import { useSolar } from '../../context/SolarContext';
import { useRackWeightAndHeight } from '../rightpanel/useRackWeightAndHeight';
import { extractAwningHardwareStats } from '../../utils/awningHardwareUtils';
import { extractShowerTentHardwareStats } from '../../utils/showerTentHardwareUtils';
import { extractWoodCutGroups, extractModuleSummaries, ModulePiecesSummary } from '../../utils/woodUtils';
import { ChevronsRightIcon } from '../layout/IdeIcons';
import { RackTechnicalSheet } from './RackTechnicalSheet';
import { useIsLightTheme } from '../../hooks/useAppTheme';
import { TechnicalDrawingSidebar } from './technical-drawing/TechnicalDrawingSidebar';
import { TechnicalDrawingToolbar } from './technical-drawing/TechnicalDrawingToolbar';
import { AwningBatwingDrawingSheet } from './technical-drawing/AwningBatwingDrawingSheet';
import { AwningSimpleDrawingSheet } from './technical-drawing/AwningSimpleDrawingSheet';
import { AwningBagDrawingSheet } from './technical-drawing/AwningBagDrawingSheet';
import { ShowerTentDrawingSheet } from './technical-drawing/ShowerTentDrawingSheet';
import { ModuleCarpentryDrawingSheet } from './technical-drawing/ModuleCarpentryDrawingSheet';

export interface TechnicalDrawingModalProps {
  isOpen?: boolean;
  onClose?: () => void;
  isWorkspace?: boolean;
  leftSidebarVisible?: boolean;
  onToggleLeftSidebar?: () => void;
}

export const TechnicalDrawingModal: React.FC<TechnicalDrawingModalProps> = ({
  isOpen = true,
  onClose,
  isWorkspace = false,
  leftSidebarVisible: externalLeftVisible,
  onToggleLeftSidebar: externalToggleLeft,
}) => {
  const [internalLeftVisible, setInternalLeftVisible] = useState(true);
  const leftVisible = externalLeftVisible !== undefined ? externalLeftVisible : internalLeftVisible;
  const toggleLeft = externalToggleLeft || (() => setInternalLeftVisible((v) => !v));
  const isLight = useIsLightTheme();
  const {
    activePanelPreset,
    level1,
    level2,
    level3,
    stackLevels,
    structureMaterial,
    steelProfileUnit,
    metalonThickness40,
    metalonThickness30,
    slideRailType,
    awning,
    showerTent,
    cargoBox,
    activeCargoBoxPreset,
    waterTank,
    panelSpacingMm,
    panelFrameGapMm,
    energyStats,
    internalBoxes,
    internalGrid,
    sceneManager,
  } = useSolar();

  const { rackWidthStats, rackLengthStats, rackHeightStats, rackWeightStats } = useRackWeightAndHeight();
  const [activeSheet, setActiveSheet] = useState<string>('rack');

  const { cutGroups } = useMemo(() => extractWoodCutGroups(sceneManager), [sceneManager, internalBoxes]);
  const showerStats = useMemo(() => extractShowerTentHardwareStats(showerTent, awning.side), [showerTent, awning.side]);
  const moduleSummaries = useMemo(() => extractModuleSummaries(cutGroups, internalBoxes, internalGrid), [cutGroups, internalBoxes, internalGrid]);

  const hasAwningSheet = Boolean(awning.enabled);
  const hasShowerTentSheet = Boolean(showerTent.enabled);
  const fixedSheetsCount = 1 + (hasAwningSheet ? 2 : 0) + (hasShowerTentSheet ? 1 : 0);
  const totalSheetsCount = fixedSheetsCount + moduleSummaries.modules.length;
  const paddedTotalSheets = String(totalSheetsCount).padStart(2, '0');
  const awningSheetNum = hasAwningSheet ? 2 : 0;
  const awningBagSheetNum = hasAwningSheet ? 3 : 0;
  const showerTentSheetNum = hasShowerTentSheet ? (hasAwningSheet ? 4 : 2) : 0;
  const moduleBaseSheetNum = fixedSheetsCount + 1;

  useEffect(() => {
    if (!hasAwningSheet && (activeSheet === 'awning' || activeSheet === 'awning_bag')) {
      setActiveSheet('rack');
    } else if (!hasShowerTentSheet && activeSheet === 'shower_tent') {
      setActiveSheet('rack');
    }
  }, [hasAwningSheet, hasShowerTentSheet, activeSheet]);

  const activeModule: ModulePiecesSummary | undefined = activeSheet.startsWith('module:')
    ? moduleSummaries.modules.find((m) => m.moduleId === activeSheet.slice('module:'.length))
    : undefined;
  const activeModuleIndex = activeModule
    ? moduleSummaries.modules.findIndex((m) => m.moduleId === activeModule.moduleId)
    : -1;

  const [themeMode, setThemeMode] = useState<'blueprint' | 'white'>('white');
  const [drawerOpen, setDrawerOpen] = useState<boolean>(true);
  const [zoomScale, setZoomScale] = useState<number>(1.0);

  if (!isWorkspace && !isOpen) return null;

  const awningStats = extractAwningHardwareStats(awning);
  const isBatwing = awningStats.type === 'batwing_270';
  const isBatwingDriver = isBatwing && awning.side === 'driver';
  const awningWidthMm = awningStats.lengthMm;
  const awningDepthMm = awningStats.type === 'rear' ? awningStats.lengthMm : awningStats.extensionMm;
  const fabricCut = awningStats.fabricCut;
  const isContinuous = fabricCut.patternType === 'continuous';

  const rackLengthMm = rackLengthStats.rackLengthMm || 1800;
  const rackWidthMm = rackWidthStats.rackWidthMm || 1610;
  const totalHeightMm = Math.round(rackHeightStats.totalRackHeightMm || 210);
  const calhaSpanMm = 1100;

  const panelLengthMm = Math.round((activePanelPreset.length || 1.27) * 1000);
  const panelWidthMm = Math.round((activePanelPreset.width || 0.676) * 1000);
  const panelModel = activePanelPreset.model || activePanelPreset.name || 'Solar 155W';

  const isTransverse = level1.orientation === 'transverse';
  const trayLengthMm = isTransverse ? Math.round(panelWidthMm * (level1.panels || 2) + 60) : panelLengthMm + 60;
  const slideStrokeMm = Math.min(1200, Math.max(900, Math.round(trayLengthMm * 0.95)));

  const materialName =
    structureMaterial === 'aluminum'
      ? 'Perfil Alumínio T-Slot 40x40 & 30x30'
      : structureMaterial === 'aluminum_tube'
        ? 'Tubo Retangular Alumínio'
        : `Metalon Aço Carbono (40x${metalonThickness40 || 2}mm e 30x${metalonThickness30 || 1.5}mm)`;

  const isWhite = themeMode === 'white';
  const paperBg = isWhite ? '#ffffff' : '#0b1329';
  const gridLine = isWhite ? '#e2e8f0' : '#1e293b';
  const mainStroke = isWhite ? '#0f172a' : '#f8fafc';
  const dimColor = isWhite ? '#0284c7' : '#38bdf8';
  const centerLineColor = isWhite ? '#dc2626' : '#f87171';
  const hatchColor = isWhite ? '#64748b' : '#94a3b8';
  const textColor = isWhite ? '#0f172a' : '#f8fafc';
  const slideAccentColor = isWhite ? '#ea580c' : '#fb923c';

  const sbBg = isLight ? '#f8fafc' : 'rgba(10, 15, 26, 0.96)';
  const sbBorderRight = isLight ? '1px solid #cbd5e1' : '1px solid rgba(56, 189, 248, 0.22)';
  const sbCardBg = isLight ? '#ffffff' : 'rgba(15, 23, 42, 0.6)';
  const sbInsetBg = isLight ? '#eef2f7' : 'rgba(2, 6, 23, 0.65)';
  const sbText = isLight ? '#0f172a' : '#f8fafc';
  const sbMuted = isLight ? '#475569' : '#94a3b8';
  const sbLabel = isLight ? '#334155' : '#64748b';
  const sbAccent = isLight ? '#0369a1' : '#38bdf8';
  const sbBadge = {
    sky: isLight ? { bg: '#e0f2fe', fg: '#0369a1' } : { bg: 'rgba(56, 189, 248, 0.2)', fg: '#38bdf8' },
    amber: isLight ? { bg: '#fef3c7', fg: '#92400e' } : { bg: 'rgba(245, 158, 11, 0.2)', fg: '#fbbf24' },
    green: isLight ? { bg: '#d1fae5', fg: '#047857' } : { bg: 'rgba(16, 185, 129, 0.2)', fg: '#34d399' },
    violet: isLight ? { bg: '#ede9fe', fg: '#5b21b6' } : { bg: 'rgba(167, 139, 250, 0.2)', fg: '#c4b5fd' },
  };

  const handlePrint = () => window.print();

  const renderPaperSvg = () => (
    <div
      className="technical-drawing-paper"
      style={{
        width: '100%',
        maxWidth: `${Math.round(1440 * zoomScale)}px`,
        background: paperBg,
        border: isWhite ? '2px solid #cbd5e1' : '2px solid #1e3a8a',
        borderRadius: '8px',
        boxShadow: isWhite
          ? isLight
            ? '0 18px 40px -12px rgba(15, 23, 42, 0.22), 0 0 0 1px rgba(15, 23, 42, 0.08)'
            : '0 25px 50px -12px rgba(0, 0, 0, 0.75), 0 0 0 1px rgba(255, 255, 255, 0.12), 0 8px 16px rgba(0, 0, 0, 0.35)'
          : '0 25px 50px -12px rgba(0, 0, 0, 0.9), 0 0 0 1px rgba(56, 189, 248, 0.35), 0 0 35px rgba(14, 165, 233, 0.15)',
        position: 'relative',
        overflow: 'hidden',
        transition: 'max-width 0.2s ease-out, box-shadow 0.2s ease',
        margin: '0 auto',
      }}
    >
      <svg viewBox="0 0 1350 860" style={{ width: '100%', height: 'auto', display: 'block', fontFamily: '"JetBrains Mono", Consolas, monospace' }}>
        <defs>
          <pattern id="techHatch" width="8" height="8" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
            <line x1="0" y1="0" x2="0" y2="8" stroke={hatchColor} strokeWidth="1" strokeOpacity="0.45" />
          </pattern>
          <pattern id="slideHatch" width="6" height="6" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
            <line x1="0" y1="0" x2="0" y2="6" stroke={slideAccentColor} strokeWidth="1" strokeOpacity="0.65" />
          </pattern>
          <pattern id="fabricHatch" width="6" height="6" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
            <line x1="0" y1="0" x2="0" y2="6" stroke={isWhite ? '#d97706' : '#f59e0b'} strokeWidth="1" strokeOpacity="0.4" />
          </pattern>
          <pattern id="cornerPvcHatch" width="4" height="4" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
            <line x1="0" y1="0" x2="0" y2="4" stroke={isWhite ? '#ef4444' : '#f87171'} strokeWidth="1" strokeOpacity="0.6" />
          </pattern>
          <pattern id="paperGrid" width="20" height="20" patternUnits="userSpaceOnUse">
            <line x1="0" y1="0" x2="20" y2="0" stroke={gridLine} strokeWidth="0.5" strokeOpacity="0.7" />
            <line x1="0" y1="0" x2="0" y2="20" stroke={gridLine} strokeWidth="0.5" strokeOpacity="0.7" />
          </pattern>
          <marker id="arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill={dimColor} />
          </marker>
          <marker id="arrowOrange" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill={slideAccentColor} />
          </marker>
          <marker id="arrowAmber" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#f59e0b" />
          </marker>
          <marker id="arrowGreen" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#10b981" />
          </marker>
        </defs>

        <rect x="0" y="0" width="1350" height="860" fill="url(#paperGrid)" />
        <rect x="15" y="15" width="1320" height="830" fill="none" stroke={mainStroke} strokeWidth="2" />
        <rect x="20" y="20" width="1310" height="820" fill="none" stroke={mainStroke} strokeWidth="0.75" />

        {activeSheet === 'rack' && (
          <RackTechnicalSheet
            themeMode={themeMode}
            drawerOpen={drawerOpen}
            rackWidthMm={rackWidthMm}
            rackLengthMm={rackLengthMm}
            totalHeightMm={totalHeightMm}
            activePanelPreset={activePanelPreset}
            stackLevels={stackLevels}
            level1={level1}
            level2={level2}
            level3={level3}
            cargoBox={cargoBox}
            activeCargoBoxPreset={activeCargoBoxPreset}
            waterTank={waterTank}
            awning={awning}
            slideRailType={slideRailType}
            materialName={materialName}
            steelProfileUnit={steelProfileUnit}
            panelSpacingMm={panelSpacingMm}
            panelFrameGapMm={panelFrameGapMm}
            rackWeightTotalKg={rackWeightStats.activeTotal}
            totalSolarWatts={energyStats.nominalPowerW}
          />
        )}

        {activeSheet === 'awning' && hasAwningSheet && (
          isBatwing ? (
            <AwningBatwingDrawingSheet
              isWhite={isWhite}
              paperBg={paperBg}
              mainStroke={mainStroke}
              dimColor={dimColor}
              centerLineColor={centerLineColor}
              textColor={textColor}
              isBatwingDriver={isBatwingDriver}
              extensionMm={awningStats.extensionMm}
              fabricCut={fabricCut}
              isContinuous={isContinuous}
              totalAwningWeightKg={awningStats.totalAwningWeightKg}
              awningSheetNum={awningSheetNum}
              paddedTotalSheets={paddedTotalSheets}
            />
          ) : (
            <AwningSimpleDrawingSheet
              isWhite={isWhite}
              paperBg={paperBg}
              mainStroke={mainStroke}
              dimColor={dimColor}
              centerLineColor={centerLineColor}
              textColor={textColor}
              awningWidthMm={awningWidthMm}
              awningDepthMm={awningDepthMm}
              fabricCut={fabricCut}
              totalAwningWeightKg={awningStats.totalAwningWeightKg}
              awningSheetNum={awningSheetNum}
              paddedTotalSheets={paddedTotalSheets}
            />
          )
        )}

        {activeSheet === 'awning_bag' && hasAwningSheet && (
          <AwningBagDrawingSheet
            isWhite={isWhite}
            paperBg={paperBg}
            mainStroke={mainStroke}
            dimColor={dimColor}
            textColor={textColor}
            awningWidthMm={awningWidthMm}
            fabricCut={fabricCut}
            awningBagSheetNum={awningBagSheetNum}
            paddedTotalSheets={paddedTotalSheets}
          />
        )}

        {activeSheet === 'shower_tent' && hasShowerTentSheet && (
          <ShowerTentDrawingSheet
            isWhite={isWhite}
            paperBg={paperBg}
            gridLine={gridLine}
            mainStroke={mainStroke}
            dimColor={dimColor}
            textColor={textColor}
            showerStats={showerStats}
            showerTentSheetNum={showerTentSheetNum}
            paddedTotalSheets={paddedTotalSheets}
          />
        )}

        {activeModule && (
          <ModuleCarpentryDrawingSheet
            isWhite={isWhite}
            paperBg={paperBg}
            gridLine={gridLine}
            mainStroke={mainStroke}
            dimColor={dimColor}
            textColor={textColor}
            activeModule={activeModule}
            box={internalBoxes.find((b) => b.id === activeModule.moduleId)}
            internalGrid={internalGrid}
            sheetNum={moduleBaseSheetNum + activeModuleIndex}
            totalSheetsCount={totalSheetsCount}
          />
        )}
      </svg>
    </div>
  );

  if (isWorkspace) {
    return (
      <div
        className="technical-drawing-workspace"
        style={{
          display: 'flex',
          flexDirection: 'row',
          width: '100%',
          height: '100%',
          overflow: 'hidden',
          background: isLight ? '#e8eef5' : '#070b14',
          position: 'relative',
        }}
      >
        <style>{`
          @media print {
            body { background: #ffffff !important; margin: 0 !important; padding: 0 !important; }
            .technical-drawing-sidebar, .technical-drawing-activity-bar, .ide-header, .ide-workspace-switcher, .ide-status-bar, .workspace-switcher-bar { display: none !important; }
            .technical-drawing-workspace, .technical-drawing-desk { background: none !important; padding: 0 !important; margin: 0 !important; height: auto !important; min-height: auto !important; overflow: visible !important; width: 100% !important; }
            .technical-drawing-paper { box-shadow: none !important; border: none !important; max-width: 100% !important; width: 100% !important; border-radius: 0 !important; margin: 0 !important; padding: 0 !important; }
          }
          .technical-drawing-desk::-webkit-scrollbar, .technical-drawing-sidebar::-webkit-scrollbar { width: 8px; height: 8px; }
          .technical-drawing-desk::-webkit-scrollbar-track, .technical-drawing-sidebar::-webkit-scrollbar-track { background: ${isLight ? 'rgba(226, 232, 240, 0.85)' : 'rgba(15, 23, 42, 0.6)'}; }
          .technical-drawing-desk::-webkit-scrollbar-thumb, .technical-drawing-sidebar::-webkit-scrollbar-thumb { background: rgba(56, 189, 248, 0.35); border-radius: 4px; }
          .technical-drawing-desk::-webkit-scrollbar-thumb:hover, .technical-drawing-sidebar::-webkit-scrollbar-thumb:hover { background: rgba(56, 189, 248, 0.65); }
        `}</style>

        {leftVisible ? (
          <TechnicalDrawingSidebar
            isLight={isLight}
            isWhite={isWhite}
            sbBg={sbBg}
            sbBorderRight={sbBorderRight}
            sbCardBg={sbCardBg}
            sbInsetBg={sbInsetBg}
            sbText={sbText}
            sbMuted={sbMuted}
            sbLabel={sbLabel}
            sbAccent={sbAccent}
            sbBadge={sbBadge}
            activeSheet={activeSheet}
            setActiveSheet={setActiveSheet}
            totalSheetsCount={totalSheetsCount}
            hasAwningSheet={hasAwningSheet}
            awningSheetNum={awningSheetNum}
            awningBagSheetNum={awningBagSheetNum}
            hasShowerTentSheet={hasShowerTentSheet}
            showerTentSheetNum={showerTentSheetNum}
            showerTotalWeightKg={showerStats.totalWeightKg}
            moduleSummaries={moduleSummaries}
            moduleBaseSheetNum={moduleBaseSheetNum}
            drawerOpen={drawerOpen}
            setDrawerOpen={setDrawerOpen}
            slideStrokeMm={slideStrokeMm}
            setThemeMode={setThemeMode}
            zoomScale={zoomScale}
            setZoomScale={setZoomScale}
            toggleLeft={toggleLeft}
            handlePrint={handlePrint}
            rackWidthMm={rackWidthMm}
            totalHeightMm={totalHeightMm}
            calhaSpanMm={calhaSpanMm}
            materialName={materialName}
            panelLengthMm={panelLengthMm}
            panelWidthMm={panelWidthMm}
            structureWeightKg={rackWeightStats.structureWeight}
          />
        ) : (
          <div
            className="technical-drawing-activity-bar"
            style={{
              width: '42px',
              minWidth: '42px',
              height: '100%',
              background: isLight ? '#f8fafc' : 'rgba(10, 15, 26, 0.96)',
              borderRight: '1px solid rgba(56, 189, 248, 0.22)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              padding: '12px 0',
              gap: '14px',
              zIndex: 20,
            }}
          >
            <button
              type="button"
              onClick={toggleLeft}
              className="ide-activity-collapse-btn"
              title="Expandir Painel Lateral da Prancha"
              style={{
                background: 'rgba(56, 189, 248, 0.12)',
                border: '1px solid rgba(56, 189, 248, 0.35)',
                color: '#38bdf8',
                borderRadius: '6px',
                width: '30px',
                height: '30px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <ChevronsRightIcon size={16} />
            </button>
            <div style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)', fontSize: '11px', fontWeight: 800, color: '#64748b', letterSpacing: '0.12em', userSelect: 'none' }}>
              PRANCHA TÉCNICA
            </div>
          </div>
        )}

        <div
          className="technical-drawing-desk"
          style={{
            flex: 1,
            height: '100%',
            minWidth: 0,
            overflowY: 'auto',
            overflowX: 'auto',
            backgroundColor: isLight ? '#e8eef5' : '#070b14',
            backgroundImage: `
              radial-gradient(ellipse at 50% 120px, rgba(14, 165, 233, 0.15) 0%, transparent 65%),
              linear-gradient(rgba(56, 189, 248, 0.05) 1px, transparent 1px),
              linear-gradient(90deg, rgba(56, 189, 248, 0.05) 1px, transparent 1px),
              linear-gradient(rgba(56, 189, 248, 0.018) 1px, transparent 1px),
              linear-gradient(90deg, rgba(56, 189, 248, 0.018) 1px, transparent 1px)
            `,
            backgroundSize: '100% 100%, 80px 80px, 80px 80px, 16px 16px, 16px 16px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            padding: '24px 24px 60px 24px',
            boxSizing: 'border-box',
          }}
        >
          {renderPaperSvg()}
        </div>
      </div>
    );
  }

  return (
    <div
      className="technical-drawing-desk"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        backgroundColor: 'rgba(5, 9, 20, 0.94)',
        backgroundImage: `
          radial-gradient(ellipse at 50% 120px, rgba(14, 165, 233, 0.12) 0%, transparent 65%),
          linear-gradient(rgba(56, 189, 248, 0.04) 1px, transparent 1px),
          linear-gradient(90deg, rgba(56, 189, 248, 0.04) 1px, transparent 1px)
        `,
        backgroundSize: '100% 100%, 40px 40px, 40px 40px',
        backdropFilter: 'blur(12px)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        overflowY: 'auto',
      }}
      onClick={(e) => {
        if (!isWorkspace && onClose && e.target === e.currentTarget) onClose();
      }}
    >
      <style>{`
        @media print {
          body { background: #ffffff !important; margin: 0 !important; padding: 0 !important; }
          .technical-drawing-toolbar, .technical-drawing-sidebar, .technical-drawing-activity-bar, .technical-drawing-telemetry, .ide-header, .ide-workspace-switcher, .ide-status-bar, .workspace-switcher-bar { display: none !important; }
          .technical-drawing-desk { background: none !important; padding: 0 !important; margin: 0 !important; height: auto !important; min-height: auto !important; overflow: visible !important; }
          .technical-drawing-paper { box-shadow: none !important; border: none !important; max-width: 100% !important; width: 100% !important; border-radius: 0 !important; margin: 0 !important; padding: 0 !important; }
        }
      `}</style>

      <TechnicalDrawingToolbar
        isWorkspace={isWorkspace}
        onClose={onClose}
        activeSheet={activeSheet}
        setActiveSheet={setActiveSheet}
        awningTypeLabel={awningStats.typeLabel}
        isBatwing={isBatwing}
        fabricNetAreaM2={fabricCut.netAreaM2}
        awningWidthMm={awningWidthMm}
        awningDepthMm={awningDepthMm}
        activeModule={activeModule}
        activeModuleIndex={activeModuleIndex}
        paddedTotalSheets={paddedTotalSheets}
        hasAwningSheet={hasAwningSheet}
        awningSheetNum={awningSheetNum}
        awningBagSheetNum={awningBagSheetNum}
        hasShowerTentSheet={hasShowerTentSheet}
        showerTentSheetNum={showerTentSheetNum}
        moduleSummaries={moduleSummaries}
        moduleBaseSheetNum={moduleBaseSheetNum}
        drawerOpen={drawerOpen}
        setDrawerOpen={setDrawerOpen}
        slideStrokeMm={slideStrokeMm}
        isWhite={isWhite}
        setThemeMode={setThemeMode}
        zoomScale={zoomScale}
        setZoomScale={setZoomScale}
        handlePrint={handlePrint}
      />

      {renderPaperSvg()}

      <div
        className="technical-drawing-telemetry"
        style={{
          width: '100%',
          maxWidth: `${Math.round(1440 * zoomScale)}px`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
          marginTop: '16px',
          padding: '10px 18px',
          background: 'rgba(15, 23, 42, 0.88)',
          backdropFilter: 'blur(12px)',
          border: '1px solid rgba(56, 189, 248, 0.22)',
          borderRadius: '10px',
          boxShadow: '0 6px 20px rgba(0, 0, 0, 0.45)',
          color: '#94a3b8',
          fontSize: '11.5px',
          boxSizing: 'border-box',
          transition: 'max-width 0.2s ease-out',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <span style={{ color: '#38bdf8', fontWeight: 800 }}>📐 Rack:</span>
          <span style={{ color: '#f8fafc', fontWeight: 700 }}>1800 × {rackWidthMm} × {totalHeightMm} mm</span>
          <span style={{ color: '#475569' }}>•</span>
          <span style={{ color: '#38bdf8', fontWeight: 800 }}>Vão Calhas:</span>
          <span style={{ color: '#f8fafc', fontWeight: 700 }}>{calhaSpanMm} mm</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <span style={{ color: '#f59e0b', fontWeight: 800 }}>🔩 Estrutura:</span>
          <span style={{ color: '#f8fafc', fontWeight: 700 }}>{materialName}</span>
          <span style={{ color: '#475569' }}>•</span>
          <span style={{ color: '#10b981', fontWeight: 800 }}>Módulos:</span>
          <span style={{ color: '#f8fafc', fontWeight: 700 }}>{panelModel} ({panelLengthMm}×{panelWidthMm}mm)</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <span style={{ color: '#a855f7', fontWeight: 800 }}>⚖️ Peso Estrutura:</span>
          <span style={{ color: '#f8fafc', fontWeight: 700 }}>~{rackWeightStats.structureWeight || 38} kg</span>
          <span style={{ color: '#475569' }}>•</span>
          <span style={{ color: '#38bdf8', fontWeight: 700 }}>ABNT NBR 10067 / ISO 128</span>
        </div>
      </div>
    </div>
  );
};

export interface TechnicalDrawingViewProps {
  leftSidebarVisible?: boolean;
  onToggleLeftSidebar?: () => void;
}

export const TechnicalDrawingView: React.FC<TechnicalDrawingViewProps> = ({
  leftSidebarVisible,
  onToggleLeftSidebar,
}) => (
  <TechnicalDrawingModal
    isWorkspace={true}
    leftSidebarVisible={leftSidebarVisible}
    onToggleLeftSidebar={onToggleLeftSidebar}
  />
);
