// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { applyPanelEdgeTrim } from '../src/three/boxes/BoxGeometryHelpers';
import { InternalBoxesBuilder } from '../src/three/InternalBoxesBuilder';
import { DEFAULT_INTERNAL_GRID } from '../src/data/internalBoxesPresets';
import { InternalBoxItem } from '../src/types';

describe('Recorte de Bordas de Tampos e Paredes (panelTrims)', () => {
  it('tira pedaço de cima, baixo e laterais de parede lateral mantendo as bordas opostas ancoradas', () => {
    // Lateral esquerda original: t=15mm, h=400mm, l=850mm, centro (0.2, 0, 0)
    const trimTop = applyPanelEdgeTrim('left', 0.015, 0.4, 0.85, 0.2, 0, 0, {
      left: { topMm: 60 },
    });
    expect(trimTop.h).toBeCloseTo(0.34, 4);
    expect(trimTop.posY).toBeCloseTo(-0.03, 4); // base permanece em -0.20 (-0.03 - 0.17 = -0.20)
    expect(trimTop.posY - trimTop.h / 2).toBeCloseTo(-0.2, 4);

    const trimBottom = applyPanelEdgeTrim('left', 0.015, 0.4, 0.85, 0.2, 0, 0, {
      left: { bottomMm: 50 },
    });
    expect(trimBottom.h).toBeCloseTo(0.35, 4);
    expect(trimBottom.posY + trimBottom.h / 2).toBeCloseTo(0.2, 4); // topo permanece em +0.20

    const trimSides = applyPanelEdgeTrim('left', 0.015, 0.4, 0.85, 0.2, 0, 0, {
      left: { leftMm: 100, rightMm: 50 },
    });
    expect(trimSides.l).toBeCloseTo(0.7, 4);
    // Frente original +0.425 recua 100mm -> +0.325; Traseira original -0.425 avança 50mm -> -0.375
    expect(trimSides.posZ + trimSides.l / 2).toBeCloseTo(0.325, 4);
    expect(trimSides.posZ - trimSides.l / 2).toBeCloseTo(-0.375, 4);
  });

  it('aplica recortes no tampo superior horizontal sem deslocar as bordas intactas', () => {
    const tr = applyPanelEdgeTrim('top', 0.5, 0.015, 0.8, 0, 0.2, 0, {
      top: { topMm: 80, leftMm: 40 },
    });
    expect(tr.l).toBeCloseTo(0.72, 4);
    expect(tr.w).toBeCloseTo(0.46, 4);
    // Borda traseira (-0.40) permanece intacta; borda direita (-0.25) permanece intacta
    expect(tr.posZ - tr.l / 2).toBeCloseTo(-0.4, 4);
    expect(tr.posX - tr.w / 2).toBeCloseTo(-0.25, 4);
  });

  it('atualiza geometria 3D e userData (Plano de Corte) em módulo Gaveteiro/Carcaça e Baú', () => {
    const builder = new InternalBoxesBuilder();
    const drawerBox: InternalBoxItem = {
      id: 'box_drawer_trim',
      name: 'Geladeira & Fogão',
      type: 'drawer',
      colStart: 0,
      colSpan: 1,
      rowStart: 0,
      rowSpan: 2,
      heightMm: 430,
      color: '#38bdf8',
      material: 'plywood',
      panels: { top: true, bottom: false, left: true, right: true, front: true, rear: false },
      panelTrims: {
        left: { topMm: 80, rightMm: 50 },
        top: { leftMm: 40 },
      },
    };

    builder.update(DEFAULT_INTERNAL_GRID, [drawerBox]);

    let leftPanel: THREE.Mesh | null = null;
    let topPanel: THREE.Mesh | null = null;
    builder.boxesGroup.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const ud = obj.userData || {};
        if (ud.partType === 'left' && String(ud.partLabel || '').includes('Lateral Esq. Carcaça')) {
          leftPanel = obj as THREE.Mesh;
        }
        if (ud.partType === 'top' && String(ud.partLabel || '').includes('Tampo Superior')) {
          topPanel = obj as THREE.Mesh;
        }
      }
    });

    expect(leftPanel).toBeTruthy();
    expect(topPanel).toBeTruthy();
    // Altura original da lateral da carcaça = 430 - 15 (tampo) = 415mm -> -80mm = 335mm
    expect(Math.round(leftPanel!.userData.dimH * 1000)).toBe(335);
    // Comprimento original = 850mm -> -50mm = 800mm
    expect(Math.round(leftPanel!.userData.dimL * 1000)).toBe(800);
    expect(String(leftPanel!.userData.partLabel)).toContain('800×335×15mm');
    // Largura original do tampo = 400mm -> -40mm = 360mm
    expect(Math.round(topPanel!.userData.dimW * 1000)).toBe(360);

    // A caixa interna da gaveta NÃO deve herdar os recortes da carcaça externa
    let innerDrawerLeft: THREE.Mesh | null = null;
    builder.boxesGroup.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh && obj.userData?.isDrawerInner && obj.userData?.partType === 'left') {
        innerDrawerLeft = obj as THREE.Mesh;
      }
    });
    expect(innerDrawerLeft).toBeTruthy();
    // 415 - 12 (folga) - 15 (fundo gaveta) = 388mm (se herdasse -80mm seria 308mm)
    expect(Math.round(innerDrawerLeft!.userData.dimH * 1000)).toBe(388);

    // findBoxPanelMesh encontra a chapa da carcaça externa (nunca a gaveta interna)
    const foundLeft = builder.findBoxPanelMesh('box_drawer_trim', 'left');
    expect(foundLeft).toBe(leftPanel);
  });

  it('aplica recorte no tampo fixo da cama articulada (slat_bed dobradiça)', () => {
    const builder = new InternalBoxesBuilder();
    const hingedBed: InternalBoxItem = {
      id: 'box_hinged_bed_trim',
      name: 'Cama Dobradiça',
      type: 'slat_bed',
      bedMode: 'hinged',
      colStart: 0,
      colSpan: 1,
      rowStart: 0,
      rowSpan: 2,
      heightMm: 400,
      color: '#d97706',
      material: 'plywood',
      panelTrims: {
        top: { rightMm: 60 },
      },
    };

    builder.update(DEFAULT_INTERNAL_GRID, [hingedBed]);

    const foundTop = builder.findBoxPanelMesh('box_hinged_bed_trim', 'top');
    expect(foundTop).toBeTruthy();
    expect(Math.round(foundTop!.userData.dimW * 1000)).toBe(340);
  });

  it('estende a bandeja corrediça baixa até o final quando o fundo tem abertura embaixo', () => {
    const builder = new InternalBoxesBuilder();

    // 1) Deslizamento para direita (-X): fundo é a parede esquerda (+X).
    // Com recorte de 150mm embaixo na parede esquerda, a bandeja baixa (60mm) passa livre e vai até +w/2!
    const trayWithBackOpening: InternalBoxItem = {
      id: 'box_tray_open_back',
      name: 'Geladeira & Fogão',
      type: 'slide_tray',
      slideDirection: 'right',
      colStart: 0,
      colSpan: 1,
      rowStart: 0,
      rowSpan: 2,
      heightMm: 430,
      color: '#38bdf8',
      material: 'plywood',
      panels: { top: true, bottom: false, left: true, right: false, front: true, rear: true },
      panelTrims: {
        left: { bottomMm: 150 },
      },
    };
    builder.update(DEFAULT_INTERNAL_GRID, [trayWithBackOpening]);
    const slideOpen = builder.boxesGroup.getObjectByName('DrawerSlide')!;
    expect(slideOpen).toBeTruthy();
    // Largura total do módulo = 400mm; bandeja vai até o final (400mm) e centralizada em X=0
    expect(Math.round(slideOpen.userData.dW * 1000)).toBe(400);
    expect(slideOpen.userData.cabCenterX).toBeCloseTo(0, 4);

    // 2) Quando o recorte embaixo é pequeno demais (20mm < 60mm da bandeja), a bandeja NÃO invade a parede
    const traySmallOpening: InternalBoxItem = {
      ...trayWithBackOpening,
      id: 'box_tray_small_cut',
      panelTrims: {
        left: { bottomMm: 20 },
      },
    };
    builder.update(DEFAULT_INTERNAL_GRID, [traySmallOpening]);
    const slideClosed = builder.boxesGroup.getObjectByName('DrawerSlide')!;
    // 400 - 15 (tLeft) - 15 (folga fundo) = 370mm
    expect(Math.round(slideClosed.userData.dW * 1000)).toBe(370);

    // 3) Deslizamento para trás (-Z): fundo é a parede frontal (+Z) com abertura embaixo de 120mm -> dL = 850mm
    const trayRearSlide: InternalBoxItem = {
      ...trayWithBackOpening,
      id: 'box_tray_rear_slide',
      slideDirection: 'rear',
      panels: { top: true, bottom: false, left: true, right: true, front: true, rear: false },
      panelTrims: {
        front: { bottomMm: 120 },
      },
    };
    builder.update(DEFAULT_INTERNAL_GRID, [trayRearSlide]);
    const slideRear = builder.boxesGroup.getObjectByName('DrawerSlide')!;
    expect(Math.round(slideRear.userData.dL * 1000)).toBe(850);
    expect(slideRear.userData.cabCenterZ).toBeCloseTo(0, 4);
  });
});
