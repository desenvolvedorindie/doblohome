import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { DrawerBuilder } from '../src/three/boxes/DrawerBuilder';
import { SlatBedBuilder } from '../src/three/boxes/SlatBedBuilder';
import { InternalBoxesBuilder } from '../src/three/InternalBoxesBuilder';
import { InternalBoxItem, InternalGridConfig } from '../src/types';

describe('Gavetas, Corrediças e Puxadores (Tirar/Colocar Puxador e Puxar/Recolher Corrediça)', () => {
  const dummyMat = new THREE.MeshBasicMaterial();

  const baseDrawerBox: InternalBoxItem = {
    id: 'box_drawer_1',
    name: 'Gavetão Traseiro',
    type: 'drawer',
    colStart: 0,
    colSpan: 1,
    rowStart: 0,
    rowSpan: 1,
    heightMm: 450,
    material: 'plywood',
    slideDirection: 'rear',
    drawerHandle: true
  };

  const baseSlideTrayBox: InternalBoxItem = {
    id: 'box_tray_1',
    name: 'Bandeja Geladeira',
    type: 'slide_tray',
    colStart: 0,
    colSpan: 1,
    rowStart: 0,
    rowSpan: 1,
    heightMm: 450,
    material: 'plywood',
    slideDirection: 'rear',
    drawerHandle: true
  };

  it('deve incluir puxador na gaveta convencional quando drawerHandle é true ou indefinido', () => {
    const builder = new DrawerBuilder();
    const container = new THREE.Group();

    builder.buildDrawerModule(container, 0.4, 0.6, 0.45, dummyMat, baseDrawerBox, false, false);

    const pullHandle = container.getObjectByName(`DrawerHandle_${baseDrawerBox.id}`);
    expect(pullHandle).toBeDefined();
    expect(pullHandle?.children.length).toBeGreaterThan(0);
  });

  it('deve remover (tirar) o puxador da gaveta convencional quando drawerHandle é false', () => {
    const builder = new DrawerBuilder();
    const container = new THREE.Group();
    const boxWithoutHandle: InternalBoxItem = { ...baseDrawerBox, drawerHandle: false };

    builder.buildDrawerModule(container, 0.4, 0.6, 0.45, dummyMat, boxWithoutHandle, false, false);

    const pullHandle = container.getObjectByName(`DrawerHandle_${baseDrawerBox.id}`);
    expect(pullHandle).toBeUndefined();
  });

  it('deve incluir puxador na bandeja corrediça rasa quando drawerHandle é true', () => {
    const builder = new DrawerBuilder();
    const container = new THREE.Group();

    builder.buildDrawerModule(container, 0.4, 0.6, 0.45, dummyMat, baseSlideTrayBox, false, false);

    const pullHandle = container.getObjectByName(`DrawerHandle_${baseSlideTrayBox.id}`);
    expect(pullHandle).toBeDefined();
    expect(pullHandle?.children.length).toBeGreaterThan(0);
  });

  it('deve remover (tirar) o puxador da bandeja corrediça rasa quando drawerHandle é false', () => {
    const builder = new DrawerBuilder();
    const container = new THREE.Group();
    const boxWithoutHandle: InternalBoxItem = { ...baseSlideTrayBox, drawerHandle: false };

    builder.buildDrawerModule(container, 0.4, 0.6, 0.45, dummyMat, boxWithoutHandle, false, false);

    const pullHandle = container.getObjectByName(`DrawerHandle_${baseSlideTrayBox.id}`);
    expect(pullHandle).toBeUndefined();
  });

  it('deve alternar puxador na cama retrátil com ripamento (slat_bed)', () => {
    const slatBuilder = new SlatBedBuilder();

    // Com puxador
    const containerWithHandle = new THREE.Group();
    const bedBoxWithHandle: InternalBoxItem = {
      id: 'bed_1',
      name: 'Sofá-Cama',
      type: 'slat_bed',
      colStart: 0,
      colSpan: 1,
      rowStart: 0,
      rowSpan: 1,
      heightMm: 400,
      material: 'plywood',
      drawerHandle: true
    };
    slatBuilder.buildSlatBedModule(
      containerWithHandle, 0.6, 1.2, 0.4, dummyMat, bedBoxWithHandle, false, false, 0.6, 1.2, false, [bedBoxWithHandle]
    );

    let foundHandleWith = false;
    containerWithHandle.traverse((obj) => {
      if (obj.userData?.partLabel?.includes('Puxador Metálico')) {
        foundHandleWith = true;
      }
    });
    expect(foundHandleWith).toBe(true);

    // Sem puxador
    const containerWithoutHandle = new THREE.Group();
    const bedBoxWithoutHandle: InternalBoxItem = {
      ...bedBoxWithHandle,
      drawerHandle: false
    };
    slatBuilder.buildSlatBedModule(
      containerWithoutHandle, 0.6, 1.2, 0.4, dummyMat, bedBoxWithoutHandle, false, false, 0.6, 1.2, false, [bedBoxWithoutHandle]
    );

    let foundHandleWithout = false;
    containerWithoutHandle.traverse((obj) => {
      if (obj.userData?.partLabel?.includes('Puxador Metálico')) {
        foundHandleWithout = true;
      }
    });
    expect(foundHandleWithout).toBe(false);
  });

  it('deve respeitar a propriedade bedHandle para incluir ou remover o puxador na cama (slat_bed ou módulo c/ hasBed)', () => {
    const slatBuilder = new SlatBedBuilder();

    // 1. Cama acoplada com bedHandle: false (sem puxador para puxar a cama)
    const containerNoHandle = new THREE.Group();
    const bedBoxNoHandle: InternalBoxItem = {
      id: 'bed_attached_1',
      name: 'Baú com Sofá-Cama',
      type: 'chest',
      hasBed: true,
      colStart: 0,
      colSpan: 1,
      rowStart: 0,
      rowSpan: 1,
      heightMm: 400,
      material: 'plywood',
      bedHandle: false
    };
    slatBuilder.buildSlatBedModule(
      containerNoHandle, 0.6, 1.2, 0.4, dummyMat, bedBoxNoHandle, false, false, 0.6, 1.2, false, [bedBoxNoHandle]
    );

    let hasHandle1 = false;
    containerNoHandle.traverse((obj) => {
      if (obj.userData?.partLabel?.includes('Puxador Metálico')) hasHandle1 = true;
    });
    expect(hasHandle1).toBe(false);

    // 2. Cama acoplada com bedHandle: true (com puxador)
    const containerWithHandle = new THREE.Group();
    const bedBoxWithHandle: InternalBoxItem = {
      ...bedBoxNoHandle,
      bedHandle: true
    };
    slatBuilder.buildSlatBedModule(
      containerWithHandle, 0.6, 1.2, 0.4, dummyMat, bedBoxWithHandle, false, false, 0.6, 1.2, false, [bedBoxWithHandle]
    );

    let hasHandle2 = false;
    containerWithHandle.traverse((obj) => {
      if (obj.userData?.partLabel?.includes('Puxador Metálico')) hasHandle2 = true;
    });
    expect(hasHandle2).toBe(true);
  });

  it('deve simular o puxar (abrir) e recolher (fechar) da corrediça via isOpenPreview global no InternalBoxesBuilder', () => {
    const builder = new InternalBoxesBuilder();
    const grid: InternalGridConfig = {
      colsX: 2,
      rowsZ: 2,
      widthMm: 1200,
      lengthMm: 1200,
      heightMm: 450
    };

    const drawerBox: InternalBoxItem = {
      ...baseDrawerBox,
      isOpen: false
    };

    // 1. Fechado globalmente
    builder.update(grid, [drawerBox], null, { openDrawers: false });
    const closedBox = builder.boxesGroup.getObjectByName(`BoxContainer_${drawerBox.id}`);
    const closedSlide = closedBox?.getObjectByName('DrawerSlide');
    expect(closedSlide?.position.z).toBeCloseTo(0, 2);

    // 2. Puxado / Aberto globalmente via openDrawers: true
    builder.update(grid, [drawerBox], null, { openDrawers: true });
    const openedBox = builder.boxesGroup.getObjectByName(`BoxContainer_${drawerBox.id}`);
    const openedSlide = openedBox?.getObjectByName('DrawerSlide');
    expect(openedSlide?.position.z).toBeLessThan(-0.1); // Deslizado para fora em -Z
  });
});
