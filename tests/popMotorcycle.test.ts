// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { PopMotorcycleBuilder, POP_110I_SPECS } from '../src/three/PopMotorcycleBuilder';
import { MotoRampBuilder, MOTO_RAMP_SPECS } from '../src/three/MotoRampBuilder';
import { CabinCargoVisualizer, isPopMotorcycleItem, isMotoRampItem } from '../src/three/CabinCargoVisualizer';
import { CabinCargoItem } from '../src/types';

describe('Honda Pop 110i 3D', () => {
  it('desenha a moto com dimensões da ficha técnica e peças principais', () => {
    const moto = PopMotorcycleBuilder.build();
    const box = new THREE.Box3().setFromObject(moto);
    const size = box.getSize(new THREE.Vector3());

    // Comprimento ~1.86 m (eixo Z), largura ~0.675 m (eixo X), altura ~0.99 m (eixo Y)
    expect(size.z).toBeGreaterThan(1.7);
    expect(size.z).toBeLessThan(2.0);
    expect(size.x).toBeGreaterThan(0.55);
    expect(size.x).toBeLessThan(0.75);
    expect(size.y).toBeGreaterThan(0.92);
    expect(size.y).toBeLessThan(1.1);
    // Apoiada no solo
    expect(box.min.y).toBeGreaterThanOrEqual(-0.01);
    expect(box.min.y).toBeLessThan(0.02);

    ['PopFrontWheel', 'PopRearWheel', 'PopSeat', 'PopMuffler', 'PopHandlebar', 'PopHeadlight', 'PopEngine'].forEach((n) => {
      expect(moto.getObjectByName(n)).toBeTruthy();
    });

    // Entre-eixos de 1.227 m
    const fw = moto.getObjectByName('PopFrontWheel')!.position.z;
    const rw = moto.getObjectByName('PopRearWheel')!.position.z;
    expect(fw - rw).toBeCloseTo(POP_110I_SPECS.wheelbaseM, 3);

    // Escapamento no lado direito da moto (-X) e frente da moto em +Z
    expect(moto.getObjectByName('PopMuffler')!.position.x).toBeLessThan(0);
    expect(moto.getObjectByName('PopHeadlight')!.position.z).toBeGreaterThan(0.3);
  });

  it('posiciona a Pop no corredor da Doblò conforme as coordenadas do item cadastrado', () => {
    const viz = new CabinCargoVisualizer();
    const items: CabinCargoItem[] = [
      { id: 'pop1', name: 'Moto Honda Pop 100 / 110i', weightKg: 87, quantity: 1, zone: 'center_aisle', posXMm: 0, posZMm: -600, posYMm: 930 },
      { id: 'biz1', name: 'Moto Honda Biz 110i / 125', weightKg: 98, quantity: 1, category: 'Moto / Bike', posXMm: 0, posZMm: 0, posYMm: 980 },
      { id: 'bike', name: 'Bicicleta Aro 29 / Dobrável', weightKg: 12, quantity: 1, category: 'Moto / Bike' },
      { id: 'ramp', name: 'Rampa Dobrável de Alumínio p/ Moto', weightKg: 6.5, quantity: 1, category: 'Ferramentas' },
      { id: 'pop_off', name: 'Moto Honda Pop 110i', weightKg: 87, quantity: 1, enabled: false },
    ];
    expect(isPopMotorcycleItem(items[0])).toBe(true);
    expect(isPopMotorcycleItem(items[1])).toBe(true);
    expect(isPopMotorcycleItem({ name: 'Honda Pop' })).toBe(true);
    expect(isPopMotorcycleItem(items[2])).toBe(false);
    expect(isPopMotorcycleItem(items[3])).toBe(false);

    viz.setItems(items);
    expect(viz.group.children.length).toBe(3); // Pop + Biz + Rampa ativas
    expect(viz.group.children.filter((c) => c.userData?.isCabinCargoMoto).length).toBe(2);
    const moto = viz.group.children[0];
    expect(moto.position.z).toBeCloseTo(-0.6, 3);
    expect(moto.position.x).toBeCloseTo(0, 3);
    expect(moto.position.y).toBeCloseTo(0.48, 3); // sobre o piso da Doblò
    expect(viz.group.visible).toBe(true);

    viz.setGridOffset(0.1, 0.05, -0.2);
    expect(viz.group.position.x).toBeCloseTo(0.1, 3);
    expect(viz.group.position.y).toBeCloseTo(0.05, 3);
    expect(viz.group.position.z).toBeCloseTo(-0.2, 3);

    viz.setModeVisible(false);
    expect(viz.group.visible).toBe(false);

    // Lado direito (passageiro) na convenção de pesos (+X) vira -X na cena 3D
    viz.setModeVisible(true);
    viz.setItems([{ ...items[0], zone: 'right_side', posXMm: 300 }]);
    expect(viz.group.children[0].position.x).toBeCloseTo(-0.3, 3);
  });

  it('desenha e posiciona a Rampa Dobrável de Alumínio nos modos armada (embarque) e dobrada (guardada)', () => {
    const deployedRamp = MotoRampBuilder.build({ mode: 'deployed', topHeightM: 0.48 });
    const deployedBox = new THREE.Box3().setFromObject(deployedRamp);
    const deployedSize = deployedBox.getSize(new THREE.Vector3());
    // Largura ~280 mm e comprimento horizontal ~1.78 m descendo ~0.48 m até o solo
    expect(deployedSize.x).toBeGreaterThan(0.25);
    expect(deployedSize.x).toBeLessThan(0.32);
    expect(deployedSize.z).toBeGreaterThan(1.7);
    expect(deployedSize.z).toBeLessThan(2.0);
    expect(deployedBox.min.y).toBeCloseTo(-0.48, 1);

    const foldedRamp = MotoRampBuilder.build({ mode: 'folded' });
    const foldedSize = new THREE.Box3().setFromObject(foldedRamp).getSize(new THREE.Vector3());
    expect(foldedSize.z).toBeGreaterThan(MOTO_RAMP_SPECS.foldedLengthM - 0.05);
    expect(foldedSize.z).toBeLessThan(MOTO_RAMP_SPECS.foldedLengthM + 0.12);

    const viz = new CabinCargoVisualizer();
    const rampItem: CabinCargoItem = {
      id: 'ramp_1',
      name: 'Rampa Dobrável de Alumínio p/ Moto',
      weightKg: 6.5,
      quantity: 1,
      category: 'Ferramentas',
      zone: 'center_aisle',
      posXMm: 0,
      posZMm: -800,
      posYMm: 560,
    };
    expect(isMotoRampItem(rampItem)).toBe(true);
    viz.setItems([rampItem]);
    expect(viz.group.children.length).toBe(1);
    const rampObj = viz.group.getObjectByName('MotoRamp_ramp_1_0')!;
    expect(rampObj).toBeTruthy();
    // Modo 1 (Módulos): ancorada na borda traseira do piso (-1.70 m)
    expect(rampObj.position.z).toBeCloseTo(-1.7, 3);

    // Modo 2 (Doblò montada): ancorada na soleira traseira (-2.03 m)
    viz.setAssembledView(true);
    expect(viz.group.getObjectByName('MotoRamp_ramp_1_0')!.position.z).toBeCloseTo(-2.03, 3);

    // Modo dobrada: posicionada sobre o piso na coordenada Z guardada (-0.80 m)
    viz.setRampMode('folded');
    const foldedObj = viz.group.getObjectByName('MotoRamp_ramp_1_0')!;
    expect(foldedObj.position.z).toBeCloseTo(-0.8, 3);
    expect(foldedObj.position.y).toBeCloseTo(0.48, 3);
  });
});
