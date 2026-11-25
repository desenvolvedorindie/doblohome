import { DEFAULT_CARGO_BOX_CONFIG } from '../../src/three/solar/SolarDefaults';

console.log('Testing height calculation...');

function calcHeight(cargoBox: any, stackLevels: number, level2: any, activePanelPreset: any) {
  const baseProfileMm = 40;
  let cargoBoxH_Mm = 0;
  let verticalLiftMm = 0;
  let clearanceHingesMm = 0;
  const isTelescopic = (cargoBox.isTelescopic !== false);

  if (cargoBox.enabled) {
    cargoBoxH_Mm = cargoBox.height || 330;
    clearanceHingesMm = 8;
    const maxLiftMm = isTelescopic ? Math.max(60, cargoBoxH_Mm - 100) : 0;
    verticalLiftMm = isTelescopic ? Math.min(maxLiftMm, Math.max(0, cargoBox.verticalLiftMm || 0)) : 0;
  }

  const isL2Fixed = (level2?.direction === 'fixed' || level2?.slideDirection === 'fixed' || !level2?.direction);
  const solarTraysH_Mm = stackLevels === 2 ? (isL2Fixed ? 45 : 75) : 30;
  const panelThicknessMm = Math.round((activePanelPreset?.thickness ?? 0.003) * 1000);

  const totalRackHeightMm = baseProfileMm + cargoBoxH_Mm + clearanceHingesMm + verticalLiftMm + solarTraysH_Mm + panelThicknessMm;
  const totalRackHeightCm = +(totalRackHeightMm / 10).toFixed(1);
  const totalRackHeightM = +(totalRackHeightMm / 1000).toFixed(2);

  return {
    cargoBoxEnabled: cargoBox.enabled,
    baseProfileMm,
    cargoBoxH_Mm,
    clearanceHingesMm,
    solarTraysH_Mm,
    panelThicknessMm,
    totalRackHeightMm,
    totalRackHeightCm,
    totalRackHeightM
  };
}

// Case 1: Cargo Box enabled (default: 330mm)
console.log('Case 1 (Baú ativado 330mm):', calcHeight({ ...DEFAULT_CARGO_BOX_CONFIG, enabled: true }, 2, { direction: 'fixed' }, { thickness: 0.003 }));

// Case 2: Cargo Box disabled (sem baú)
console.log('Case 2 (Sem baú):', calcHeight({ ...DEFAULT_CARGO_BOX_CONFIG, enabled: false }, 2, { direction: 'fixed' }, { thickness: 0.003 }));

// Case 3: If previously solarTraysH_Mm was 75mm:
console.log('Previous (Baú ativado c/ 75mm):', calcHeight({ ...DEFAULT_CARGO_BOX_CONFIG, enabled: true }, 2, { direction: 'longitudinal' }, { thickness: 0.003 }));
console.log('Previous (Sem baú c/ 75mm):', calcHeight({ ...DEFAULT_CARGO_BOX_CONFIG, enabled: false }, 2, { direction: 'longitudinal' }, { thickness: 0.003 }));
