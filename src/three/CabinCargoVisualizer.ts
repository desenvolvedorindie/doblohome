import * as THREE from 'three';
import { CabinCargoItem } from '../types';
import { resolveCabinCargoCoordsM } from '../utils/installedItemsWeightCalculator';
import { PopMotorcycleBuilder, POP_110I_SPECS } from './PopMotorcycleBuilder';
import { MotoRampBuilder, MOTO_RAMP_SPECS, MotoRampDisplayMode } from './MotoRampBuilder';
import { FLOOR_Y } from './boxes/BoxGeometryHelpers';

/** Reconhece itens de moto cadastrados nas cargas da cabine (Pop 100/110i, Biz 110i/125, etc.). */
export function isPopMotorcycleItem(item: Pick<CabinCargoItem, 'name' | 'category'>): boolean {
  const name = (item.name || '').trim();
  if (!name) return false;
  if (/\bpop(?:\s*(?:100|110)i?)?\b/i.test(name) || /pop\s*1[01]0/i.test(name)) {
    return true;
  }
  if (/\bbiz(?:\s*(?:100|110|125)i?)?\b/i.test(name) || /biz\s*(?:100|110|125)/i.test(name)) {
    return true;
  }
  if (item.category === 'Moto / Bike' && /\bmoto\b/i.test(name) && !/bicicleta|bike|rampa|kit|cinta/i.test(name)) {
    return true;
  }
  return false;
}

/** Reconhece itens de rampa de embarque de moto cadastrados nas cargas da cabine. */
export function isMotoRampItem(item: Pick<CabinCargoItem, 'name'>): boolean {
  return /\brampa\b/i.test((item.name || '').trim());
}

/** Retorna true quando o item de carga interna possui modelo 3D associado. */
export function hasCabinCargo3DVisual(item: Pick<CabinCargoItem, 'name' | 'category'>): boolean {
  return isPopMotorcycleItem(item) || isMotoRampItem(item);
}

/**
 * Desenha em 3D, em escala real, as cargas internas reconhecidas (Honda Pop 100/110i / Biz e Rampa),
 * posicionadas conforme as coordenadas cadastradas no modal de cargas da cabine.
 */
export class CabinCargoVisualizer {
  group: THREE.Group;
  visibleByMode = true;
  rampMode: MotoRampDisplayMode = 'deployed';
  private items: CabinCargoItem[] = [];
  private gridOffset = { x: 0, y: 0, z: 0 };
  private gridLengthM = 1.7;
  private isAssembledView = false;

  constructor() {
    this.group = new THREE.Group();
    this.group.name = 'CabinCargoVisual';
  }

  private clear() {
    while (this.group.children.length > 0) {
      const child = this.group.children[0];
      this.group.remove(child);
      child.traverse((obj: any) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m: any) => m.dispose());
          else obj.material.dispose();
        }
      });
    }
  }

  setGridOffset(x: number = 0, y: number = 0, z: number = 0, gridLengthM?: number) {
    this.gridOffset = { x, y, z };
    if (typeof gridLengthM === 'number' && gridLengthM > 0.2) {
      this.gridLengthM = gridLengthM;
      this.build();
      return;
    }
    this.group.position.set(x, y, z);
  }

  setAssembledView(assembled: boolean) {
    if (this.isAssembledView === assembled) return;
    this.isAssembledView = assembled;
    this.build();
  }

  setRampMode(mode: MotoRampDisplayMode) {
    if (this.rampMode === mode) return;
    this.rampMode = mode;
    this.build();
  }

  setItems(items: CabinCargoItem[] | undefined) {
    this.items = items || [];
    this.build();
  }

  private build() {
    this.clear();
    this.group.position.set(this.gridOffset.x, this.gridOffset.y, this.gridOffset.z);

    // 1. Motos (Pop 100 / 110i / Biz)
    const motos = this.items.filter((it) => it.enabled !== false && isPopMotorcycleItem(it));
    motos.forEach((item, idx) => {
      const coords = resolveCabinCargoCoordsM(item);
      const qty = Math.max(1, Math.min(2, Math.round(item.quantity || 1)));

      for (let q = 0; q < qty; q++) {
        const moto = PopMotorcycleBuilder.build();
        // Convenção de pesos: +X = passageiro; na cena 3D: +X = motorista (inverte o eixo lateral)
        const x = -coords.x + (qty === 2 ? (q === 0 ? 0.2 : -0.2) : 0);
        // coords.y é a altura do CG; apoia a moto no assoalho (ou sobre ele se elevada)
        const groundY = Math.max(FLOOR_Y, coords.y - POP_110I_SPECS.cgHeightM);
        moto.position.set(x, groundY, coords.z);
        moto.name = `PopMotorcycle_${item.id}_${q}`;
        moto.userData = {
          ...moto.userData,
          name: `${item.name || POP_110I_SPECS.name} (3D)`,
          capacity: `${item.weightKg} kg · Z:${Math.round(coords.z * 1000)} X:${Math.round(coords.x * 1000)} mm`,
          cabinCargoItemId: item.id,
          motoIndex: idx,
        };
        this.group.add(moto);
      }
    });

    // 2. Rampas dobráveis de alumínio para embarque
    const ramps = this.items.filter((it) => it.enabled !== false && isMotoRampItem(it));
    ramps.forEach((item, idx) => {
      const coords = resolveCabinCargoCoordsM(item);
      const qty = Math.max(1, Math.min(2, Math.round(item.quantity || 1)));
      const anchorZ = this.isAssembledView ? -2.03 : -this.gridLengthM;

      for (let q = 0; q < qty; q++) {
        const ramp = MotoRampBuilder.build({
          mode: this.rampMode,
          topHeightM: FLOOR_Y + this.gridOffset.y,
        });
        const x = -coords.x + (qty === 2 ? (q === 0 ? 0.18 : -0.18) : 0);

        if (this.rampMode === 'folded') {
          ramp.position.set(x, FLOOR_Y, coords.z);
        } else {
          ramp.position.set(x, FLOOR_Y - MOTO_RAMP_SPECS.railHeightM / 2, anchorZ);
        }

        ramp.name = `MotoRamp_${item.id}_${q}`;
        ramp.userData = {
          ...ramp.userData,
          name: `${item.name || MOTO_RAMP_SPECS.name} (${this.rampMode === 'deployed' ? 'Armada 3D' : 'Dobrada 3D'})`,
          capacity: `${item.weightKg} kg · ${this.rampMode === 'deployed' ? 'Encaixada p/ embarque' : 'Dobrada 930mm'}`,
          cabinCargoItemId: item.id,
          rampIndex: idx,
        };
        this.group.add(ramp);
      }
    });

    this.group.visible = this.visibleByMode && this.group.children.length > 0;
  }

  setModeVisible(visible: boolean) {
    this.visibleByMode = visible;
    this.group.visible = visible && this.group.children.length > 0;
  }
}
