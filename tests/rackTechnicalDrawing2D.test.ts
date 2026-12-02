import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { RackTechnical2DBuilder, RackTechnicalDims } from '../src/three/solar/RackTechnical2DBuilder';

describe('Rack Technical Drawing 2D (Desenho Técnico Mecânico 2D do Rack)', () => {
  const mockDims: RackTechnicalDims = {
    rackWidth: 1.61,
    rackLength: 1.80,
    rackCenterZ: 0.40,
    baseY: 2.06,
    upperTrayY: 2.22,
    trayWidthL1: 1.547,
    trayLengthL1: 0.723,
    trayWidthL2: 1.416,
    trayLengthL2: 1.547,
    stackLevels: 2,
    isL2Fixed: true
  };

  it('buildTopViewDrawing gera cotas ortogonais 2D de comprimento, largura e linhas de centro', () => {
    const group = RackTechnical2DBuilder.buildTopViewDrawing(mockDims);
    expect(group).toBeDefined();
    expect(group.name).toBe('__technical_top_view');

    // Verifica que existem elementos de cota e linhas de centro
    const dimGroups = group.children.filter(c => c.name === '__technical_dimension');
    expect(dimGroups.length).toBeGreaterThanOrEqual(3);

    // Linhas de centro traço-ponto
    const centerLines = group.children.filter(c => c instanceof THREE.Line && (c.material as THREE.LineDashedMaterial).isLineDashedMaterial);
    expect(centerLines.length).toBeGreaterThanOrEqual(2);
  });

  it('buildFrontViewDrawing gera cotas de largura, distância entre calhas (1360mm) e altura', () => {
    const group = RackTechnical2DBuilder.buildFrontViewDrawing(mockDims);
    expect(group).toBeDefined();
    expect(group.name).toBe('__technical_front_view');

    const dimGroups = group.children.filter(c => c.name === '__technical_dimension');
    expect(dimGroups.length).toBeGreaterThanOrEqual(3);

    // Linha de centro vertical
    const centerLines = group.children.filter(c => c instanceof THREE.Line);
    expect(centerLines.length).toBeGreaterThanOrEqual(1);
  });

  it('buildSideViewDrawing gera cotas longitudinais de comprimento e distância de sapatas (1000mm)', () => {
    const group = RackTechnical2DBuilder.buildSideViewDrawing(mockDims);
    expect(group).toBeDefined();
    expect(group.name).toBe('__technical_side_view');

    const dimGroups = group.children.filter(c => c.name === '__technical_dimension');
    expect(dimGroups.length).toBeGreaterThanOrEqual(3);
  });

  it('createTechnicalDimension gera linhas de extensão, linha de cota e pontas de seta de engenharia', () => {
    const start = new THREE.Vector3(-0.70, 0, 0);
    const end = new THREE.Vector3(0.70, 0, 0);
    const dim = RackTechnical2DBuilder.createTechnicalDimension(
      start,
      end,
      '1400 mm',
      new THREE.Vector3(0, 0, 0.20),
      'top'
    );

    expect(dim.children.length).toBeGreaterThanOrEqual(4);
    // Deve ter pelo menos o sprite de texto com a medida
    const sprite = dim.children.find(c => c instanceof THREE.Sprite);
    expect(sprite).toBeDefined();
  });
});
