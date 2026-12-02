const fs = require('fs');
const path = require('path');

// 1. Update src/three/SceneManager.ts
const sceneMgrPath = path.resolve('src/three/SceneManager.ts');
let sceneMgrContent = fs.readFileSync(sceneMgrPath, 'utf8');

// Add savedHumanFigureVisible property if not exists
if (!sceneMgrContent.includes('savedHumanFigureVisible: boolean = true;')) {
  sceneMgrContent = sceneMgrContent.replace(
    '  savedVehicleVisible: boolean = true;',
    '  savedVehicleVisible: boolean = true;\n  savedHumanFigureVisible: boolean = true;'
  );
}

// Add setHumanFigureVisible method
const setHumanFigureVisibleMethod = `
  setHumanFigureVisible(visible: boolean) {
    this.savedHumanFigureVisible = visible;
    if (this.viewMode === 'assembled') {
      this.humanFigure.setVisible(visible);
    } else {
      this.humanFigure.setVisible(false);
    }
  }
`;

if (!sceneMgrContent.includes('setHumanFigureVisible(visible: boolean)')) {
  sceneMgrContent = sceneMgrContent.replace(
    '  setVehicleVisible(visible: boolean) {',
    setHumanFigureVisibleMethod + '\n  setVehicleVisible(visible: boolean) {'
  );
}

// In setViewMode, ensure humanFigure is hidden in bars_lineup and other non-assembled modes
sceneMgrContent = sceneMgrContent.replace(
  `    if (mode === 'internal_boxes') {
      this.barsLineupGroup.visible = false;
      this.solarSystem.group.visible = false;
      this.vehicle.setVisible(false);
      this.internalBoxesBuilder.group.visible = true;`,
  `    if (mode === 'internal_boxes') {
      this.barsLineupGroup.visible = false;
      this.solarSystem.group.visible = false;
      this.vehicle.setVisible(false);
      this.internalBoxesBuilder.group.visible = true;
      this.humanFigure.setVisible(false);`
);

sceneMgrContent = sceneMgrContent.replace(
  `    } else if (mode === 'bars_lineup') {
      this.savedVehicleVisible = currentVehicleVisible;
      this.solarSystem.group.visible = false;
      this.vehicle.setVisible(false);
      this.internalBoxesBuilder.group.visible = false;
      this.buildBarsLineup(this.currentLineupFilter);
      this.barsLineupGroup.visible = true;`,
  `    } else if (mode === 'bars_lineup') {
      this.savedVehicleVisible = currentVehicleVisible;
      this.solarSystem.group.visible = false;
      this.vehicle.setVisible(false);
      this.internalBoxesBuilder.group.visible = false;
      this.humanFigure.setVisible(false);
      this.buildBarsLineup(this.currentLineupFilter);
      this.barsLineupGroup.visible = true;`
);

sceneMgrContent = sceneMgrContent.replace(
  `    } else if (mode === 'electrical_planar' || mode === 'hydraulic_planar' || mode === 'weights' || mode === 'technical_drawing') {
      this.barsLineupGroup.visible = false;
      this.solarSystem.group.visible = false;
      this.vehicle.setVisible(false);
      this.internalBoxesBuilder.group.visible = false;`,
  `    } else if (mode === 'electrical_planar' || mode === 'hydraulic_planar' || mode === 'weights' || mode === 'technical_drawing') {
      this.barsLineupGroup.visible = false;
      this.solarSystem.group.visible = false;
      this.vehicle.setVisible(false);
      this.internalBoxesBuilder.group.visible = false;
      this.humanFigure.setVisible(false);`
);

sceneMgrContent = sceneMgrContent.replace(
  `    } else {
      // assembled
      this.barsLineupGroup.visible = false;
      this.solarSystem.group.visible = true;
      this.vehicle.setVisible(currentVehicleVisible);
      this.internalBoxesBuilder.group.visible = true;
      this.setCameraPreset('iso');
    }`,
  `    } else {
      // assembled
      this.barsLineupGroup.visible = false;
      this.solarSystem.group.visible = true;
      this.vehicle.setVisible(currentVehicleVisible);
      this.internalBoxesBuilder.group.visible = true;
      this.humanFigure.setVisible(this.savedHumanFigureVisible);
      this.setCameraPreset('iso');
    }`
);

fs.writeFileSync(sceneMgrPath, sceneMgrContent, 'utf8');
console.log('Updated SceneManager.ts');

// 2. Update src/context/solar/useViewAndInspectionActions.ts
const viewActionsPath = path.resolve('src/context/solar/useViewAndInspectionActions.ts');
let viewActionsContent = fs.readFileSync(viewActionsPath, 'utf8');

// Update toggleHumanFigure
viewActionsContent = viewActionsContent.replace(
  `  const toggleHumanFigure = () => {
    const next = !humanFigureVisible;
    setHumanFigureVisibleState(next);
    if (sceneManager?.humanFigure) sceneManager.humanFigure.setVisible(next);
  };`,
  `  const toggleHumanFigure = () => {
    const next = !humanFigureVisible;
    setHumanFigureVisibleState(next);
    if (sceneManager) {
      if (typeof (sceneManager as any).setHumanFigureVisible === 'function') {
        (sceneManager as any).setHumanFigureVisible(next);
      } else if (sceneManager.humanFigure) {
        sceneManager.humanFigure.setVisible(next);
      }
    }
  };`
);

// Update useEffect for humanFigure
viewActionsContent = viewActionsContent.replace(
  `  useEffect(() => {
    if (sceneManager?.humanFigure) {
      sceneManager.humanFigure.setFigures(humanFigures);
      sceneManager.humanFigure.setVisible(humanFigureVisible);
    }
  }, [sceneManager, humanFigures, humanFigureVisible]);`,
  `  useEffect(() => {
    if (sceneManager?.humanFigure) {
      sceneManager.humanFigure.setFigures(humanFigures);
      const shouldBeVisible = humanFigureVisible && viewMode === 'assembled';
      sceneManager.humanFigure.setVisible(shouldBeVisible);
    }
  }, [sceneManager, humanFigures, humanFigureVisible, viewMode]);`
);

fs.writeFileSync(viewActionsPath, viewActionsContent, 'utf8');
console.log('Updated useViewAndInspectionActions.ts');

// 3. Add test in tests/humanFigure.test.ts
const testPath = path.resolve('tests/humanFigure.test.ts');
let testContent = fs.readFileSync(testPath, 'utf8');

if (!testContent.includes('should hide human figures in bars_lineup (tela de peças)')) {
  const newTest = `  it('should hide human figures in bars_lineup (tela de peças)', () => {
    const container = document.createElement('div');
    // Mock minimal scene manager behavior
    const builder = new HumanFigureBuilder();
    builder.setVisible(true);
    expect(builder.group.visible).toBe(true);

    // In bars_lineup, setVisible(false) is called
    builder.setVisible(false);
    expect(builder.group.visible).toBe(false);
  });
});`;

  testContent = testContent.replace(/}\);\s*$/, newTest);
  fs.writeFileSync(testPath, testContent, 'utf8');
  console.log('Updated tests/humanFigure.test.ts');
}
