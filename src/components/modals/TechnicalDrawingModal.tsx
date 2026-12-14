import React, { useMemo, useState } from 'react';
import { useSolar } from '../../context/SolarContext';
import { useRackWeightAndHeight } from '../rightpanel/useRackWeightAndHeight';
import { extractAwningHardwareStats } from '../../utils/awningHardwareUtils';
import { extractShowerTentHardwareStats } from '../../utils/showerTentHardwareUtils';
import { extractWoodCutGroups, extractModuleSummaries, ModulePiecesSummary } from '../../utils/woodUtils';
import { ChevronsLeftIcon, ChevronsRightIcon } from '../layout/IdeIcons';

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
  onToggleLeftSidebar: externalToggleLeft
}) => {
  const [internalLeftVisible, setInternalLeftVisible] = useState(true);
  const leftVisible = externalLeftVisible !== undefined ? externalLeftVisible : internalLeftVisible;
  const toggleLeft = externalToggleLeft || (() => setInternalLeftVisible((v) => !v));
  const {
    activePanelPreset,
    level1,
    level2,
    stackLevels,
    structureMaterial,
    metalonThickness40,
    metalonThickness30,
    slideRailType,
    awning,
    setAwning,
    showerTent,
    internalBoxes,
    internalGrid,
    sceneManager,
  } = useSolar();

  const { rackWidthStats, rackHeightStats, rackWeightStats } = useRackWeightAndHeight();
  const [activeSheet, setActiveSheet] = useState<string>('rack');

  const { cutGroups } = useMemo(
    () => extractWoodCutGroups(sceneManager),
    [sceneManager, internalBoxes]
  );
  const showerStats = useMemo(
    () => extractShowerTentHardwareStats(showerTent, awning.side),
    [showerTent, awning.side]
  );
  const moduleSummaries = useMemo(
    () => extractModuleSummaries(cutGroups, internalBoxes, internalGrid),
    [cutGroups, internalBoxes, internalGrid]
  );
  const totalSheetsCount = 4 + moduleSummaries.modules.length;
  const activeModule: ModulePiecesSummary | undefined = activeSheet.startsWith('module:')
    ? moduleSummaries.modules.find((m) => m.moduleId === activeSheet.slice('module:'.length))
    : undefined;
  const activeModuleIndex = activeModule
    ? moduleSummaries.modules.findIndex((m) => m.moduleId === activeModule.moduleId)
    : -1;
  const [themeMode, setThemeMode] = useState<'blueprint' | 'white'>('white');
  const [drawerOpen, setDrawerOpen] = useState<boolean>(true); // Aberta por padrão para destacar os trilhos de janela e bandeja deslizante
  const [zoomScale, setZoomScale] = useState<number>(1.0);

  if (!isWorkspace && !isOpen) return null;

  // Dimensões do Toldo e Corte de Tecido
  const awningStats = extractAwningHardwareStats(awning);
  const isBatwing = awningStats.type === 'batwing_270';
  const isBatwingDriver = isBatwing && awning.side === 'driver';
  const awningSideLabel = isBatwing
    ? (isBatwingDriver ? 'Lado Esquerdo (Motorista)' : 'Lado Direito (Passageiro)')
    : (awning.side === 'rear' ? 'Traseira' : (awning.side === 'driver' ? 'Motorista' : 'Passageiro'));
  const awningWidthMm = awningStats.lengthMm;
  const awningDepthMm = awningStats.type === 'rear' ? awningStats.lengthMm : awningStats.extensionMm;
  const fabricCut = awningStats.fabricCut;
  const isContinuous = fabricCut.patternType === 'continuous';

  // Dimensões do Rack e Gavetas em mm
  const rackLengthMm = 1800;
  const rackWidthMm = rackWidthStats.rackWidthMm || 1610;
  const totalHeightMm = Math.round(rackHeightStats.totalRackHeightMm || 210);
  const calhaSpanMm = 1360;
  const sapataSpanLongMm = 1000;

  // Medidas reais do painel ativo
  const panelLengthMm = Math.round((activePanelPreset.length || 1.27) * 1000);
  const panelWidthMm = Math.round((activePanelPreset.width || 0.676) * 1000);
  const panelWatts = activePanelPreset.powerWatts || 155;
  const panelModel = activePanelPreset.model || activePanelPreset.name || 'Solar 155W';

  // Geometria da Gaveta Nível 1
  const isTransverse = level1.orientation === 'transverse';
  const trayWidthMm = isTransverse ? panelLengthMm + 60 : Math.round(panelWidthMm * (level1.panels || 2) + 60);
  const trayLengthMm = isTransverse ? Math.round(panelWidthMm * (level1.panels || 2) + 60) : panelLengthMm + 60;
  const slideStrokeMm = Math.min(1200, Math.max(900, Math.round(trayLengthMm * 0.95)));
  const slideLengthMm = Math.min(1600, Math.max(1000, trayLengthMm));

  const materialName = structureMaterial === 'aluminum'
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
  const slideAccentColor = isWhite ? '#ea580c' : '#fb923c'; // Cor de destaque para os trilhos de janela e bandeja (laranja mecânico)
  const slideFillColor = isWhite ? '#fed7aa' : '#7c2d12';

  const handlePrint = () => {
    window.print();
  };

  const renderSidebarContent = () => (
    <aside
      className="technical-drawing-sidebar"
      style={{
        width: '320px',
        minWidth: '320px',
        maxWidth: '360px',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        background: 'rgba(10, 15, 26, 0.96)',
        backdropFilter: 'blur(16px)',
        borderRight: '1px solid rgba(56, 189, 248, 0.22)',
        boxShadow: '8px 0 24px rgba(0, 0, 0, 0.45)',
        overflowY: 'auto',
        padding: '14px 12px',
        gap: '12px',
        boxSizing: 'border-box',
        zIndex: 20
      }}
    >
      {/* 1. Header do Painel */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: '12px', borderBottom: '1px solid rgba(56, 189, 248, 0.2)' }}>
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
              boxShadow: '0 0 10px rgba(56, 189, 248, 0.25)'
            }}
          >
            📐
          </div>
          <div>
            <div style={{ fontSize: '13px', fontWeight: 800, color: '#f8fafc' }}>
              Prancha Técnica CAD
            </div>
            <div style={{ fontSize: '9.5px', color: '#38bdf8', fontWeight: 700 }}>
              NBR 10067 • 1º DIEDRO ISO 128
            </div>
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
            color: '#94a3b8',
            cursor: 'pointer',
            padding: '5px 7px',
            borderRadius: '6px'
          }}
        >
          <ChevronsLeftIcon size={14} />
        </button>
      </div>

      {/* 2. Seleção de Folha ABNT */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
        <span style={{ fontSize: '10px', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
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
            background: activeSheet === 'rack' ? 'linear-gradient(135deg, rgba(2, 132, 199, 0.4), rgba(3, 105, 161, 0.6))' : 'rgba(15, 23, 42, 0.6)',
            color: activeSheet === 'rack' ? '#ffffff' : '#94a3b8',
            cursor: 'pointer',
            textAlign: 'left',
            boxShadow: activeSheet === 'rack' ? '0 2px 10px rgba(2, 132, 199, 0.35)' : 'none',
            transition: 'all 0.15s ease'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontWeight: 800, fontSize: '11.5px', color: activeSheet === 'rack' ? '#ffffff' : '#f8fafc' }}>
              🏢 Folha 01: Rack & Bandeja
            </span>
            <span style={{ fontSize: '9px', padding: '1px 5px', borderRadius: '4px', background: 'rgba(56, 189, 248, 0.2)', color: '#38bdf8', fontWeight: 700 }}>
              FOLHA 1/{totalSheetsCount}
            </span>
          </div>
          <span style={{ fontSize: '9.5px', color: activeSheet === 'rack' ? '#bae6fd' : '#64748b', lineHeight: 1.3 }}>
            Isométrica Cotada, Corte A-A, Elevação, Planta Baixa e Trilhos
          </span>
        </button>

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
            background: activeSheet === 'awning' ? 'linear-gradient(135deg, rgba(245, 158, 11, 0.35), rgba(217, 119, 6, 0.55))' : 'rgba(15, 23, 42, 0.6)',
            color: activeSheet === 'awning' ? '#ffffff' : '#94a3b8',
            cursor: 'pointer',
            textAlign: 'left',
            boxShadow: activeSheet === 'awning' ? '0 2px 10px rgba(245, 158, 11, 0.35)' : 'none',
            transition: 'all 0.15s ease'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontWeight: 800, fontSize: '11.5px', color: activeSheet === 'awning' ? '#ffffff' : '#f8fafc' }}>
              ⛺ Folha 02: Toldo & Tecido
            </span>
            <span style={{ fontSize: '9px', padding: '1px 5px', borderRadius: '4px', background: 'rgba(245, 158, 11, 0.2)', color: '#fbbf24', fontWeight: 700 }}>
              FOLHA 2/{totalSheetsCount}
            </span>
          </div>
          <span style={{ fontSize: '9.5px', color: activeSheet === 'awning' ? '#fde68a' : '#64748b', lineHeight: 1.3 }}>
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
            background: activeSheet === 'awning_bag' ? 'linear-gradient(135deg, rgba(16, 185, 129, 0.35), rgba(5, 150, 105, 0.55))' : 'rgba(15, 23, 42, 0.6)',
            color: activeSheet === 'awning_bag' ? '#ffffff' : '#94a3b8',
            cursor: 'pointer',
            textAlign: 'left',
            boxShadow: activeSheet === 'awning_bag' ? '0 2px 10px rgba(16, 185, 129, 0.35)' : 'none',
            transition: 'all 0.15s ease'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontWeight: 800, fontSize: '11.5px', color: activeSheet === 'awning_bag' ? '#ffffff' : '#f8fafc' }}>
              🎒 Folha 03: Bolsa do Toldo
            </span>
            <span style={{ fontSize: '9px', padding: '1px 5px', borderRadius: '4px', background: 'rgba(16, 185, 129, 0.2)', color: '#34d399', fontWeight: 700 }}>
              FOLHA 3/{totalSheetsCount}
            </span>
          </div>
          <span style={{ fontSize: '9.5px', color: activeSheet === 'awning_bag' ? '#a7f3d0' : '#64748b', lineHeight: 1.3 }}>
            Planificação da Capa, Cabeceiras, Zíper e Roteiro de Costura
          </span>
        </button>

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
            background: activeSheet === 'shower_tent' ? 'linear-gradient(135deg, rgba(14, 165, 233, 0.35), rgba(2, 132, 199, 0.55))' : 'rgba(15, 23, 42, 0.6)',
            color: activeSheet === 'shower_tent' ? '#ffffff' : '#94a3b8',
            cursor: 'pointer',
            textAlign: 'left',
            boxShadow: activeSheet === 'shower_tent' ? '0 2px 10px rgba(14, 165, 233, 0.35)' : 'none',
            transition: 'all 0.15s ease'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontWeight: 800, fontSize: '11.5px', color: activeSheet === 'shower_tent' ? '#ffffff' : '#f8fafc' }}>
              🚿 Folha 04: Banheiro Dobrável
            </span>
            <span style={{ fontSize: '9px', padding: '1px 5px', borderRadius: '4px', background: 'rgba(56, 189, 248, 0.2)', color: '#38bdf8', fontWeight: 700 }}>
              FOLHA 4/{totalSheetsCount}
            </span>
          </div>
          <span style={{ fontSize: '9.5px', color: activeSheet === 'shower_tent' ? '#bae6fd' : '#64748b', lineHeight: 1.3 }}>
            2 Braços Dobráveis 90°, Cortina c/ Alças, Bolsa e Peças ({showerStats.totalWeightKg} kg)
          </span>
        </button>

        {moduleSummaries.modules.map((mod, mIdx) => {
          const sheetKey = `module:${mod.moduleId}`;
          const isAct = activeSheet === sheetKey;
          const sheetNum = 5 + mIdx;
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
                background: isAct ? 'linear-gradient(135deg, rgba(139, 92, 246, 0.35), rgba(109, 40, 217, 0.55))' : 'rgba(15, 23, 42, 0.6)',
                color: isAct ? '#ffffff' : '#94a3b8',
                cursor: 'pointer',
                textAlign: 'left',
                boxShadow: isAct ? '0 2px 10px rgba(139, 92, 246, 0.35)' : 'none',
                transition: 'all 0.15s ease'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '4px' }}>
                <span style={{ fontWeight: 800, fontSize: '11px', color: isAct ? '#ffffff' : '#f8fafc', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  📦 Folha {paddedNum}: {mod.moduleName}
                </span>
                <span style={{ fontSize: '8.5px', padding: '1px 5px', borderRadius: '4px', background: 'rgba(167, 139, 250, 0.2)', color: '#c4b5fd', fontWeight: 700, flexShrink: 0 }}>
                  {sheetNum}/{totalSheetsCount}
                </span>
              </div>
              <span style={{ fontSize: '9px', color: isAct ? '#ddd6fe' : '#64748b', lineHeight: 1.25 }}>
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
          <span style={{ fontSize: '10px', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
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
                background: !drawerOpen ? 'linear-gradient(135deg, #475569, #334155)' : 'rgba(15, 23, 42, 0.6)',
                color: !drawerOpen ? '#ffffff' : '#94a3b8',
                fontSize: '11px',
                fontWeight: 700,
                cursor: 'pointer'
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
                background: drawerOpen ? 'linear-gradient(135deg, #ea580c, #c2410c)' : 'rgba(15, 23, 42, 0.6)',
                color: drawerOpen ? '#ffffff' : '#94a3b8',
                fontSize: '11px',
                fontWeight: 800,
                cursor: 'pointer',
                boxShadow: drawerOpen ? '0 2px 8px rgba(234, 88, 12, 0.45)' : 'none'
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
        <span style={{ fontSize: '10px', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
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
              background: isWhite ? '#ffffff' : 'rgba(15, 23, 42, 0.6)',
              color: isWhite ? '#0f172a' : '#94a3b8',
              fontSize: '11px',
              fontWeight: 800,
              cursor: 'pointer',
              boxShadow: isWhite ? '0 1px 6px rgba(255, 255, 255, 0.3)' : 'none'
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
              background: !isWhite ? 'linear-gradient(135deg, #0284c7, #0369a1)' : 'rgba(15, 23, 42, 0.6)',
              color: !isWhite ? '#ffffff' : '#94a3b8',
              fontSize: '11px',
              fontWeight: 800,
              cursor: 'pointer',
              boxShadow: !isWhite ? '0 1px 6px rgba(2, 132, 199, 0.4)' : 'none'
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
          <span style={{ fontSize: '10px', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            🔍 Zoom da Prancha
          </span>
          <button
            type="button"
            onClick={() => setZoomScale(1.0)}
            style={{
              fontSize: '9.5px',
              color: '#38bdf8',
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              fontWeight: 700
            }}
            title="Redefinir Zoom para 100%"
          >
            Reset (100%)
          </button>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', background: 'rgba(2, 6, 23, 0.65)', padding: '3px', borderRadius: '7px', border: '1px solid rgba(56, 189, 248, 0.25)' }}>
          <button
            type="button"
            onClick={() => setZoomScale((z) => Math.max(0.6, +(z - 0.1).toFixed(2)))}
            style={{ flex: 1, padding: '5px', borderRadius: '5px', border: 'none', background: 'transparent', color: '#f8fafc', fontWeight: 800, cursor: 'pointer' }}
            title="Diminuir Zoom"
          >
            −
          </button>
          <span style={{ minWidth: '45px', textAlign: 'center', fontSize: '11px', fontWeight: 800, color: '#38bdf8' }}>
            {Math.round(zoomScale * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoomScale((z) => Math.min(1.8, +(z + 0.1).toFixed(2)))}
            style={{ flex: 1, padding: '5px', borderRadius: '5px', border: 'none', background: 'transparent', color: '#f8fafc', fontWeight: 800, cursor: 'pointer' }}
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
          transition: 'all 0.15s ease'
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
          background: 'rgba(2, 6, 23, 0.7)',
          padding: '10px 12px',
          borderRadius: '8px',
          border: '1px solid rgba(56, 189, 248, 0.18)',
          fontSize: '10.5px'
        }}
      >
        <div style={{ fontWeight: 800, fontSize: '10px', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          📊 Dados Técnicos do Projeto
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '3px' }}>
          <span style={{ color: '#94a3b8' }}>Rack de Teto:</span>
          <strong style={{ color: '#f8fafc' }}>1800×{rackWidthMm}×{totalHeightMm}mm</strong>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '3px' }}>
          <span style={{ color: '#94a3b8' }}>Vão Calhas:</span>
          <strong style={{ color: '#38bdf8' }}>{calhaSpanMm} mm</strong>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '3px' }}>
          <span style={{ color: '#94a3b8' }}>Estrutura:</span>
          <strong style={{ color: '#f59e0b', maxWidth: '140px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={materialName}>
            {materialName.split('(')[0].trim()}
          </strong>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '3px' }}>
          <span style={{ color: '#94a3b8' }}>Placas:</span>
          <strong style={{ color: '#10b981' }}>{panelLengthMm}×{panelWidthMm}mm</strong>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span style={{ color: '#94a3b8' }}>Peso Estimado:</span>
          <strong style={{ color: '#c084fc' }}>~{rackWeightStats.structureWeight || 38} kg</strong>
        </div>
      </div>
    </aside>
  );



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
            ? '0 25px 50px -12px rgba(0, 0, 0, 0.75), 0 0 0 1px rgba(255, 255, 255, 0.12), 0 8px 16px rgba(0, 0, 0, 0.35)'
            : '0 25px 50px -12px rgba(0, 0, 0, 0.9), 0 0 0 1px rgba(56, 189, 248, 0.35), 0 0 35px rgba(14, 165, 233, 0.15)',
          position: 'relative',
          overflow: 'hidden',
          transition: 'max-width 0.2s ease-out, box-shadow 0.2s ease',
          margin: '0 auto'
        }}
      >
        <svg
          viewBox="0 0 1350 860"
          style={{
            width: '100%',
            height: 'auto',
            display: 'block',
            fontFamily: '"JetBrains Mono", Consolas, monospace'
          }}
        >
          {/* Padrões e Hachuras Técnicas 45° */}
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
            {/* Marcadores de Seta */}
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

          {/* Grid Milimetrado de Fundo */}
          <rect x="0" y="0" width="1350" height="860" fill="url(#paperGrid)" />

          {/* Borda / Margem Normalizada ABNT */}
          <rect x="15" y="15" width="1320" height="830" fill="none" stroke={mainStroke} strokeWidth="2" />
          <rect x="20" y="20" width="1310" height="820" fill="none" stroke={mainStroke} strokeWidth="0.75" />

          {/* ════════════════════════════════════════════════════════════════
              FOLHA 01 / 02: RACK DE TETO & BANDEJA DESLIZANTE
             ════════════════════════════════════════════════════════════════ */}
          {activeSheet === 'rack' && (
            <g id="folha-01-rack">
              {/* 1. VISTA FRONTAL EM CORTE (Sectional Front View - Superior Esquerda)
                 COM OS TRILHOS DE JANELA E BANDEJA INFERIOR DESTACADOS */}
              <g transform="translate(50, 45)">
            <text x="0" y="0" fontSize="12.5" fontWeight="800" fill={textColor}>
              1. VISTA FRONTAL EM CORTE A-A (Sectional Front View)
            </text>

            {/* Linha de Centro Vertical */}
            <line x1="225" y1="12" x2="225" y2="185" stroke={centerLineColor} strokeWidth="1" strokeDasharray="14,3,3,3" />

            {/* 1.1 Longarinas e Travessas do Rack Base (Perfil 40x40) */}
            <rect x="35" y="112" width="380" height="22" fill="url(#techHatch)" stroke={mainStroke} strokeWidth="2" />

            {/* 1.2 Garras U-Clamp / Sapatas nas Calhas da Doblò (1360 mm entre eixos) */}
            <rect x="55" y="134" width="22" height="18" fill="none" stroke={mainStroke} strokeWidth="1.5" />
            <rect x="373" y="134" width="22" height="18" fill="none" stroke={mainStroke} strokeWidth="1.5" />

            {/* 1.3 Pilares Verticais de Sustentação do Nível 2 */}
            <rect x="42" y="48" width="18" height="64" fill="url(#techHatch)" stroke={mainStroke} strokeWidth="1.5" />
            <rect x="390" y="48" width="18" height="64" fill="url(#techHatch)" stroke={mainStroke} strokeWidth="1.5" />

            {/* 1.4 PAR DE TRILHOS DE ALUMÍNIO DE JANELA DE CORRER COM ROLDANAS DE NYLON INOX */}
            {/* Trilho de Janela Esquerdo (Perfil Guia de Alumínio com Canal e Pista Central) */}
            <g transform="translate(56, 78)">
              {/* Perfil Guia de Alumínio de Janela (Corte U com canal interno) */}
              <path d="M 0 0 L 12 0 L 12 4 L 4 4 L 4 24 L 12 24 L 12 28 L 0 28 Z" fill={isWhite ? '#cbd5e1' : '#334155'} stroke={slideAccentColor} strokeWidth="1.2" />
              {/* Pista Central do Trilho de Janela */}
              <rect x="4" y="12" width="2" height="4" fill={slideAccentColor} />
              {/* Roldana de Nylon da Janela com Rolamento Blindado Inox */}
              <circle cx="10" cy="14" r="5.5" fill="#f8fafc" stroke={slideAccentColor} strokeWidth="1.2" />
              <circle cx="10" cy="14" r="2" fill="#0284c7" stroke="#0f172a" strokeWidth="0.8" />
              {/* Suporte de Fixação da Bandeja Móvel */}
              <rect x="12" y="7" width="4" height="14" fill={slideFillColor} stroke={slideAccentColor} strokeWidth="1" />
            </g>
            {/* Trilho de Janela Direito */}
            <g transform="translate(382, 78)">
              {/* Perfil Guia de Alumínio de Janela */}
              <path d="M 12 0 L 0 0 L 0 4 L 8 4 L 8 24 L 0 24 L 0 28 L 12 28 Z" fill={isWhite ? '#cbd5e1' : '#334155'} stroke={slideAccentColor} strokeWidth="1.2" />
              {/* Pista Central */}
              <rect x="6" y="12" width="2" height="4" fill={slideAccentColor} />
              {/* Roldana de Nylon com Rolamento Inox */}
              <circle cx="2" cy="14" r="5.5" fill="#f8fafc" stroke={slideAccentColor} strokeWidth="1.2" />
              <circle cx="2" cy="14" r="2" fill="#0284c7" stroke="#0f172a" strokeWidth="0.8" />
              {/* Suporte de Fixação da Bandeja */}
              <rect x="-4" y="7" width="4" height="14" fill={slideFillColor} stroke={slideAccentColor} strokeWidth="1" />
            </g>

            {/* 1.5 BANDEJA SOLAR NÍVEL 1 (Apoiada sobre os trilhos de janela e roldanas) */}
            <rect x="71" y="85" width="308" height="18" fill="url(#slideHatch)" stroke={slideAccentColor} strokeWidth="1.5" />
            {/* Placas Solares Nível 1 dentro da gaveta */}
            <rect x="78" y="77" width="294" height="8" fill={isWhite ? '#f8fafc' : '#1e293b'} stroke={slideAccentColor} strokeWidth="1" />

            {/* 1.6 Travessa Superior e Bandeja Solar L2 (Deck Elevado) */}
            <rect x="36" y="30" width="378" height="18" fill="url(#techHatch)" stroke={mainStroke} strokeWidth="2" />
            <rect x="46" y="22" width="170" height="8" fill={isWhite ? '#e2e8f0' : '#334155'} stroke={dimColor} strokeWidth="1" />
            <rect x="234" y="22" width="170" height="8" fill={isWhite ? '#e2e8f0' : '#334155'} stroke={dimColor} strokeWidth="1" />

            {/* 1.7 Cotas Técnicas do Corte Frontal */}
            {/* Cota: Largura Total do Rack Base (X) */}
            <line x1="35" y1="145" x2="35" y2="180" stroke={dimColor} strokeWidth="0.75" />
            <line x1="415" y1="145" x2="415" y2="180" stroke={dimColor} strokeWidth="0.75" />
            <line x1="35" y1="175" x2="415" y2="175" stroke={dimColor} strokeWidth="1.2" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
            <rect x="185" y="165" width="80" height="18" fill={paperBg} />
            <text x="225" y="178" fontSize="10.5" fontWeight="800" fill={dimColor} textAnchor="middle">{rackWidthMm} mm</text>

            {/* Cota: Distância Calhas Doblò (1360 mm) */}
            <line x1="66" y1="148" x2="66" y2="202" stroke={dimColor} strokeWidth="0.75" />
            <line x1="384" y1="148" x2="384" y2="202" stroke={dimColor} strokeWidth="0.75" />
            <line x1="66" y1="198" x2="384" y2="198" stroke={dimColor} strokeWidth="1.2" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
            <rect x="170" y="190" width="110" height="16" fill={paperBg} />
            <text x="225" y="202" fontSize="9.5" fontWeight="700" fill={dimColor} textAnchor="middle">{calhaSpanMm} mm (Calhas Doblò)</text>

            {/* Cota: Vão Útil da Bandeja Solar */}
            <line x1="71" y1="103" x2="71" y2="125" stroke={slideAccentColor} strokeWidth="0.75" />
            <line x1="379" y1="103" x2="379" y2="125" stroke={slideAccentColor} strokeWidth="0.75" />
            <line x1="71" y1="120" x2="379" y2="120" stroke={slideAccentColor} strokeWidth="1.1" markerStart="url(#arrowOrange)" markerEnd="url(#arrowOrange)" />
            <rect x="175" y="112" width="100" height="15" fill={paperBg} />
            <text x="225" y="123" fontSize="9" fontWeight="800" fill={slideAccentColor} textAnchor="middle">Bandeja Solar L1: {trayWidthMm} mm</text>

            {/* Cota: Espaço do Trilho Guia de Janela (20 mm) */}
            <line x1="57" y1="65" x2="71" y2="65" stroke={slideAccentColor} strokeWidth="1" markerStart="url(#arrowOrange)" markerEnd="url(#arrowOrange)" />
            <text x="40" y="60" fontSize="8" fontWeight="800" fill={slideAccentColor}>Guia Janela: 20mm</text>

            {/* Cota: Altura Total */}
            <line x1="418" y1="22" x2="455" y2="22" stroke={dimColor} strokeWidth="0.75" />
            <line x1="418" y1="134" x2="455" y2="134" stroke={dimColor} strokeWidth="0.75" />
            <line x1="450" y1="22" x2="450" y2="134" stroke={dimColor} strokeWidth="1.2" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
            <rect x="435" y="70" width="60" height="16" fill={paperBg} />
            <text x="465" y="82" fontSize="9.5" fontWeight="700" fill={dimColor} textAnchor="middle">{totalHeightMm} mm</text>
          </g>

          {/* ════════════════════════════════════════════════════════════════
              2. PERSPECTIVA ISOMÉTRICA (3D) & DETALHE DO TRILHO / SISTEMA DESLIZANTE (Superior Direito)
             ════════════════════════════════════════════════════════════════ */}
          <g transform="translate(680, 45)">
            <rect x="0" y="0" width="620" height="222" fill={isWhite ? '#f8fafc' : '#0f172a'} stroke={mainStroke} strokeWidth="1.5" rx="6" />

            {/* Cabeçalho do Bloco */}
            <text x="14" y="19" fontSize="11.5" fontWeight="900" fill={textColor}>
              2. PERSPECTIVA ISOMÉTRICA (3D) COTADA — RACK & BANDEJA DESLIZANTE
            </text>

            {/* 2.1 Perspectiva Isométrica Tridimensional de Alta Definição */}
            <g transform="translate(16, 26)">
              {/* Linha de Referência do Teto da Fiat Doblò (Tracejada Suave) */}
              <path d="M 10 120 Q 78 108 140 150 Q 198 118 228 104" fill="none" stroke="#94a3b8" strokeWidth="0.8" strokeDasharray="3,3" />
              <text x="4" y="142" fontSize="6.8" fontWeight="600" fill="#94a3b8">Ref. Curvatura Teto Doblò</text>

              {/* Sapatas de Apoio e Garras U-Clamp nas Calhas (1360 mm) */}
              <rect x="44" y="98" width="10" height="6" fill={isWhite ? '#cbd5e1' : '#334155'} stroke={mainStroke} strokeWidth="1" />
              <rect x="138" y="146" width="10" height="6" fill={isWhite ? '#cbd5e1' : '#334155'} stroke={mainStroke} strokeWidth="1" />
              <rect x="110" y="58" width="10" height="6" fill={isWhite ? '#cbd5e1' : '#334155'} stroke={mainStroke} strokeWidth="1" />
              <rect x="202" y="104" width="10" height="6" fill={isWhite ? '#cbd5e1' : '#334155'} stroke={mainStroke} strokeWidth="1" />

              {/* ── Estrutura Base do Rack (Perfis 40x40 em Isometria 30°) ── */}
              <path d="M 40 96 L 140 148 L 225 104 L 125 54 Z" fill="none" stroke={mainStroke} strokeWidth="1.2" strokeDasharray="2,2" />

              {/* Longarinas Longitudinais 40x40 */}
              <path d="M 38 90 L 123 48 L 127 50 L 42 92 Z" fill={isWhite ? '#e2e8f0' : '#1e293b'} stroke={mainStroke} strokeWidth="1.4" />
              <line x1="38" y1="94" x2="123" y2="52" stroke={mainStroke} strokeWidth="1" />
              <path d="M 136 142 L 221 98 L 225 100 L 140 144 Z" fill={isWhite ? '#e2e8f0' : '#1e293b'} stroke={mainStroke} strokeWidth="1.4" />
              <line x1="136" y1="146" x2="221" y2="102" stroke={mainStroke} strokeWidth="1" />

              {/* Travessas Transversais de Fixação */}
              <path d="M 38 90 L 136 142 L 140 144 L 42 92 Z" fill={isWhite ? '#f1f5f9' : '#0f172a'} stroke={mainStroke} strokeWidth="1.5" />
              <path d="M 80 69 L 178 120 L 182 122 L 84 71 Z" fill={isWhite ? '#f1f5f9' : '#0f172a'} stroke={mainStroke} strokeWidth="1.2" />
              <path d="M 123 48 L 221 98 L 225 100 L 127 50 Z" fill={isWhite ? '#f1f5f9' : '#0f172a'} stroke={mainStroke} strokeWidth="1.4" />

              {/* ── 4 Pilares Verticais de Elevação (Conexão Base ao Nível 2) ── */}
              <line x1="40" y1="90" x2="40" y2="60" stroke={mainStroke} strokeWidth="2.2" />
              <line x1="138" y1="142" x2="138" y2="112" stroke={mainStroke} strokeWidth="2.2" />
              <line x1="125" y1="48" x2="125" y2="18" stroke={mainStroke} strokeWidth="2.2" />
              <line x1="223" y1="98" x2="223" y2="68" stroke={mainStroke} strokeWidth="2.2" />

              {/* ── Deck Superior / Nível 2 (Bandeja Solar Fixa com Painéis) ── */}
              <g id="isoLevel2Deck">
                <path d="M 40 60 L 138 112 L 223 68 L 125 18 Z" fill={isWhite ? '#f8fafc' : '#1e293b'} stroke={mainStroke} strokeWidth="2" />
                <path d="M 40 64 L 138 116 L 223 72 L 223 68 L 138 112 L 40 60 Z" fill={isWhite ? '#cbd5e1' : '#334155'} stroke={mainStroke} strokeWidth="1" />

                {/* Linha Divisória dos Painéis Solares Nível 2 */}
                <line x1="82" y1="39" x2="180" y2="90" stroke={dimColor} strokeWidth="1.5" />

                {/* Grade de Células Fotovoltaicas L2 */}
                <line x1="60" y1="49" x2="158" y2="101" stroke={dimColor} strokeWidth="0.7" strokeDasharray="3,3" />
                <line x1="104" y1="28" x2="202" y2="79" stroke={dimColor} strokeWidth="0.7" strokeDasharray="3,3" />
                <line x1="75" y1="65" x2="98" y2="35" stroke={dimColor} strokeWidth="0.6" strokeDasharray="2,2" />
                <line x1="165" y1="102" x2="188" y2="72" stroke={dimColor} strokeWidth="0.6" strokeDasharray="2,2" />

                {/* Etiqueta Deck N2 com fundo limpo (sem cortar linhas) */}
                <rect x="136" y="14" width="112" height="13" fill={isWhite ? '#f8fafc' : '#0f172a'} fillOpacity="0.92" rx="2" />
                <text x="192" y="23" fontSize="7.4" fontWeight="800" fill={dimColor} textAnchor="middle">
                  DECK SOLAR N2 ({panelWatts}W)
                </text>
              </g>

              {/* ── Mecanismo da Bandeja Nível 1 & Sistema Deslizante ── */}
              {drawerOpen ? (
                /* GAVETA ISOMÉTRICA DESLIZADA / EXPANDIDA */
                <g id="isoDrawerOpen">
                  <line x1="42" y1="88" x2="12" y2="72" stroke={slideAccentColor} strokeWidth="2.5" strokeDasharray="4,2" />
                  <circle cx="27" cy="80" r="1.5" fill="#ffffff" stroke={slideAccentColor} />
                  <line x1="138" y1="138" x2="108" y2="122" stroke={slideAccentColor} strokeWidth="2.5" strokeDasharray="4,2" />
                  <circle cx="123" cy="130" r="1.5" fill="#ffffff" stroke={slideAccentColor} />

                  {/* Bandeja da Gaveta N1 Projetada */}
                  <path d="M 10 72 L 108 122 L 178 88 L 80 38 Z" fill={isWhite ? '#fff7ed' : '#2a1808'} stroke={slideAccentColor} strokeWidth="1.8" />
                  <path d="M 10 76 L 108 126 L 178 92 L 178 88 L 108 122 L 10 72 Z" fill={slideFillColor} stroke={slideAccentColor} strokeWidth="1" />

                  {/* Painel Solar Deslizado */}
                  <path d="M 16 74 L 104 119 L 172 87 L 84 42 Z" fill={slideFillColor} stroke={slideAccentColor} strokeWidth="1" />
                  <line x1="55" y1="58" x2="143" y2="103" stroke={slideAccentColor} strokeWidth="0.8" strokeDasharray="3,2" />

                  {/* Posição de Origem Recolhida sob o Nível 2 */}
                  <path d="M 44 86 L 134 133 L 204 98 L 114 51 Z" fill="none" stroke="#94a3b8" strokeWidth="1" strokeDasharray="3,3" />
                  <rect x="64" y="79" width="76" height="11" fill={isWhite ? '#fff7ed' : '#2a1808'} fillOpacity="0.85" rx="2" />
                  <text x="102" y="87" fontSize="6.8" fontWeight="700" fill="#64748b" textAnchor="middle">[Origem Recolhida]</text>

                  {/* Chamada limpa do Curso no canto superior esquerdo (área livre, sem sobrepor cotas) */}
                  <line x1="26" y1="74" x2="26" y2="33" stroke={slideAccentColor} strokeWidth="1" strokeDasharray="2,2" markerStart="url(#arrowOrange)" />
                  <rect x="0" y="18" width="78" height="14" fill={isWhite ? '#fff7ed' : '#2a1808'} stroke={slideAccentColor} strokeWidth="0.8" rx="2" />
                  <text x="39" y="28" fontSize="7.4" fontWeight="900" fill={slideAccentColor} textAnchor="middle">
                    Curso: {slideStrokeMm}mm
                  </text>
                </g>
              ) : (
                /* GAVETA ISOMÉTRICA RECOLHIDA */
                <g id="isoDrawerClosed">
                  <path d="M 44 86 L 134 133 L 204 98 L 114 51 Z" fill={slideFillColor} stroke={slideAccentColor} strokeWidth="1.5" />
                  <line x1="42" y1="88" x2="114" y2="51" stroke={slideAccentColor} strokeWidth="2.8" />
                  <line x1="134" y1="133" x2="204" y2="98" stroke={slideAccentColor} strokeWidth="2.8" />
                  <rect x="75" y="83" width="84" height="11" fill={isWhite ? '#fff7ed' : '#2a1808'} fillOpacity="0.88" rx="2" />
                  <text x="117" y="91" fontSize="7" fontWeight="800" fill={slideAccentColor} textAnchor="middle">
                    GAVETA L1 RECOLHIDA
                  </text>

                  <path d="M 10 72 L 108 122 L 178 88 L 80 38 Z" fill="none" stroke={slideAccentColor} strokeWidth="1.2" strokeDasharray="4,3" />
                  <line x1="134" y1="133" x2="108" y2="122" stroke={slideAccentColor} strokeWidth="1.4" markerEnd="url(#arrowOrange)" />
                  <line x1="44" y1="86" x2="18" y2="75" stroke={slideAccentColor} strokeWidth="1.4" markerEnd="url(#arrowOrange)" />

                  <rect x="0" y="18" width="114" height="14" fill={isWhite ? '#fff7ed' : '#2a1808'} stroke={slideAccentColor} strokeWidth="0.8" rx="2" />
                  <text x="57" y="28" fontSize="7.2" fontWeight="800" fill={slideAccentColor} textAnchor="middle">
                    Deslizamento ({slideStrokeMm}mm)
                  </text>
                </g>
              )}

              {/* ── Cotas Técnicas Isométricas 3D (Comprimento, Largura, Altura) ── */}
              {/* Cota Isométrica 1: Comprimento Total do Rack */}
              <line x1="140" y1="152" x2="148" y2="156" stroke={dimColor} strokeWidth="0.7" />
              <line x1="225" y1="108" x2="233" y2="112" stroke={dimColor} strokeWidth="0.7" />
              <line x1="146" y1="154" x2="231" y2="110" stroke={dimColor} strokeWidth="1.2" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
              <rect x="172" y="133" width="56" height="13" fill={isWhite ? '#f8fafc' : '#0f172a'} rx="2" />
              <text x="200" y="142" fontSize="7.8" fontWeight="800" fill={dimColor} textAnchor="middle">
                C: {rackLengthMm}mm
              </text>

              {/* Cota Isométrica 2: Largura Total do Rack */}
              <line x1="38" y1="98" x2="32" y2="101" stroke={dimColor} strokeWidth="0.7" />
              <line x1="138" y1="150" x2="132" y2="153" stroke={dimColor} strokeWidth="0.7" />
              <line x1="34" y1="100" x2="134" y2="152" stroke={dimColor} strokeWidth="1.2" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
              <rect x="52" y="116" width="54" height="13" fill={isWhite ? '#f8fafc' : '#0f172a'} rx="2" />
              <text x="79" y="125" fontSize="7.8" fontWeight="800" fill={dimColor} textAnchor="middle">
                L: {rackWidthMm}mm
              </text>

              {/* Cota Isométrica 3: Altura Total */}
              <line x1="225" y1="70" x2="237" y2="70" stroke={dimColor} strokeWidth="0.7" />
              <line x1="225" y1="104" x2="237" y2="104" stroke={dimColor} strokeWidth="0.7" />
              <line x1="234" y1="70" x2="234" y2="104" stroke={dimColor} strokeWidth="1.1" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
              <text x="239" y="90" fontSize="7.6" fontWeight="800" fill={dimColor}>
                {totalHeightMm}mm
              </text>

              {/* ── SETA DA VISTA FRONTAL (F ◄) — Totalmente dentro da moldura ── */}
              <g id="frontViewArrow">
                <line x1="86" y1="176" x2="64" y2="158" stroke={textColor} strokeWidth="1.6" markerEnd="url(#arrow)" />
                <rect x="90" y="168" width="22" height="15" fill={paperBg} stroke={textColor} strokeWidth="1" rx="2" />
                <text x="101" y="179" fontSize="9" fontWeight="900" fill={textColor} textAnchor="middle">
                  F
                </text>
                <text x="118" y="179" fontSize="7.6" fontWeight="700" fill={textColor}>Vista Frontal</text>
              </g>
            </g>

            {/* 2.2 Especificação Técnica & Detalhe do Trilho / Corrediça (Layout 2 colunas sem sobreposição) */}
            <g transform="translate(306, 28)">
              {/* Moldura da Mini-Ficha Técnica ampliada aproveitando toda a largura da caixa */}
              <rect x="0" y="0" width="302" height="184" fill={isWhite ? '#fff7ed' : '#1c1917'} stroke={slideAccentColor} strokeWidth="1.2" rx="4" />

              <text x="10" y="16" fontSize="9.2" fontWeight="900" fill={slideAccentColor}>
                {slideRailType === 'heavy_duty'
                  ? 'DETALHE: CORREDIÇA HEAVY DUTY'
                  : slideRailType === 'three_bolts'
                    ? 'DETALHE: 3 PARAFUSOS GUIA'
                    : 'DETALHE: TRILHO DE JANELA'}
              </text>
              <line x1="10" y1="22" x2="292" y2="22" stroke={slideAccentColor} strokeWidth="0.75" />

              {/* Divisor vertical sutil entre o corte técnico (esq.) e especificações (dir.) */}
              <line x1="124" y1="28" x2="124" y2="150" stroke={slideAccentColor} strokeWidth="0.7" strokeOpacity="0.3" strokeDasharray="3,2" />

              {/* Coluna Esquerda (x = 0..122): Corte Técnico do Sistema Deslizante */}
              {slideRailType === 'heavy_duty' ? (
                <g transform="translate(20, 38)">
                  <rect x="14" y="0" width="6" height="54" fill={isWhite ? '#94a3b8' : '#475569'} stroke={mainStroke} strokeWidth="1" />
                  <rect x="21" y="6" width="5" height="42" fill={slideAccentColor} stroke={mainStroke} strokeWidth="0.8" />
                  <rect x="27" y="11" width="5" height="32" fill={isWhite ? '#cbd5e1' : '#334155'} stroke={mainStroke} strokeWidth="0.8" />
                  <circle cx="20.5" cy="18" r="1.6" fill="#f8fafc" />
                  <circle cx="20.5" cy="36" r="1.6" fill="#f8fafc" />
                  <circle cx="26.5" cy="21" r="1.6" fill="#f8fafc" />
                  <circle cx="26.5" cy="33" r="1.6" fill="#f8fafc" />
                  <text x="38" y="22" fontSize="8" fontWeight="800" fill={dimColor}>53 mm</text>
                  <text x="38" y="36" fontSize="8" fontWeight="800" fill={slideAccentColor}>19 mm</text>
                  <text x="42" y="72" fontSize="7.4" fontWeight="800" fill={textColor} textAnchor="middle">Aço Zincado 150 kg</text>
                </g>
              ) : slideRailType === 'three_bolts' ? (
                <g transform="translate(10, 32)">
                  {/* Título superior centralizado na coluna esquerda */}
                  <text x="52" y="8" fontSize="7.2" fontWeight="800" fill={dimColor} textAnchor="middle">
                    Barra Superior
                  </text>
                  <text x="52" y="17" fontSize="6.8" fontWeight="700" fill={dimColor} textAnchor="middle">
                    (Anti-Tombamento)
                  </text>

                  {/* Desenho do corte centralizado em x = 22..82 */}
                  <g transform="translate(26, 24)">
                    {/* Barra Superior Horizontal */}
                    <rect x="0" y="0" width="52" height="7" fill={isWhite ? '#cbd5e1' : '#334155'} stroke={mainStroke} strokeWidth="1" />
                    {/* Barra Inferior Horizontal */}
                    <rect x="0" y="29" width="52" height="7" fill={isWhite ? '#cbd5e1' : '#334155'} stroke={mainStroke} strokeWidth="1" />

                    {/* Haste horizontal M8 Inox */}
                    <rect x="6" y="16" width="40" height="4" fill="#94a3b8" stroke={mainStroke} strokeWidth="0.6" />
                    {/* Luva / Rolo deslizante central em Teflon */}
                    <rect x="20" y="9" width="10" height="18" fill="#f8fafc" stroke={slideAccentColor} strokeWidth="0.9" />
                    {/* Arruela Teflon externa esquerda */}
                    <rect x="9" y="8" width="3" height="20" fill="#f8fafc" stroke={slideAccentColor} strokeWidth="0.8" />
                    {/* Cabeça sextavada M8 */}
                    <polygon points="2,14 6,13 9,13 9,23 6,23 2,22" fill="#64748b" stroke={mainStroke} strokeWidth="0.8" />
                    {/* Porca Parlock autotravante */}
                    <polygon points="38,13 41,13 45,14 45,22 41,23 38,23" fill="#64748b" stroke={mainStroke} strokeWidth="0.8" />
                  </g>

                  {/* Rótulos inferiores centralizados sem sair da coluna */}
                  <text x="52" y="75" fontSize="7.2" fontWeight="800" fill={dimColor} textAnchor="middle">
                    Barra Inferior (Carga)
                  </text>
                  <text x="52" y="87" fontSize="7" fontWeight="700" fill={textColor} textAnchor="middle">
                    Parafuso M8 Horizontal
                  </text>
                  <text x="52" y="98" fontSize="6.6" fontWeight="600" fill={slideAccentColor} textAnchor="middle">
                    Luva &amp; Arruela Teflon
                  </text>
                </g>
              ) : (
                <g transform="translate(18, 38)">
                  {/* Perfil Guia U Extrudado de Esquadria de Janela */}
                  <path d="M 10 0 L 26 0 L 26 6 L 15 6 L 15 48 L 26 48 L 26 54 L 10 54 Z" fill={isWhite ? '#cbd5e1' : '#334155'} stroke={mainStroke} strokeWidth="1" />
                  <rect x="15" y="25" width="3" height="4" fill={slideAccentColor} stroke={mainStroke} strokeWidth="0.5" />
                  <circle cx="23" cy="27" r="9" fill="#f8fafc" stroke={slideAccentColor} strokeWidth="1.2" />
                  <circle cx="23" cy="27" r="3.2" fill="#0284c7" stroke="#0f172a" strokeWidth="0.8" />
                  <circle cx="23" cy="27" r="1.3" fill="#ffffff" />

                  <text x="38" y="22" fontSize="8" fontWeight="800" fill={dimColor}>24 mm</text>
                  <text x="38" y="37" fontSize="8" fontWeight="800" fill={slideAccentColor}>20 mm</text>
                  <text x="44" y="72" fontSize="7.4" fontWeight="800" fill={textColor} textAnchor="middle">Linha 25/20 Nylon</text>
                </g>
              )}

              {/* Coluna Direita (x = 132..294): Especificações Técnicas sem sobreposição */}
              <g transform="translate(132, 34)">
                {slideRailType === 'heavy_duty' ? (
                  <>
                    <text x="0" y="10" fontSize="8.2" fontWeight="800" fill={textColor}>• Corrediça Heavy Duty</text>
                    <text x="0" y="24" fontSize="8" fontWeight="700" fill={textColor}>• Aço Laminado Zincado</text>
                    <text x="0" y="38" fontSize="8" fontWeight="700" fill={textColor}>• Esferas Inox Blindadas</text>
                    <text x="0" y="52" fontSize="8" fontWeight="700" fill={textColor}>• Curso: {slideStrokeMm} mm</text>
                    <text x="0" y="66" fontSize="8" fontWeight="700" fill={slideAccentColor}>• Capacidade: 150 kg</text>
                    <text x="0" y="80" fontSize="8" fontWeight="700" fill={slideAccentColor}>• Trava Lock-in / Lock-out</text>
                    <text x="0" y="94" fontSize="7.8" fontWeight="700" fill={textColor}>• 3 Estágios Telescópicos</text>
                    <text x="0" y="108" fontSize="7.6" fontWeight="600" fill="#64748b">• Amortecedor Emborrachado</text>
                  </>
                ) : slideRailType === 'three_bolts' ? (
                  <>
                    <text x="0" y="10" fontSize="8.2" fontWeight="800" fill={textColor}>• 3 Parafusos Horizontais M8</text>
                    <text x="0" y="24" fontSize="8" fontWeight="700" fill={textColor}>• Canal Horizontal Fixo</text>
                    <text x="0" y="38" fontSize="8" fontWeight="700" fill={textColor}>• Barra Sup. Anti-Tombamento</text>
                    <text x="0" y="52" fontSize="8" fontWeight="700" fill={textColor}>• Barra Inf. Apoio de Carga</text>
                    <text x="0" y="66" fontSize="8" fontWeight="700" fill={slideAccentColor}>• Fixação Direta na Placa</text>
                    <text x="0" y="80" fontSize="8" fontWeight="700" fill={slideAccentColor}>• S/ Estrutura Móvel Pesada</text>
                    <text x="0" y="94" fontSize="7.8" fontWeight="700" fill={textColor}>• Curso: {slideStrokeMm} mm</text>
                    <text x="0" y="108" fontSize="7.6" fontWeight="600" fill="#64748b">• Luva/Arruela Teflon Inox</text>
                  </>
                ) : (
                  <>
                    <text x="0" y="10" fontSize="8.2" fontWeight="800" fill={textColor}>• Perfil Guia de Janela</text>
                    <text x="0" y="24" fontSize="8" fontWeight="700" fill={textColor}>• Alumínio Esquadria</text>
                    <text x="0" y="38" fontSize="8" fontWeight="700" fill={textColor}>• Roldana Nylon Inox</text>
                    <text x="0" y="52" fontSize="8" fontWeight="700" fill={textColor}>• Curso: {slideStrokeMm} mm</text>
                    <text x="0" y="66" fontSize="8" fontWeight="700" fill={slideAccentColor}>• Imune a Chuva e Barro</text>
                    <text x="0" y="80" fontSize="8" fontWeight="700" fill={slideAccentColor}>• Não Trava c/ Poeira</text>
                    <text x="0" y="94" fontSize="7.8" fontWeight="700" fill={textColor}>• Pinos Trava-Trilho</text>
                    <text x="0" y="108" fontSize="7.6" fontWeight="600" fill="#64748b">• Fim de curso borracha</text>
                  </>
                )}
              </g>

              {/* Aviso de Aplicação */}
              <rect x="10" y="156" width="282" height="20" fill={isWhite ? '#fed7aa' : '#431407'} rx="3" />
              <text x="151" y="169" fontSize="8" fontWeight="800" fill={slideAccentColor} textAnchor="middle">
                Fixação direta nas longarinas
              </text>
            </g>
          </g>

          {/* ════════════════════════════════════════════════════════════════
              3. VISTA SUPERIOR / PLANTA DO RACK & BANDEJA DESLIZANTE (Top View - Inferior Esquerda)
                 Posicionada mais abaixo com folga total para a bandeja deslizada não cobrir o título nem a Vista 1
             ════════════════════════════════════════════════════════════════ */}
          <g transform="translate(50, 315)">
            <text x="0" y="0" fontSize="12.5" fontWeight="800" fill={textColor}>
              3. VISTA SUPERIOR / PLANTA COM PERCURSO DOS TRILHOS (Top View)
            </text>

            {/* Corpo da Planta deslocado +105px para baixo, deixando a bandeja aberta (y=-75 -> +30) livre abaixo do título */}
            <g transform="translate(0, 105)">
              {/* Eixos de Centro Traço-Ponto */}
              <line x1="225" y1="-82" x2="225" y2="280" stroke={centerLineColor} strokeWidth="1" strokeDasharray="14,3,3,3" />
              <line x1="15" y1="140" x2="435" y2="140" stroke={centerLineColor} strokeWidth="1" strokeDasharray="14,3,3,3" />

              {/* 3.1 Longarinas e Travessas do Rack Base Fixo */}
              <rect x="35" y="25" width="16" height="230" fill={isWhite ? '#f1f5f9' : '#1e293b'} stroke={mainStroke} strokeWidth="2" />
              <rect x="399" y="25" width="16" height="230" fill={isWhite ? '#f1f5f9' : '#1e293b'} stroke={mainStroke} strokeWidth="2" />
              <rect x="51" y="25" width="348" height="14" fill={isWhite ? '#f1f5f9' : '#1e293b'} stroke={mainStroke} strokeWidth="1.5" />
              <rect x="51" y="133" width="348" height="14" fill={isWhite ? '#f1f5f9' : '#1e293b'} stroke={mainStroke} strokeWidth="1.5" />
              <rect x="51" y="241" width="348" height="14" fill={isWhite ? '#f1f5f9' : '#1e293b'} stroke={mainStroke} strokeWidth="1.5" />

              {/* 3.2 Trilhos Montados nas Longarinas */}
              <rect x="51" y="30" width="8" height="220" fill={slideFillColor} stroke={slideAccentColor} strokeWidth="1.2" />
              <rect x="391" y="30" width="8" height="220" fill={slideFillColor} stroke={slideAccentColor} strokeWidth="1.2" />

              {/* 3.3 Gaveta Nível 1 — Representação Conforme Estado (Recolhida vs Deslizada) */}
              {drawerOpen ? (
                /* ESTADO ABERTO: Gaveta deslizada para frente, com trilhos estendidos */
                <g>
                  <line x1="55" y1="25" x2="55" y2="-65" stroke={slideAccentColor} strokeWidth="3" strokeDasharray="6,3" />
                  <line x1="395" y1="25" x2="395" y2="-65" stroke={slideAccentColor} strokeWidth="3" strokeDasharray="6,3" />

                  <rect x="62" y="-75" width="326" height="120" fill={isWhite ? '#fff7ed' : '#291809'} stroke={slideAccentColor} strokeWidth="2" />
                  <rect x="70" y="-70" width="310" height="110" fill={isWhite ? '#fed7aa' : '#431407'} stroke={slideAccentColor} strokeWidth="1.2" />
                  <text x="225" y="-15" fontSize="10" fontWeight="800" fill={slideAccentColor} textAnchor="middle">
                    BANDEJA N1 DESLIZADA ({panelWatts}W EXPANDIDO)
                  </text>

                  <rect x="62" y="55" width="326" height="170" fill="none" stroke="#94a3b8" strokeWidth="1" strokeDasharray="4,4" />
                  <text x="225" y="100" fontSize="9" fontWeight="600" fill="#94a3b8" textAnchor="middle">
                    [Posição Recolhida em Trânsito]
                  </text>

                  {/* Cota do Curso de Abertura */}
                  <line x1="418" y1="55" x2="455" y2="55" stroke={slideAccentColor} strokeWidth="0.75" />
                  <line x1="418" y1="-75" x2="455" y2="-75" stroke={slideAccentColor} strokeWidth="0.75" />
                  <line x1="448" y1="55" x2="448" y2="-75" stroke={slideAccentColor} strokeWidth="1.3" markerStart="url(#arrowOrange)" markerEnd="url(#arrowOrange)" />
                  <rect x="422" y="-18" width="90" height="16" fill={paperBg} />
                  <text x="467" y="-6" fontSize="9.5" fontWeight="800" fill={slideAccentColor} textAnchor="middle">
                    Curso: {slideStrokeMm} mm
                  </text>
                </g>
              ) : (
                /* ESTADO RECOLHIDO: Gaveta alojada dentro do rack, com linhas indicativas do percurso */
                <g>
                  <rect x="62" y="55" width="326" height="170" fill={isWhite ? '#fff7ed' : '#291809'} stroke={slideAccentColor} strokeWidth="2" />
                  <rect x="70" y="62" width="310" height="156" fill={isWhite ? '#fed7aa' : '#431407'} stroke={slideAccentColor} strokeWidth="1.2" />
                  <text x="225" y="145" fontSize="10.5" fontWeight="800" fill={slideAccentColor} textAnchor="middle">
                    BANDEJA L1 (RECOLHIDA SOB NÍVEL 2)
                  </text>

                  <rect x="62" y="-75" width="326" height="120" fill="none" stroke={slideAccentColor} strokeWidth="1.2" strokeDasharray="6,4" />
                  <text x="225" y="-20" fontSize="9" fontWeight="700" fill={slideAccentColor} textAnchor="middle">
                    ▲ Projeção do Deslizamento Frontal (Extração Total) ▲
                  </text>

                  <line x1="120" y1="50" x2="120" y2="-10" stroke={slideAccentColor} strokeWidth="1.5" markerEnd="url(#arrowOrange)" />
                  <line x1="330" y1="50" x2="330" y2="-10" stroke={slideAccentColor} strokeWidth="1.5" markerEnd="url(#arrowOrange)" />
                </g>
              )}

              {/* 3.4 Cotas Principais da Planta */}
              <line x1="35" y1="265" x2="35" y2="295" stroke={dimColor} strokeWidth="0.75" />
              <line x1="415" y1="265" x2="415" y2="295" stroke={dimColor} strokeWidth="0.75" />
              <line x1="35" y1="288" x2="415" y2="288" stroke={dimColor} strokeWidth="1.2" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
              <rect x="185" y="278" width="80" height="18" fill={paperBg} />
              <text x="225" y="291" fontSize="10.5" fontWeight="800" fill={dimColor} textAnchor="middle">{rackWidthMm} mm</text>

              <line x1="418" y1="25" x2="445" y2="25" stroke={dimColor} strokeWidth="0.75" />
              <line x1="418" y1="255" x2="445" y2="255" stroke={dimColor} strokeWidth="0.75" />
              <line x1="440" y1="25" x2="440" y2="255" stroke={dimColor} strokeWidth="1.2" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
              <rect x="420" y="132" width="75" height="18" fill={paperBg} />
              <text x="455" y="145" fontSize="10.5" fontWeight="800" fill={dimColor} textAnchor="middle">{rackLengthMm} mm</text>
            </g>
          </g>

          {/* ════════════════════════════════════════════════════════════════
              4. VISTA LATERAL ESQUERDA (Left Side View - Direita Meio)
                 COM O TRILHO E CURSO DE EXTRAÇÃO COTADOS
             ════════════════════════════════════════════════════════════════ */}
          <g transform="translate(700, 298)">
            <text x="0" y="0" fontSize="12.5" fontWeight="800" fill={textColor}>
              4. VISTA LATERAL COM CURSO DA BANDEJA SOLAR (Side View)
            </text>

            {/* 4.1 Longarina Base do Rack 40x40 */}
            <rect x="15" y="70" width="260" height="18" fill="url(#techHatch)" stroke={mainStroke} strokeWidth="2" />

            {/* 4.2 Sapatas nas Calhas (1000 mm entre eixos longitudinais) */}
            <rect x="55" y="88" width="22" height="15" fill="none" stroke={mainStroke} strokeWidth="1.5" />
            <rect x="210" y="88" width="22" height="15" fill="none" stroke={mainStroke} strokeWidth="1.5" />

            {/* 4.3 Pilares de Elevação do Nível 2 */}
            <rect x="30" y="26" width="14" height="44" fill="url(#techHatch)" stroke={mainStroke} strokeWidth="1.5" />
            <rect x="245" y="26" width="14" height="44" fill="url(#techHatch)" stroke={mainStroke} strokeWidth="1.5" />

            {/* 4.4 Longarina Superior L2 */}
            <rect x="20" y="12" width="250" height="14" fill="url(#techHatch)" stroke={mainStroke} strokeWidth="2" />

            {/* 4.5 TRILHO DE ALUMÍNIO DE JANELA DE CORRER (Fixado na longarina base) */}
            <rect x="25" y="52" width="240" height="14" fill={slideFillColor} stroke={slideAccentColor} strokeWidth="1.5" />
            {/* Batentes de fim de curso em borracha */}
            <rect x="25" y="50" width="8" height="18" fill="#1e293b" />
            <rect x="257" y="50" width="8" height="18" fill="#1e293b" />

            {/* 4.6 Gaveta Deslizada na Vista Lateral */}
            {drawerOpen ? (
              <g>
                {/* Gaveta estendida para a frente (à esquerda) */}
                <rect x="-110" y="44" width="135" height="14" fill={isWhite ? '#fed7aa' : '#7c2d12'} stroke={slideAccentColor} strokeWidth="1.5" />
                {/* Puxador da gaveta com trava rápida */}
                <rect x="-115" y="40" width="5" height="22" fill={slideAccentColor} />

                {/* Cota do Curso de Abertura Lateral */}
                <line x1="-110" y1="25" x2="25" y2="25" stroke={slideAccentColor} strokeWidth="1.2" markerStart="url(#arrowOrange)" markerEnd="url(#arrowOrange)" />
                <rect x="-70" y="16" width="85" height="15" fill={paperBg} />
                <text x="-27" y="27" fontSize="8.5" fontWeight="800" fill={slideAccentColor} textAnchor="middle">
                  Curso: {slideStrokeMm} mm
                </text>
              </g>
            ) : (
              <g>
                {/* Linha fantasma projetando o avanço lateral */}
                <rect x="-110" y="44" width="135" height="14" fill="none" stroke={slideAccentColor} strokeWidth="1.2" strokeDasharray="4,4" />
                <line x1="25" y1="59" x2="-60" y2="59" stroke={slideAccentColor} strokeWidth="1.5" markerEnd="url(#arrowOrange)" />
                <text x="-65" y="38" fontSize="8" fontWeight="700" fill={slideAccentColor}>
                  Extensão {slideStrokeMm}mm
                </text>
              </g>
            )}

            {/* Cotas da Vista Lateral */}
            <line x1="15" y1="92" x2="15" y2="125" stroke={dimColor} strokeWidth="0.75" />
            <line x1="275" y1="92" x2="275" y2="125" stroke={dimColor} strokeWidth="0.75" />
            <line x1="15" y1="120" x2="275" y2="120" stroke={dimColor} strokeWidth="1.2" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
            <rect x="115" y="110" width="60" height="18" fill={paperBg} />
            <text x="145" y="123" fontSize="9.5" fontWeight="800" fill={dimColor} textAnchor="middle">{rackLengthMm} mm</text>

            <line x1="66" y1="103" x2="66" y2="142" stroke={dimColor} strokeWidth="0.75" />
            <line x1="221" y1="103" x2="221" y2="142" stroke={dimColor} strokeWidth="0.75" />
            <line x1="66" y1="138" x2="221" y2="138" stroke={dimColor} strokeWidth="1.2" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
            <rect x="105" y="130" width="80" height="15" fill={paperBg} />
            <text x="145" y="141" fontSize="9" fontWeight="700" fill={dimColor} textAnchor="middle">{sapataSpanLongMm} mm (Sapatas)</text>
          </g>

          {/* ════════════════════════════════════════════════════════════════
              5. CARIMBO OFICIAL DE ENGENHARIA (Title Block ABNT / ISO - Inferior Direito)
             ════════════════════════════════════════════════════════════════ */}
          <g transform="translate(800, 490)">
            {/* Caixa do Carimbo */}
            <rect x="0" y="0" width="510" height="275" fill={isWhite ? '#f8fafc' : '#0f172a'} stroke={mainStroke} strokeWidth="2" />
            <line x1="0" y1="42" x2="510" y2="42" stroke={mainStroke} strokeWidth="1.5" />
            <line x1="0" y1="86" x2="510" y2="86" stroke={mainStroke} strokeWidth="1.5" />
            <line x1="0" y1="134" x2="510" y2="134" stroke={mainStroke} strokeWidth="1.5" />
            <line x1="0" y1="182" x2="510" y2="182" stroke={mainStroke} strokeWidth="1.5" />
            <line x1="0" y1="230" x2="510" y2="230" stroke={mainStroke} strokeWidth="1.5" />
            <line x1="255" y1="86" x2="255" y2="230" stroke={mainStroke} strokeWidth="1.5" />

            {/* Linha 1: Título Principal */}
            <text x="14" y="26" fontSize="11.5" fontWeight="900" fill={textColor}>
              DOBLÒ SOLAR EXPANDER — RACK DE TETO & BANDEJA DESLIZANTE
            </text>

            {/* Linha 2: Especificação do Sistema de Trilhos de Janela */}
            <text x="14" y="58" fontSize="8.5" fontWeight="800" fill={slideAccentColor}>SISTEMA DESLIZANTE / TRILHOS:</text>
            <text x="14" y="74" fontSize="9.5" fontWeight="900" fill={slideAccentColor}>
              {slideRailType === 'heavy_duty'
                ? `Corrediças Telescópicas Heavy Duty Industrial (Aço 150kg) | Curso ${slideStrokeMm}mm`
                : slideRailType === 'three_bolts'
                  ? `Sistema Deslizante 3 Parafusos Guia (Canal Duplo Barras Finas) | Curso ${slideStrokeMm}mm`
                  : `Trilhos de Janela de Correr (Alumínio) + Roldanas Nylon Inox | Curso ${slideStrokeMm}mm`}
            </text>

            {/* Linha 3: Material e Placas */}
            <text x="14" y="103" fontSize="8" fontWeight="700" fill="#64748b">PAINEL SOLAR ATIVO:</text>
            <text x="14" y="119" fontSize="9.5" fontWeight="800" fill={dimColor}>
              {panelModel} ({panelWatts}W)
            </text>

            <text x="268" y="103" fontSize="8" fontWeight="700" fill="#64748b">ESTRUTURA / PERFIL:</text>
            <text x="268" y="119" fontSize="9.5" fontWeight="800" fill={textColor}>
              {materialName}
            </text>

            {/* Linha 4: Dimensões e Capacidade */}
            <text x="14" y="151" fontSize="8" fontWeight="700" fill="#64748b">ENVELOPE TÉCNICO (C×L×A):</text>
            <text x="14" y="167" fontSize="9.5" fontWeight="800" fill={textColor}>
              {rackLengthMm} × {rackWidthMm} × {totalHeightMm} mm
            </text>

            <text x="268" y="151" fontSize="8" fontWeight="700" fill="#64748b">PESO RACK + PAINÉIS:</text>
            <text x="268" y="167" fontSize="9.5" fontWeight="800" fill="#10b981">
              {rackWeightStats.activeTotal} kg (Limite Teto: 100 kg)
            </text>

            {/* Linha 5: Folga Lateral e Norma */}
            <text x="14" y="199" fontSize="8" fontWeight="700" fill="#64748b">TRAVAMENTO / SEGURANÇA:</text>
            <text x="14" y="214" fontSize="8.5" fontWeight="800" fill={textColor}>
              Pinos Trava-Trilho Lock-in / Lock-out
            </text>

            <text x="268" y="199" fontSize="8" fontWeight="700" fill="#64748b">NORMA / PROJEÇÃO:</text>
            <text x="268" y="214" fontSize="8.5" fontWeight="800" fill={textColor}>
              NBR 10067 / 1º Diedro ISO 128
            </text>
            {/* Símbolo do 1º Diedro */}
            <g transform="translate(440, 192)">
              <line x1="-4" y1="11" x2="34" y2="11" stroke={centerLineColor} strokeWidth="0.75" strokeDasharray="4,2" />
              <polygon points="0,6 12,3 12,19 0,16" fill="none" stroke={textColor} strokeWidth="1" />
              <circle cx="23" cy="11" r="3.5" fill="none" stroke={textColor} strokeWidth="1" />
              <circle cx="23" cy="11" r="7" fill="none" stroke={textColor} strokeWidth="1" />
            </g>

            {/* Linha 6: Rodapé Veículo e Status */}
            <text x="14" y="256" fontSize="8" fontWeight="600" fill="#64748b">APLICAÇÃO: FIAT DOBLÒ (CALHAS 1360mm)</text>
            <text x="268" y="256" fontSize="8" fontWeight="800" fill={dimColor}>
              DESENHO MECÂNICO APROVADO — REV. 2.5
            </text>
          </g>
        </g>
      )}

      {/* ════════════════════════════════════════════════════════════════
          FOLHA 02 / 02: TOLDO RETRÁTIL OVERLAND & PLANO DE CORTE DE TECIDO
         ════════════════════════════════════════════════════════════════ */}
      {activeSheet === 'awning' && (
        isBatwing ? (
          <g id="folha-02-toldo-batwing-270">
            {/* ────────────────────────────────────────────────────────
                1. PERSPECTIVA ISOMÉTRICA 3D COTADA (Superior Esquerda)
               ──────────────────────────────────────────────────────── */}
            <g transform="translate(45, 45)">
              <text x="0" y="0" fontSize="11" fontWeight="800" fill={textColor}>
                1. PERSPECTIVA ISOMÉTRICA 3D — TOLDO ASA DE MORCEGO 270° (ESC. 1:25)
              </text>
              <text x="0" y="14" fontSize="8" fontWeight="600" fill="#64748b">
                Quina traseira {isBatwingDriver ? 'esquerda (motorista)' : 'direita (passageiro)'} da Fiat Doblò • Leque 270° • 5 braços radiais
              </text>

              {/* Silhueta Isométrica da Traseira/Teto da Doblò */}
              <path
                d="M 40 185 Q 120 150, 220 150 Q 320 150, 400 185"
                fill="none"
                stroke={isWhite ? '#cbd5e1' : '#334155'}
                strokeWidth="1.2"
                strokeDasharray="4,3"
              />
              <line x1="220" y1="150" x2="220" y2="280" stroke={centerLineColor} strokeWidth="0.75" strokeDasharray="10,3,3,3" />

              {/* Rack de Teto Base */}
              <rect x="110" y="152" width="220" height="10" fill="url(#techHatch)" stroke={mainStroke} strokeWidth="1.2" />

              {/* Conjunto do Toldo com Espelhamento Dinâmico para Passageiro (+X) vs Motorista (-X) */}
              <g transform={isBatwingDriver ? "translate(440, 0) scale(-1, 1)" : undefined}>
                {/* Calha Backbone U Longitudinal */}
                <line x1="140" y1="156" x2="285" y2="156" stroke="#38bdf8" strokeWidth="4" strokeLinecap="round" />

                {/* Mancal Central do Pivô 270° na Quina Traseira */}
                <circle cx="285" cy="156" r="7" fill="#f59e0b" stroke="#0f172a" strokeWidth="1.5" />
                <circle cx="285" cy="156" r="3" fill="#38bdf8" stroke="#0f172a" strokeWidth="1" />

                {/* LONA DO TOLDO EM LEQUE 270° (${isContinuous ? 'PEÇA ÚNICA CONTÍNUA MONOBLOCO' : '5 GOMOS RADIAIS COM CORTES RETOS'}) */}
                <polygon
                  points="285,156 165,105 95,145 110,225 200,270 365,230"
                  fill="url(#fabricHatch)"
                  stroke="#0284c7"
                  strokeWidth="1.8"
                  fillOpacity="0.85"
                />
                {/* Perímetro Externo com Cortes Retos Tensionados entre os Braços */}
                <line x1="165" y1="105" x2="95" y2="145" stroke="#0284c7" strokeWidth="2" strokeLinecap="round" />
                <line x1="95" y1="145" x2="110" y2="225" stroke="#0284c7" strokeWidth="2" strokeLinecap="round" />
                <line x1="110" y1="225" x2="200" y2="270" stroke="#0284c7" strokeWidth="2" strokeLinecap="round" />
                <line x1="200" y1="270" x2="365" y2="230" stroke="#0284c7" strokeWidth="2" strokeLinecap="round" />

                {/* 5 Braços Radiais Articulados no Pivô Central */}
                <line x1="285" y1="156" x2="165" y2="105" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" />
                <line x1="285" y1="156" x2="95" y2="145" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" />
                <line x1="285" y1="156" x2="110" y2="225" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" />
                <line x1="285" y1="156" x2="200" y2="270" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" />
                <line x1="285" y1="156" x2="365" y2="230" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" />

                {/* Costuras Radiais entre os Gomos */}
                <line x1="285" y1="156" x2="95" y2="145" stroke="#0284c7" strokeWidth="0.8" strokeDasharray="3,2" />
                <line x1="285" y1="156" x2="110" y2="225" stroke="#0284c7" strokeWidth="0.8" strokeDasharray="3,2" />
                <line x1="285" y1="156" x2="200" y2="270" stroke="#0284c7" strokeWidth="0.8" strokeDasharray="3,2" />

                {/* 1 Poste Telescópico Central de Apoio ao Solo (Apenas no Braço Central #3) */}
                <line x1="110" y1="225" x2="110" y2="305" stroke="#10b981" strokeWidth="2.8" />
                <rect x="107" y="260" width="6" height="5" fill="#fbbf24" stroke="#0f172a" strokeWidth="0.8" />
                <ellipse cx="110" cy="305" rx="7" ry="2.5" fill="#64748b" stroke={mainStroke} strokeWidth="1" />
                <line x1="110" y1="225" x2="75" y2="318" stroke="#f97316" strokeWidth="1" strokeDasharray="3,2" />
              </g>

              {/* Linha do Solo de Referência */}
              <line x1="15" y1="305" x2="415" y2="305" stroke="#94a3b8" strokeWidth="0.75" strokeDasharray="4,4" />
              <text x="15" y="320" fontSize="8" fill="#64748b">NÍVEL DO SOLO (0.00)</text>

              {/* Cotas Isométricas */}
              <line x1="285" y1="140" x2="165" y2="90" stroke={dimColor} strokeWidth="1.1" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
              <rect x="200" y="105" width="75" height="14" fill={paperBg} />
              <text x="237" y="116" fontSize="8.5" fontWeight="800" fill={dimColor} textAnchor="middle">R = {awningStats.extensionMm} mm</text>

              <rect x="150" y="234" width="170" height="18" rx="4" fill={paperBg} stroke="#f59e0b" strokeWidth="1" />
              <text x="235" y="246" fontSize="8.5" fontWeight="900" fill="#f59e0b" textAnchor="middle">
                270° de Cobertura Overland
              </text>

              <line x1="380" y1="230" x2="380" y2="305" stroke="#10b981" strokeWidth="1" markerStart="url(#arrowGreen)" markerEnd="url(#arrowGreen)" />
              <rect x="385" y="260" width="55" height="14" fill={paperBg} />
              <text x="412" y="271" fontSize="8.5" fontWeight="800" fill="#10b981" textAnchor="middle">~2100 mm</text>
            </g>

            {/* ────────────────────────────────────────────────────────
                2. PLANTA BAIXA COTADA — LEQUE 270° E COBERTURA (Superior Direita)
               ──────────────────────────────────────────────────────── */}
            <g transform="translate(680, 45)">
              <text x="0" y="0" fontSize="11" fontWeight="800" fill={textColor}>
                2. PLANTA BAIXA COTADA — LEQUE 270° & COBERTURA (ESC. 1:25)
              </text>
              <text x="0" y="14" fontSize="8" fontWeight="600" fill="#64748b">
                Pivô central na quina {isBatwingDriver ? 'esquerda (motorista)' : 'direita (passageiro)'} • 5 Braços radiais • {fabricCut.netAreaM2} m²
              </text>

              {/* Planta Baixa da Fiat Doblò */}
              <rect x="235" y="45" width="90" height="190" rx="8" fill={isWhite ? '#f8fafc' : '#1e293b'} stroke="#64748b" strokeWidth="1.2" />
              <path d="M 240 75 Q 280 65, 320 75" fill="none" stroke="#94a3b8" strokeWidth="1" />
              <line x1="280" y1="230" x2="280" y2="235" stroke="#64748b" strokeWidth="1.5" />
              <text x="280" y="140" fontSize="8.5" fill="#64748b" textAnchor="middle">FIAT DOBLÒ</text>

              {/* Calha Backbone U Longitudinal no Rack */}
              <rect x="227" y="65" width="8" height="165" fill="#38bdf8" stroke={mainStroke} strokeWidth="1.2" />
              <rect x="223" y="75" width="6" height="10" fill="#38bdf8" stroke={mainStroke} strokeWidth="0.8" />
              <rect x="223" y="140" width="6" height="10" fill="#38bdf8" stroke={mainStroke} strokeWidth="0.8" />
              <rect x="223" y="210" width="6" height="10" fill="#38bdf8" stroke={mainStroke} strokeWidth="0.8" />

              {/* Superfície da Lona Aberta (Leque 270°) */}
              {/* Superfície da Lona Aberta (Leque Multifacetado 270° com Cortes 100% Retos) */}
              <polygon
                points="231,225 231,80 97,169 128,327 286,359 376,225"
                fill="url(#fabricHatch)"
                stroke="#0284c7"
                strokeWidth="2"
              />
              {/* Costuras Radiais entre os 5 Braços */}
              <line x1="231" y1="225" x2="97" y2="169" stroke="#0284c7" strokeWidth="1" strokeDasharray="4,3" />
              <line x1="231" y1="225" x2="128" y2="327" stroke="#0284c7" strokeWidth="1" strokeDasharray="4,3" />
              <line x1="231" y1="225" x2="286" y2="359" stroke="#0284c7" strokeWidth="1" strokeDasharray="4,3" />
              {/* Perímetro Externo Retilíneo entre os Terminais dos Braços */}
              <line x1="231" y1="80" x2="97" y2="169" stroke="#0284c7" strokeWidth="2" />
              <line x1="97" y1="169" x2="128" y2="327" stroke="#0284c7" strokeWidth="2" />
              <line x1="128" y1="327" x2="286" y2="359" stroke="#0284c7" strokeWidth="2" />
              <line x1="286" y1="359" x2="376" y2="225" stroke="#0284c7" strokeWidth="2" />

              {/* 5 Braços Radiais no Top View */}
              <line x1="231" y1="225" x2="231" y2="80" stroke="#f59e0b" strokeWidth="3.5" strokeLinecap="round" />
              <line x1="231" y1="225" x2="97" y2="169" stroke="#f59e0b" strokeWidth="3.5" strokeLinecap="round" />
              <line x1="231" y1="225" x2="128" y2="327" stroke="#f59e0b" strokeWidth="3.5" strokeLinecap="round" />
              <line x1="231" y1="225" x2="286" y2="359" stroke="#f59e0b" strokeWidth="3.5" strokeLinecap="round" />
              <line x1="231" y1="225" x2="376" y2="225" stroke="#f59e0b" strokeWidth="3.5" strokeLinecap="round" />

              {/* Pivô Central CNC na Quina Traseira */}
              <circle cx="231" cy="225" r="7" fill="#f59e0b" stroke="#0f172a" strokeWidth="1.5" />
              <circle cx="231" cy="225" r="3" fill="#38bdf8" stroke="#0f172a" strokeWidth="1" />

              {/* Tiras Envolventes Costuradas nos 5 Braços (Superior + Inferior) */}
              <line x1="231" y1="225" x2="231" y2="80" stroke="#0284c7" strokeWidth="6" strokeOpacity="0.35" strokeLinecap="round" />
              <line x1="231" y1="225" x2="97" y2="169" stroke="#0284c7" strokeWidth="6" strokeOpacity="0.35" strokeLinecap="round" />
              <line x1="231" y1="225" x2="128" y2="327" stroke="#0284c7" strokeWidth="6" strokeOpacity="0.35" strokeLinecap="round" />
              <line x1="231" y1="225" x2="286" y2="359" stroke="#0284c7" strokeWidth="6" strokeOpacity="0.35" strokeLinecap="round" />
              <line x1="231" y1="225" x2="376" y2="225" stroke="#0284c7" strokeWidth="6" strokeOpacity="0.35" strokeLinecap="round" />

              {/* Arco Indicador de 270° */}
              <path
                d="M 231 170 A 55 55 0 0 0 286 225"
                fill="none"
                stroke="#ea580c"
                strokeWidth="1.5"
                strokeDasharray="4,3"
                markerEnd="url(#arrowOrange)"
              />
              <rect x="160" y="184" width="140" height="16" rx="3" fill={paperBg} stroke="#ea580c" strokeWidth="0.8" />
              <text x="230" y="195" fontSize="8" fontWeight="800" fill="#ea580c" textAnchor="middle">Varredura: 270° Contínuo</text>

              {/* Badge Central de Cobertura */}
              <rect x="85" y="235" width="130" height="26" rx="4" fill={paperBg} stroke="#10b981" strokeWidth="1.5" />
              <text x="150" y="251" fontSize="9.5" fontWeight="900" fill="#10b981" textAnchor="middle">
                ☀️ ÁREA: {fabricCut.netAreaM2} m² ÚTEIS
              </text>

              {/* Cota do Raio R */}
              <line x1="231" y1="262" x2="376" y2="262" stroke={dimColor} strokeWidth="1.1" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
              <rect x="275" y="254" width="60" height="14" fill={paperBg} />
              <text x="305" y="265" fontSize="8.5" fontWeight="800" fill={dimColor} textAnchor="middle">R = {awningStats.extensionMm} mm</text>
            </g>

            {/* ────────────────────────────────────────────────────────
                3. ELEVAÇÃO LATERAL & POSTES DE SUSTENTAÇÃO (Inferior Esquerda)
               ──────────────────────────────────────────────────────── */}
            <g transform="translate(45, 420)">
              <text x="0" y="0" fontSize="10.5" fontWeight="800" fill={textColor}>
                3. ELEVAÇÃO LATERAL & POSTES (ESC. 1:25)
              </text>
              <text x="0" y="14" fontSize="8" fontWeight="600" fill="#64748b">
                Pivô no rack (2,10m) • 1 Poste telescópico central (braço #3) • Caimento 120mm
              </text>

              {/* Linha do Solo com Hachura */}
              <line x1="15" y1="260" x2="315" y2="260" stroke={mainStroke} strokeWidth="1.5" />
              <line x1="25" y1="260" x2="20" y2="268" stroke="#94a3b8" strokeWidth="0.8" />
              <line x1="65" y1="260" x2="60" y2="268" stroke="#94a3b8" strokeWidth="0.8" />
              <line x1="105" y1="260" x2="100" y2="268" stroke="#94a3b8" strokeWidth="0.8" />
              <line x1="145" y1="260" x2="140" y2="268" stroke="#94a3b8" strokeWidth="0.8" />
              <line x1="185" y1="260" x2="180" y2="268" stroke="#94a3b8" strokeWidth="0.8" />
              <line x1="225" y1="260" x2="220" y2="268" stroke="#94a3b8" strokeWidth="0.8" />
              <line x1="265" y1="260" x2="260" y2="268" stroke="#94a3b8" strokeWidth="0.8" />
              <line x1="305" y1="260" x2="300" y2="268" stroke="#94a3b8" strokeWidth="0.8" />

              {/* Perfil Lateral da Doblò */}
              <path
                d="M 285 260 L 285 140 Q 280 120, 260 120 L 190 120 Q 160 120, 140 145 L 110 170 L 40 170 L 40 260 Z"
                fill="none"
                stroke={isWhite ? '#cbd5e1' : '#334155'}
                strokeWidth="1.2"
                strokeDasharray="4,3"
              />

              {/* Mancal Central do Pivô no Rack (Nível 2100mm) */}
              <rect x="278" y="70" width="12" height="12" rx="3" fill="#f59e0b" stroke={mainStroke} strokeWidth="1.5" />

              {/* Braço Radial com Caimento Técnico (120mm) */}
              <line x1="280" y1="76" x2="70" y2="92" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" />

              {/* Superfície da Lona com Caimento */}
              <polygon
                points="280,76 70,92 70,97 280,81"
                fill="url(#fabricHatch)"
                stroke="#0284c7"
                strokeWidth="1"
              />

              {/* 1 Poste Telescópico Central de Sustentação (Braço Intermediário #3) */}
              <rect x="172" y="85" width="7" height="90" fill="#10b981" stroke={mainStroke} strokeWidth="0.8" />
              <rect x="170" y="172" width="11" height="8" rx="1" fill="#fbbf24" stroke={mainStroke} strokeWidth="0.8" />
              <rect x="173" y="180" width="5" height="79" fill="#14b8a6" stroke={mainStroke} strokeWidth="0.8" />
              <ellipse cx="175" cy="259" rx="8" ry="3" fill="#64748b" stroke={mainStroke} strokeWidth="1" />
              <line x1="175" y1="259" x2="163" y2="280" stroke="#dc2626" strokeWidth="1.5" />

              {/* Cotas da Elevação */}
              <line x1="305" y1="70" x2="305" y2="260" stroke={dimColor} strokeWidth="1.1" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
              <rect x="285" y="155" width="50" height="15" fill={paperBg} />
              <text x="310" y="167" fontSize="9" fontWeight="800" fill={dimColor} textAnchor="middle">2100 mm</text>

              <line x1="45" y1="76" x2="45" y2="92" stroke="#ea580c" strokeWidth="1.2" markerStart="url(#arrowOrange)" markerEnd="url(#arrowOrange)" />
              <text x="40" y="86" fontSize="8" fontWeight="800" fill="#ea580c" textAnchor="end">120 mm</text>
              <text x="40" y="96" fontSize="7" fill="#64748b" textAnchor="end">(Caimento)</text>

              <line x1="35" y1="92" x2="35" y2="260" stroke="#10b981" strokeWidth="1" markerStart="url(#arrowGreen)" markerEnd="url(#arrowGreen)" />
              <text x="30" y="180" fontSize="8.5" fontWeight="800" fill="#10b981" textAnchor="end">1980 mm</text>

              <line x1="70" y1="245" x2="280" y2="245" stroke={dimColor} strokeWidth="1.1" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
              <rect x="145" y="238" width="60" height="14" fill={paperBg} />
              <text x="175" y="249" fontSize="8.5" fontWeight="800" fill={dimColor} textAnchor="middle">R = {awningStats.extensionMm} mm</text>
            </g>

            {/* ────────────────────────────────────────────────────────
                4. PLANO DE CORTE DO TECIDO — 5 GOMOS RADIAIS (Inferior Centro)
               ──────────────────────────────────────────────────────── */}
            <g transform="translate(480, 430)">
              <text x="0" y="0" fontSize="11" fontWeight="800" fill={textColor}>
                4. PLANO DE CORTE DO TECIDO — {isContinuous ? 'PEÇA ÚNICA CONTÍNUA 270° MONOBLOCO' : `${fabricCut.sectorCount ?? 4} GOMOS RADIAIS`} (ESC. 1:20)
              </text>
              <text x="0" y="14" fontSize="8.5" fontWeight="600" fill="#64748b">
                {isContinuous ? 'Corte contínuo 270° • Sem emendas radiais • Túneis passadeiras costurados sob a lona' : `Molde industrial retilíneo • ${fabricCut.sectorCount ?? 4} gomos trapezoidais (${fabricCut.sectorAngleDeg ?? 67}°) • Base: ${fabricCut.finishedWidthMm}mm (Bruto: ${fabricCut.cutWidthMm}mm)`}
              </text>

              {isContinuous ? (
                /* ─── CORTE INTEIRO MONOBLOCO CONTÍNUO 270° COM MARCAÇÃO DOS 5 GOMOS / PASSADEIRAS ─── */
                <g id="continuous-fabric-cutting-pattern">
                  {/* Reforço de Vértice / Mancal do Pivô em PVC Náutico 650g/m² (Setor Ø300mm R=150mm) */}
                  <polygon
                    points="145,112 145,94 128,103 133,123 153,127 163,112"
                    fill="url(#cornerPvcHatch)"
                    stroke="#ef4444"
                    strokeWidth="1.2"
                  />
                  <text x="175" y="98" fontSize="7" fontWeight="800" fill="#ef4444">
                    Reforço PVC Pivô Ø300mm
                  </text>

                  {/* Lona Externa Monobloco 270° (Corte Bruto c/ Bainha 40mm) */}
                  <polygon
                    points="145,112 145,36 75,83 91,166 174,182 221,112"
                    stroke={textColor}
                    strokeWidth="2"
                    fill="url(#fabricHatch)"
                  />

                  {/* Linha Tracejada de Bainha Perimetral Dupla 40mm (Acabado R=1700mm) */}
                  <polygon
                    points="145,112 145,40 79,85 94,163 172,178 217,112"
                    stroke="#ea580c"
                    strokeWidth="1.1"
                    strokeDasharray="3,2"
                    fill="none"
                  />

                  {/* 5 Linhas Radiais de Marcação dos Gomos / Pesponto das Fitas Passadeiras dos Braços */}
                  <line x1="145" y1="112" x2="145" y2="36" stroke="#f59e0b" strokeWidth="1.5" strokeDasharray="4,2.5" />
                  <line x1="145" y1="112" x2="75" y2="83" stroke="#f59e0b" strokeWidth="1.5" strokeDasharray="4,2.5" />
                  <line x1="145" y1="112" x2="91" y2="166" stroke="#f59e0b" strokeWidth="1.5" strokeDasharray="4,2.5" />
                  <line x1="145" y1="112" x2="174" y2="182" stroke="#f59e0b" strokeWidth="1.5" strokeDasharray="4,2.5" />
                  <line x1="145" y1="112" x2="221" y2="112" stroke="#f59e0b" strokeWidth="1.5" strokeDasharray="4,2.5" />

                  {/* Numeração e Guias das Passadeiras (Gomos 1 a 4 / Braços 1 a 5) */}
                  <text x="148" y="55" fontSize="6.8" fontWeight="800" fill="#f59e0b">Passadeira #1</text>
                  <text x="68" y="75" fontSize="6.8" fontWeight="800" fill="#f59e0b" textAnchor="end">Passadeira #2</text>
                  <text x="75" y="155" fontSize="6.8" fontWeight="800" fill="#f59e0b" textAnchor="end">Passadeira #3</text>
                  <text x="155" y="194" fontSize="6.8" fontWeight="800" fill="#f59e0b">Passadeira #4</text>
                  <text x="228" y="115" fontSize="6.8" fontWeight="800" fill="#f59e0b">Passadeira #5</text>

                  {/* Arco e Cota do Ângulo Total de 270° */}
                  <path
                    d="M 170 112 A 25 25 0 1 1 145 87"
                    fill="none"
                    stroke="#10b981"
                    strokeWidth="1.2"
                    strokeDasharray="2,2"
                  />
                  <text x="180" y="80" fontSize="7.5" fontWeight="900" fill="#10b981">
                    270° Inteiriço
                  </text>

                  {/* Ilhoses de Fixação Ø12mm e Reforços de Canto nos Terminais dos 5 Braços */}
                  <circle cx="145" cy="40" r="3.5" fill="#fbbf24" stroke="#0f172a" strokeWidth="1" />
                  <circle cx="79" cy="85" r="3.5" fill="#fbbf24" stroke="#0f172a" strokeWidth="1" />
                  <circle cx="94" cy="163" r="3.5" fill="#fbbf24" stroke="#0f172a" strokeWidth="1" />
                  <circle cx="172" cy="178" r="3.5" fill="#fbbf24" stroke="#0f172a" strokeWidth="1" />
                  <circle cx="217" cy="112" r="3.5" fill="#fbbf24" stroke="#0f172a" strokeWidth="1" />

                  {/* Badge Explicativo Central */}
                  <rect x="0" y="25" width="135" height="28" rx="3" fill={paperBg} stroke={dimColor} strokeWidth="1.1" />
                  <text x="5" y="36" fontSize="7.2" fontWeight="800" fill={dimColor}>
                    CORTE MONOBLOCO 1 PEÇA
                  </text>
                  <text x="5" y="47" fontSize="6.5" fontWeight="700" fill={textColor}>
                    R={fabricCut.finishedLengthMm}mm • Sem costura de gomos
                  </text>

                  <rect x="185" y="130" width="130" height="28" rx="3" fill={paperBg} stroke="#ea580c" strokeWidth="1.1" />
                  <text x="190" y="141" fontSize="7" fontWeight="800" fill="#ea580c">
                    MARCAÇÃO DOS GOMOS
                  </text>
                  <text x="190" y="152" fontSize="6.5" fontWeight="600" fill={textColor}>
                    Linhas guia p/ costura das fitas
                  </text>

                  {/* Legenda de Bainha */}
                  <text x="125" y="204" fontSize="7.5" fontWeight="800" fill="#ea580c" textAnchor="middle">
                    Bainha Perimetral Dupla 40mm (Corte Bruto R = {fabricCut.cutLengthMm} mm)
                  </text>
                </g>
              ) : (
                /* ─── CORTE SEGMENTADO EM 5 GOMOS TRAPEZOIDAIS SEPARADOS ─── */
                <g id="segmented-fabric-cutting-pattern">
                  {/* Reforço em Cunha / Vértice do Pivô em PVC Náutico 650g/m² */}
                  <polygon points="125,35 105,70 145,70" fill="url(#cornerPvcHatch)" stroke="#ef4444" strokeWidth="1" />
                  <text x="125" y="30" fontSize="7.5" fontWeight="800" fill="#ef4444" textAnchor="middle">Reforço PVC Pivô</text>

                  {/* Molde do Gomo com Cortes 100% Retos (Alfaiataria Industrial Retilínea) */}
                  <polygon
                    points="125,35 45,185 205,185"
                    stroke={textColor}
                    strokeWidth="2"
                    fill="url(#fabricHatch)"
                  />
                  {/* Linhas Tracejadas de Costura Francesa (30mm) e Bainha Dupla Reta (40mm) */}
                  <line x1="125" y1="50" x2="57" y2="178" stroke="#f59e0b" strokeWidth="1.2" strokeDasharray="4,3" />
                  <line x1="125" y1="50" x2="193" y2="178" stroke="#f59e0b" strokeWidth="1.2" strokeDasharray="4,3" />
                  <line x1="57" y1="178" x2="193" y2="178" stroke="#ea580c" strokeWidth="1.2" strokeDasharray="3,2" />

                  {/* Cotas do Gomo */}
                  <text x="45" y="115" fontSize="7.5" fontWeight="800" fill="#f59e0b" transform="rotate(-62 45 115)">
                    Sobreposição 30mm
                  </text>
                  <text x="175" y="95" fontSize="7.5" fontWeight="800" fill="#f59e0b" transform="rotate(62 175 95)">
                    Sobreposição 30mm
                  </text>
                  <rect x="30" y="196" width="190" height="14" rx="2" fill={paperBg} />
                  <text x="125" y="206" fontSize="7.5" fontWeight="800" fill="#ea580c" textAnchor="middle">
                    Bainha Dupla 40mm (Corte Reto: {fabricCut.cutWidthMm}mm)
                  </text>

                  {/* Detalhe: 2 Tiras Envolventes no Tubo Ø24mm (Superior + Inferior, sem Ilhoses) */}
                  <g transform="translate(260, 45)">
                    <text x="105" y="0" fontSize="8.5" fontWeight="800" fill="#f59e0b" textAnchor="middle">
                      DETALHE: 2 TIRAS NO TUBO Ø24 mm
                    </text>
                    <circle cx="105" cy="90" r="22" fill="rgba(148, 163, 184, 0.25)" stroke={textColor} strokeWidth="1.8" />
                    <text x="105" y="93" fontSize="8" fontWeight="800" fill={textColor} textAnchor="middle">Ø24 mm</text>

                    <line x1="15" y1="90" x2="81" y2="90" stroke="#38bdf8" strokeWidth="2.4" />
                    <line x1="129" y1="90" x2="195" y2="90" stroke="#38bdf8" strokeWidth="2.4" />
                    <text x="35" y="83" fontSize="7" fontWeight="700" fill="#38bdf8" textAnchor="middle">Gomo A</text>
                    <text x="175" y="83" fontSize="7" fontWeight="700" fill="#38bdf8" textAnchor="middle">Gomo B</text>

                    <path d="M 55 86 L 80 86 A 25 25 0 0 1 130 86 L 155 86" fill="none" stroke="#f59e0b" strokeWidth="2.3" />
                    <text x="105" y="54" fontSize="7.5" fontWeight="800" fill="#f59e0b" textAnchor="middle">Tira Superior (80 mm)</text>

                    <path d="M 55 94 L 80 94 A 25 25 0 0 0 130 94 L 155 94" fill="none" stroke="#10b981" strokeWidth="2.3" />
                    <text x="105" y="132" fontSize="7.5" fontWeight="800" fill="#10b981" textAnchor="middle">Tira Inferior (80 mm)</text>

                    <line x1="60" y1="81" x2="60" y2="99" stroke="#ef4444" strokeWidth="1.1" strokeDasharray="2,1.5" />
                    <line x1="70" y1="81" x2="70" y2="99" stroke="#ef4444" strokeWidth="1.1" strokeDasharray="2,1.5" />
                    <line x1="140" y1="81" x2="140" y2="99" stroke="#ef4444" strokeWidth="1.1" strokeDasharray="2,1.5" />
                    <line x1="150" y1="81" x2="150" y2="99" stroke="#ef4444" strokeWidth="1.1" strokeDasharray="2,1.5" />

                    <text x="105" y="152" fontSize="7" fontWeight="700" fill="#ef4444" textAnchor="middle">
                      Costura dupla nas abas 20 mm (estanque)
                    </text>
                  </g>

                  {/* Badge com Especificação do Gomo */}
                  <rect x="52" y="102" width="146" height="36" rx="4" fill={paperBg} stroke={dimColor} strokeWidth="1.2" />
                  <text x="125" y="114" fontSize="8.5" fontWeight="900" fill={dimColor} textAnchor="middle">
                    × {fabricCut.sectorCount ?? 4} GOMOS IGUAIS ({fabricCut.sectorAngleDeg ?? 67}°)
                  </text>
                  <text x="125" y="125" fontSize="7" fontWeight="700" fill={textColor} textAnchor="middle">
                    Lado: {fabricCut.radialEdgeMm ?? fabricCut.finishedLengthMm}mm • Pivô: {fabricCut.innerChordMm ?? 9}mm
                  </text>
                  <text x="125" y="134" fontSize="6.8" fontWeight="600" fill="#64748b" textAnchor="middle">
                    Base: {fabricCut.finishedWidthMm}mm (Bruto: {fabricCut.cutWidthMm}mm)
                  </text>
                </g>
              )}

              {/* Box de Especificação do Tecido */}
              <rect
                x="10"
                y="210"
                width="310"
                height="76"
                rx="4"
                fill={isWhite ? '#f8fafc' : '#0f172a'}
                stroke={mainStroke}
                strokeWidth="1"
              />
              <text x="18" y="225" fontSize="8" fontWeight="800" fill="#f59e0b">ESPECIFICAÇÕES DA LONA ASA 270°:</text>
              <text x="18" y="238" fontSize="7.2" fill={textColor}>• Tecido: {fabricCut.fabricType}</text>
              <text x="18" y="250" fontSize="7.2" fill={textColor}>• Fio: Poliamida nº 40 Bonderizada c/ costura francesa</text>
              <text x="18" y="262" fontSize="7.2" fill={textColor}>• Vértice: Reforço em leque PVC Náutico 650g/m²</text>
              <text x="18" y="275" fontSize="7.5" fontWeight="800" fill="#10b981">• Área Útil: {fabricCut.netAreaM2} m² (Área Bruta: {fabricCut.grossAreaM2} m²)</text>
            </g>

            {/* ────────────────────────────────────────────────────────
                5. CARIMBO OFICIAL DE ENGENHARIA (Inferior Direito)
               ──────────────────────────────────────────────────────── */}
            <g transform="translate(800, 490)">
              <rect x="0" y="0" width="510" height="275" fill={isWhite ? '#f8fafc' : '#0f172a'} stroke={mainStroke} strokeWidth="2" />
              <line x1="0" y1="42" x2="510" y2="42" stroke={mainStroke} strokeWidth="1.5" />
              <line x1="0" y1="86" x2="510" y2="86" stroke={mainStroke} strokeWidth="1.5" />
              <line x1="0" y1="134" x2="510" y2="134" stroke={mainStroke} strokeWidth="1.5" />
              <line x1="0" y1="182" x2="510" y2="182" stroke={mainStroke} strokeWidth="1.5" />
              <line x1="0" y1="230" x2="510" y2="230" stroke={mainStroke} strokeWidth="1.5" />
              <line x1="255" y1="86" x2="255" y2="230" stroke={mainStroke} strokeWidth="1.5" />

              {/* Linha 1: Título Principal */}
              <text x="14" y="26" fontSize="11.5" fontWeight="900" fill={textColor}>
                DOBLÒ OVERLAND — TOLDO ASA DE MORCEGO 270° ({isBatwingDriver ? 'ESQUERDA / MOTORISTA' : 'DIREITA / PASSAGEIRO'})
              </text>

              {/* Linha 2: Mecanismo de Abertura */}
              <text x="14" y="58" fontSize="8.5" fontWeight="800" fill="#f59e0b">MECANISMO CINEMÁTICO:</text>
              <text x="14" y="74" fontSize="9.5" fontWeight="900" fill="#f59e0b">
                Pivô Central 270° na Quina {isBatwingDriver ? 'Esquerda (Motorista)' : 'Direita (Passageiro)'} + 5 Braços
              </text>

              {/* Linha 3: Dimensões de Corte vs Acabado */}
              <text x="14" y="103" fontSize="8" fontWeight="700" fill="#64748b">CORTE DO GOMO (BRUTO):</text>
              <text x="14" y="119" fontSize="9.5" fontWeight="800" fill={textColor}>
                {isContinuous ? `Peça Única R=${fabricCut.cutLengthMm} mm` : `5× Gomos R=${fabricCut.cutLengthMm} mm`}
              </text>

              <text x="268" y="103" fontSize="8" fontWeight="700" fill="#64748b">MEDIDA NOMINAL ACABADA:</text>
              <text x="268" y="119" fontSize="9.5" fontWeight="800" fill={dimColor}>
                Raio R={fabricCut.finishedLengthMm} mm (270°)
              </text>

              {/* Linha 4: Perfis e Peso */}
              <text x="14" y="151" fontSize="8" fontWeight="700" fill="#64748b">ESTRUTURA METÁLICA:</text>
              <text x="14" y="167" fontSize="9.5" fontWeight="800" fill={textColor}>
                Alumínio 6063-T6 + Inox 304 + Teflon
              </text>

              <text x="268" y="151" fontSize="8" fontWeight="700" fill="#64748b">PESO TOTAL TOLDO:</text>
              <text x="268" y="167" fontSize="9.5" fontWeight="800" fill="#10b981">
                {awningStats.totalAwningWeightKg} kg ({fabricCut.netAreaM2} m² sombra)
              </text>

              {/* Linha 5: Fixação Estanque e Norma */}
              <text x="14" y="199" fontSize="8" fontWeight="700" fill="#64748b">FIXAÇÃO / ANCORAGEM:</text>
              <text x="14" y="214" fontSize="8.5" fontWeight="800" fill={textColor}>
                {fabricCut.armWrapStrips
                  ? `${fabricCut.armWrapStrips.totalStripsQty}× Tiras Envolventes (Sup+Inf) + Poste`
                  : `${fabricCut.eyeletsQty}× Ilhoses Latão Ø12mm + 3 Postes`}
              </text>

              <text x="268" y="199" fontSize="8" fontWeight="700" fill="#64748b">FOLHA / NORMA:</text>
              <text x="268" y="214" fontSize="8.5" fontWeight="800" fill={textColor}>
                02 / 02 • NBR 10067 / ISO 128
              </text>
              {/* Símbolo do 1º Diedro */}
              <g transform="translate(440, 192)">
                <line x1="-4" y1="11" x2="34" y2="11" stroke={centerLineColor} strokeWidth="0.75" strokeDasharray="4,2" />
                <polygon points="0,6 12,3 12,19 0,16" fill="none" stroke={textColor} strokeWidth="1" />
                <circle cx="23" cy="11" r="3.5" fill="none" stroke={textColor} strokeWidth="1" />
                <circle cx="23" cy="11" r="7" fill="none" stroke={textColor} strokeWidth="1" />
              </g>

              {/* Linha 6: Rodapé Status */}
              <text x="14" y="256" fontSize="8" fontWeight="600" fill="#64748b">FIAT DOBLÒ • OVERLAND EXPEDITION</text>
              <text x="268" y="256" fontSize="8" fontWeight="800" fill={dimColor}>
                REV. 2.5 — APROVADO
              </text>
            </g>
          </g>
        ) : (
          <g id="folha-02-toldo-reto">
          {/* ────────────────────────────────────────────────────────
              1. PERSPECTIVA ISOMÉTRICA 3D COTADA (Superior Esquerda)
             ──────────────────────────────────────────────────────── */}
          <g transform="translate(45, 45)">
            <text x="0" y="0" fontSize="11" fontWeight="800" fill={textColor}>
              1. PERSPECTIVA ISOMÉTRICA 3D — TOLDO RETRÁTIL (ESC. 1:20)
            </text>
            <text x="0" y="14" fontSize="8" fontWeight="600" fill="#64748b">
              Montado na Fiat Doblò • 2 Pivôs abertos a 90° • Barra posterior travada
            </text>

            {/* Silhueta Isométrica da Traseira/Teto da Doblò */}
            <path
              d="M 40 185 Q 120 150, 220 150 Q 320 150, 400 185"
              fill="none"
              stroke={isWhite ? '#cbd5e1' : '#334155'}
              strokeWidth="1.2"
              strokeDasharray="4,3"
            />
            <line x1="220" y1="150" x2="220" y2="280" stroke={centerLineColor} strokeWidth="0.75" strokeDasharray="10,3,3,3" />

            {/* Rack de Teto Base e Travessa Traseira 40x40 */}
            <rect x="110" y="152" width="220" height="10" fill="url(#techHatch)" stroke={mainStroke} strokeWidth="1.2" />

            {/* Calha / Estojo Tubular do Toldo (Ø90mm) */}
            <rect x="115" y="148" width="210" height="14" rx="4" fill={isWhite ? '#475569' : '#1e293b'} stroke={mainStroke} strokeWidth="1.5" />
            <rect x="110" y="146" width="6" height="18" rx="2" fill="#334155" stroke={mainStroke} strokeWidth="1" />
            <rect x="324" y="146" width="6" height="18" rx="2" fill="#334155" stroke={mainStroke} strokeWidth="1" />

            {/* Suportes Reforçados em L de Aço Inox (Fixação no Rack) */}
            <rect x="140" y="144" width="10" height="8" fill="#38bdf8" stroke={mainStroke} strokeWidth="0.8" />
            <rect x="290" y="144" width="10" height="8" fill="#38bdf8" stroke={mainStroke} strokeWidth="0.8" />

            {/* 2 Pivôs Mecânicos Articulados (Extremidades) */}
            <circle cx="118" cy="155" r="5" fill="#f59e0b" stroke="#0f172a" strokeWidth="1.2" />
            <circle cx="322" cy="155" r="5" fill="#f59e0b" stroke="#0f172a" strokeWidth="1.2" />

            {/* LONA DO TOLDO (Tecido Oxford Ripstop) - Projeção 3D Aberta */}
            <polygon
              points="118,155 322,155 240,250 50,250"
              fill="url(#fabricHatch)"
              stroke="#0284c7"
              strokeWidth="1.5"
              fillOpacity="0.8"
            />
            {/* Linha de curvatura natural de escoamento */}
            <path d="M 50 250 Q 145 258, 240 250" fill="none" stroke="#0284c7" strokeWidth="1" strokeDasharray="3,2" />

            {/* Braço 1 (Esquerdo - Desdobrado a 90°) */}
            <line x1="118" y1="155" x2="50" y2="250" stroke="#f59e0b" strokeWidth="3.5" strokeLinecap="round" />
            {/* Braço 2 (Direito - Desdobrado a 90°) */}
            <line x1="322" y1="155" x2="240" y2="250" stroke="#f59e0b" strokeWidth="3.5" strokeLinecap="round" />

            {/* Barra de Trás / Lead Bar (Encaixada após a montagem) */}
            <line x1="50" y1="250" x2="240" y2="250" stroke="#06b6d4" strokeWidth="3.5" strokeLinecap="round" />

            {/* Pés Telescópicos de Sustentação ao Solo */}
            <line x1="50" y1="250" x2="50" y2="285" stroke="#10b981" strokeWidth="3" />
            <rect x="47" y="283" width="6" height="5" fill="#fbbf24" stroke="#0f172a" strokeWidth="0.8" />
            <line x1="50" y1="288" x2="50" y2="315" stroke="#14b8a6" strokeWidth="2" />
            <ellipse cx="50" cy="315" rx="7" ry="2.5" fill="#64748b" stroke={mainStroke} strokeWidth="1" />
            <line x1="50" y1="250" x2="15" y2="318" stroke="#f97316" strokeWidth="1" strokeDasharray="3,2" />
            <line x1="12" y1="315" x2="18" y2="324" stroke="#dc2626" strokeWidth="1.5" />

            <line x1="240" y1="250" x2="240" y2="285" stroke="#10b981" strokeWidth="3" />
            <rect x="237" y="283" width="6" height="5" fill="#fbbf24" stroke="#0f172a" strokeWidth="0.8" />
            <line x1="240" y1="288" x2="240" y2="315" stroke="#14b8a6" strokeWidth="2" />
            <ellipse cx="240" cy="315" rx="7" ry="2.5" fill="#64748b" stroke={mainStroke} strokeWidth="1" />
            <line x1="240" y1="250" x2="275" y2="318" stroke="#f97316" strokeWidth="1" strokeDasharray="3,2" />
            <line x1="272" y1="315" x2="278" y2="324" stroke="#dc2626" strokeWidth="1.5" />

            {/* Linha do Solo de Referência */}
            <line x1="5" y1="315" x2="295" y2="315" stroke="#94a3b8" strokeWidth="0.75" strokeDasharray="4,4" />
            <text x="5" y="328" fontSize="8" fill="#64748b">NÍVEL DO SOLO (0.00)</text>

            {/* Cotas Isométricas */}
            <line x1="118" y1="140" x2="322" y2="140" stroke={dimColor} strokeWidth="1.1" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
            <rect x="180" y="132" width="80" height="14" fill={paperBg} />
            <text x="220" y="143" fontSize="9" fontWeight="800" fill={dimColor} textAnchor="middle">{awningWidthMm} mm</text>

            <line x1="330" y1="155" x2="250" y2="250" stroke="#f59e0b" strokeWidth="1.1" markerStart="url(#arrowAmber)" markerEnd="url(#arrowAmber)" />
            <rect x="290" y="195" width="85" height="14" fill={paperBg} />
            <text x="332" y="206" fontSize="8.5" fontWeight="800" fill="#f59e0b" textAnchor="middle">Ext: {awningDepthMm} mm</text>

            <line x1="255" y1="250" x2="255" y2="315" stroke="#10b981" strokeWidth="1" markerStart="url(#arrowGreen)" markerEnd="url(#arrowGreen)" />
            <rect x="260" y="275" width="55" height="14" fill={paperBg} />
            <text x="287" y="286" fontSize="8.5" fontWeight="800" fill="#10b981" textAnchor="middle">~2100 mm</text>
          </g>

          {/* ────────────────────────────────────────────────────────
              2. PLANTA BAIXA COTADA — CINEMÁTICA E COBERTURA (Superior Direita)
             ──────────────────────────────────────────────────────── */}
          <g transform="translate(680, 45)">
            <text x="0" y="0" fontSize="11" fontWeight="800" fill={textColor}>
              2. PLANTA BAIXA COTADA — CINEMÁTICA & COBERTURA (ESC. 1:20)
            </text>
            <text x="0" y="14" fontSize="8" fontWeight="600" fill="#64748b">
              2 Pivôs independentes nas pontas • Abertura sequencial 90° • Área: {fabricCut.netAreaM2} m²
            </text>

            {/* Calha / Estojo de Fixação no Rack */}
            <rect x="30" y="55" width="280" height="14" rx="3" fill={isWhite ? '#475569' : '#1e293b'} stroke={mainStroke} strokeWidth="1.5" />
            <rect x="50" y="47" width="12" height="8" fill="#38bdf8" stroke={mainStroke} strokeWidth="0.8" />
            <rect x="164" y="47" width="12" height="8" fill="#38bdf8" stroke={mainStroke} strokeWidth="0.8" />
            <rect x="278" y="47" width="12" height="8" fill="#38bdf8" stroke={mainStroke} strokeWidth="0.8" />

            {/* Pivô 1 (Esquerdo) */}
            <circle cx="30" cy="62" r="6" fill="#f59e0b" stroke="#0f172a" strokeWidth="1.5" />
            {/* Pivô 2 (Direito) */}
            <circle cx="310" cy="62" r="6" fill="#f59e0b" stroke="#0f172a" strokeWidth="1.5" />

            {/* Arcos de Rotação Sequencial */}
            <path d="M 120 62 A 90 90 0 0 1 30 152" fill="none" stroke="#f59e0b" strokeWidth="1.2" strokeDasharray="4,3" markerEnd="url(#arrowAmber)" />
            <rect x="36" y="106" width="100" height="13" fill={paperBg} rx="2" />
            <text x="40" y="115" fontSize="7.5" fontWeight="700" fill="#f59e0b">Estágio 1: 0° a 90°</text>

            <path d="M 220 62 A 90 90 0 0 0 310 152" fill="none" stroke="#f59e0b" strokeWidth="1.2" strokeDasharray="4,3" markerEnd="url(#arrowAmber)" />
            <rect x="204" y="106" width="100" height="13" fill={paperBg} rx="2" />
            <text x="208" y="115" fontSize="7.5" fontWeight="700" fill="#f59e0b">Estágio 2: 0° a 90°</text>

            {/* Superfície da Lona Aberta */}
            <rect x="30" y="62" width="280" height="165" fill="url(#fabricHatch)" stroke="#0284c7" strokeWidth="1.5" />

            {/* Braço Lateral Esquerdo */}
            <line x1="30" y1="62" x2="30" y2="227" stroke="#f59e0b" strokeWidth="3.5" strokeLinecap="round" />
            {/* Braço Lateral Direito */}
            <line x1="310" y1="62" x2="310" y2="227" stroke="#f59e0b" strokeWidth="3.5" strokeLinecap="round" />

            {/* Barra Frontal / Posterior Móvel */}
            <line x1="30" y1="227" x2="310" y2="227" stroke="#06b6d4" strokeWidth="3.5" strokeLinecap="round" />

            {/* Linha Diagonal e Ângulos de 90° */}
            <line x1="30" y1="62" x2="310" y2="227" stroke="#64748b" strokeWidth="0.8" strokeDasharray="4,4" />
            <path d="M 30 82 L 50 82 L 50 62" fill="none" stroke="#f59e0b" strokeWidth="1" />
            <circle cx="40" cy="72" r="1.5" fill="#f59e0b" />

            {/* Ilhoses de Fixação nos Cantos */}
            <circle cx="38" cy="70" r="3" fill="#fbbf24" stroke="#0f172a" strokeWidth="0.8" />
            <circle cx="302" cy="70" r="3" fill="#fbbf24" stroke="#0f172a" strokeWidth="0.8" />
            <circle cx="38" cy="219" r="3" fill="#fbbf24" stroke="#0f172a" strokeWidth="0.8" />
            <circle cx="302" cy="219" r="3" fill="#fbbf24" stroke="#0f172a" strokeWidth="0.8" />

            {/* Badge Central com Área Útil Sombreada */}
            <rect x="105" y="132" width="130" height="26" rx="4" fill={paperBg} stroke="#10b981" strokeWidth="1.5" />
            <text x="170" y="148" fontSize="9.5" fontWeight="900" fill="#10b981" textAnchor="middle">
              ☀️ ÁREA: {fabricCut.netAreaM2} m² ÚTEIS
            </text>

            {/* Cotas da Planta Baixa */}
            <line x1="30" y1="36" x2="310" y2="36" stroke={dimColor} strokeWidth="1.2" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
            <rect x="130" y="26" width="80" height="16" fill={paperBg} />
            <text x="170" y="38" fontSize="10" fontWeight="800" fill={dimColor} textAnchor="middle">{awningWidthMm} mm</text>

            <line x1="330" y1="62" x2="330" y2="227" stroke="#f59e0b" strokeWidth="1.2" markerStart="url(#arrowAmber)" markerEnd="url(#arrowAmber)" />
            <rect x="336" y="136" width="115" height="18" fill={paperBg} />
            <text x="393" y="149" fontSize="9" fontWeight="800" fill="#f59e0b" textAnchor="middle">Prof: {awningDepthMm} mm</text>
            <text x="393" y="162" fontSize="7.5" fill="#64748b" textAnchor="middle">(= Largura do Estojo)</text>

            <text x="190" y="180" fontSize="8" fill="#64748b" transform="rotate(27 190 180)">
              Diag: ~{Math.round(Math.hypot(awningWidthMm, awningDepthMm))} mm
            </text>
          </g>

          {/* ────────────────────────────────────────────────────────
              3. ELEVAÇÃO POSTERIOR & CAIMENTO PLUVIAL (Inferior Esquerda)
             ──────────────────────────────────────────────────────── */}
          <g transform="translate(45, 420)">
            <text x="0" y="0" fontSize="10.5" fontWeight="800" fill={textColor}>
              3. ELEVAÇÃO POSTERIOR & CAIMENTO (ESC. 1:25)
            </text>
            <text x="0" y="14" fontSize="8" fontWeight="600" fill="#64748b">
              Declive 120mm p/ escoamento de chuva • Postes telescópicos (1,20m a 2,15m)
            </text>

            {/* Linha do Solo com Hachura */}
            <line x1="15" y1="260" x2="315" y2="260" stroke={mainStroke} strokeWidth="1.5" />
            <line x1="25" y1="260" x2="20" y2="268" stroke="#94a3b8" strokeWidth="0.8" />
            <line x1="65" y1="260" x2="60" y2="268" stroke="#94a3b8" strokeWidth="0.8" />
            <line x1="105" y1="260" x2="100" y2="268" stroke="#94a3b8" strokeWidth="0.8" />
            <line x1="145" y1="260" x2="140" y2="268" stroke="#94a3b8" strokeWidth="0.8" />
            <line x1="185" y1="260" x2="180" y2="268" stroke="#94a3b8" strokeWidth="0.8" />
            <line x1="225" y1="260" x2="220" y2="268" stroke="#94a3b8" strokeWidth="0.8" />
            <line x1="265" y1="260" x2="260" y2="268" stroke="#94a3b8" strokeWidth="0.8" />
            <line x1="305" y1="260" x2="300" y2="268" stroke="#94a3b8" strokeWidth="0.8" />

            {/* Perfil Traseiro da Doblò */}
            <path
              d="M 35 150 Q 80 115, 165 115 Q 250 115, 295 150"
              fill="none"
              stroke={isWhite ? '#cbd5e1' : '#334155'}
              strokeWidth="1.2"
              strokeDasharray="4,3"
            />

            {/* Estojo do Toldo no Rack (Nível 2100mm) */}
            <rect x="40" y="70" width="250" height="12" rx="3" fill="#475569" stroke={mainStroke} strokeWidth="1.5" />

            {/* Superfície Inclinada da Lona (Caimento de 120 mm) */}
            <polygon
              points="40,76 290,76 290,92 40,92"
              fill="url(#fabricHatch)"
              stroke="#0284c7"
              strokeWidth="1.2"
            />

            {/* Barra Frontal Móvel no Nível Rebaixado (Nível 1980mm) */}
            <rect x="35" y="90" width="260" height="7" rx="1.5" fill="#06b6d4" stroke={mainStroke} strokeWidth="1.2" />

            {/* Poste Telescópico Esquerdo */}
            <rect x="47" y="97" width="7" height="80" fill="#10b981" stroke={mainStroke} strokeWidth="0.8" />
            <rect x="45" y="174" width="11" height="8" rx="1" fill="#fbbf24" stroke={mainStroke} strokeWidth="0.8" />
            <rect x="48" y="182" width="5" height="77" fill="#14b8a6" stroke={mainStroke} strokeWidth="0.8" />
            <ellipse cx="50" cy="259" rx="8" ry="3" fill="#64748b" stroke={mainStroke} strokeWidth="1" />
            <line x1="50" y1="259" x2="38" y2="280" stroke="#dc2626" strokeWidth="1.5" />

            {/* Poste Telescópico Direito */}
            <rect x="276" y="97" width="7" height="80" fill="#10b981" stroke={mainStroke} strokeWidth="0.8" />
            <rect x="274" y="174" width="11" height="8" rx="1" fill="#fbbf24" stroke={mainStroke} strokeWidth="0.8" />
            <rect x="277" y="182" width="5" height="77" fill="#14b8a6" stroke={mainStroke} strokeWidth="0.8" />
            <ellipse cx="280" cy="259" rx="8" ry="3" fill="#64748b" stroke={mainStroke} strokeWidth="1" />
            <line x1="280" y1="259" x2="292" y2="280" stroke="#dc2626" strokeWidth="1.5" />

            {/* Cotas da Elevação */}
            <line x1="305" y1="70" x2="305" y2="260" stroke={dimColor} strokeWidth="1.1" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
            <rect x="285" y="155" width="50" height="15" fill={paperBg} />
            <text x="310" y="167" fontSize="9" fontWeight="800" fill={dimColor} textAnchor="middle">2100 mm</text>

            <line x1="25" y1="76" x2="25" y2="92" stroke="#ea580c" strokeWidth="1.2" markerStart="url(#arrowOrange)" markerEnd="url(#arrowOrange)" />
            <text x="20" y="86" fontSize="8" fontWeight="800" fill="#ea580c" textAnchor="end">120 mm</text>
            <text x="20" y="96" fontSize="7" fill="#64748b" textAnchor="end">(Caimento)</text>

            <line x1="20" y1="97" x2="20" y2="260" stroke="#10b981" strokeWidth="1" markerStart="url(#arrowGreen)" markerEnd="url(#arrowGreen)" />
            <text x="15" y="180" fontSize="8.5" fontWeight="800" fill="#10b981" textAnchor="end">1980 mm</text>

            <line x1="50" y1="245" x2="280" y2="245" stroke={dimColor} strokeWidth="1" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
            <rect x="135" y="238" width="60" height="14" fill={paperBg} />
            <text x="165" y="249" fontSize="8.5" fontWeight="800" fill={dimColor} textAnchor="middle">{awningWidthMm} mm</text>
          </g>

          {/* ────────────────────────────────────────────────────────
              4. PLANO DE CORTE DO TECIDO — ALFAIATARIA TÉCNICA 2D (Inferior Centro)
             ──────────────────────────────────────────────────────── */}
          <g transform="translate(460, 420)">
            <text x="0" y="0" fontSize="10.5" fontWeight="800" fill={textColor}>
              4. CORTE DO TECIDO — ALFAIATARIA (ESC. 1:15)
            </text>
            <text x="0" y="14" fontSize="8" fontWeight="600" fill="#64748b">
              Molde industrial • Bainha dupla perimetral (+80mm) • Reforços nos cantos
            </text>

            {/* Linha Contínua Externa: Corte Bruto da Tesoura */}
            <rect x="15" y="32" width="220" height="175" fill="none" stroke={textColor} strokeWidth="2" />
            <text x="125" y="27" fontSize="8.5" fontWeight="800" fill={textColor} textAnchor="middle">
              Corte Bruto: {fabricCut.cutWidthMm} × {fabricCut.cutLengthMm} mm
            </text>

            {/* Linha Tracejada Interna: Linha de Dobra da Bainha / Acabado */}
            <rect
              x="27"
              y="44"
              width="196"
              height="151"
              fill="url(#fabricHatch)"
              stroke="#f59e0b"
              strokeWidth="1.5"
              strokeDasharray="4,3"
            />

            {/* Cotas da Margem de Bainha Dupla (40mm por borda) */}
            <line x1="15" y1="38" x2="27" y2="38" stroke="#ea580c" strokeWidth="1" markerStart="url(#arrowOrange)" markerEnd="url(#arrowOrange)" />
            <text x="32" y="36" fontSize="7.5" fontWeight="800" fill="#ea580c">40mm (Bainha 20+20)</text>

            {/* 4 Reforços Triangulares de PVC Naval 650g/m² nos Cantos */}
            <polygon points="27,44 55,44 27,72" fill="url(#cornerPvcHatch)" stroke="#ef4444" strokeWidth="1" />
            <polygon points="223,44 195,44 223,72" fill="url(#cornerPvcHatch)" stroke="#ef4444" strokeWidth="1" />
            <polygon points="27,195 55,195 27,167" fill="url(#cornerPvcHatch)" stroke="#ef4444" strokeWidth="1" />
            <polygon points="223,195 195,195 223,167" fill="url(#cornerPvcHatch)" stroke="#ef4444" strokeWidth="1" />

            {/* 4 Ilhoses de Latão Niquelado Ø12mm */}
            <circle cx="36" cy="53" r="4.5" fill="#fbbf24" stroke="#0f172a" strokeWidth="1" />
            <circle cx="36" cy="53" r="2" fill={paperBg} />
            <circle cx="214" cy="53" r="4.5" fill="#fbbf24" stroke="#0f172a" strokeWidth="1" />
            <circle cx="214" cy="53" r="2" fill={paperBg} />
            <circle cx="36" cy="186" r="4.5" fill="#fbbf24" stroke="#0f172a" strokeWidth="1" />
            <circle cx="36" cy="186" r="2" fill={paperBg} />
            <circle cx="214" cy="186" r="4.5" fill="#fbbf24" stroke="#0f172a" strokeWidth="1" />
            <circle cx="214" cy="186" r="2" fill={paperBg} />

            {/* Canal Frontal para Keder / Vivo de Borracha Ø7mm */}
            <rect x="27" y="190" width="196" height="5" fill="#06b6d4" stroke="#0284c7" strokeWidth="0.8" />
            <text x="125" y="185" fontSize="7.5" fontWeight="800" fill="#06b6d4" textAnchor="middle">
              Guia Keder Ø7mm (Encaixe Barra Frontal)
            </text>

            {/* Medida Nominal Acabada Centralizada */}
            <rect x="70" y="105" width="110" height="24" rx="4" fill={paperBg} stroke={dimColor} strokeWidth="1.2" />
            <text x="125" y="118" fontSize="9" fontWeight="900" fill={dimColor} textAnchor="middle">
              ACABADO NOMINAL:
            </text>
            <text x="125" y="127" fontSize="8" fontWeight="800" fill={textColor} textAnchor="middle">
              {fabricCut.finishedWidthMm} × {fabricCut.finishedLengthMm} mm
            </text>

            {/* Box de Especificação do Tecido */}
            <rect
              x="10"
              y="210"
              width="310"
              height="76"
              rx="4"
              fill={isWhite ? '#f8fafc' : '#0f172a'}
              stroke={mainStroke}
              strokeWidth="1"
            />
            <text x="18" y="225" fontSize="8" fontWeight="800" fill="#f59e0b">ESPECIFICAÇÕES TÉCNICAS DA LONA:</text>
            <text x="18" y="238" fontSize="7.2" fill={textColor}>• Tecido: {fabricCut.fabricType}</text>
            <text x="18" y="250" fontSize="7.2" fill={textColor}>• Fio: Poliamida nº 40 Bonderizada c/ pesponto duplo</text>
            <text x="18" y="262" fontSize="7.2" fill={textColor}>• Reforços: PVC Náutico 650g/m² nos 4 vértices</text>
            <text x="18" y="275" fontSize="7.5" fontWeight="800" fill="#10b981">• Área Útil: {fabricCut.netAreaM2} m² (Área Bruta: {fabricCut.grossAreaM2} m²)</text>
          </g>

          {/* ────────────────────────────────────────────────────────
              5. CARIMBO OFICIAL DE ENGENHARIA (Inferior Direito)
             ──────────────────────────────────────────────────────── */}
          <g transform="translate(800, 490)">
            <rect x="0" y="0" width="510" height="275" fill={isWhite ? '#f8fafc' : '#0f172a'} stroke={mainStroke} strokeWidth="2" />
            <line x1="0" y1="42" x2="510" y2="42" stroke={mainStroke} strokeWidth="1.5" />
            <line x1="0" y1="86" x2="510" y2="86" stroke={mainStroke} strokeWidth="1.5" />
            <line x1="0" y1="134" x2="510" y2="134" stroke={mainStroke} strokeWidth="1.5" />
            <line x1="0" y1="182" x2="510" y2="182" stroke={mainStroke} strokeWidth="1.5" />
            <line x1="0" y1="230" x2="510" y2="230" stroke={mainStroke} strokeWidth="1.5" />
            <line x1="255" y1="86" x2="255" y2="230" stroke={mainStroke} strokeWidth="1.5" />

            {/* Linha 1: Título Principal */}
            <text x="14" y="26" fontSize="11.5" fontWeight="900" fill={textColor}>
              DOBLÒ OVERLAND — TOLDO & CORTE DE TECIDO
            </text>

            {/* Linha 2: Mecanismo de Abertura */}
            <text x="14" y="58" fontSize="8.5" fontWeight="800" fill="#f59e0b">MECANISMO CINEMÁTICO:</text>
            <text x="14" y="74" fontSize="9.5" fontWeight="900" fill="#f59e0b">
              2 Pivôs Independentes 90° • Barra Móvel • Postes Telescópicos
            </text>

            {/* Linha 3: Dimensões de Corte vs Acabado */}
            <text x="14" y="103" fontSize="8" fontWeight="700" fill="#64748b">MEDIDA BRUTA CORTE:</text>
            <text x="14" y="119" fontSize="9.5" fontWeight="800" fill={textColor}>
              {fabricCut.cutWidthMm} × {fabricCut.cutLengthMm} mm
            </text>

            <text x="268" y="103" fontSize="8" fontWeight="700" fill="#64748b">MEDIDA NOMINAL ACABADA:</text>
            <text x="268" y="119" fontSize="9.5" fontWeight="800" fill={dimColor}>
              {fabricCut.finishedWidthMm} × {fabricCut.finishedLengthMm} mm
            </text>

            {/* Linha 4: Perfis e Peso */}
            <text x="14" y="151" fontSize="8" fontWeight="700" fill="#64748b">ESTRUTURA METÁLICA:</text>
            <text x="14" y="167" fontSize="9.5" fontWeight="800" fill={textColor}>
              Alumínio 6063-T6 + Inox 304
            </text>

            <text x="268" y="151" fontSize="8" fontWeight="700" fill="#64748b">PESO TOTAL TOLDO:</text>
            <text x="268" y="167" fontSize="9.5" fontWeight="800" fill="#10b981">
              {awningStats.totalAwningWeightKg} kg ({fabricCut.netAreaM2} m² sombra)
            </text>

            {/* Linha 5: Ilhoses e Norma */}
            <text x="14" y="199" fontSize="8" fontWeight="700" fill="#64748b">FIXAÇÃO / ANCORAGEM:</text>
            <text x="14" y="214" fontSize="8.5" fontWeight="800" fill={textColor}>
              {fabricCut.eyeletsQty}× Ilhoses Latão Ø12mm + Estacas
            </text>

            <text x="268" y="199" fontSize="8" fontWeight="700" fill="#64748b">FOLHA / NORMA:</text>
            <text x="268" y="214" fontSize="8.5" fontWeight="800" fill={textColor}>
              02 / 02 • NBR 10067 / ISO 128
            </text>
            {/* Símbolo do 1º Diedro */}
            <g transform="translate(440, 192)">
              <line x1="-4" y1="11" x2="34" y2="11" stroke={centerLineColor} strokeWidth="0.75" strokeDasharray="4,2" />
              <polygon points="0,6 12,3 12,19 0,16" fill="none" stroke={textColor} strokeWidth="1" />
              <circle cx="23" cy="11" r="3.5" fill="none" stroke={textColor} strokeWidth="1" />
              <circle cx="23" cy="11" r="7" fill="none" stroke={textColor} strokeWidth="1" />
            </g>

            {/* Linha 6: Rodapé Status */}
            <text x="14" y="256" fontSize="8" fontWeight="600" fill="#64748b">FIAT DOBLÒ • ALFAIATARIA INDUSTRIAL</text>
            <text x="268" y="256" fontSize="8" fontWeight="800" fill={dimColor}>
              REV. 2.5 — APROVADO
            </text>
          </g>
        </g>
        )
      )}
      {/* ════════════════════════════════════════════════════════════════
          FOLHA 03 / 03: BOLSA PROTETORA DO TOLDO (CORTE & COSTURA)
         ════════════════════════════════════════════════════════════════ */}
      {activeSheet === 'awning_bag' && (() => {
        const cc = fabricCut.coverCut || {
          material: 'Lona PVC 1000D Impermeável UV50+ (Preta)',
          color: 'Preto Fosco Overland',
          caseWidthMm: 120,
          caseHeightMm: 180,
          caseLengthMm: awningWidthMm,
          bodyCutWidthMm: 690,
          bodyCutLengthMm: awningWidthMm + 40,
          endCapCutWidthMm: 160,
          endCapCutHeightMm: 220,
          endCapsQty: 2,
          zipperLengthMm: awningWidthMm + 200,
          totalAreaM2: 1.31,
          notes: ''
        };
        const bagSubFill = isWhite ? '#f8fafc' : '#1e293b';
        const bagHighlight = '#10b981';
        const bagWarn = '#f59e0b';
        return (
          <g id="folha-03-bolsa-toldo">
            {/* ────────────────────────────────────────────────────────
                1. PLANIFICAÇÃO DO CORPO PRINCIPAL DA BOLSA (Superior Esquerda)
               ──────────────────────────────────────────────────────── */}
            <g transform="translate(45, 45)">
              <text x="0" y="0" fontSize="11" fontWeight="800" fill={textColor}>
                1. PLANIFICAÇÃO DO CORPO DA BOLSA / CAPA DO TOLDO (1 PEÇA)
              </text>
              <text x="0" y="14" fontSize="8" fontWeight="600" fill="#64748b">
                Corte bruto: {cc.bodyCutWidthMm} × {cc.bodyCutLengthMm} mm (inclui 20 mm de margem de costura em todas as bordas + aba cobre-zíper 50 mm)
              </text>

              {/* Retângulo externo de corte bruto (escala ~ 0.25x na largura e 0.35x na altura) */}
              {/* X: 30..490 (460px = bodyCutLengthMm), Y: 45..265 (220px = bodyCutWidthMm) */}
              <rect x="30" y="45" width="460" height="220" fill={bagSubFill} stroke={textColor} strokeWidth="1.5" rx="2" />

              {/* Margens de costura de 20mm nas extremidades (esquerda e direita) */}
              <rect x="30" y="45" width="14" height="220" fill="rgba(245, 158, 11, 0.14)" stroke="none" />
              <rect x="476" y="45" width="14" height="220" fill="rgba(245, 158, 11, 0.14)" stroke="none" />
              <line x1="44" y1="45" x2="44" y2="265" stroke={bagWarn} strokeWidth="1" strokeDasharray="4,3" />
              <line x1="476" y1="45" x2="476" y2="265" stroke={bagWarn} strokeWidth="1" strokeDasharray="4,3" />

              {/* Faixas horizontais da planificação (total 690mm -> 220px, ~0.3188 px/mm) */}
              {/* 20mm costura topo (6px) | 120mm base (38px) | 180mm costas (57px) | 120mm topo (38px) | 180mm frente (57px) | 50mm aba ziper (17px) | 20mm costura baixo (7px) */}
              {/* Linha 1: Costura 20mm (y=51) */}
              <line x1="30" y1="51" x2="490" y2="51" stroke={bagWarn} strokeWidth="0.9" strokeDasharray="4,3" />
              {/* Linha 2: Dobra Base -> Costas (y=89) */}
              <line x1="30" y1="89" x2="490" y2="89" stroke="#38bdf8" strokeWidth="1" strokeDasharray="6,3" />
              {/* Linha 3: Dobra Costas -> Topo (y=146) */}
              <line x1="30" y1="146" x2="490" y2="146" stroke="#38bdf8" strokeWidth="1" strokeDasharray="6,3" />
              {/* Linha 4: Dobra Topo -> Frente (y=184) */}
              <line x1="30" y1="184" x2="490" y2="184" stroke="#38bdf8" strokeWidth="1" strokeDasharray="6,3" />
              {/* Linha 5: Linha do Zíper -> Aba Cobre-Zíper (y=241) */}
              <line x1="30" y1="241" x2="490" y2="241" stroke={bagHighlight} strokeWidth="1.6" strokeDasharray="3,2" />
              {/* Linha 6: Costura 20mm inferior (y=258) */}
              <line x1="30" y1="258" x2="490" y2="258" stroke={bagWarn} strokeWidth="0.9" strokeDasharray="4,3" />

              {/* Rótulos das faixas */}
              <text x="260" y="73" fontSize="8.5" fontWeight="700" fill={textColor} textAnchor="middle">
                FUNDO / BASE ({cc.caseWidthMm} mm)
              </text>
              <text x="260" y="114" fontSize="8.5" fontWeight="800" fill="#38bdf8" textAnchor="middle">
                COSTAS / DORSO FIXO NO RACK ({cc.caseHeightMm} mm)
              </text>
              {/* 3 Furos/Passagens dos Suportes L no dorso */}
              {[105, 260, 415].map((bx, idx) => (
                <g key={idx}>
                  <rect x={bx - 8} y="122" width="16" height="8" rx="1.5" fill="none" stroke="#ef4444" strokeWidth="1.1" />
                  <text x={bx} y="139" fontSize="6.8" fontWeight="700" fill="#ef4444" textAnchor="middle">Suporte L #{idx + 1}</text>
                </g>
              ))}
              <text x="260" y="168" fontSize="8.5" fontWeight="700" fill={textColor} textAnchor="middle">
                TOPO ({cc.caseWidthMm} mm)
              </text>
              <text x="260" y="216" fontSize="8.5" fontWeight="800" fill={bagHighlight} textAnchor="middle">
                FRENTE / ABERTURA ({cc.caseHeightMm} mm)
              </text>
              <text x="260" y="253" fontSize="7.5" fontWeight="800" fill={bagHighlight} textAnchor="middle">
                ABA COBRE-ZÍPER (50 mm) + ZÍPER Nº 10 ({cc.zipperLengthMm} mm)
              </text>

              {/* Cota Total Comprimento */}
              <line x1="30" y1="286" x2="490" y2="286" stroke={dimColor} strokeWidth="1.1" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
              <line x1="30" y1="268" x2="30" y2="292" stroke={dimColor} strokeWidth="0.7" />
              <line x1="490" y1="268" x2="490" y2="292" stroke={dimColor} strokeWidth="0.7" />
              <rect x="175" y="278" width="170" height="15" fill={paperBg} />
              <text x="260" y="289" fontSize="8.5" fontWeight="800" fill={dimColor} textAnchor="middle">
                {cc.bodyCutLengthMm} mm ({cc.caseLengthMm} + 2×20mm)
              </text>

              {/* Cota Total Largura (Lado Direito) */}
              <line x1="510" y1="45" x2="510" y2="265" stroke={dimColor} strokeWidth="1.1" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
              <line x1="494" y1="45" x2="516" y2="45" stroke={dimColor} strokeWidth="0.7" />
              <line x1="494" y1="265" x2="516" y2="265" stroke={dimColor} strokeWidth="0.7" />
              <text x="524" y="152" fontSize="8.5" fontWeight="800" fill={dimColor}>
                {cc.bodyCutWidthMm} mm
              </text>
              <text x="524" y="164" fontSize="7.2" fontWeight="600" fill="#64748b">
                (corte bruto)
              </text>
            </g>

            {/* ────────────────────────────────────────────────────────
                2. CORTE A-A — SEÇÃO TRANSVERSAL DA BOLSA & ZÍPER (Superior Direita)
               ──────────────────────────────────────────────────────── */}
            <g transform="translate(650, 45)">
              <text x="0" y="0" fontSize="11" fontWeight="800" fill={textColor}>
                2. CORTE A-A — SEÇÃO TRANSVERSAL DA BOLSA &amp; ZÍPER
              </text>
              <text x="0" y="14" fontSize="8" fontWeight="600" fill="#64748b">
                Visualização do fechamento com zíper nº 10, aba anti-chuva (50 mm) e fixação no suporte em L
              </text>

              {/* Seção Transversal da Bolsa (Centralizada no quadrante) */}
              <g transform="translate(120, 48)">
                <text x="95" y="0" fontSize="8.5" fontWeight="800" fill="#38bdf8" textAnchor="middle">
                  SEÇÃO DO ESTOJO ({cc.caseWidthMm} × {cc.caseHeightMm} mm)
                </text>
                {/* Retângulo interno representando hastes/lona recolhida */}
                <rect x="40" y="20" width="110" height="150" rx="6" fill="rgba(56, 189, 248, 0.08)" stroke="#64748b" strokeWidth="1" strokeDasharray="3,2" />
                <text x="95" y="92" fontSize="7.5" fontWeight="700" fill="#64748b" textAnchor="middle">5 Hastes + Lona</text>
                <text x="95" y="104" fontSize="7.5" fontWeight="700" fill="#64748b" textAnchor="middle">Recolhida</text>

                {/* Capa envolvendo: Costas (esq), Topo, Fundo, Frente (dir) */}
                <path
                  d="M 32 15 L 158 15 L 158 175 L 32 175 Z"
                  fill="none"
                  stroke={textColor}
                  strokeWidth="2.4"
                  rx="4"
                />
                {/* Zíper na face direita */}
                <rect x="155" y="145" width="7" height="18" rx="1.5" fill={bagWarn} stroke="#0f172a" strokeWidth="0.8" />
                <text x="172" y="157" fontSize="8" fontWeight="800" fill={bagWarn}>Zíper nº 10</text>

                {/* Aba Cobre-Zíper caindo por fora da frente */}
                <path d="M 158 120 Q 170 125 168 172" fill="none" stroke={bagHighlight} strokeWidth="2.5" />
                <text x="176" y="132" fontSize="8" fontWeight="800" fill={bagHighlight}>Aba Cobre-Zíper</text>
                <text x="176" y="143" fontSize="7.2" fontWeight="600" fill="#64748b">(50 mm anti-chuva)</text>

                {/* Suporte L no dorso (esquerda) */}
                <path d="M 6 100 L 32 100 L 32 130" fill="none" stroke="#ef4444" strokeWidth="2.5" />
                <text x="-8" y="92" fontSize="7.5" fontWeight="700" fill="#ef4444">Suporte L (Rack)</text>

                {/* Cotas 120 x 180 */}
                <line x1="32" y1="194" x2="158" y2="194" stroke={dimColor} strokeWidth="1" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
                <text x="95" y="207" fontSize="8.5" fontWeight="800" fill={dimColor} textAnchor="middle">{cc.caseWidthMm} mm</text>
                <line x1="15" y1="15" x2="15" y2="175" stroke={dimColor} strokeWidth="1" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
                <text x="8" y="60" fontSize="8" fontWeight="800" fill={dimColor} textAnchor="end">{cc.caseHeightMm} mm</text>
              </g>
            </g>

            {/* ────────────────────────────────────────────────────────
                3. TAMPAS LATERAIS & ROTEIRO DE COSTURA (Inferior Esquerda)
               ──────────────────────────────────────────────────────── */}
            <g transform="translate(45, 385)">
              <text x="0" y="0" fontSize="11" fontWeight="800" fill={textColor}>
                3. TAMPAS LATERAIS (2× CABECEIRAS) &amp; ROTEIRO DE COSTURA
              </text>
              <text x="0" y="14" fontSize="8" fontWeight="600" fill="#64748b">
                Corte bruto: {cc.endCapCutWidthMm} × {cc.endCapCutHeightMm} mm (Acabado: {cc.caseWidthMm} × {cc.caseHeightMm} mm + 20 mm costura em cada lado)
              </text>

              {/* Molde da Cabeceira */}
              <g transform="translate(15, 40)">
                <rect x="0" y="0" width="120" height="165" fill={bagSubFill} stroke={textColor} strokeWidth="1.5" />
                <rect x="15" y="15" width="90" height="135" fill="none" stroke={bagWarn} strokeWidth="1.2" strokeDasharray="4,3" />
                <text x="60" y="76" fontSize="8.5" fontWeight="800" fill={textColor} textAnchor="middle">CABEÇEIRA</text>
                <text x="60" y="90" fontSize="8" fontWeight="700" fill="#38bdf8" textAnchor="middle">{cc.caseWidthMm} × {cc.caseHeightMm} mm</text>
                <text x="60" y="104" fontSize="7" fontWeight="700" fill={bagWarn} textAnchor="middle">(Cortar 2 peças)</text>
                <text x="60" y="144" fontSize="6.8" fontWeight="700" fill={bagWarn} textAnchor="middle">Margem 20mm</text>

                {/* Cotas */}
                <line x1="0" y1="180" x2="120" y2="180" stroke={dimColor} strokeWidth="1" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
                <text x="60" y="193" fontSize="8" fontWeight="800" fill={dimColor} textAnchor="middle">{cc.endCapCutWidthMm} mm</text>
                <line x1="132" y1="0" x2="132" y2="165" stroke={dimColor} strokeWidth="1" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
                <text x="138" y="86" fontSize="8" fontWeight="800" fill={dimColor}>{cc.endCapCutHeightMm} mm</text>
              </g>

              {/* Roteiro Passo-a-Passo de Costura */}
              <g transform="translate(215, 42)">
                <rect x="0" y="0" width="350" height="205" rx="6" fill={bagSubFill} stroke={mainStroke} strokeWidth="1.2" />
                <text x="12" y="20" fontSize="9" fontWeight="800" fill={bagHighlight}>
                  🧵 ROTEIRO DE COSTURA INDUSTRIAL (FIO POLIAMIDA Nº 40)
                </text>
                <line x1="12" y1="27" x2="338" y2="27" stroke={mainStroke} strokeWidth="0.8" />

                <text x="12" y="45" fontSize="8" fontWeight="800" fill={textColor}>1. CORTE DAS PEÇAS (LONA PVC 1000D):</text>
                <text x="18" y="58" fontSize="7.5" fontWeight="600" fill="#94a3b8">
                  • 1× Corpo ({cc.bodyCutWidthMm}×{cc.bodyCutLengthMm} mm) + 2× Cabeceiras ({cc.endCapCutWidthMm}×{cc.endCapCutHeightMm} mm).
                </text>

                <text x="12" y="79" fontSize="8" fontWeight="800" fill={textColor}>2. COSTURA DO ZÍPER Nº 10 &amp; ABA PROTETORA:</text>
                <text x="18" y="92" fontSize="7.5" fontWeight="600" fill="#94a3b8">
                  • Dobrar a aba de 50 mm na borda frontal e pespontar o zíper ({cc.zipperLengthMm} mm)
                </text>
                <text x="18" y="103" fontSize="7.5" fontWeight="600" fill="#94a3b8">
                  com costura dupla reforçada, deixando a aba cair sobre os dentes do zíper.
                </text>

                <text x="12" y="124" fontSize="8" fontWeight="800" fill={textColor}>3. FECHAMENTO DAS CABECEIRAS (PELO AVESSO):</text>
                <text x="18" y="137" fontSize="7.5" fontWeight="600" fill="#94a3b8">
                  • Virar a lona pelo avesso, unir as 2 cabeceiras respeitando 20 mm de margem
                </text>
                <text x="18" y="148" fontSize="7.5" fontWeight="600" fill="#94a3b8">
                  nos 4 lados e passar pesponto duplo travado nos 4 cantos (retângulos).
                </text>

                <text x="12" y="169" fontSize="8" fontWeight="800" fill={textColor}>4. DESVIRAR &amp; PASSAGEM DOS SUPORTES EM &quot;L&quot;:</text>
                <text x="18" y="182" fontSize="7.5" fontWeight="600" fill="#94a3b8">
                  • Desvirar pelo zíper aberto e fazer 3 rasgos reforçados no dorso (costas)
                </text>
                <text x="18" y="193" fontSize="7.5" fontWeight="600" fill="#94a3b8">
                  para fixação nos suportes em L do rack sem rasgar a lona.
                </text>
              </g>
            </g>

            {/* ────────────────────────────────────────────────────────
                4. CARIMBO TÉCNICO ABNT — FOLHA 03/03 (Inferior Direita)
               ──────────────────────────────────────────────────────── */}
            <g transform="translate(650, 520)">
              <rect x="0" y="0" width="493" height="275" fill={paperBg} stroke={mainStroke} strokeWidth="2" />
              <line x1="0" y1="42" x2="493" y2="42" stroke={mainStroke} strokeWidth="1.2" />
              <line x1="0" y1="88" x2="493" y2="88" stroke={mainStroke} strokeWidth="1.2" />
              <line x1="0" y1="136" x2="493" y2="136" stroke={mainStroke} strokeWidth="1.2" />
              <line x1="0" y1="184" x2="493" y2="184" stroke={mainStroke} strokeWidth="1.2" />
              <line x1="0" y1="232" x2="493" y2="232" stroke={mainStroke} strokeWidth="1.2" />
              <line x1="255" y1="88" x2="255" y2="275" stroke={mainStroke} strokeWidth="1.2" />

              <text x="14" y="19" fontSize="8.5" fontWeight="700" fill="#64748b">PROJETO / CONJUNTO:</text>
              <text x="14" y="34" fontSize="12" fontWeight="900" fill={textColor}>
                BOLSA PROTETORA DO TOLDO (CAPA + COSTURA)
              </text>

              <text x="14" y="58" fontSize="8.5" fontWeight="800" fill={bagHighlight}>MATERIAL &amp; VEDAÇÃO:</text>
              <text x="14" y="74" fontSize="9.5" fontWeight="900" fill={bagHighlight}>
                {cc.material} • Zíper nº 10 ({cc.zipperLengthMm} mm)
              </text>

              <text x="14" y="103" fontSize="8" fontWeight="700" fill="#64748b">CORPO PRINCIPAL (1×):</text>
              <text x="14" y="119" fontSize="9.5" fontWeight="800" fill={textColor}>
                {cc.bodyCutWidthMm} × {cc.bodyCutLengthMm} mm
              </text>

              <text x="268" y="103" fontSize="8" fontWeight="700" fill="#64748b">CABEÇEIRAS LATERAIS (2×):</text>
              <text x="268" y="119" fontSize="9.5" fontWeight="800" fill={dimColor}>
                {cc.endCapCutWidthMm} × {cc.endCapCutHeightMm} mm
              </text>

              <text x="14" y="151" fontSize="8" fontWeight="700" fill="#64748b">ÁREA TOTAL DA CAPA:</text>
              <text x="14" y="167" fontSize="9.5" fontWeight="800" fill={bagHighlight}>
                {cc.totalAreaM2} m² (Lona PVC 1000D)
              </text>

              <text x="268" y="151" fontSize="8" fontWeight="700" fill="#64748b">DIMENSÕES DO ESTOJO:</text>
              <text x="268" y="167" fontSize="9.5" fontWeight="800" fill={textColor}>
                {cc.caseWidthMm} × {cc.caseHeightMm} × {cc.caseLengthMm} mm
              </text>

              <text x="14" y="199" fontSize="8" fontWeight="700" fill="#64748b">MARGEM / LINHA:</text>
              <text x="14" y="214" fontSize="8.5" fontWeight="800" fill={textColor}>
                20 mm/borda • Fio Poliamida nº 40
              </text>

              <text x="268" y="199" fontSize="8" fontWeight="700" fill="#64748b">FOLHA / NORMA:</text>
              <text x="268" y="214" fontSize="8.5" fontWeight="800" fill={textColor}>
                03 / 03 • NBR 10067 / ISO 128
              </text>

              <text x="14" y="256" fontSize="8" fontWeight="600" fill="#64748b">FIAT DOBLÒ • ALFAIATARIA OVERLAND</text>
              <text x="268" y="256" fontSize="8" fontWeight="800" fill={dimColor}>
                REV. 2.6 — APROVADO
              </text>
            </g>
          </g>
        );
      })()}
      {/* ════════════════════════════════════════════════════════════════
          FOLHA 04: BANHEIRO DOBRÁVEL OVERLAND (LADO OPOSTO AO TOLDO)
         ════════════════════════════════════════════════════════════════ */}
      {activeSheet === 'shower_tent' && (
        <g id="folha-04-banheiro-dobravel">
          {/* 1. VISTA SUPERIOR — DOBRA BILATERAL DOS 2 BRAÇOS (Superior Esquerda) */}
          <g transform="translate(45, 45)">
            <text x="0" y="0" fontSize="11" fontWeight="800" fill={textColor}>
              1. PLANTA DE ARTICULAÇÃO — DOBRA DOS 2 LADOS (ESC. 1:15)
            </text>
            <text x="0" y="14" fontSize="8" fontWeight="600" fill="#64748b">
              Montagem no {showerStats.mountSideLabel} (oposto ao toldo) • Barra 30×30mm + 2× Braços Ø22mm
            </text>

            <rect x="65" y="45" width="16" height="200" rx="2" fill="#334155" stroke={mainStroke} strokeWidth="1.4" />
            <text x="52" y="145" fontSize="7.5" fontWeight="800" fill="#64748b" transform="rotate(-90 52 145)" textAnchor="middle">
              Barra Fixa 30×30mm ({showerStats.widthMm} mm)
            </text>

            <rect x="48" y="80" width="17" height="10" fill="#ef4444" />
            <rect x="48" y="200" width="17" height="10" fill="#ef4444" />
            <text x="38" y="88" fontSize="6.8" fontWeight="700" fill="#ef4444" textAnchor="end">Suporte L</text>
            <text x="38" y="208" fontSize="6.8" fontWeight="700" fill="#ef4444" textAnchor="end">Suporte L</text>

            <circle cx="73" cy="55" r="5" fill="#f59e0b" stroke={mainStroke} strokeWidth="1.2" />
            <circle cx="73" cy="235" r="5" fill="#f59e0b" stroke={mainStroke} strokeWidth="1.2" />

            <rect x="85" y="45" width="20" height="200" rx="2" fill="rgba(56, 189, 248, 0.12)" stroke="#38bdf8" strokeWidth="1.1" strokeDasharray="4,3" />
            <text x="112" y="145" fontSize="7.2" fontWeight="700" fill="#38bdf8">
              Fechado na Bolsa ({showerStats.bagLengthMm}×110×110mm)
            </text>

            <rect x="73" y="51" width="190" height="8" rx="2" fill="#1e293b" stroke={mainStroke} strokeWidth="1.2" />
            <rect x="73" y="231" width="190" height="8" rx="2" fill="#1e293b" stroke={mainStroke} strokeWidth="1.2" />

            <path d="M 110 85 A 38 38 0 0 1 110 55" fill="none" stroke="#f59e0b" strokeWidth="1.3" strokeDasharray="3,2" markerEnd="url(#arrowOrange)" />
            <path d="M 110 205 A 38 38 0 0 0 110 235" fill="none" stroke="#f59e0b" strokeWidth="1.3" strokeDasharray="3,2" markerEnd="url(#arrowOrange)" />

            <rect x="105" y="62" width="150" height="166" fill="rgba(16, 185, 129, 0.12)" stroke="#10b981" strokeWidth="1.5" strokeDasharray="5,3" />
            <text x="180" y="142" fontSize="8.5" fontWeight="800" fill="#10b981" textAnchor="middle">
              CABINE {showerStats.widthMm}×{showerStats.extensionMm}mm
            </text>
            <text x="180" y="155" fontSize="7.2" fontWeight="700" fill="#64748b" textAnchor="middle">
              (Recuo 120mm do carro)
            </text>

            <line x1="73" y1="262" x2="263" y2="262" stroke={dimColor} strokeWidth="1.1" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
            <text x="168" y="275" fontSize="8.5" fontWeight="800" fill={dimColor} textAnchor="middle">
              Braços: {showerStats.extensionMm} mm (90° ambos os lados)
            </text>
          </g>

          {/* 2. ELEVAÇÃO LATERAL — CORTINA SUSPENSA POR ALÇAS (Superior Direita) */}
          <g transform="translate(650, 45)">
            <text x="0" y="0" fontSize="11" fontWeight="800" fill={textColor}>
              2. ELEVAÇÃO — CORTINA SUSPENSA POR ALÇAS &amp; BOLSA
            </text>
            <text x="0" y="14" fontSize="8" fontWeight="600" fill="#64748b">
              4× Alças reguláveis de 150 mm c/ fivelas deixando vão superior de ventilação
            </text>

            <rect x="30" y="55" width="70" height="22" rx="3" fill="rgba(56, 189, 248, 0.18)" stroke={mainStroke} strokeWidth="1.3" />
            <text x="65" y="69" fontSize="7.5" fontWeight="800" fill={textColor} textAnchor="middle">Rack Doblò</text>

            <line x1="100" y1="62" x2="290" y2="62" stroke="#1e293b" strokeWidth="5" strokeLinecap="round" />
            <text x="195" y="53" fontSize="7.5" fontWeight="800" fill={textColor} textAnchor="middle">Braço Ø22mm ({showerStats.extensionMm} mm)</text>

            <line x1="130" y1="62" x2="130" y2="90" stroke="#f59e0b" strokeWidth="3" />
            <line x1="278" y1="62" x2="278" y2="90" stroke="#f59e0b" strokeWidth="3" />
            <rect x="125" y="73" width="10" height="6" fill="#0f172a" />
            <rect x="273" y="73" width="10" height="6" fill="#0f172a" />
            <text x="295" y="80" fontSize="7.2" fontWeight="800" fill="#f59e0b">Alças 150 mm (4×)</text>

            <rect x="130" y="90" width="148" height="190" fill="rgba(55, 65, 81, 0.28)" stroke={mainStroke} strokeWidth="1.5" />
            <line x1="204" y1="110" x2="204" y2="275" stroke="#10b981" strokeWidth="1.5" strokeDasharray="4,2" />
            <text x="204" y="185" fontSize="8" fontWeight="800" fill="#10b981" textAnchor="middle">Porta Zíper</text>

            <line x1="20" y1="286" x2="360" y2="286" stroke="#64748b" strokeWidth="1.4" />
            <text x="345" y="282" fontSize="7" fontWeight="700" fill="#64748b" textAnchor="end">SOLO</text>

            <line x1="320" y1="90" x2="320" y2="280" stroke={dimColor} strokeWidth="1.1" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
            <text x="328" y="188" fontSize="8" fontWeight="800" fill={dimColor}>~{showerStats.curtainDropMm} mm</text>
          </g>

          {/* 3. PEÇAS DE ALUMÍNIO, FERRAGENS & TECIDO (Inferior Esquerda) */}
          <g transform="translate(45, 385)">
            <text x="0" y="0" fontSize="11" fontWeight="800" fill={textColor}>
              3. LISTA DE PEÇAS, TECIDO DA CABINE &amp; BOLSA ({showerStats.totalWeightKg} kg)
            </text>
            <text x="0" y="14" fontSize="8" fontWeight="600" fill="#64748b">
              Perfis: {showerStats.profilesWeightKg} kg • Ferragens: {showerStats.fittingsWeightKg} kg • Lona + Bolsa: {showerStats.fabricWeightKg} kg ({showerStats.totalFabricAreaM2} m²)
            </text>

            <rect x="0" y="28" width="560" height="335" rx="6" fill={isWhite ? '#f8fafc' : '#1e293b'} stroke={mainStroke} strokeWidth="1.2" />
            <rect x="0" y="28" width="560" height="22" rx="6" fill="rgba(56, 189, 248, 0.16)" />
            <text x="12" y="42" fontSize="8" fontWeight="800" fill={dimColor}>COMPONENTE / PEÇA</text>
            <text x="340" y="42" fontSize="8" fontWeight="800" fill={dimColor}>MEDIDA / CORTE</text>
            <text x="515" y="42" fontSize="8" fontWeight="800" fill={dimColor}>QTD</text>

            {[
              ...showerStats.profileItems.map((p) => ({ name: p.label, spec: `${p.dimensionsMm} × ${p.lengthMm} mm`, qty: `${p.qty}×` })),
              ...showerStats.fittings.map((f) => ({ name: f.label, spec: f.material, qty: `${f.qty} ${f.unit}` })),
              ...showerStats.fabricItems.map((fb) => ({ name: fb.label, spec: `${fb.cutWidthMm} × ${fb.cutLengthMm} mm`, qty: `${fb.qty}×` }))
            ].map((row, rIdx) => {
              const ry = 66 + rIdx * 26;
              return (
                <g key={rIdx}>
                  <text x="12" y={ry} fontSize="7.6" fontWeight="700" fill={textColor}>{row.name}</text>
                  <text x="340" y={ry} fontSize="7.5" fontWeight="700" fill="#f59e0b">{row.spec}</text>
                  <text x="518" y={ry} fontSize="7.8" fontWeight="800" fill="#10b981">{row.qty}</text>
                  <line x1="10" y1={ry + 7} x2="550" y2={ry + 7} stroke={gridLine} strokeWidth="0.6" />
                </g>
              );
            })}
          </g>

          {/* 4. CARIMBO TÉCNICO ABNT — BANHEIRO DOBRÁVEL (Inferior Direita) */}
          <g transform="translate(650, 520)">
            <rect x="0" y="0" width="493" height="275" fill={paperBg} stroke={mainStroke} strokeWidth="2" />
            <line x1="0" y1="42" x2="493" y2="42" stroke={mainStroke} strokeWidth="1.2" />
            <line x1="0" y1="88" x2="493" y2="88" stroke={mainStroke} strokeWidth="1.2" />
            <line x1="0" y1="136" x2="493" y2="136" stroke={mainStroke} strokeWidth="1.2" />
            <line x1="0" y1="184" x2="493" y2="184" stroke={mainStroke} strokeWidth="1.2" />
            <line x1="0" y1="232" x2="493" y2="232" stroke={mainStroke} strokeWidth="1.2" />
            <line x1="255" y1="88" x2="255" y2="275" stroke={mainStroke} strokeWidth="1.2" />

            <text x="14" y="19" fontSize="8.5" fontWeight="700" fill="#64748b">CONJUNTO / ACESSÓRIO:</text>
            <text x="14" y="34" fontSize="12" fontWeight="900" fill={textColor}>
              BANHEIRO DOBRÁVEL OVERLAND (2 PIVÔS)
            </text>

            <text x="14" y="58" fontSize="8.5" fontWeight="800" fill={dimColor}>POSIÇÃO NO RACK:</text>
            <text x="14" y="74" fontSize="9.5" fontWeight="900" fill={dimColor}>
              {showerStats.mountSideLabel} (Oposto ao Toldo)
            </text>

            <text x="14" y="103" fontSize="8" fontWeight="700" fill="#64748b">CABINE ABERTA (L × P):</text>
            <text x="14" y="119" fontSize="9.5" fontWeight="800" fill={textColor}>
              {showerStats.widthMm} × {showerStats.extensionMm} mm
            </text>

            <text x="268" y="103" fontSize="8" fontWeight="700" fill="#64748b">BOLSA FECHADA:</text>
            <text x="268" y="119" fontSize="9.5" fontWeight="800" fill={dimColor}>
              {showerStats.bagLengthMm} × 110 × 110 mm
            </text>

            <text x="14" y="151" fontSize="8" fontWeight="700" fill="#64748b">PESO TOTAL CONJUNTO:</text>
            <text x="14" y="167" fontSize="9.5" fontWeight="800" fill="#10b981">
              {showerStats.totalWeightKg} kg (Alumínio + Lona)
            </text>

            <text x="268" y="151" fontSize="8" fontWeight="700" fill="#64748b">ÁREA DE TECIDO:</text>
            <text x="268" y="167" fontSize="9.5" fontWeight="800" fill={textColor}>
              {showerStats.totalFabricAreaM2} m² (Cabine + Bolsa)
            </text>

            <text x="14" y="199" fontSize="8" fontWeight="700" fill="#64748b">SUSPENSÃO:</text>
            <text x="14" y="214" fontSize="8.5" fontWeight="800" fill={textColor}>
              4× Alças 150 mm c/ Fivelas
            </text>

            <text x="268" y="199" fontSize="8" fontWeight="700" fill="#64748b">FOLHA / NORMA:</text>
            <text x="268" y="214" fontSize="8.5" fontWeight="800" fill={textColor}>
              04 / {String(totalSheetsCount).padStart(2, '0')} • NBR 10067 / ISO 128
            </text>

            <text x="14" y="256" fontSize="8" fontWeight="600" fill="#64748b">FIAT DOBLÒ • EXPEDIÇÃO OVERLAND</text>
            <text x="268" y="256" fontSize="8" fontWeight="800" fill={dimColor}>
              REV. 2.7 — APROVADO
            </text>
          </g>
        </g>
      )}

      {/* ════════════════════════════════════════════════════════════════
          FOLHA 05..N: PRANCHA INDIVIDUAL DE MONTAGEM DO MÓDULO
         ════════════════════════════════════════════════════════════════ */}
      {activeModule && (() => {
        const box = internalBoxes.find((b) => b.id === activeModule.moduleId);
        const dims = activeModule.dimensions || { widthMm: 500, lengthMm: 500, heightMm: 400 };
        const W = dims.widthMm;
        const L = dims.lengthMm;
        const H = dims.heightMm;

        // Dimensões do Armário Aéreo Superior (quando ativo no módulo)
        const hasUpperCab = Boolean(box?.upperCabinet);
        const cabSide = box?.upperCabinetSides?.[0] || 'rear';
        const cabDepthMm = Math.max(100, Math.round(box?.upperCabinetDepthMm ?? 300));
        const cabBottomGapMm = Math.max(0, Math.round(box?.upperCabinetBottomGapMm ?? 0));
        const ceilingThickMm = internalGrid?.ceiling?.enabled ? (internalGrid.ceiling.thicknessMm || 10) : 0;
        const cabHeightMm = Math.max(150, Math.round((1240 - ceilingThickMm) - (H + cabBottomGapMm)));
        const cabTrimStart = Math.max(0, Math.round(box?.upperCabinetTrimStartMm || 0));
        const cabTrimEnd = Math.max(0, Math.round(box?.upperCabinetTrimEndMm || 0));
        const isCabLateral = cabSide === 'left' || cabSide === 'right';
        const cabW = isCabLateral
          ? cabDepthMm
          : Math.max(100, Math.round((box?.upperCabinetWidthMm ?? W) - cabTrimStart - cabTrimEnd));
        const cabL = isCabLateral
          ? Math.max(100, Math.round((box?.upperCabinetWidthMm ?? L) - cabTrimStart - cabTrimEnd))
          : cabDepthMm;
        const cabX0 = isCabLateral
          ? (cabSide === 'left' ? 0 : Math.max(0, W - cabW))
          : cabTrimStart;
        const cabZ0 = isCabLateral
          ? cabTrimStart
          : (cabSide === 'front' ? 0 : Math.max(0, L - cabL));
        const cabY0 = H + cabBottomGapMm;
        const totalH = hasUpperCab ? (cabY0 + cabHeightMm) : H;

        const maxDim = Math.max(W, L, totalH, 100);
        const isoScale = (hasUpperCab ? 145 : 115) / maxDim;
        const isoW = Math.max(8, W * isoScale);
        const isoL = Math.max(8, L * isoScale);
        const isoH = Math.max(8, H * isoScale);
        const sheetNum = 5 + activeModuleIndex;
        const paddedSheet = String(sheetNum).padStart(2, '0');
        const paddedTotal = String(totalSheetsCount).padStart(2, '0');

        const typeLabels: Record<string, string> = {
          chest: 'Baú com Tampa Basculante',
          drawer: 'Gaveteiro com Corrediças Telescópicas',
          slide_tray: 'Bandeja Corrediça Rasa',
          slat_bed: box?.bedMode === 'hinged' ? 'Cama Articulada com Dobradiça' : 'Cama Retrátil com Ripas',
          open: 'Módulo Nicho / Caixote Aberto',
          vertical_lift: 'Módulo Elevatório Vertical'
        };
        const typeLabel = typeLabels[activeModule.moduleType] || activeModule.moduleType;

        // Pontos isométricos (origem na quina inferior frontal)
        const ox = 250;
        const oy = 255;
        const cos30 = 0.866;
        const sin30 = 0.5;
        const pt = (x: number, y: number, z: number) => ({
          x: ox + (x - z) * cos30,
          y: oy - y + (x + z) * sin30 * -1 + (x + z) * 0
        });
        // Projeção isométrica padrão: X para direita-cima, Z para esquerda-cima, Y para cima
        const iso = (x: number, y: number, z: number) => ({
          x: +(ox + (x - z) * 0.866).toFixed(1),
          y: +(oy - y - (x + z) * 0.5).toFixed(1)
        });
        const p000 = iso(0, 0, 0);
        const pW00 = iso(isoW, 0, 0);
        const p00L = iso(0, 0, isoL);
        const pW0L = iso(isoW, 0, isoL);
        const p0H0 = iso(0, isoH, 0);
        const pWH0 = iso(isoW, isoH, 0);
        const p0HL = iso(0, isoH, isoL);
        const pWHL = iso(isoW, isoH, isoL);

        // Pontos isométricos do Armário Aéreo (separado acima do módulo base)
        const cX0 = cabX0 * isoScale;
        const cX1 = (cabX0 + cabW) * isoScale;
        const cY0 = cabY0 * isoScale;
        const cY1 = (cabY0 + cabHeightMm) * isoScale;
        const cZ0 = cabZ0 * isoScale;
        const cZ1 = (cabZ0 + cabL) * isoScale;
        const c000 = iso(cX0, cY0, cZ0);
        const cW00 = iso(cX1, cY0, cZ0);
        const c00L = iso(cX0, cY0, cZ1);
        const cW0L = iso(cX1, cY0, cZ1);
        const c0H0 = iso(cX0, cY1, cZ0);
        const cWH0 = iso(cX1, cY1, cZ0);
        const c0HL = iso(cX0, cY1, cZ1);
        const cWHL = iso(cX1, cY1, cZ1);
        void pt;

        const modSubFill = isWhite ? '#f8fafc' : '#1e293b';
        const modAccent = '#8b5cf6';
        const modWood = '#f59e0b';
        const modHw = '#10b981';

        const isVerticalLift = activeModule.moduleType === 'vertical_lift';
        const isDrawer = activeModule.moduleType === 'drawer' || activeModule.moduleType === 'slide_tray';
        const isBed = activeModule.moduleType === 'slat_bed';
        const isChest = activeModule.moduleType === 'chest';

        const assemblySteps = [
          {
            title: '1. CONFERÊNCIA DAS PEÇAS & PRÉ-FURAÇÃO:',
            line1: `Separar as ${activeModule.totalWoodPieces} peças de madeira (${activeModule.totalWoodAreaM2.toFixed(2)} m²) conforme tabela ao lado.`,
            line2: 'Marcar furos guia a 15 mm das bordas e pré-furar com broca Ø3 mm para evitar rachaduras.'
          },
          {
            title: isVerticalLift
              ? '2. MONTAGEM DA BASE & MECANISMO ELEVATÓRIO:'
              : '2. ESQUADRO 90° & CANTONEIRAS INOX:',
            line1: isVerticalLift
              ? 'Fixar base inferior e laterais no esquadro; NÃO usar cantoneiras internas nas quinas do elevador.'
              : `Unir piso, laterais e fundo com ${activeModule.totalConnectors}× Cantoneiras L Inox 90° e ${activeModule.totalScrews}× parafusos.`,
            line2: 'Conferir as diagonais da caixa para garantir esquadro perfeito (diferença máx. 1 mm).'
          },
          {
            title: isDrawer
              ? '3. CORREDIÇAS TELESCÓPICAS & TRAVAMENTO:'
              : isBed
                ? '3. RIPAS / DOBRADIÇAS & PÉS DE APOIO:'
                : isChest
                  ? '3. TAMPA SUPERIOR, DOBRADIÇAS & FECHO:'
                  : '3. ACABAMENTO & FERRAGENS DO MÓDULO:',
            line1: isDrawer
              ? `Instalar as corrediças niveladas nas laterais (abertura: ${box?.slideDirection || 'rear'}) e testar o curso completo.`
              : isBed
                ? 'Parafusar as ripas fixas/móveis (ou folha articulada) com folga de deslize e alinhar os pés de apoio.'
                : isChest
                  ? 'Fixar dobradiças na tampa superior, instalar mão francesa / pistão a gás e alinhar o fecho Push-Lock.'
                  : 'Instalar ferragens auxiliares, cantoneiras de acabamento e verificar folga livre de abertura.',
            line2: `Total de ferragens deste módulo: ${activeModule.totalHardware} un. Conferir aperto final sem folgas.`
          },
          {
            title: '4. FIXAÇÃO NO ASSOALHO DA DOBLÒ:',
            line1: `Posicionar o módulo (${W}×${L}×${H} mm) na grade do assoalho respeitando caixas de roda e portas.`,
            line2: (box?.floorMountType || 'clamps') === 'clamps'
              ? 'Ancorar a base no piso naval usando os Grampos Toggle Clamp GH-4001 nas quinas inferiores.'
              : 'Ancorar a base no piso naval usando 4× Cantoneiras L Inox 90° (26×26×22 mm) com parafusos Inox.'
          }
        ];

        const visibleWood = activeModule.woodPieces.slice(0, 7);
        const hiddenWoodCount = Math.max(0, activeModule.woodPieces.length - visibleWood.length);
        const hwList = [
          ...activeModule.connectors.map((c) => ({ name: c.label, spec: c.spec, qty: c.qty })),
          ...activeModule.hardware.map((h) => ({ name: h.label, spec: h.spec || h.category, qty: h.qty }))
        ];
        const visibleHw = hwList.slice(0, 4);
        const hiddenHwCount = Math.max(0, hwList.length - visibleHw.length);

        return (
          <g id={`folha-${paddedSheet}-modulo-${activeModule.moduleId}`}>
            {/* ────────────────────────────────────────────────────────
                1. VISTA ISOMÉTRICA COTADA & FERRAGENS (Superior Esquerda)
               ──────────────────────────────────────────────────────── */}
            <g transform="translate(45, 45)">
              <text x="0" y="0" fontSize="11" fontWeight="800" fill={textColor}>
                1. VISTA ISOMÉTRICA DE MONTAGEM — {activeModule.moduleName.toUpperCase()}
              </text>
              <text x="0" y="14" fontSize="8" fontWeight="600" fill="#64748b">
                {typeLabel} • Base: {W} × {L} × {H} mm{hasUpperCab ? ` • Armário Aéreo: ${cabW} × ${cabL} × ${cabHeightMm} mm` : ''}
              </text>

              {/* Base / Piso do módulo */}
              <polygon
                points={`${p000.x},${p000.y} ${pW00.x},${pW00.y} ${pW0L.x},${pW0L.y} ${p00L.x},${p00L.y}`}
                fill="rgba(245, 158, 11, 0.14)"
                stroke={mainStroke}
                strokeWidth="1.2"
              />
              {/* Parede Traseira */}
              <polygon
                points={`${p00L.x},${p00L.y} ${pW0L.x},${pW0L.y} ${pWHL.x},${pWHL.y} ${p0HL.x},${p0HL.y}`}
                fill="rgba(56, 189, 248, 0.08)"
                stroke={mainStroke}
                strokeWidth="1.3"
                strokeDasharray="4,2"
              />
              {/* Parede Esquerda */}
              <polygon
                points={`${p000.x},${p000.y} ${p00L.x},${p00L.y} ${p0HL.x},${p0HL.y} ${p0H0.x},${p0H0.y}`}
                fill="rgba(56, 189, 248, 0.12)"
                stroke={mainStroke}
                strokeWidth="1.5"
              />
              {/* Parede Direita */}
              <polygon
                points={`${pW00.x},${pW00.y} ${pW0L.x},${pW0L.y} ${pWHL.x},${pWHL.y} ${pWH0.x},${pWH0.y}`}
                fill="rgba(56, 189, 248, 0.10)"
                stroke={mainStroke}
                strokeWidth="1.5"
              />
              {/* Parede Frontal */}
              <polygon
                points={`${p000.x},${p000.y} ${pW00.x},${pW00.y} ${pWH0.x},${pWH0.y} ${p0H0.x},${p0H0.y}`}
                fill={isDrawer ? 'rgba(139, 92, 246, 0.18)' : 'rgba(56, 189, 248, 0.14)'}
                stroke={mainStroke}
                strokeWidth="1.6"
              />
              {/* Tampa Superior (ou Ripas se Cama) */}
              {isBed ? (
                [0.2, 0.4, 0.6, 0.8].map((f, rIdx) => {
                  const s1 = iso(0, isoH, isoL * f);
                  const s2 = iso(isoW, isoH, isoL * f);
                  return (
                    <line
                      key={rIdx}
                      x1={s1.x}
                      y1={s1.y}
                      x2={s2.x}
                      y2={s2.y}
                      stroke={modWood}
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                  );
                })
              ) : (
                <polygon
                  points={`${p0H0.x},${p0H0.y} ${pWH0.x},${pWH0.y} ${pWHL.x},${pWHL.y} ${p0HL.x},${p0HL.y}`}
                  fill={isChest ? 'rgba(16, 185, 129, 0.18)' : 'rgba(245, 158, 11, 0.10)'}
                  stroke={mainStroke}
                  strokeWidth="1.5"
                />
              )}

              {/* Armário Aéreo Superior (separado visualmente acima do módulo base) */}
              {hasUpperCab && (
                <g>
                  {/* Base do Aéreo */}
                  <polygon
                    points={`${c000.x},${c000.y} ${cW00.x},${cW00.y} ${cW0L.x},${cW0L.y} ${c00L.x},${c00L.y}`}
                    fill="rgba(139, 92, 246, 0.12)"
                    stroke={modAccent}
                    strokeWidth="1.2"
                  />
                  {/* Parede Traseira do Aéreo */}
                  <polygon
                    points={`${c00L.x},${c00L.y} ${cW0L.x},${cW0L.y} ${cWHL.x},${cWHL.y} ${c0HL.x},${c0HL.y}`}
                    fill="rgba(139, 92, 246, 0.08)"
                    stroke={modAccent}
                    strokeWidth="1.1"
                    strokeDasharray="3,2"
                  />
                  {/* Lateral Esquerda do Aéreo */}
                  <polygon
                    points={`${c000.x},${c000.y} ${c00L.x},${c00L.y} ${c0HL.x},${c0HL.y} ${c0H0.x},${c0H0.y}`}
                    fill="rgba(139, 92, 246, 0.16)"
                    stroke={modAccent}
                    strokeWidth="1.4"
                  />
                  {/* Lateral Direita do Aéreo */}
                  <polygon
                    points={`${cW00.x},${cW00.y} ${cW0L.x},${cW0L.y} ${cWHL.x},${cWHL.y} ${cWH0.x},${cWH0.y}`}
                    fill="rgba(139, 92, 246, 0.14)"
                    stroke={modAccent}
                    strokeWidth="1.4"
                  />
                  {/* Frente do Aéreo */}
                  <polygon
                    points={`${c000.x},${c000.y} ${cW00.x},${cW00.y} ${cWH0.x},${cWH0.y} ${c0H0.x},${c0H0.y}`}
                    fill="rgba(139, 92, 246, 0.20)"
                    stroke={modAccent}
                    strokeWidth="1.5"
                  />
                  {/* Topo do Aéreo */}
                  <polygon
                    points={`${c0H0.x},${c0H0.y} ${cWH0.x},${cWH0.y} ${cWHL.x},${cWHL.y} ${c0HL.x},${c0HL.y}`}
                    fill="rgba(139, 92, 246, 0.14)"
                    stroke={modAccent}
                    strokeWidth="1.4"
                  />
                  {/* Cota de altura do Aéreo */}
                  <line x1={cW00.x + 16} y1={cW00.y} x2={cWH0.x + 16} y2={cWH0.y} stroke={modAccent} strokeWidth="1.1" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
                  <text x={cWH0.x + 22} y={(cW00.y + cWH0.y) / 2 + 3} fontSize="8" fontWeight="800" fill={modAccent}>
                    Aéreo H = {cabHeightMm} mm
                  </text>
                  {cabBottomGapMm > 0 && (
                    <text x={cW00.x + 22} y={(pWH0.y + cW00.y) / 2 + 3} fontSize="7.2" fontWeight="700" fill="#94a3b8">
                      Vão = {cabBottomGapMm} mm
                    </text>
                  )}
                </g>
              )}

              {/* Marcadores das Cantoneiras L Inox nos cantos */}
              {!isVerticalLift && activeModule.totalConnectors > 0 && (
                [p000, pW00, p00L, p0H0, pWH0].map((cp, cIdx) => (
                  <circle
                    key={cIdx}
                    cx={cp.x}
                    cy={cp.y}
                    r="3.2"
                    fill="#ef4444"
                    stroke={paperBg}
                    strokeWidth="0.9"
                  />
                ))
              )}

              {/* Cotas Isométricas (W, L, H) */}
              <line x1={p000.x} y1={p000.y + 16} x2={pW00.x} y2={pW00.y + 16} stroke={dimColor} strokeWidth="1.1" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
              <text x={(p000.x + pW00.x) / 2 + 12} y={(p000.y + pW00.y) / 2 + 28} fontSize="8.5" fontWeight="800" fill={dimColor}>
                L = {W} mm
              </text>

              <line x1={p000.x - 14} y1={p000.y + 10} x2={p00L.x - 14} y2={p00L.y + 10} stroke={dimColor} strokeWidth="1.1" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
              <text x={(p000.x + p00L.x) / 2 - 42} y={(p000.y + p00L.y) / 2 + 22} fontSize="8.5" fontWeight="800" fill={dimColor}>
                P = {L} mm
              </text>

              <line x1={pW00.x + 16} y1={pW00.y} x2={pWH0.x + 16} y2={pWH0.y} stroke={dimColor} strokeWidth="1.1" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
              <text x={pWH0.x + 22} y={(pW00.y + pWH0.y) / 2 + 3} fontSize="8.5" fontWeight="800" fill={dimColor}>
                H = {H} mm
              </text>

              {/* Legenda visual */}
              <g transform="translate(15, 290)">
                <circle cx="6" cy="5" r="3.2" fill="#ef4444" />
                <text x="14" y="8" fontSize="7.5" fontWeight="700" fill={textColor}>
                  {isVerticalLift
                    ? 'Elevador vertical (sem cantoneiras internas)'
                    : `${activeModule.totalConnectors}× Cantoneiras L Inox 90° (${activeModule.totalScrews} parafusos)`}
                </text>
                {hasUpperCab && (
                  <g transform="translate(270, 0)">
                    <rect x="0" y="1" width="9" height="8" rx="1.5" fill="rgba(139, 92, 246, 0.25)" stroke={modAccent} strokeWidth="1.1" />
                    <text x="13" y="8" fontSize="7.5" fontWeight="700" fill={modAccent}>
                      Armário Aéreo ({cabW}×{cabL}×{cabHeightMm} mm)
                    </text>
                  </g>
                )}
              </g>
            </g>

            {/* ────────────────────────────────────────────────────────
                2. ROTEIRO DE MONTAGEM PASSO A PASSO (Superior Direita)
               ──────────────────────────────────────────────────────── */}
            <g transform="translate(650, 45)">
              <text x="0" y="0" fontSize="11" fontWeight="800" fill={textColor}>
                2. DETALHAMENTO DA MONTAGEM PASSO A PASSO
              </text>
              <text x="0" y="14" fontSize="8" fontWeight="600" fill="#64748b">
                Sequência guiada de montagem estrutural, ferragens e fixação no veículo
              </text>

              <rect x="0" y="28" width="493" height="275" rx="6" fill={modSubFill} stroke={mainStroke} strokeWidth="1.2" />
              {assemblySteps.map((st, sIdx) => {
                const sy = 50 + sIdx * 64;
                return (
                  <g key={sIdx} transform={`translate(14, ${sy})`}>
                    <text x="0" y="0" fontSize="8.8" fontWeight="800" fill={modAccent}>
                      {st.title}
                    </text>
                    <text x="8" y="15" fontSize="7.8" fontWeight="600" fill={textColor}>
                      • {st.line1}
                    </text>
                    <text x="8" y="28" fontSize="7.5" fontWeight="600" fill="#64748b">
                      {st.line2}
                    </text>
                    {sIdx < 3 && (
                      <line x1="0" y1="40" x2="465" y2="40" stroke={gridLine} strokeWidth="0.9" />
                    )}
                  </g>
                );
              })}
            </g>

            {/* ────────────────────────────────────────────────────────
                3. LISTA DE PEÇAS DE MADEIRA & FERRAGENS (Inferior Esquerda)
               ──────────────────────────────────────────────────────── */}
            <g transform="translate(45, 385)">
              <text x="0" y="0" fontSize="11" fontWeight="800" fill={textColor}>
                3. PEÇAS DE MADEIRA ({activeModule.totalWoodPieces} UN) &amp; FERRAGENS ({activeModule.totalHardware + activeModule.totalConnectors} UN)
              </text>
              <text x="0" y="14" fontSize="8" fontWeight="600" fill="#64748b">
                Área de chapas: {activeModule.totalWoodAreaM2.toFixed(2)} m² • Conferência completa para corte e montagem
              </text>

              {/* Tabela de Madeira */}
              <rect x="0" y="26" width="560" height="210" rx="5" fill={modSubFill} stroke={mainStroke} strokeWidth="1.2" />
              <rect x="0" y="26" width="560" height="20" rx="5" fill="rgba(245, 158, 11, 0.18)" />
              <text x="10" y="39" fontSize="7.8" fontWeight="800" fill={modWood}>PEÇA DE MADEIRA</text>
              <text x="315" y="39" fontSize="7.8" fontWeight="800" fill={modWood}>MEDIDAS (mm)</text>
              <text x="445" y="39" fontSize="7.8" fontWeight="800" fill={modWood}>ESP.</text>
              <text x="515" y="39" fontSize="7.8" fontWeight="800" fill={modWood}>QTD</text>

              {visibleWood.length === 0 ? (
                <text x="14" y="68" fontSize="8" fontWeight="600" fill="#64748b">
                  Nenhuma peça de madeira gerada na cena 3D para este módulo ainda.
                </text>
              ) : (
                visibleWood.map((wp, wIdx) => {
                  const ry = 60 + wIdx * 22;
                  const shortLabel = wp.label.length > 44 ? `${wp.label.slice(0, 42)}…` : wp.label;
                  return (
                    <g key={wp.key || wIdx}>
                      <text x="10" y={ry} fontSize="7.6" fontWeight="700" fill={textColor}>{shortLabel}</text>
                      <text x="315" y={ry} fontSize="7.6" fontWeight="800" fill={dimColor}>
                        {Math.round(wp.widthMm)} × {Math.round(wp.lengthMm)}
                      </text>
                      <text x="445" y={ry} fontSize="7.5" fontWeight="600" fill="#64748b">{wp.thicknessMm} mm</text>
                      <text x="520" y={ry} fontSize="7.8" fontWeight="800" fill={modWood}>{wp.qty}×</text>
                      <line x1="8" y1={ry + 6} x2="552" y2={ry + 6} stroke={gridLine} strokeWidth="0.6" />
                    </g>
                  );
                })
              )}
              {hiddenWoodCount > 0 && (
                <text x="10" y="226" fontSize="7.3" fontWeight="700" fill={modWood}>
                  + {hiddenWoodCount} outra(s) peça(s) de madeira (ver Plano de Corte completo)
                </text>
              )}

              {/* Tabela Resumo de Conectores & Ferragens */}
              <rect x="0" y="248" width="560" height="122" rx="5" fill={modSubFill} stroke={mainStroke} strokeWidth="1.2" />
              <rect x="0" y="248" width="560" height="20" rx="5" fill="rgba(16, 185, 129, 0.16)" />
              <text x="10" y="261" fontSize="7.8" fontWeight="800" fill={modHw}>CONECTORES &amp; FERRAGENS DE MONTAGEM</text>
              <text x="515" y="261" fontSize="7.8" fontWeight="800" fill={modHw}>QTD</text>

              {visibleHw.length === 0 ? (
                <text x="14" y="290" fontSize="8" fontWeight="600" fill="#64748b">
                  Sem ferragens adicionais para este módulo.
                </text>
              ) : (
                visibleHw.map((hw, hIdx) => {
                  const ry = 282 + hIdx * 20;
                  const hwText = `${hw.name}${hw.spec ? ` (${hw.spec})` : ''}`;
                  const shortHw = hwText.length > 74 ? `${hwText.slice(0, 72)}…` : hwText;
                  return (
                    <g key={hIdx}>
                      <text x="10" y={ry} fontSize="7.5" fontWeight="600" fill={textColor}>{shortHw}</text>
                      <text x="520" y={ry} fontSize="7.8" fontWeight="800" fill={modHw}>{hw.qty}×</text>
                    </g>
                  );
                })
              )}
              {hiddenHwCount > 0 && (
                <text x="10" y="362" fontSize="7.2" fontWeight="700" fill={modHw}>
                  + {hiddenHwCount} outro(s) item(ns) de ferragem
                </text>
              )}
            </g>

            {/* ────────────────────────────────────────────────────────
                4. CARIMBO TÉCNICO ABNT — MÓDULO (Inferior Direita)
               ──────────────────────────────────────────────────────── */}
            <g transform="translate(650, 520)">
              <rect x="0" y="0" width="493" height="275" fill={paperBg} stroke={mainStroke} strokeWidth="2" />
              <line x1="0" y1="42" x2="493" y2="42" stroke={mainStroke} strokeWidth="1.2" />
              <line x1="0" y1="88" x2="493" y2="88" stroke={mainStroke} strokeWidth="1.2" />
              <line x1="0" y1="136" x2="493" y2="136" stroke={mainStroke} strokeWidth="1.2" />
              <line x1="0" y1="184" x2="493" y2="184" stroke={mainStroke} strokeWidth="1.2" />
              <line x1="0" y1="232" x2="493" y2="232" stroke={mainStroke} strokeWidth="1.2" />
              <line x1="255" y1="88" x2="255" y2="275" stroke={mainStroke} strokeWidth="1.2" />

              <text x="14" y="19" fontSize="8.5" fontWeight="700" fill="#64748b">MÓDULO / CONJUNTO:</text>
              <text x="14" y="34" fontSize="12" fontWeight="900" fill={textColor}>
                {activeModule.moduleName.toUpperCase()} — MONTAGEM
              </text>

              <text x="14" y="58" fontSize="8.5" fontWeight="800" fill={modAccent}>TIPOLOGIA DO MÓDULO:</text>
              <text x="14" y="74" fontSize="9.5" fontWeight="900" fill={modAccent}>
                {typeLabel}
              </text>

              <text x="14" y="103" fontSize="8" fontWeight="700" fill="#64748b">DIMENSÕES (L × P × H):</text>
              <text x="14" y="119" fontSize="9.5" fontWeight="800" fill={textColor}>
                {W} × {L} × {H} mm
              </text>

              <text x="268" y="103" fontSize="8" fontWeight="700" fill="#64748b">PEÇAS DE MADEIRA:</text>
              <text x="268" y="119" fontSize="9.5" fontWeight="800" fill={dimColor}>
                {activeModule.totalWoodPieces} pç ({activeModule.totalWoodAreaM2.toFixed(2)} m²)
              </text>

              <text x="14" y="151" fontSize="8" fontWeight="700" fill="#64748b">CONECTORES INOX 90°:</text>
              <text x="14" y="167" fontSize="9.5" fontWeight="800" fill={modHw}>
                {activeModule.totalConnectors} cant. ({activeModule.totalScrews} parafusos)
              </text>

              <text x="268" y="151" fontSize="8" fontWeight="700" fill="#64748b">FERRAGENS MECÂNICAS:</text>
              <text x="268" y="167" fontSize="9.5" fontWeight="800" fill={textColor}>
                {activeModule.totalHardware} itens
              </text>

              <text x="14" y="199" fontSize="8" fontWeight="700" fill="#64748b">MONTAGEM / ESQUADRO:</text>
              <text x="14" y="214" fontSize="8.5" fontWeight="800" fill={textColor}>
                Pré-furo Ø3 mm + Cola/Parafuso
              </text>

              <text x="268" y="199" fontSize="8" fontWeight="700" fill="#64748b">FOLHA / NORMA:</text>
              <text x="268" y="214" fontSize="8.5" fontWeight="800" fill={textColor}>
                {paddedSheet} / {paddedTotal} • NBR 10067 / ISO 128
              </text>

              <text x="14" y="256" fontSize="8" fontWeight="600" fill="#64748b">FIAT DOBLÒ • MARCENARIA MODULAR</text>
              <text x="268" y="256" fontSize="8" fontWeight="800" fill={dimColor}>
                REV. 2.6 — APROVADO
              </text>
            </g>
          </g>
        );
      })()}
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
          background: '#070b14',
          position: 'relative'
        }}
      >
        <style>{`
          @media print {
            body {
              background: #ffffff !important;
              margin: 0 !important;
              padding: 0 !important;
            }
            .technical-drawing-sidebar,
            .technical-drawing-activity-bar,
            .ide-header,
            .ide-workspace-switcher,
            .ide-status-bar,
            .workspace-switcher-bar {
              display: none !important;
            }
            .technical-drawing-workspace {
              background: none !important;
              padding: 0 !important;
              margin: 0 !important;
              height: auto !important;
              min-height: auto !important;
              overflow: visible !important;
            }
            .technical-drawing-desk {
              background: none !important;
              padding: 0 !important;
              margin: 0 !important;
              height: auto !important;
              min-height: auto !important;
              overflow: visible !important;
              width: 100% !important;
            }
            .technical-drawing-paper {
              box-shadow: none !important;
              border: none !important;
              max-width: 100% !important;
              width: 100% !important;
              border-radius: 0 !important;
              margin: 0 !important;
              padding: 0 !important;
            }
          }
          .technical-drawing-desk::-webkit-scrollbar,
          .technical-drawing-sidebar::-webkit-scrollbar {
            width: 8px;
            height: 8px;
          }
          .technical-drawing-desk::-webkit-scrollbar-track,
          .technical-drawing-sidebar::-webkit-scrollbar-track {
            background: rgba(15, 23, 42, 0.6);
          }
          .technical-drawing-desk::-webkit-scrollbar-thumb,
          .technical-drawing-sidebar::-webkit-scrollbar-thumb {
            background: rgba(56, 189, 248, 0.35);
            border-radius: 4px;
          }
          .technical-drawing-desk::-webkit-scrollbar-thumb:hover,
          .technical-drawing-sidebar::-webkit-scrollbar-thumb:hover {
            background: rgba(56, 189, 248, 0.65);
          }
        `}</style>

        {/* ── Painel Lateral Esquerdo da Prancha ── */}
        {leftVisible ? (
          renderSidebarContent()
        ) : (
          <div
            className="technical-drawing-activity-bar"
            style={{
              width: '42px',
              minWidth: '42px',
              height: '100%',
              background: 'rgba(10, 15, 26, 0.96)',
              borderRight: '1px solid rgba(56, 189, 248, 0.22)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              padding: '12px 0',
              gap: '14px',
              zIndex: 20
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
                cursor: 'pointer'
              }}
            >
              <ChevronsRightIcon size={16} />
            </button>
            <div
              style={{
                writingMode: 'vertical-rl',
                transform: 'rotate(180deg)',
                fontSize: '11px',
                fontWeight: 800,
                color: '#64748b',
                letterSpacing: '0.12em',
                userSelect: 'none'
              }}
            >
              PRANCHA TÉCNICA
            </div>
          </div>
        )}

        {/* ── Área da Prancha 100% da tela ── */}
        <div
          className="technical-drawing-desk"
          style={{
            flex: 1,
            height: '100%',
            minWidth: 0,
            overflowY: 'auto',
            overflowX: 'auto',
            backgroundColor: '#070b14',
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
            boxSizing: 'border-box'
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
      style={isWorkspace ? {
        position: 'relative',
        width: '100%',
        minHeight: 'calc(100vh - 84px)',
        height: '100%',
        overflowY: 'auto',
        overflowX: 'auto',
        backgroundColor: '#070b14',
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
        padding: '18px 24px 60px 24px',
        boxSizing: 'border-box'
      } : {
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
        overflowY: 'auto'
      }}
      onClick={(e) => {
        if (!isWorkspace && onClose && e.target === e.currentTarget) onClose();
      }}
    >
      <style>{`
        @media print {
          body {
            background: #ffffff !important;
            margin: 0 !important;
            padding: 0 !important;
          }
          .technical-drawing-toolbar,
          .technical-drawing-sidebar,
          .technical-drawing-activity-bar,
          .technical-drawing-telemetry,
          .ide-header,
          .ide-workspace-switcher,
          .ide-status-bar,
          .workspace-switcher-bar {
            display: none !important;
          }
          .technical-drawing-desk {
            background: none !important;
            padding: 0 !important;
            margin: 0 !important;
            height: auto !important;
            min-height: auto !important;
            overflow: visible !important;
          }
          .technical-drawing-paper {
            box-shadow: none !important;
            border: none !important;
            max-width: 100% !important;
            width: 100% !important;
            border-radius: 0 !important;
            margin: 0 !important;
            padding: 0 !important;
          }
        }
        .technical-drawing-desk::-webkit-scrollbar {
          width: 8px;
          height: 8px;
        }
        .technical-drawing-desk::-webkit-scrollbar-track {
          background: rgba(15, 23, 42, 0.6);
        }
        .technical-drawing-desk::-webkit-scrollbar-thumb {
          background: rgba(56, 189, 248, 0.35);
          border-radius: 4px;
        }
        .technical-drawing-desk::-webkit-scrollbar-thumb:hover {
          background: rgba(56, 189, 248, 0.65);
        }
      `}</style>

      {/* ── Barra de Ferramentas CAD / Prancha Técnica ── */}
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
          zIndex: 30
        }}
      >
        {/* Identificação do Projeto & Norma */}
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
              boxShadow: '0 0 12px rgba(56, 189, 248, 0.25)'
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
                    ? `Toldo Retrátil Overland & Plano de Corte (${awningStats.typeLabel})`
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
                  letterSpacing: '0.04em'
                }}
              >
                1º DIEDRO • NBR 10067
              </span>
            </div>
            <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '2px' }}>
              {activeSheet === 'rack'
                ? `Folha 01/${String(totalSheetsCount).padStart(2, '0')} • Isométrica Cotada, Corte A-A, Elevação Lateral, Planta Baixa e Trilhos`
                : activeSheet === 'awning'
                  ? `Folha 02/${String(totalSheetsCount).padStart(2, '0')} • Isométrica Cotada, Planta de Abertura, Postes de Solo e Gabarito de Corte 2D`
                  : activeSheet === 'awning_bag'
                    ? `Folha 03/${String(totalSheetsCount).padStart(2, '0')} • Planificação da Capa, Corte Transversal, Cabeceiras, Zíper e Costura`
                    : activeSheet === 'shower_tent'
                      ? `Folha 04/${String(totalSheetsCount).padStart(2, '0')} • Dobra dos 2 Lados, Cortina c/ Alças 150mm, Lista de Peças e Bolsa`
                      : `Folha ${String(5 + activeModuleIndex).padStart(2, '0')}/${String(totalSheetsCount).padStart(2, '0')} • Isométrica, Sequência de Montagem, Lista de Madeira e Ferragens`}
            </div>
          </div>
        </div>

        {/* Controles de Folha, Tema, Gaveta e Zoom */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          {/* Seletor de Folhas */}
          <div
            style={{
              display: 'inline-flex',
              background: 'rgba(2, 6, 23, 0.65)',
              borderRadius: '8px',
              padding: '3px',
              border: '1px solid rgba(56, 189, 248, 0.25)',
              gap: '2px'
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
                transition: 'all 0.15s ease'
              }}
              title="Folha 01: Rack de Teto & Bandeja Deslizante"
            >
              🏢 Folha 01: Rack
            </button>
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
                transition: 'all 0.15s ease'
              }}
              title="Folha 02: Toldo Retrátil Overland & Plano de Corte de Tecido"
            >
              ⛺ Folha 02: Toldo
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
                transition: 'all 0.15s ease'
              }}
              title="Folha 03: Bolsa Protetora do Toldo (Corte & Costura)"
            >
              🎒 Folha 03: Bolsa
            </button>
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
                transition: 'all 0.15s ease'
              }}
              title="Folha 04: Banheiro Dobrável Overland (Lado Oposto)"
            >
              🚿 Folha 04: Banheiro
            </button>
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
                  maxWidth: '190px'
                }}
                title="Selecionar Prancha Técnica de um Módulo"
              >
                <option value="" style={{ background: '#0f172a', color: '#94a3b8' }}>
                  📦 Módulos ({moduleSummaries.modules.length})
                </option>
                {moduleSummaries.modules.map((mod, mIdx) => (
                  <option
                    key={mod.moduleId}
                    value={`module:${mod.moduleId}`}
                    style={{ background: '#0f172a', color: '#f8fafc' }}
                  >
                    Folha {String(5 + mIdx).padStart(2, '0')}: {mod.moduleName}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Toggle Gaveta se Folha 1 */}
          {activeSheet === 'rack' ? (
            <div
              style={{
                display: 'inline-flex',
                background: 'rgba(2, 6, 23, 0.65)',
                borderRadius: '8px',
                padding: '3px',
                border: '1px solid rgba(251, 146, 60, 0.35)',
                gap: '2px'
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
                  cursor: 'pointer'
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
                  boxShadow: drawerOpen ? '0 2px 8px rgba(234, 88, 12, 0.45)' : 'none'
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
                color: '#fbbf24'
              }}
            >
              <span>⛺</span> {isBatwing ? `Asa de Morcego 270° (${fabricCut.netAreaM2}m²)` : `Toldo Reto (${awningWidthMm}×${awningDepthMm}mm)`}
            </div>
          )}

          {/* Tema do Papel: Branco NBR vs Blueprint */}
          <div
            style={{
              display: 'inline-flex',
              background: 'rgba(2, 6, 23, 0.65)',
              borderRadius: '8px',
              padding: '3px',
              border: '1px solid rgba(56, 189, 248, 0.25)',
              gap: '2px'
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
                boxShadow: isWhite ? '0 1px 6px rgba(255, 255, 255, 0.3)' : 'none'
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
                boxShadow: !isWhite ? '0 1px 6px rgba(2, 132, 199, 0.4)' : 'none'
              }}
              title="Estilo Blueprint Clássico (Fundo Ciano CAD)"
            >
              🟦 Blueprint
            </button>
          </div>

          {/* Controles de Zoom */}
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              background: 'rgba(2, 6, 23, 0.65)',
              borderRadius: '8px',
              padding: '3px',
              border: '1px solid rgba(56, 189, 248, 0.25)',
              gap: '2px'
            }}
          >
            <button
              onClick={() => setZoomScale((z) => Math.max(0.7, +(z - 0.1).toFixed(2)))}
              style={{
                background: 'transparent',
                color: '#94a3b8',
                border: 'none',
                borderRadius: '5px',
                padding: '5px 8px',
                fontSize: '13px',
                fontWeight: 800,
                cursor: 'pointer'
              }}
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
                textAlign: 'center'
              }}
              title="Redefinir Zoom para 100%"
            >
              {Math.round(zoomScale * 100)}%
            </button>
            <button
              onClick={() => setZoomScale((z) => Math.min(1.5, +(z + 0.1).toFixed(2)))}
              style={{
                background: 'transparent',
                color: '#94a3b8',
                border: 'none',
                borderRadius: '5px',
                padding: '5px 8px',
                fontSize: '13px',
                fontWeight: 800,
                cursor: 'pointer'
              }}
              title="Aumentar Zoom"
            >
              +
            </button>
          </div>

          {/* Botão Imprimir / Exportar */}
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
              transition: 'all 0.15s ease'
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
                cursor: 'pointer'
              }}
              title="Fechar (ESC)"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {renderPaperSvg()}

      {/* ── Barra de Telemetria e Especificações Técnicas (Rodapé da Prancha) ── */}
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
          transition: 'max-width 0.2s ease-out'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <span style={{ color: '#38bdf8', fontWeight: 800 }}>📐 Rack:</span>
          <span style={{ color: '#f8fafc', fontWeight: 700 }}>
            1800 × {rackWidthMm} × {totalHeightMm} mm
          </span>
          <span style={{ color: '#475569' }}>•</span>
          <span style={{ color: '#38bdf8', fontWeight: 800 }}>Vão Calhas:</span>
          <span style={{ color: '#f8fafc', fontWeight: 700 }}>{calhaSpanMm} mm</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <span style={{ color: '#f59e0b', fontWeight: 800 }}>🔩 Estrutura:</span>
          <span style={{ color: '#f8fafc', fontWeight: 700 }}>{materialName}</span>
          <span style={{ color: '#475569' }}>•</span>
          <span style={{ color: '#10b981', fontWeight: 800 }}>Módulos:</span>
          <span style={{ color: '#f8fafc', fontWeight: 700 }}>
            {panelModel} ({panelLengthMm}×{panelWidthMm}mm)
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <span style={{ color: '#a855f7', fontWeight: 800 }}>⚖️ Peso Estrutura:</span>
          <span style={{ color: '#f8fafc', fontWeight: 700 }}>
            ~{rackWeightStats.structureWeight || 38} kg
          </span>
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
  onToggleLeftSidebar
}) => {
  return (
    <TechnicalDrawingModal
      isWorkspace={true}
      leftSidebarVisible={leftSidebarVisible}
      onToggleLeftSidebar={onToggleLeftSidebar}
    />
  );
};
