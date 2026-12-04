import * as THREE from 'three';
import { InternalBoxItem } from '../../types';
import { buildRearFoldShelfAccessory } from './accessories/RearFoldShelfBuilder';
import { buildBoxLedCornerAccessory } from './accessories/BoxLedCornerBuilder';
import {
  buildFridgeApplianceAccessory,
  buildPortaPottiApplianceAccessory
} from './accessories/FridgePortaPottiBuilder';
import { buildStoveApplianceAccessory } from './accessories/StoveApplianceBuilder';
import { buildSinkApplianceAccessory } from './accessories/SinkApplianceBuilder';
import { buildWaterJugApplianceAccessory } from './accessories/WaterJugApplianceBuilder';
import { BoxCornerBracketBuilder } from './accessories/BoxCornerBracketBuilder';
import { BoxToggleClampBuilder } from './accessories/BoxToggleClampBuilder';

export class BoxAccessoriesBuilder {
  buildBoxToggleClamps(
    container: THREE.Group,
    w: number,
    l: number,
    h: number,
    box: InternalBoxItem,
    isSelected: boolean
  ) {
    BoxToggleClampBuilder.buildModuleFloorToggleClamps(container, w, l, h, box, isSelected);
  }

  buildBoxCornerBrackets(
    container: THREE.Group,
    w: number,
    l: number,
    h: number,
    box: InternalBoxItem,
    isSelected: boolean
  ) {
    BoxCornerBracketBuilder.buildModuleCornerBrackets(container, w, l, h, box, isSelected);
  }
  buildRearFoldShelf(
    container: THREE.Group,
    w: number,
    l: number,
    h: number,
    box: InternalBoxItem,
    isSelected: boolean,
    isOpen: boolean
  ) {
    buildRearFoldShelfAccessory(container, w, l, h, box, isSelected, isOpen);
  }

  buildBoxLedCorner(
    container: THREE.Group,
    w: number,
    l: number,
    h: number,
    box: InternalBoxItem,
    isSelected: boolean
  ) {
    buildBoxLedCornerAccessory(container, w, l, h, box, isSelected);
  }

  buildFridgeAppliance(
    container: THREE.Group,
    w: number,
    l: number,
    h: number,
    box: InternalBoxItem,
    isSelected: boolean
  ) {
    buildFridgeApplianceAccessory(container, w, l, h, box, isSelected);
  }

  buildPortaPottiAppliance(
    container: THREE.Group,
    w: number,
    l: number,
    h: number,
    box: InternalBoxItem,
    isSelected: boolean
  ) {
    buildPortaPottiApplianceAccessory(container, w, l, h, box, isSelected);
  }

  buildStoveAppliance(
    container: THREE.Group,
    w: number,
    l: number,
    h: number,
    box: InternalBoxItem,
    isSelected: boolean,
    isOpen: boolean = false,
    isBedOpen: boolean = false
  ) {
    buildStoveApplianceAccessory(container, w, l, h, box, isSelected, isOpen, isBedOpen);
  }

  buildSinkAppliance(
    container: THREE.Group,
    w: number,
    l: number,
    h: number,
    box: InternalBoxItem,
    isSelected: boolean,
    isOpen: boolean = false,
    isBedOpen: boolean = false
  ) {
    buildSinkApplianceAccessory(container, w, l, h, box, isSelected, isOpen, isBedOpen);
  }

  buildWaterJugAppliance(
    container: THREE.Group,
    w: number,
    l: number,
    h: number,
    box: InternalBoxItem,
    isSelected: boolean,
    isBedOpen: boolean = false
  ) {
    buildWaterJugApplianceAccessory(container, w, l, h, box, isSelected, isBedOpen);
  }
}
