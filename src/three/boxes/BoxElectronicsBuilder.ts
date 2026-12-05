import * as THREE from 'three';
import { InternalBoxItem } from '../../types';
import { FLOOR_Y, PLYWOOD_THICKNESS, getBoxThickness } from './BoxGeometryHelpers';
import { ELECTRONIC_COMPONENTS_CATALOG } from '../../types/electronics';
import { PowerStorageBuilder } from '../PowerStorage';
import { SeafloPumpBuilder } from '../power/SeafloPumpBuilder';
import { InverterBuilder } from '../power/InverterBuilder';
import { loadBatteryPresets, loadActiveBatteryPresetId } from '../../data/batteryPresets';
import { loadMpptPresets, loadActiveMpptPresetId } from '../../data/mpptPresets';
import { loadB2bPresets, loadActiveB2bPresetId } from '../../data/b2bPresets';
import { loadWaterPumpPresets, loadActiveWaterPumpPresetId } from '../../data/waterPumpPresets';
import { loadInverterPresets, loadActiveInverterPresetId } from '../../data/inverterPresets';

export class BoxElectronicsBuilder {
  buildBoxElectronics(
    container: THREE.Group,
    w: number,
    l: number,
    h: number,
    box: InternalBoxItem,
    isSelected: boolean
  ) {
    if (!box.electronics || box.electronics.length === 0) return;

    // Se for gaveta deslizante, anexa ao grupo da gaveta móvel para deslizar junto ao abrir
    const targetParent = (container.getObjectByName('DrawerSlide') as THREE.Group) || container;
    const tConfig = getBoxThickness(box);
    const t = tConfig.default || PLYWOOD_THICKNESS;
    const tTop = tConfig.top;
    const tBottom = tConfig.bottom;
    const tLeft = tConfig.left;
    const tRight = tConfig.right;
    const tFront = tConfig.front;
    const tRear = tConfig.rear;

    const drawerSlide = container.getObjectByName('DrawerSlide') as THREE.Group | undefined;
    const hasBottom = Boolean(box.panels?.bottom);
    const hasTop = box.panels?.top ?? (box.type === 'chest');
    const bottomThickness = hasBottom ? tBottom : 0;
    const topThickness = hasTop ? tTop : 0;

    // Dimensões internas úteis respeitando as espessuras reais das chapas
    const wIn = Math.max(0.10, w - tLeft - tRight);
    const lIn = Math.max(0.10, l - tFront - tRear);
    const hIn = Math.max(0.10, h - bottomThickness - topThickness);

    // Material dos parafusos de fixação (aço zincado brilhante / inox)
    const screwMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.92,
      roughness: 0.18
    });
    const screwHeadGeo = new THREE.CylinderGeometry(0.004, 0.004, 0.003, 10);
    screwHeadGeo.rotateX(Math.PI / 2);

    box.electronics.forEach((item) => {
      const catalogMeta = ELECTRONIC_COMPONENTS_CATALOG[item.id];
      if (!catalogMeta) return;

      let mesh: THREE.Group;
      let compW = catalogMeta.dimensionsMm.width / 1000;
      let compH = catalogMeta.dimensionsMm.height / 1000;
      let compD = catalogMeta.dimensionsMm.depth / 1000;

      if (item.id === 'battery') {
        const presets = loadBatteryPresets();
        const activeId = item.presetId || box.batteryPresetId || loadActiveBatteryPresetId();
        const found = presets.find(p => p.id === activeId) || presets[0];
        if (found) {
          compW = found.dimensionsMm.width / 1000;
          compH = found.dimensionsMm.height / 1000;
          compD = found.dimensionsMm.depth / 1000;
        }
      } else if (item.id === 'mppt') {
        const presets = loadMpptPresets();
        const activeId = loadActiveMpptPresetId();
        const found = presets.find(p => p.id === activeId) || presets[0];
        if (found) {
          compW = found.dimensionsMm.width / 1000;
          compH = found.dimensionsMm.height / 1000;
          compD = found.dimensionsMm.depth / 1000;
        }
      } else if (item.id === 'b2b') {
        const presets = loadB2bPresets();
        const activeId = loadActiveB2bPresetId();
        const found = presets.find(p => p.id === activeId) || presets[0];
        if (found) {
          compW = found.dimensionsMm.width / 1000;
          compH = found.dimensionsMm.height / 1000;
          compD = found.dimensionsMm.depth / 1000;
        }
      } else if (item.id === 'seaflo_pump') {
        const presets = loadWaterPumpPresets();
        const activeId = item.presetId || loadActiveWaterPumpPresetId();
        const found = presets.find(p => p.id === activeId) || presets[0];
        if (found) {
          compW = found.dimensionsMm.width / 1000;
          compH = found.dimensionsMm.height / 1000;
          compD = found.dimensionsMm.depth / 1000;
        }
      } else if (item.id === 'inverter') {
        const presets = loadInverterPresets();
        const activeId = item.presetId || loadActiveInverterPresetId();
        const found = presets.find(p => p.id === activeId) || presets[0];
        if (found) {
          compW = found.dimensionsMm.width / 1000;
          compH = found.dimensionsMm.height / 1000;
          compD = found.dimensionsMm.depth / 1000;
        }
      }

      // Cria a malha do componente correspondente
      if (item.id === 'battery') {
        mesh = PowerStorageBuilder.createBatteryMesh();
        const scaleX = compW / (270 / 1000);
        const scaleY = compH / (240 / 1000);
        const scaleZ = compD / (520 / 1000);
        if (Math.abs(scaleX - 1) > 0.01 || Math.abs(scaleY - 1) > 0.01 || Math.abs(scaleZ - 1) > 0.01) {
          mesh.scale.set(scaleX, scaleY, scaleZ);
        }
      } else if (item.id === 'mppt') {
        mesh = PowerStorageBuilder.createMPPTMesh({ includeCables: false });
        // MPPT: gira Math.PI para alinhar o verso (aletas) com -Z e frente LCD com +Z
        mesh.rotation.y = Math.PI;
      } else if (item.id === 'b2b') {
        mesh = PowerStorageBuilder.createB2BMesh({ includeCables: false });
      } else if (item.id === 'usina') {
        mesh = PowerStorageBuilder.createUsinaMesh({ includeCables: false });
      } else if (item.id === 'seaflo_pump') {
        mesh = SeafloPumpBuilder.createSeafloPumpMesh();
        const scaleX = compW / (203 / 1000);
        const scaleY = compH / (111 / 1000);
        const scaleZ = compD / (125 / 1000);
        if (Math.abs(scaleX - 1) > 0.01 || Math.abs(scaleY - 1) > 0.01 || Math.abs(scaleZ - 1) > 0.01) {
          mesh.scale.set(scaleX, scaleY, scaleZ);
        }
      } else if (item.id === 'inverter') {
        mesh = InverterBuilder.createInverterMesh();
        const scaleX = compW / (275 / 1000);
        const scaleY = compH / (78 / 1000);
        const scaleZ = compD / (320 / 1000);
        if (Math.abs(scaleX - 1) > 0.01 || Math.abs(scaleY - 1) > 0.01 || Math.abs(scaleZ - 1) > 0.01) {
          mesh.scale.set(scaleX, scaleY, scaleZ);
        }
      } else {
        return;
      }

      // Vincula metadados ao grupo e filhos para seleção e hover
      mesh.userData = {
        ...mesh.userData,
        boxId: box.id,
        boxName: box.name
      };
      mesh.traverse((child: any) => {
        if (child.isMesh) {
          child.userData = {
            ...child.userData,
            boxId: box.id,
            boxName: box.name
          };
        }
      });

      // Wrapper para controle independente de translação, rotação e parafusamento
      const compWrapper = new THREE.Group();
      compWrapper.name = `Installed_${item.id}_${box.id}`;

      // Centraliza a malha no seu próprio bounding box real (incluindo aletas/dissipador de alumínio,
      // bornes, alças e tampa) e usa as dimensões reais para que nenhuma parte atravesse as paredes.
      mesh.updateMatrixWorld(true);
      const localBounds = new THREE.Box3().setFromObject(mesh);
      if (!localBounds.isEmpty()) {
        const realSize = new THREE.Vector3();
        const realCenter = new THREE.Vector3();
        localBounds.getSize(realSize);
        localBounds.getCenter(realCenter);
        mesh.position.sub(realCenter);
        compW = Math.max(compW, realSize.x);
        compH = Math.max(compH, realSize.y);
        compD = Math.max(compD, realSize.z);
      }

      // Grupo interno de rotação para girar o componente em torno de seu próprio centro
      const contentGroup = new THREE.Group();
      contentGroup.name = 'Content';
      contentGroup.add(mesh);
      compWrapper.add(contentGroup);

      // Bateria é sempre na base ('bottom')
      const face = item.id === 'battery' ? 'bottom' : (item.mountFace || 'bottom');
      const pos = item.position || 'center';
      const rotDeg = Number(item.rotationDeg || 0);
      const isRotated90 = (rotDeg === 90 || rotDeg === 270);
      const rotRad = (rotDeg * Math.PI) / 180;

      // Micro-deslocamentos customizados pelo usuário em milímetros
      const customOffX = (item.customOffsetXmm || 0) / 1000;
      const customOffY = (item.customOffsetYmm || 0) / 1000;
      const customOffZ = (item.customOffsetZmm || 0) / 1000;

      // ─────────────────────────────────────────────────────────────
      // FIXAÇÃO 1: APOIADO NA BASE / FUNDO (FACE: 'bottom')
      // ─────────────────────────────────────────────────────────────
      if (face === 'bottom') {
        const effW = isRotated90 ? compD : compW;
        const effL = isRotated90 ? compW : compD;

        // Fundo do módulo: apoiado diretamente sobre a chapa de piso ou sobre a tampa de baixo (se existir)
        const posY = (drawerSlide && drawerSlide.userData?.trayTopY !== undefined)
          ? (drawerSlide.userData.trayTopY + compH / 2 + customOffY)
          : (-h / 2 + bottomThickness + compH / 2 + customOffY);

        // Limites internos X/Z considerando espessuras reais de cada parede
        const xMin = -w / 2 + tRight + effW / 2;
        const xMax = w / 2 - tLeft - effW / 2;
        const zMin = -l / 2 + tRear + effL / 2;
        const zMax = l / 2 - tFront - effL / 2;

        let posX = (xMin + xMax) / 2;
        let posZ = (zMin + zMax) / 2;

        if (xMax >= xMin) {
          if (pos.includes('left')) posX = xMax;
          else if (pos.includes('right')) posX = xMin;
        }

        if (zMax >= zMin) {
          if (pos.includes('front')) posZ = zMax;
          else if (pos.includes('rear')) posZ = zMin;
        }

        compWrapper.position.set(posX + customOffX, posY, posZ + customOffZ);
        compWrapper.rotation.set(0, 0, 0);
        contentGroup.rotation.y = rotRad;
      }
      // ─────────────────────────────────────────────────────────────
      // FIXAÇÃO 2: PARAFUSADO NA PAREDE TRASEIRA (FACE: 'rear_wall')
      // ─────────────────────────────────────────────────────────────
      else if (face === 'rear_wall') {
        // Verso (dissipador) encostado na face interna da parede traseira (Z = -l/2 + tRear)
        const posZ = -l / 2 + tRear + compD / 2 + customOffZ;

        const effW = isRotated90 ? compH : compW;
        const effH = isRotated90 ? compW : compH;

        // X ao longo da parede
        const xMin = -w / 2 + tRight + effW / 2;
        const xMax = w / 2 - tLeft - effW / 2;
        let posX = (xMin + xMax) / 2;
        if (xMax >= xMin) {
          if (pos.includes('left')) posX = xMax;
          else if (pos.includes('right')) posX = xMin;
        }

        // Y na parede
        const yMin = (drawerSlide && drawerSlide.userData?.trayTopY !== undefined)
          ? (drawerSlide.userData.trayTopY + effH / 2)
          : (-h / 2 + bottomThickness + effH / 2);
        const yMax = h / 2 - topThickness - effH / 2;
        let posY = yMin;
        if (pos.startsWith('top')) posY = yMax;
        else if (pos.startsWith('mid')) posY = (yMin + yMax) / 2;
        else if (pos.startsWith('bottom')) posY = yMin;

        compWrapper.position.set(posX + customOffX, posY + customOffY, posZ);
        compWrapper.rotation.set(0, 0, 0); // Frente voltada para a frente (+Z)
        contentGroup.rotation.z = -rotRad; // Rotação no plano da parede

        // 4 Parafusos de fixação nas abas contra a parede de compensado
        this.addWallMountingScrews(compWrapper, effW, effH, -compD / 2, screwHeadGeo, screwMat);
      }
      // ─────────────────────────────────────────────────────────────
      // FIXAÇÃO 3: PARAFUSADO NA PAREDE DIANTEIRA (FACE: 'front_wall')
      // ─────────────────────────────────────────────────────────────
      else if (face === 'front_wall') {
        // Verso (dissipador) encostado na face interna da parede dianteira (Z = +l/2 - tFront)
        const posZ = l / 2 - tFront - compD / 2 + customOffZ;

        const effW = isRotated90 ? compH : compW;
        const effH = isRotated90 ? compW : compH;

        const xMin = -w / 2 + tRight + effW / 2;
        const xMax = w / 2 - tLeft - effW / 2;
        let posX = (xMin + xMax) / 2;
        if (xMax >= xMin) {
          if (pos.includes('left')) posX = xMax;
          else if (pos.includes('right')) posX = xMin;
        }

        const yMin = (drawerSlide && drawerSlide.userData?.trayTopY !== undefined)
          ? (drawerSlide.userData.trayTopY + effH / 2)
          : (-h / 2 + bottomThickness + effH / 2);
        const yMax = h / 2 - topThickness - effH / 2;
        let posY = yMin;
        if (pos.startsWith('top')) posY = yMax;
        else if (pos.startsWith('mid')) posY = (yMin + yMax) / 2;
        else if (pos.startsWith('bottom')) posY = yMin;

        compWrapper.position.set(posX + customOffX, posY + customOffY, posZ);
        compWrapper.rotation.set(0, Math.PI, 0); // Frente voltada para trás (-Z)
        contentGroup.rotation.z = rotRad;

        this.addWallMountingScrews(compWrapper, effW, effH, -compD / 2, screwHeadGeo, screwMat);
      }
      // ─────────────────────────────────────────────────────────────
      // FIXAÇÃO 4: PARAFUSADO NA PAREDE LATERAL ESQUERDA (FACE: 'left_wall')
      // ─────────────────────────────────────────────────────────────
      else if (face === 'left_wall') {
        // Verso (dissipador) encostado na face interna da parede esquerda (+X = +w/2 - tLeft)
        const posX = w / 2 - tLeft - compD / 2 + customOffX;

        const effZ = isRotated90 ? compH : compW;
        const effH = isRotated90 ? compW : compH;

        // Z ao longo da lateral
        const zMin = -l / 2 + tRear + effZ / 2;
        const zMax = l / 2 - tFront - effZ / 2;
        let posZ = (zMin + zMax) / 2;
        if (zMax >= zMin) {
          if (pos.includes('left')) posZ = zMin; // Em direção à traseira
          else if (pos.includes('right')) posZ = zMax; // Em direção à frente
        }

        const yMin = (drawerSlide && drawerSlide.userData?.trayTopY !== undefined)
          ? (drawerSlide.userData.trayTopY + effH / 2)
          : (-h / 2 + bottomThickness + effH / 2);
        const yMax = h / 2 - topThickness - effH / 2;
        let posY = yMin;
        if (pos.startsWith('top')) posY = yMax;
        else if (pos.startsWith('mid')) posY = (yMin + yMax) / 2;
        else if (pos.startsWith('bottom')) posY = yMin;

        compWrapper.position.set(posX, posY + customOffY, posZ + customOffZ);
        compWrapper.rotation.set(0, -Math.PI / 2, 0); // Frente voltada para a direita (-X)
        contentGroup.rotation.z = -rotRad;

        this.addWallMountingScrews(compWrapper, effZ, effH, -compD / 2, screwHeadGeo, screwMat);
      }
      // ─────────────────────────────────────────────────────────────
      // FIXAÇÃO 5: PARAFUSADO NA PAREDE LATERAL DIREITA (FACE: 'right_wall')
      // ─────────────────────────────────────────────────────────────
      else if (face === 'right_wall') {
        // Verso (dissipador) encostado na face interna da parede direita (-X = -w/2 + tRight)
        const posX = -w / 2 + tRight + compD / 2 + customOffX;

        const effZ = isRotated90 ? compH : compW;
        const effH = isRotated90 ? compW : compH;

        const zMin = -l / 2 + tRear + effZ / 2;
        const zMax = l / 2 - tFront - effZ / 2;
        let posZ = (zMin + zMax) / 2;
        if (zMax >= zMin) {
          if (pos.includes('left')) posZ = zMax; // Em direção à frente
          else if (pos.includes('right')) posZ = zMin; // Em direção à traseira
        }

        const yMin = (drawerSlide && drawerSlide.userData?.trayTopY !== undefined)
          ? (drawerSlide.userData.trayTopY + effH / 2)
          : (-h / 2 + bottomThickness + effH / 2);
        const yMax = h / 2 - topThickness - effH / 2;
        let posY = yMin;
        if (pos.startsWith('top')) posY = yMax;
        else if (pos.startsWith('mid')) posY = (yMin + yMax) / 2;
        else if (pos.startsWith('bottom')) posY = yMin;

        compWrapper.position.set(posX, posY + customOffY, posZ + customOffZ);
        compWrapper.rotation.set(0, Math.PI / 2, 0); // Frente voltada para a esquerda (+X)
        contentGroup.rotation.z = rotRad;

        this.addWallMountingScrews(compWrapper, effZ, effH, -compD / 2, screwHeadGeo, screwMat);
      }

      targetParent.add(compWrapper);
    });
  }

  /**
   * Adiciona 4 parafusos de fixação metálicos realistas nos cantos das flanges/abas do componente
   */
  private addWallMountingScrews(
    parent: THREE.Group,
    w: number,
    h: number,
    backZ: number,
    geo: THREE.BufferGeometry,
    mat: THREE.Material
  ) {
    const xOff = w / 2 + 0.008;
    const yOff = h / 2 - 0.015;
    const zPos = backZ + 0.0015;

    [
      [-xOff, yOff],
      [xOff, yOff],
      [-xOff, -yOff],
      [xOff, -yOff]
    ].forEach(([sx, sy]) => {
      const screw = new THREE.Mesh(geo, mat);
      screw.userData.isScrew = true;
      screw.position.set(sx, sy, zPos);
      parent.add(screw);
    });
  }

  /**
   * Constrói o teto / forro do compartimento do campervan (Fiat Doblò)
   * Suporta forro Ripado em madeira nobre/pinus/compensado ou Chapa contínua (MDF ou Compensado)
   * com curvatura transversal acompanhando o arco do teto da Doblò e iluminação LED integrada.
   */
}
