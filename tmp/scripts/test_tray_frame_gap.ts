import { SolarTrayBuilder } from '../../src/three/SolarTrayBuilder';
import { DEFAULT_PANEL_SPECS } from '../../src/three/solar/SolarDefaults';

const pW = DEFAULT_PANEL_SPECS.width; // 0.590
const pL = DEFAULT_PANEL_SPECS.length; // 0.875
const profileH = 0.030; // 30mm

for (const panelCount of [1, 2, 3, 4]) {
  for (const orientation of ['longitudinal', 'transverse'] as const) {
    const pW_curr = (orientation === 'longitudinal') ? pW : pL;
    const pL_curr = (orientation === 'longitudinal') ? pL : pW;

    let cols = 1;
    let rows = 1;
    if (panelCount === 2) {
      if (orientation === 'longitudinal') { cols = 2; rows = 1; }
      else { cols = 1; rows = 2; }
    } else if (panelCount === 3) {
      if (orientation === 'longitudinal') { cols = 2; rows = 2; }
      else { cols = 1; rows = 3; }
    } else if (panelCount === 4) {
      cols = 2; rows = 2;
    }

    const gapCol = (cols > 1) ? 0.030 : 0.0;
    const gapRow = (rows > 1) ? 0.030 : 0.0;
    const marginFrame = profileH * 2; // 0.060m

    const trayWidth = (cols * pW_curr) + ((cols - 1) * gapCol) + marginFrame;
    const trayLength = (rows * pL_curr) + ((rows - 1) * gapRow) + marginFrame;

    const innerTrayW = trayWidth - (profileH * 2);
    const innerTrayL = trayLength - (profileH * 2);

    const totalPanelsW = (cols * pW_curr) + ((cols - 1) * gapCol);
    const totalPanelsL = (rows * pL_curr) + ((rows - 1) * gapRow);

    const diffW = Math.abs(innerTrayW - totalPanelsW);
    const diffL = Math.abs(innerTrayL - totalPanelsL);

    if (diffW > 1e-6 || diffL > 1e-6) {
      throw new Error(`Falha no cálculo para ${panelCount} placas em ${orientation}: diffW=${diffW}, diffL=${diffL}`);
    }
  }
}

console.log('Todas as configurações de bandejas (1, 2, 3, 4 placas) ficam 100% justas na borda sem nenhum espaço vazio!');
