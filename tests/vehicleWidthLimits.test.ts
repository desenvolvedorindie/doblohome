import { describe, it, expect } from 'vitest';
import { SolarTrayBuilder } from '../src/three/SolarTrayBuilder';
import { DEFAULT_SOLAR_PANEL_PRESETS } from '../src/data/solarPanelPresets';

describe('Vehicle Width Limits and Rack Structure Accommodation', () => {
  const resun210 = DEFAULT_SOLAR_PANEL_PRESETS.find(p => p.id === 'resun-210w-rs7e210m')!;
  const inohouse100 = DEFAULT_SOLAR_PANEL_PRESETS.find(p => p.id === 'inohouse-100w')!;

  it('Resun 210W in transverse orientation calculates ~1.55m width', () => {
    // 2 placas no modo bipartido ou unitário na transversal:
    // Comprimento da placa (1.487m) fica no eixo transversal + 60mm de moldura = 1.547m
    const dimsTransverse = SolarTrayBuilder.calculateTrayDimensions(2, 'transverse', resun210);
    expect(dimsTransverse.trayWidth).toBeCloseTo(1.547, 2);
    expect(dimsTransverse.panelW).toBe(1.487);
    expect(dimsTransverse.panelL).toBe(0.663);

    // 2 placas no modo longitudinal no Nível 2:
    // 2 colunas de 0.663m (sem barra intermediária para painel com estrutura própria) + 0.060m moldura perimetral = 1.386m
    const dimsLongitudinal = SolarTrayBuilder.calculateTrayDimensions(2, 'longitudinal', resun210);
    expect(dimsLongitudinal.trayWidth).toBeCloseTo(1.386, 2);
    expect(dimsLongitudinal.trayLength).toBeCloseTo(1.547, 2);
  });

  it('calculates vehicle width percentage and clearance within Doblo CONTRAN limit (1.72m)', () => {
    const limitVehicleWidthMm = 1720;
    const dimsL1 = SolarTrayBuilder.calculateTrayDimensions(2, 'transverse', resun210);
    const trayWidthMm = Math.round(dimsL1.trayWidth * 1000); // 1547 mm

    // Folga para gavetas e trilhos
    const neededRackWidthMm = trayWidthMm > 1300 ? trayWidthMm + 60 : 1400; // 1607 mm
    const effectiveWidthMm = Math.max(trayWidthMm, neededRackWidthMm);

    const pctOfLimit = Math.round((effectiveWidthMm / limitVehicleWidthMm) * 100);
    const marginSideMm = Math.round((limitVehicleWidthMm - effectiveWidthMm) / 2);

    expect(pctOfLimit).toBeLessThanOrEqual(100);
    expect(pctOfLimit).toBeGreaterThanOrEqual(90); // ~93% com o rack de 1.61m
    expect(marginSideMm).toBeGreaterThan(0); // Folga positiva em cada lado da lataria
  });

  it('standard 100W panels stay around ~81% of Doblo width', () => {
    const limitVehicleWidthMm = 1720;
    const dims = SolarTrayBuilder.calculateTrayDimensions(2, 'longitudinal', inohouse100);
    const trayWidthMm = Math.round(dims.trayWidth * 1000); // ~1270 mm
    const rackWidthMm = 1400; // Padrão
    const effectiveWidthMm = Math.max(trayWidthMm, rackWidthMm);

    const pctOfLimit = Math.round((effectiveWidthMm / limitVehicleWidthMm) * 100);
    expect(pctOfLimit).toBe(81); // 1400 / 1720 = 81%
  });
});
