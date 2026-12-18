from pathlib import Path

p = Path(r"d:\Projetos\doblo-solar-panel\src\components\modals\TechnicalDrawingModal.tsx")
text = p.read_text(encoding="utf-8")

start_marker = "          {activeSheet === 'rack' && (\n            <g id=\"folha-01-rack\">"
end_marker = "      {/* ════════════════════════════════════════════════════════════════\n          FOLHA 02 / 02: TOLDO RETRÁTIL OVERLAND & PLANO DE CORTE DE TECIDO"

s = text.find(start_marker)
e = text.find(end_marker)
assert s != -1 and e != -1 and e > s, f"Markers not found: s={s}, e={e}"

replacement = """          {activeSheet === 'rack' && (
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
              totalSolarWatts={energyStats.totalWatts}
            />
          )}

"""

p.write_text(text[:s] + replacement + text[e:], encoding="utf-8")
print(f"Replaced {e - s} chars successfully.")
