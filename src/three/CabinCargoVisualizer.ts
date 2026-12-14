import * as THREE from 'three';
import { CabinCargoItem } from '../types';
import { resolveCabinCargoCoordsM } from '../utils/installedItemsWeightCalculator';
import { PopMotorcycleBuilder, POP_110I_SPECS } from './PopMotorcycleBuilder';
import { QuadricicloBuilder, QUADRICICLO_SPECS } from './QuadricicloBuilder';
import { MotoTrailerBuilder, MOTO_TRAILER_SPECS } from './MotoTrailerBuilder';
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

/** Reconhece itens de quadriciclo (ATV) cadastrados nas cargas. */
export function isQuadricicloItem(item: Pick<CabinCargoItem, 'name' | 'category'>): boolean {
  const name = (item.name || '').trim();
  if (!name) return false;
  return /\bquadriciclo\b|\batv\b|\bquad\b/i.test(name);
}

/** Retorna true quando o item de carga interna possui modelo 3D associado. */
export function hasCabinCargo3DVisual(item: Pick<CabinCargoItem, 'name' | 'category'>): boolean {
  return isPopMotorcycleItem(item) || isQuadricicloItem(item);
}

/**
 * Desenha em 3D, em escala real, as cargas internas reconhecidas (Honda Pop 100/110i / Biz),
 * posicionadas conforme as coordenadas cadastradas no modal de cargas da cabine.
 */
export class CabinCargoVisualizer {
  group: THREE.Group;
  visibleByMode = true;
  motoOnTrailer = true;
  private items: CabinCargoItem[] = [];
  private gridOffset = { x: 0, y: 0, z: 0 };
  private gridLengthM = 1.7;
  private isAssembledView = false;

  private glbRequested = false;
  private quadGlbRequested = false;

  constructor() {
    this.group = new THREE.Group();
    this.group.name = 'CabinCargoVisual';
  }

  private clear() {
    while (this.group.children.length > 0) {
      const child = this.group.children[0];
      this.group.remove(child);
      child.traverse((obj: any) => {
        if (obj.userData?.isSharedGlbAsset) return;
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

  setItems(items: CabinCargoItem[] | undefined) {
    this.items = items || [];
    this.build();
  }

  hasActiveTrailer(): boolean {
    return (
      this.motoOnTrailer &&
      this.items.some((it) => it.enabled !== false && (isPopMotorcycleItem(it) || isQuadricicloItem(it)))
    );
  }

  private build() {
    this.clear();
    this.group.position.set(this.gridOffset.x, this.gridOffset.y, this.gridOffset.z);

    // 1. Motos (Pop 100 / 110i / Biz) e/ou Quadriciclo (ATV) + Reboque Misto na traseira da Doblò
    const motos = this.items.filter((it) => it.enabled !== false && isPopMotorcycleItem(it));
    const quads = this.items.filter((it) => it.enabled !== false && isQuadricicloItem(it));
    const useTrailer = this.isAssembledView && this.motoOnTrailer && (motos.length > 0 || quads.length > 0);
    const trailerHitchZ = -2.06 - this.gridOffset.z;
    const trailerBaseX = -this.gridOffset.x;
    const trailerBaseY = -this.gridOffset.y;

    if (useTrailer) {
      const trailer = MotoTrailerBuilder.build();
      trailer.position.set(trailerBaseX, trailerBaseY, trailerHitchZ);
      this.group.add(trailer);
    }

    if (motos.length > 0 && !PopMotorcycleBuilder.getCachedGlbClone() && !this.glbRequested && typeof window !== 'undefined' && typeof fetch === 'function') {
      this.glbRequested = true;
      PopMotorcycleBuilder.loadGlbModel().then((loaded) => {
        if (loaded) {
          this.build();
        }
      });
    }

    if (quads.length > 0 && !QuadricicloBuilder.getCachedGlbClone() && !this.quadGlbRequested && typeof window !== 'undefined' && typeof fetch === 'function') {
      this.quadGlbRequested = true;
      QuadricicloBuilder.loadGlbModel().then((loaded) => {
        if (loaded) {
          this.build();
        }
      });
    }

    motos.forEach((item, idx) => {
      const coords = resolveCabinCargoCoordsM(item);
      const qty = Math.max(1, Math.min(2, Math.round(item.quantity || 1)));

      for (let q = 0; q < qty; q++) {
        const moto = PopMotorcycleBuilder.getCachedGlbClone() || PopMotorcycleBuilder.build();
        if (useTrailer) {
          // Moto posicionada diretamente sobre a calha central do reboque simples
          const tx = trailerBaseX + (qty === 2 ? (q === 0 ? 0.22 : -0.22) : 0);
          moto.position.set(tx, trailerBaseY + MOTO_TRAILER_SPECS.deckY, trailerHitchZ + MOTO_TRAILER_SPECS.motoCenterZ);
          moto.name = `PopMotorcycle_${item.id}_${q}`;
          moto.userData = {
            ...moto.userData,
            name: `${item.name || POP_110I_SPECS.name} (No Reboque 3D)`,
            capacity: `${item.weightKg} kg · Reboque traseiro simples`,
            cabinCargoItemId: item.id,
            motoIndex: idx,
            onTrailer: true,
          };
        } else {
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
        }
        this.group.add(moto);
      }
    });

    // 2. Quadriciclo (ATV) sobre as 2 pranchas laterais do reboque misto
    quads.forEach((item, idx) => {
      const quad = QuadricicloBuilder.getCachedGlbClone() || QuadricicloBuilder.build();
      quad.position.set(
        trailerBaseX,
        trailerBaseY + MOTO_TRAILER_SPECS.deckY,
        trailerHitchZ + MOTO_TRAILER_SPECS.quadCenterZ
      );
      quad.name = `QuadricicloATV_${item.id}`;
      quad.userData = {
        ...quad.userData,
        name: `${item.name || QUADRICICLO_SPECS.name} (No Reboque 3D)`,
        capacity: `${item.weightKg} kg · Reboque misto (pranchas laterais)`,
        cabinCargoItemId: item.id,
        quadIndex: idx,
        onTrailer: true,
      };
      this.group.add(quad);
    });

    this.group.visible = this.visibleByMode && this.group.children.length > 0;
  }

  setModeVisible(visible: boolean) {
    this.visibleByMode = visible;
    this.group.visible = visible && this.group.children.length > 0;
  }
}
