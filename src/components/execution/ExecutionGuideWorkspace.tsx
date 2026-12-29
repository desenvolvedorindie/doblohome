import React, { useMemo, useState } from 'react';
import { useSolar } from '../../context/SolarContext';
import { buildExecutionPlanPhases, ExecutionPlanProjectSnapshot } from '../../data/executionPlanData';
import { isPopMotorcycleItem } from '../../three/CabinCargoVisualizer';
import { ExecutionGuideControlsBar } from './ExecutionGuideControlsBar';
import { ExecutionGuideHudCard } from './ExecutionGuideHudCard';
import { ExecutionGuideTreeNav } from './ExecutionGuideTreeNav';
import { ExecutionLiveThreeStage } from './ExecutionLiveThreeStage';
import { buildLiveSlides } from './executionGuideTts';
import { useExecutionGuideTtsPlayer } from './useExecutionGuideTtsPlayer';

export const ExecutionGuideWorkspace: React.FC = () => {
  const {
    structureMaterial,
    stackLevels,
    energyStats,
    activePanelPreset,
    cargoBox,
    waterTank,
    underbodyWaterTank,
    awning,
    airConditioner,
    internalBoxes,
    activeBatteryPreset,
    activeMpptPreset,
    activeB2bPreset,
    b2bCharger,
    usinaCharger,
    activeFridgePreset,
    activeStovePreset,
    activePortaPottiPreset,
    cabinCargoItems,
  } = useSolar();

  const snapshot = useMemo<ExecutionPlanProjectSnapshot>(() => {
    const waterLiters = Math.round(
      2 *
        Math.PI *
        Math.pow(((waterTank?.diameterMm || 200) / 1000) / 2, 2) *
        ((waterTank?.lengthMm || 2000) / 1000) *
        1000
    );
    const underbodyLiters = Math.round(underbodyWaterTank?.capacityLiters || 0);
    const materialLabel =
      structureMaterial === 'aluminum'
        ? 'Alumínio T-Slot'
        : structureMaterial === 'aluminum_tube'
          ? 'Metalon Alumínio'
          : 'Metalon Aço';

    return {
      structureMaterialLabel: materialLabel,
      stackLevels,
      panelCount: energyStats.panelCount || 4,
      panelName: activePanelPreset?.name || 'Painel Solar',
      totalWatts: Math.round(energyStats.nominalPowerW || 0),
      cargoBoxEnabled: Boolean(cargoBox?.enabled),
      waterTankEnabled: Boolean(waterTank?.enabled),
      waterTankLiters: waterLiters,
      underbodyWaterEnabled: Boolean(underbodyWaterTank?.enabled),
      underbodyWaterLiters: underbodyLiters,
      awningEnabled: Boolean(awning?.enabled),
      airConditionerEnabled: Boolean(airConditioner?.enabled),
      internalBoxCount: internalBoxes.length,
      internalBoxNames: internalBoxes.map((b) => b.name || 'Módulo'),
      batteryName: activeBatteryPreset?.name || 'Bateria Estacionária',
      mpptName: activeMpptPreset?.name || 'Controlador MPPT',
      b2bEnabled: Boolean(b2bCharger?.enabled),
      b2bAmps: activeB2bPreset?.chargingAmps || 40,
      usinaEnabled: Boolean(usinaCharger?.enabled),
      fridgeName: activeFridgePreset?.name || 'Geladeira 12V',
      stoveName: activeStovePreset?.name || 'Fogão',
      portaPottiName: activePortaPottiPreset?.name || 'Porta Potti',
      hasMotoTrailer: (cabinCargoItems || []).some(
        (item) => item.enabled !== false && isPopMotorcycleItem(item)
      ),
    };
  }, [
    structureMaterial,
    stackLevels,
    energyStats.panelCount,
    energyStats.nominalPowerW,
    activePanelPreset?.name,
    cargoBox?.enabled,
    waterTank?.enabled,
    waterTank?.diameterMm,
    waterTank?.lengthMm,
    underbodyWaterTank?.enabled,
    underbodyWaterTank?.capacityLiters,
    awning?.enabled,
    airConditioner?.enabled,
    internalBoxes,
    activeBatteryPreset?.name,
    activeMpptPreset?.name,
    b2bCharger?.enabled,
    activeB2bPreset?.chargingAmps,
    usinaCharger?.enabled,
    activeFridgePreset?.name,
    activeStovePreset?.name,
    activePortaPottiPreset?.name,
    cabinCargoItems,
  ]);

  const phases = useMemo(() => buildExecutionPlanPhases(snapshot), [snapshot]);
  const [selectedPhaseId, setSelectedPhaseId] = useState<string>(phases[0]?.id ?? 'phase-1-prep');
  const activePhase = useMemo(
    () => phases.find((p) => p.id === selectedPhaseId) ?? phases[0],
    [phases, selectedPhaseId]
  );
  const slides = useMemo(() => (activePhase ? buildLiveSlides(activePhase) : []), [activePhase]);

  const {
    slideIdx,
    setSlideIdx,
    isPlaying,
    setIsPlaying,
    isMuted,
    setIsMuted,
    speechRate,
    setSpeechRate,
    preloadState,
    pendingSlideIdxRef,
  } = useExecutionGuideTtsPlayer(activePhase, slides);

  if (!activePhase || slides.length === 0) return null;
  const activeSlide = slides[slideIdx] ?? slides[0];

  return (
    <div style={{ display: 'flex', flex: 1, width: '100%', height: '100%', minWidth: 0, minHeight: 0 }}>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          flex: 1,
          minWidth: 0,
          minHeight: 0,
          background: '#0b111a',
        }}
      >
        <div style={{ position: 'relative', flex: 1, minHeight: 0 }}>
          <ExecutionLiveThreeStage
            snapshot={snapshot}
            activeStepId={activeSlide.id}
            isPlaying={isPlaying}
          />

          <div
            style={{
              position: 'absolute',
              top: 16,
              left: 20,
              background: 'rgba(15, 23, 42, 0.85)',
              border: '1px solid rgba(56, 189, 248, 0.35)',
              borderRadius: 10,
              padding: '8px 14px',
              backdropFilter: 'blur(8px)',
            }}
          >
            <div style={{ fontSize: 10, fontWeight: 700, color: '#38bdf8', letterSpacing: '0.07em' }}>
              GUIA 3D EM TEMPO REAL • {snapshot.structureMaterialLabel} • {snapshot.totalWatts} Wp ({snapshot.panelCount}x)
            </div>
            <div style={{ fontSize: 14, fontWeight: 700, color: '#f8fafc' }}>
              {activePhase.icon} F{activePhase.order} · {activePhase.title}
            </div>
          </div>

          {!preloadState.ready && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                zIndex: 10,
                background: 'rgba(11, 17, 26, 0.84)',
                backdropFilter: 'blur(6px)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 12,
              }}
            >
              <div style={{ fontSize: 15, fontWeight: 700, color: '#f8fafc' }}>
                Gerando narração com os dados do projeto...
              </div>
              <div
                style={{
                  width: 280,
                  height: 8,
                  borderRadius: 999,
                  background: 'rgba(148, 163, 184, 0.2)',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    width: `${
                      preloadState.total > 0
                        ? Math.round((preloadState.loaded / preloadState.total) * 100)
                        : 0
                    }%`,
                    height: '100%',
                    background: 'linear-gradient(90deg, #0284c7, #38bdf8)',
                    transition: 'width 0.2s',
                  }}
                />
              </div>
              <div style={{ fontSize: 12, color: '#94a3b8' }}>
                {preloadState.loaded} de {preloadState.total} áudios prontos
              </div>
            </div>
          )}

          <ExecutionGuideHudCard slide={activeSlide} />
        </div>

        <ExecutionGuideControlsBar
          slides={slides}
          slideIdx={slideIdx}
          isPlaying={isPlaying}
          isMuted={isMuted}
          speechRate={speechRate}
          onRestart={() => {
            setSlideIdx(0);
            setIsPlaying(true);
          }}
          onPrev={() => setSlideIdx((i) => Math.max(0, i - 1))}
          onTogglePlay={() => setIsPlaying((p) => !p)}
          onNext={() => setSlideIdx((i) => Math.min(slides.length - 1, i + 1))}
          onSelectSlide={(idx) => {
            setSlideIdx(idx);
            setIsPlaying(true);
          }}
          onCycleRate={() =>
            setSpeechRate((r) => (r >= 1.3 ? 1.0 : Number((r + 0.15).toFixed(2))))
          }
          onToggleMute={() => setIsMuted((m) => !m)}
        />
      </div>

      <ExecutionGuideTreeNav
        phases={phases}
        activePhaseId={activePhase.id}
        activeSlideIdx={slideIdx}
        onSelectStep={(phaseId, targetIdx) => {
          if (phaseId === activePhase.id) {
            setSlideIdx(targetIdx);
            setIsPlaying(true);
          } else {
            pendingSlideIdxRef.current = targetIdx;
            setSelectedPhaseId(phaseId);
          }
        }}
      />
    </div>
  );
};
