import * as THREE from 'three';
import { InternalBoxItem, BoxSlideDirection, getAvailableSlideDirections } from '../../types';
import {
  getBoxThickness,
  getWoodMaterialName,
  getUpperCabinetExclusionZones,
  addPerforatedPanel,
  addTopPanel,
  addPanel,
  applyPanelEdgeTrim,
  buildHollowBox
} from './BoxGeometryHelpers';

function createDrawerHandleGroup(
  widthM: number,
  direction: BoxSlideDirection,
  posX: number,
  posY: number,
  posZ: number,
  box: InternalBoxItem,
  container: THREE.Group
): THREE.Group {
  const handleGroup = new THREE.Group();
  handleGroup.name = `DrawerHandle_${box.id}`;
  handleGroup.position.set(posX, posY, posZ);

  const handleMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    metalness: 0.88,
    roughness: 0.22
  });

  const isTransverse = direction === 'left' || direction === 'right';
  const span = Math.max(0.12, Math.min(0.24, widthM * 0.45));
  const standoffDist = 0.024; // 24mm de projeção ergonômica
  const barThick = 0.014;
  const postThick = 0.012;
  const halfSpan = span / 2 - postThick / 2;

  // Barra de pega
  const barGeo = isTransverse
    ? new THREE.BoxGeometry(barThick, barThick, span)
    : new THREE.BoxGeometry(span, barThick, barThick);
  const barMesh = new THREE.Mesh(barGeo, handleMat);

  // Dois postes/suportes de ancoragem
  const postGeo = isTransverse
    ? new THREE.BoxGeometry(standoffDist, postThick, postThick)
    : new THREE.BoxGeometry(postThick, postThick, standoffDist);
  const post1 = new THREE.Mesh(postGeo, handleMat);
  const post2 = new THREE.Mesh(postGeo, handleMat);

  if (direction === 'rear') {
    barMesh.position.set(0, 0, -standoffDist);
    post1.position.set(halfSpan, 0, -standoffDist / 2);
    post2.position.set(-halfSpan, 0, -standoffDist / 2);
  } else if (direction === 'front') {
    barMesh.position.set(0, 0, standoffDist);
    post1.position.set(halfSpan, 0, standoffDist / 2);
    post2.position.set(-halfSpan, 0, standoffDist / 2);
  } else if (direction === 'left') {
    barMesh.position.set(standoffDist, 0, 0);
    post1.position.set(standoffDist / 2, 0, halfSpan);
    post2.position.set(standoffDist / 2, 0, -halfSpan);
  } else {
    barMesh.position.set(-standoffDist, 0, 0);
    post1.position.set(-standoffDist / 2, 0, halfSpan);
    post2.position.set(-standoffDist / 2, 0, -halfSpan);
  }

  const uData = {
    isInternalBox: true,
    isHardware: true,
    boxId: box.id,
    boxRoot: container,
    moduleName: box.name,
    partLabel: `${box.name} • Puxador Metálico Náutico`,
    category: '🔩 Ferragens de Gaveteiros e Bandejas'
  };

  handleGroup.userData = uData;
  barMesh.userData = uData;
  post1.userData = uData;
  post2.userData = uData;

  handleGroup.add(barMesh);
  handleGroup.add(post1);
  handleGroup.add(post2);

  return handleGroup;
}

export class DrawerBuilder {
  buildDrawerModule(
    container: THREE.Group,
    w: number,
    l: number,
    h: number,
    mat: THREE.Material,
    box: InternalBoxItem,
    isSelected: boolean,
    isOpen: boolean,
    allBoxes?: InternalBoxItem[]
  ) {
    const tConfig = getBoxThickness(box);
    const tTop = tConfig.top;
    const tBottom = tConfig.bottom;
    const tLeft = tConfig.left;
    const tRight = tConfig.right;
    const tFront = tConfig.front;
    const tRear = tConfig.rear;
    const tDef = tConfig.default;
    const tTray = tConfig.tray;
    const tDoor = box.panelThickness?.door !== undefined ? tConfig.door : tFront;
    const woodMat = getWoodMaterialName(box.material);
    const tTopMm = Math.round(tTop * 1000);
    const tBottomMm = Math.round(tBottom * 1000);
    const tLeftMm = Math.round(tLeft * 1000);
    const tRightMm = Math.round(tRight * 1000);
    const tFrontMm = Math.round(tFront * 1000);
    const tDefMm = Math.round(tDef * 1000);
    const tTrayMm = Math.round(tTray * 1000);
    const tDoorMm = Math.round(tDoor * 1000);

    const edgeMat = new THREE.LineBasicMaterial({
      color: isSelected ? 0x38bdf8 : 0x475569,
      linewidth: 1,
      transparent: true,
      opacity: 0.65
    });

    const isSlideTray = box.type === 'slide_tray' || box.drawerMode === 'slide_tray';
    let slideDir: BoxSlideDirection = box.slideDirection || 'rear';
    if (!box.slideDirection && allBoxes && allBoxes.length > 0) {
      const availableDirs = getAvailableSlideDirections(box, allBoxes);
      const firstFree = availableDirs.find((d) => d.isAvailable)?.direction;
      if (firstFree) slideDir = firstFree;
    }
    const isTransverse = slideDir === 'left' || slideDir === 'right';

    const hasTop = box.panels?.top ?? true;
    const hasBottom = box.panels?.bottom ?? false;

    // A face para a qual a gaveta/bandeja desliza fica sempre 100% vazada na carcaça externa
    const hasRear = slideDir === 'rear' ? false : (box.panels?.rear ?? true);
    const hasFront = slideDir === 'front' ? false : (box.panels?.front ?? true);
    const hasLeft = slideDir === 'left' ? false : (box.panels?.left ?? true);
    const hasRight = slideDir === 'right' ? false : (box.panels?.right ?? true);

    const jointStyle = box.boxJointStyle || 'top_bottom_cap';
    const backCoverMode = box.boxBackCoverMode || (jointStyle === 'back_over_all' ? 'overlay_all' : 'inset');
    const isSidesOutside = jointStyle === 'sides_outside';
    // Qual face funciona como o "fundo oposto" da gaveta
    const isBackOverlay = backCoverMode === 'overlay_all' || jointStyle === 'back_over_all';

    // 1. Gabinete / Carcaça externa fixa
    // Para bandeja corrediça rasa (slide_tray): a carcaça usa o mesmo material
    // selecionado pelo usuário (mat), pois não há distinção visual necessária entre
    // carcaça e bandeja. Para gaveta convencional (drawer): carcaça escura estrutural.
    const cabinetMat = isSlideTray
      ? mat
      : new THREE.MeshStandardMaterial({
          color: 0x1e293b,
          roughness: 0.8,
          metalness: 0.2
        });

    const sideH = isSidesOutside
      ? h
      : Math.max(0.01, h - (hasTop ? tTop : 0) - (hasBottom ? tBottom : 0));
    const sideY = isSidesOutside
      ? 0
      : (hasBottom ? (-h / 2 + tBottom + sideH / 2) : (hasTop ? -tTop / 2 : 0));

    // Cálculo do vão interno da carcaça para acomodar a gaveta
    const cabXMin = hasRight ? (-w / 2 + tRight) : (-w / 2);
    const cabXMax = hasLeft ? (w / 2 - tLeft) : (w / 2);
    const cabInnerW = Math.max(0.01, cabXMax - cabXMin);
    const cabCenterX = (cabXMin + cabXMax) / 2;

    const cabZMin = hasRear ? (-l / 2 + tRear) : (-l / 2);
    const cabZMax = hasFront ? (l / 2 - tFront) : (l / 2);
    const cabInnerL = Math.max(0.01, cabZMax - cabZMin);
    const cabCenterZ = (cabZMin + cabZMax) / 2;

    // Se o fundo oposto à abertura for sobreposto (overlay_all), desconta a espessura dele nas laterais/tampo/base:
    const backDiscountZ = (isBackOverlay && ((slideDir === 'rear' && hasFront) || (slideDir !== 'rear' && hasRear)))
      ? (slideDir === 'rear' ? tFront : tRear)
      : 0;
    const backOffsetZ = (isBackOverlay && ((slideDir === 'rear' && hasFront) || (slideDir !== 'rear' && hasRear)))
      ? (slideDir === 'rear' ? -tFront / 2 : tRear / 2)
      : 0;
    const panelLengthZ = Math.max(0.01, l - backDiscountZ);

    const topBottomW = isSidesOutside ? cabInnerW : w;
    const topBottomX = isSidesOutside ? cabCenterX : 0;

    // Tampo superior
    if (hasTop) {
      const exclusionZones = box ? getUpperCabinetExclusionZones(box, w, l) : [];
      const hasCabExcl = exclusionZones.length > 0;
      const topLabel = hasCabExcl
        ? `${box.name} • Tampo Superior Vazado CNC c/ Apoio do Aéreo (${tTopMm}mm)`
        : `${box.name} • Tampo Superior (${Math.round(topBottomW * 1000)}×${Math.round(panelLengthZ * 1000)}×${tTopMm}mm)`;

      if (isSlideTray && box.slideTrayTopHinged) {
        const hingeDir = box.slideTrayHingeDirection || 'rear';
        const isLidOpen = Boolean(box.isSlideTrayLidOpen);
        const openAngle = Math.PI / 3.2; // ~56° para cima
        const lidPivot = new THREE.Group();
        lidPivot.name = 'SlideTrayLidPivot';
        const hingeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.22 });
        const pinMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.85, roughness: 0.3 });

        const addLidHinge3D = (posX: number, posY: number, posZ: number, axis: 'x' | 'z', sign: 1 | -1, idx: number) => {
          const hingeGroup = new THREE.Group();
          hingeGroup.name = `SlideTrayHinge_${idx}`;
          // Pino/barril cilíndrico visível na quina externa
          const barrelGeo = new THREE.CylinderGeometry(0.005, 0.005, 0.052, 14);
          if (axis === 'x') barrelGeo.rotateZ(Math.PI / 2);
          else barrelGeo.rotateX(Math.PI / 2);
          const barrel = new THREE.Mesh(barrelGeo, hingeMat);
          hingeGroup.add(barrel);

          const pinGeo = new THREE.CylinderGeometry(0.003, 0.003, 0.056, 10);
          if (axis === 'x') pinGeo.rotateZ(Math.PI / 2);
          else pinGeo.rotateX(Math.PI / 2);
          const pin = new THREE.Mesh(pinGeo, pinMat);
          hingeGroup.add(pin);

          // Aba fixa na parede do módulo
          const fixedLeafGeo = axis === 'x'
            ? new THREE.BoxGeometry(0.044, 0.028, 0.003)
            : new THREE.BoxGeometry(0.003, 0.028, 0.044);
          const fixedLeaf = new THREE.Mesh(fixedLeafGeo, hingeMat);
          if (axis === 'x') fixedLeaf.position.set(0, -0.014, -sign * 0.002);
          else fixedLeaf.position.set(-sign * 0.002, -0.014, 0);
          hingeGroup.add(fixedLeaf);

          hingeGroup.position.set(posX, posY, posZ);
          hingeGroup.userData = {
            isInternalBox: true,
            isHardware: true,
            boxId: box.id,
            boxRoot: container,
            moduleName: box.name,
            partLabel: `${box.name} • Dobradiça 3D do Tampo #${idx}`,
            category: '🔩 Ferragens de Sustentação & Articulação'
          };
          container.add(hingeGroup);

          // Aba móvel fixada na face inferior do tampo (gira junto com lidPivot)
          const movingLeafGeo = axis === 'x'
            ? new THREE.BoxGeometry(0.044, 0.003, 0.028)
            : new THREE.BoxGeometry(0.028, 0.003, 0.044);
          const movingLeaf = new THREE.Mesh(movingLeafGeo, hingeMat);
          if (axis === 'x') movingLeaf.position.set(posX - lidPivot.position.x, -0.0015, sign * 0.014);
          else movingLeaf.position.set(sign * 0.014, -0.0015, posZ - lidPivot.position.z);
          movingLeaf.userData = hingeGroup.userData;
          lidPivot.add(movingLeaf);
        };

        if (hingeDir === 'rear') {
          const hingeZ = backOffsetZ - panelLengthZ / 2;
          lidPivot.position.set(topBottomX, h / 2 - tTop, hingeZ);
          if (isLidOpen) lidPivot.rotation.x = -openAngle;
          addTopPanel(lidPivot, topBottomW, tTop, panelLengthZ, 0, tTop / 2, panelLengthZ / 2, cabinetMat, edgeMat, box.id, container, topLabel, box, {
            thicknessMm: tTopMm, woodMaterial: woodMat, moduleName: box.name, partType: 'top', material: `${woodMat} ${tTopMm}mm Impermeabilizado`
          });
          [-topBottomW * 0.3, topBottomW * 0.3].forEach((hx, idx) => {
            addLidHinge3D(topBottomX + hx, h / 2 - tTop, hingeZ - 0.002, 'x', 1, idx + 1);
          });
        } else if (hingeDir === 'front') {
          const hingeZ = backOffsetZ + panelLengthZ / 2;
          lidPivot.position.set(topBottomX, h / 2 - tTop, hingeZ);
          if (isLidOpen) lidPivot.rotation.x = openAngle;
          addTopPanel(lidPivot, topBottomW, tTop, panelLengthZ, 0, tTop / 2, -panelLengthZ / 2, cabinetMat, edgeMat, box.id, container, topLabel, box, {
            thicknessMm: tTopMm, woodMaterial: woodMat, moduleName: box.name, partType: 'top', material: `${woodMat} ${tTopMm}mm Impermeabilizado`
          });
          [-topBottomW * 0.3, topBottomW * 0.3].forEach((hx, idx) => {
            addLidHinge3D(topBottomX + hx, h / 2 - tTop, hingeZ + 0.002, 'x', -1, idx + 1);
          });
        } else if (hingeDir === 'left') {
          const hingeX = topBottomX + topBottomW / 2;
          lidPivot.position.set(hingeX, h / 2 - tTop, backOffsetZ);
          if (isLidOpen) lidPivot.rotation.z = -openAngle;
          addTopPanel(lidPivot, topBottomW, tTop, panelLengthZ, -topBottomW / 2, tTop / 2, 0, cabinetMat, edgeMat, box.id, container, topLabel, box, {
            thicknessMm: tTopMm, woodMaterial: woodMat, moduleName: box.name, partType: 'top', material: `${woodMat} ${tTopMm}mm Impermeabilizado`
          });
          [-panelLengthZ * 0.3, panelLengthZ * 0.3].forEach((hz, idx) => {
            addLidHinge3D(hingeX + 0.002, h / 2 - tTop, backOffsetZ + hz, 'z', -1, idx + 1);
          });
        } else {
          const hingeX = topBottomX - topBottomW / 2;
          lidPivot.position.set(hingeX, h / 2 - tTop, backOffsetZ);
          if (isLidOpen) lidPivot.rotation.z = openAngle;
          addTopPanel(lidPivot, topBottomW, tTop, panelLengthZ, topBottomW / 2, tTop / 2, 0, cabinetMat, edgeMat, box.id, container, topLabel, box, {
            thicknessMm: tTopMm, woodMaterial: woodMat, moduleName: box.name, partType: 'top', material: `${woodMat} ${tTopMm}mm Impermeabilizado`
          });
          [-panelLengthZ * 0.3, panelLengthZ * 0.3].forEach((hz, idx) => {
            addLidHinge3D(hingeX - 0.002, h / 2 - tTop, backOffsetZ + hz, 'z', 1, idx + 1);
          });
        }
        container.add(lidPivot);
      } else {
        addTopPanel(container, topBottomW, tTop, panelLengthZ, topBottomX, h / 2 - tTop / 2, backOffsetZ, cabinetMat, edgeMat, box.id, container, topLabel, box, {
          thicknessMm: tTopMm, woodMaterial: woodMat, moduleName: box.name, partType: 'top', material: `${woodMat} ${tTopMm}mm Impermeabilizado`
        });
      }
    }
    const addCarcassPanel = (
      side: 'bottom' | 'left' | 'right' | 'front' | 'rear',
      pw: number,
      ph: number,
      pl: number,
      px: number,
      py: number,
      pz: number,
      label: string,
      extraData: Record<string, unknown>
    ) => {
      if (box.perforatedSides?.[side]) {
        return addPerforatedPanel(container, pw, ph, pl, px, py, pz, cabinetMat, edgeMat, box.id, container, label, box, extraData);
      }
      return addPanel(container, pw, ph, pl, px, py, pz, cabinetMat, edgeMat, box.id, container, label, extraData);
    };

    // Fundo inferior próprio da carcaça
    if (hasBottom) {
      const bt = applyPanelEdgeTrim('bottom', topBottomW, tBottom, panelLengthZ, topBottomX, -h / 2 + tBottom / 2, backOffsetZ, box.panelTrims);
      addCarcassPanel('bottom', bt.w, bt.h, bt.l, bt.posX, bt.posY, bt.posZ, `${box.name} • Base Carcaça (${Math.round(bt.w * 1000)}×${Math.round(bt.l * 1000)}×${tBottomMm}mm)`, {
        thicknessMm: tBottomMm, woodMaterial: woodMat, moduleName: box.name, partType: 'bottom', material: `${woodMat} ${tBottomMm}mm Impermeabilizado`
      });
    }

    // Altura interna entre tampo e base para o fundo embutido
    const innerVertH = Math.max(0.01, h - (hasTop ? tTop : 0) - (hasBottom ? tBottom : 0));
    const innerVertY = hasBottom ? (-h / 2 + tBottom + innerVertH / 2) : (hasTop ? -tTop / 2 : 0);

    // Paredes verticais da carcaça (guarda a cota inferior Y real de cada face após panelTrims)
    let leftBottomY = Infinity;
    let rightBottomY = Infinity;
    let frontBottomY = Infinity;
    let rearBottomY = Infinity;

    if (hasLeft) {
      const lt = applyPanelEdgeTrim('left', tLeft, sideH, panelLengthZ, w / 2 - tLeft / 2, sideY, backOffsetZ, box.panelTrims);
      leftBottomY = lt.posY - lt.h / 2;
      addCarcassPanel('left', lt.w, lt.h, lt.l, lt.posX, lt.posY, lt.posZ, `${box.name} • Lateral Esq. Carcaça (${Math.round(lt.l * 1000)}×${Math.round(lt.h * 1000)}×${tLeftMm}mm)`, {
        thicknessMm: tLeftMm, woodMaterial: woodMat, moduleName: box.name, partType: 'left', material: `${woodMat} ${tLeftMm}mm Impermeabilizado`
      });
    }
    if (hasRight) {
      const rt = applyPanelEdgeTrim('right', tRight, sideH, panelLengthZ, -w / 2 + tRight / 2, sideY, backOffsetZ, box.panelTrims);
      rightBottomY = rt.posY - rt.h / 2;
      addCarcassPanel('right', rt.w, rt.h, rt.l, rt.posX, rt.posY, rt.posZ, `${box.name} • Lateral Dir. Carcaça (${Math.round(rt.l * 1000)}×${Math.round(rt.h * 1000)}×${tRightMm}mm)`, {
        thicknessMm: tRightMm, woodMaterial: woodMat, moduleName: box.name, partType: 'right', material: `${woodMat} ${tRightMm}mm Impermeabilizado`
      });
    }
    if (hasFront) {
      const isFrontServingAsBack = slideDir === 'rear';
      const fW = (isFrontServingAsBack && isBackOverlay) ? w : cabInnerW;
      const fH = (isFrontServingAsBack && isBackOverlay) ? h : innerVertH;
      const fX = (isFrontServingAsBack && isBackOverlay) ? 0 : cabCenterX;
      const fY = (isFrontServingAsBack && isBackOverlay) ? 0 : innerVertY;
      const ft = applyPanelEdgeTrim('front', fW, fH, tFront, fX, fY, l / 2 - tFront / 2, box.panelTrims);
      frontBottomY = ft.posY - ft.h / 2;
      const fLabel = (isFrontServingAsBack && isBackOverlay)
        ? `${box.name} • Tampo de Fundo Carcaça (Fecha 5 Partes • ${Math.round(ft.w * 1000)}×${Math.round(ft.h * 1000)}×${tFrontMm}mm)`
        : `${box.name} • Fundo Frontal Carcaça (${Math.round(ft.w * 1000)}×${Math.round(ft.h * 1000)}×${tFrontMm}mm)`;
      addCarcassPanel('front', ft.w, ft.h, ft.l, ft.posX, ft.posY, ft.posZ, fLabel, {
        thicknessMm: tFrontMm, woodMaterial: woodMat, moduleName: box.name, partType: 'front', material: `${woodMat} ${tFrontMm}mm Impermeabilizado`
      });
    }
    if (hasRear) {
      const tRearMm = Math.round(tRear * 1000);
      const rW = isBackOverlay ? w : cabInnerW;
      const rH = isBackOverlay ? h : innerVertH;
      const rX = isBackOverlay ? 0 : cabCenterX;
      const rY = isBackOverlay ? 0 : innerVertY;
      const rtr = applyPanelEdgeTrim('rear', rW, rH, tRear, rX, rY, -l / 2 + tRear / 2, box.panelTrims);
      rearBottomY = rtr.posY - rtr.h / 2;
      const rLabel = isBackOverlay
        ? `${box.name} • Tampo Traseiro Carcaça (Fecha 5 Partes • ${Math.round(rtr.w * 1000)}×${Math.round(rtr.h * 1000)}×${tRearMm}mm)`
        : `${box.name} • Fechamento Traseiro Carcaça (4 Partes • ${Math.round(rtr.w * 1000)}×${Math.round(rtr.h * 1000)}×${tRearMm}mm)`;
      addCarcassPanel('rear', rtr.w, rtr.h, rtr.l, rtr.posX, rtr.posY, rtr.posZ, rLabel, {
        thicknessMm: tRearMm, woodMaterial: woodMat, moduleName: box.name, partType: 'rear', material: `${woodMat} ${tRearMm}mm Impermeabilizado`
      });
    }

    // 2. Gaveta interna deslizante / Bandeja corrediça
    const drawerGroup = new THREE.Group();
    drawerGroup.name = 'DrawerSlide';

    // Padrão técnico industrial e de marcenaria para corrediças telescópicas (H45 / H35 / H53 reforçada):
    // Cada corrediça telescópica tem espessura de 12.7 mm (1/2"), exigindo folga de trabalho de 13 mm em cada lado.
    // Folga total descontada da carcaça para a bandeja/gaveta = 26 mm (13 mm de cada lado).
    const SLIDE_CLEARANCE_PER_SIDE = 0.013; // 13 mm por lado
    const SLIDE_CLEARANCE_TOTAL = SLIDE_CLEARANCE_PER_SIDE * 2; // 26 mm total
    const VERTICAL_CLEARANCE = 0.012; // 12 mm de folga vertical para deslizamento suave sem atrito no piso/tampo
    const DEPTH_CLEARANCE = 0.015; // 15 mm de recuo de profundidade para o batente/fundo

    let slideOffsetX = 0;
    let slideOffsetZ = 0;
    let dW = 0;
    let dL = 0;
    const dH = Math.max(0.05, sideH - VERTICAL_CLEARANCE);
    const trayY = -dH / 2 + tTray / 2;
    const SLIDE_TRAY_LIP_H = Math.max(0.015, Math.min(dH - tTray, (box.slideTrayHeightMm ?? 45) / 1000));
    const trayTopOfLipY = trayY + tTray / 2 + SLIDE_TRAY_LIP_H;

    // Caso a parede de FUNDO (face oposta à abertura da bandeja corrediça baixa) possua abertura
    // embaixo livre para a altura da bandeja (ou esteja totalmente aberta), a bandeja vai até o final do módulo.
    const backWallBottomY =
      slideDir === 'rear'
        ? frontBottomY
        : slideDir === 'front'
          ? rearBottomY
          : slideDir === 'left'
            ? rightBottomY
            : leftBottomY;
    const hasBackWallAtAll =
      slideDir === 'rear'
        ? hasFront
        : slideDir === 'front'
          ? hasRear
          : slideDir === 'left'
            ? hasRight
            : hasLeft;
    const extendSlideTrayToBackEnd =
      isSlideTray && (!hasBackWallAtAll || backWallBottomY >= trayTopOfLipY - 0.002);

    let trayCenterX = cabCenterX;
    let trayCenterZ = cabCenterZ;

    if (slideDir === 'rear') {
      slideOffsetZ = isOpen ? -l * 0.75 : 0;
      dW = Math.max(0.05, cabInnerW - SLIDE_CLEARANCE_TOTAL);
      if (extendSlideTrayToBackEnd) {
        dL = Math.max(0.05, l);
        trayCenterZ = 0;
      } else {
        dL = Math.max(0.05, cabInnerL - DEPTH_CLEARANCE);
      }
    } else if (slideDir === 'front') {
      slideOffsetZ = isOpen ? l * 0.75 : 0;
      dW = Math.max(0.05, cabInnerW - SLIDE_CLEARANCE_TOTAL);
      if (extendSlideTrayToBackEnd) {
        dL = Math.max(0.05, l);
        trayCenterZ = 0;
      } else {
        dL = Math.max(0.05, cabInnerL - DEPTH_CLEARANCE);
      }
    } else if (slideDir === 'left') {
      slideOffsetX = isOpen ? w * 0.75 : 0;
      dL = Math.max(0.05, cabInnerL - SLIDE_CLEARANCE_TOTAL);
      if (extendSlideTrayToBackEnd) {
        dW = Math.max(0.05, w);
        trayCenterX = 0;
      } else {
        dW = Math.max(0.05, cabInnerW - DEPTH_CLEARANCE);
      }
    } else { // 'right'
      slideOffsetX = isOpen ? -w * 0.75 : 0;
      dL = Math.max(0.05, cabInnerL - SLIDE_CLEARANCE_TOTAL);
      if (extendSlideTrayToBackEnd) {
        dW = Math.max(0.05, w);
        trayCenterX = 0;
      } else {
        dW = Math.max(0.05, cabInnerW - DEPTH_CLEARANCE);
      }
    }

    drawerGroup.position.set(slideOffsetX, 0, slideOffsetZ);

    drawerGroup.userData = {
      isDrawerSlide: true,
      slideDirection: slideDir,
      cabCenterX: trayCenterX,
      cabCenterZ: trayCenterZ,
      trayY,
      trayTopY: trayY + tTray / 2,
      dW,
      dL,
      dH,
      tBottom: tTray,
      isOpen
    };

    const drawerBodyGroup = new THREE.Group();
    drawerBodyGroup.name = 'DrawerBody';
    drawerBodyGroup.position.set(trayCenterX, 0, trayCenterZ);

    if (isSlideTray) {
      // Bandeja Corrediça Rasa (para Geladeira 12V / Fogão portátil):
      // Fundo plano + 4 abas baixas de contenção (altura configurável via slideTrayHeightMm, padrão 45mm)
      const lipH = SLIDE_TRAY_LIP_H;

      // Base plana da bandeja
      addPanel(
        drawerBodyGroup,
        dW,
        tTray,
        dL,
        0,
        trayY,
        0,
        mat,
        edgeMat,
        box.id,
        container,
        `${box.name} • Base Bandeja Corrediça Rasa (${tTrayMm}mm)`,
        { thicknessMm: tTrayMm, woodMaterial: woodMat, moduleName: box.name, partType: 'tray', material: `${woodMat} ${tTrayMm}mm Impermeabilizado` }
      );

      // Abas de contenção (Laterais, traseira e frontal de 45mm)
      addPanel(drawerBodyGroup, tTray, lipH, dL, dW / 2 - tTray / 2, trayY + tTray / 2 + lipH / 2, 0, mat, edgeMat, box.id, container, `${box.name} • Aba Baixa Lateral Esq. (${tTrayMm}mm)`, {
        thicknessMm: tTrayMm, woodMaterial: woodMat, moduleName: box.name, partType: 'tray', material: `${woodMat} ${tTrayMm}mm`
      });
      addPanel(drawerBodyGroup, tTray, lipH, dL, -dW / 2 + tTray / 2, trayY + tTray / 2 + lipH / 2, 0, mat, edgeMat, box.id, container, `${box.name} • Aba Baixa Lateral Dir. (${tTrayMm}mm)`, {
        thicknessMm: tTrayMm, woodMaterial: woodMat, moduleName: box.name, partType: 'tray', material: `${woodMat} ${tTrayMm}mm`
      });
      addPanel(drawerBodyGroup, dW - 2 * tTray, lipH, tTray, 0, trayY + tTray / 2 + lipH / 2, -dL / 2 + tTray / 2, mat, edgeMat, box.id, container, `${box.name} • Aba Baixa Traseira (${tTrayMm}mm)`, {
        thicknessMm: tTrayMm, woodMaterial: woodMat, moduleName: box.name, partType: 'tray', material: `${woodMat} ${tTrayMm}mm`
      });
      addPanel(drawerBodyGroup, dW - 2 * tTray, lipH, tTray, 0, trayY + tTray / 2 + lipH / 2, dL / 2 - tTray / 2, mat, edgeMat, box.id, container, `${box.name} • Aba Baixa Frontal (${tTrayMm}mm)`, {
        thicknessMm: tTrayMm, woodMaterial: woodMat, moduleName: box.name, partType: 'tray', material: `${woodMat} ${tTrayMm}mm`
      });

      // Puxador náutico metálico montado na aba de abertura da bandeja (opcional, padrão true)
      const hasHandle = box.drawerHandle ?? true;
      if (hasHandle) {
        let handleGroup: THREE.Group;
        const handleY = trayY + tTray / 2 + lipH / 2;
        if (slideDir === 'rear') {
          handleGroup = createDrawerHandleGroup(dW, 'rear', 0, handleY, -dL / 2, box, container);
        } else if (slideDir === 'front') {
          handleGroup = createDrawerHandleGroup(dW, 'front', 0, handleY, dL / 2, box, container);
        } else if (slideDir === 'left') {
          handleGroup = createDrawerHandleGroup(dL, 'left', dW / 2, handleY, 0, box, container);
        } else { // 'right'
          handleGroup = createDrawerHandleGroup(dL, 'right', -dW / 2, handleY, 0, box, container);
        }
        drawerBodyGroup.add(handleGroup);
      }

      // Par de corrediças telescópicas pesadas H45 com trava (espessura 10mm no vão de 13mm, sem colidir com a madeira)
      const railMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.92, roughness: 0.28 });
      const railAccentMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.85, roughness: 0.4 });
      const railThickness = 0.010; // 10mm efetivo no vão de 13mm (folga de 1.5mm da parede de madeira)
      const railHeight = isSlideTray ? Math.min(0.045, Math.max(0.020, lipH - 0.002)) : 0.045;
      const railY = trayY + lipH / 2;

      const hasSlides = !isSlideTray || (box.slideTrayHasSlides ?? (box.slideTrayRunner !== 'wheels'));
      const hasWheels = isSlideTray && (box.slideTrayHasWheels ?? (box.slideTrayRunner === 'wheels'));
      const renderSideSlides = hasSlides || hasWheels;

      if (hasWheels) {
        // Mini rodinhas (roda Ø12,7mm / altura de montagem 13mm) sempre POR BAIXO da bandeja para aliviar a corrediça lateral
        const wheelsPerSide = Math.max(2, Math.min(4, Math.round(box.slideTrayWheelsPerSide ?? 2)));
        const wheelMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.7, metalness: 0.0 });
        const bracketMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.9, roughness: 0.3 });
        const plateT = 0.0012;
        const wheelR = 0.00635; // Ø12,7mm (1/2")
        const wheelW = 0.0088;
        const centerX = 0.013 - wheelR; // borda da roda a 13mm
        const spanLen = isTransverse ? dW : dL;
        const trayBottomY = trayY - tTray / 2;

        [-1, 1].forEach((dir) => {
          for (let i = 0; i < wheelsPerSide; i++) {
            const along = wheelsPerSide === 1 ? 0 : (i / (wheelsPerSide - 1) - 0.5) * (spanLen - 0.07);
            const wheelGroup = new THREE.Group();
            wheelGroup.name = `MiniWheel_${dir}_${i}`;

            // Base chapa 28 × 12,5 mm fixada na face inferior da bandeja
            const plate = new THREE.Mesh(new THREE.BoxGeometry(plateT, 0.0125, 0.028), bracketMat);
            plate.position.set(plateT / 2, 0, 0);
            wheelGroup.add(plate);
            // Abas do garfo (superior e inferior)
            [-1, 1].forEach((s) => {
              const flange = new THREE.Mesh(new THREE.BoxGeometry(centerX + 0.002, plateT, 0.011), bracketMat);
              flange.position.set((centerX + 0.002) / 2, s * (wheelW / 2 + plateT / 2 + 0.0004), 0);
              wheelGroup.add(flange);
            });
            // Roda de borracha/nylon laranja
            const wheel = new THREE.Mesh(new THREE.CylinderGeometry(wheelR, wheelR, wheelW, 20), wheelMat);
            wheel.position.set(centerX, 0, 0);
            wheelGroup.add(wheel);
            // Eixo/rebite
            const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.0015, 0.0015, 0.0125, 10), bracketMat);
            axle.position.set(centerX, 0, 0);
            wheelGroup.add(axle);

            // Monta sempre por baixo da bandeja (eixo vertical -Y), próximo às bordas laterais
            wheelGroup.rotation.z = -Math.PI / 2;
            if (!isTransverse) {
              wheelGroup.position.set(dir * (dW / 2 - 0.022), trayBottomY, along);
            } else {
              wheelGroup.rotation.y = Math.PI / 2;
              wheelGroup.position.set(along, trayBottomY, dir * (dL / 2 - 0.022));
            }
            wheelGroup.userData = {
              isHardware: true,
              partLabel: 'Mini Rodinha de Aço c/ Roda Ø12,7mm (em baixo da bandeja, altura 13mm)',
              category: '🔩 Ferragens de Gaveteiros e Bandejas'
            };
            drawerBodyGroup.add(wheelGroup);
          }
        });
      }

      if (renderSideSlides && !isTransverse) {
        // Deslizamento Longitudinal: corrediças nas laterais esquerda e direita alojadas no vão de 13mm
        const slideLen = Math.min(dL, Math.max(0.05, cabInnerL - DEPTH_CLEARANCE));
        const slideOffsetInBodyZ = extendSlideTrayToBackEnd ? (cabCenterZ - trayCenterZ) : 0;
        [-1, 1].forEach((dir, idx) => {
          const railGroup = new THREE.Group();
          railGroup.name = `TelescopicSlide_${dir === -1 ? 'Right' : 'Left'}`;

          const posX = dir * (dW / 2 + SLIDE_CLEARANCE_PER_SIDE / 2 - 0.0005);
          railGroup.position.set(posX, railY, slideOffsetInBodyZ);

          // Perfil de aço zincado
          const railGeo = new THREE.BoxGeometry(railThickness, railHeight, slideLen);
          const railMesh = new THREE.Mesh(railGeo, railMat);
          railGroup.add(railMesh);

          // Canaleta interna com rolamentos de esferas
          const grooveGeo = new THREE.BoxGeometry(0.002, railHeight * 0.35, slideLen);
          const grooveMesh = new THREE.Mesh(grooveGeo, railAccentMat);
          grooveMesh.position.set(dir * 0.003, 0, 0);
          railGroup.add(grooveMesh);

          // Gatilho de trava de fim de curso
          const lockTriggerGeo = new THREE.BoxGeometry(0.006, Math.min(0.018, railHeight * 0.7), 0.020);
          const lockTriggerMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, metalness: 0.2, roughness: 0.6 });
          const lockTriggerMesh = new THREE.Mesh(lockTriggerGeo, lockTriggerMat);
          lockTriggerMesh.position.set(0, -railHeight * 0.2, slideDir === 'rear' ? -slideLen / 2 + 0.015 : slideLen / 2 - 0.015);
          railGroup.add(lockTriggerMesh);

          railGroup.userData = {
            isHardware: true,
            partLabel: `Par de Corrediças Telescópicas Reforçadas 45kg c/ Trava (${idx === 0 ? 'Dir.' : 'Esq.'}) • Folga 13mm`,
            category: '🔩 Ferragens de Gaveteiros e Bandejas'
          };
          drawerBodyGroup.add(railGroup);
        });
      } else if (renderSideSlides) {
        // Deslizamento Transversal: corrediças na frente e atrás alojadas no vão de 13mm
        const slideLen = Math.min(dW, Math.max(0.05, cabInnerW - DEPTH_CLEARANCE));
        const slideOffsetInBodyX = extendSlideTrayToBackEnd ? (cabCenterX - trayCenterX) : 0;
        [-1, 1].forEach((dir, idx) => {
          const railGroup = new THREE.Group();
          railGroup.name = `TelescopicSlide_${dir === -1 ? 'Rear' : 'Front'}`;

          const posZ = dir * (dL / 2 + SLIDE_CLEARANCE_PER_SIDE / 2 - 0.0005);
          railGroup.position.set(slideOffsetInBodyX, railY, posZ);

          const railGeo = new THREE.BoxGeometry(slideLen, railHeight, railThickness);
          const railMesh = new THREE.Mesh(railGeo, railMat);
          railGroup.add(railMesh);

          const grooveGeo = new THREE.BoxGeometry(slideLen, railHeight * 0.35, 0.002);
          const grooveMesh = new THREE.Mesh(grooveGeo, railAccentMat);
          grooveMesh.position.set(0, 0, dir * 0.003);
          railGroup.add(grooveMesh);

          railGroup.userData = {
            isHardware: true,
            partLabel: `Par de Corrediças Telescópicas Reforçadas 45kg c/ Trava (${idx === 0 ? 'Trás' : 'Frente'}) • Folga 13mm`,
            category: '🔩 Ferragens de Gaveteiros e Bandejas'
          };
          drawerBodyGroup.add(railGroup);
        });
      }
    } else {
      // Gaveteiro Alto Fechado Convencional — usa tTray na caixa interna da gaveta e tDoor na porta/frente
      const drawerInnerBox: InternalBoxItem = {
        ...box,
        panelTrims: undefined,
        thicknessMm: tTrayMm,
        panelThickness: {
          top: box.panelThickness?.top ?? tTrayMm,
          bottom: box.panelThickness?.bottom ?? tTrayMm,
          left: box.panelThickness?.left ?? tTrayMm,
          right: box.panelThickness?.right ?? tTrayMm,
          front: box.panelThickness?.front ?? tTrayMm,
          rear: box.panelThickness?.rear ?? tTrayMm,
          ...box.panelThickness
        }
      };
      buildHollowBox(drawerBodyGroup, dW, dH, dL, tTray, mat, edgeMat, true, box.id, container, undefined, box.name, drawerInnerBox);

      // Renomeia as peças internas da gaveta mantendo moduleName limpo e identificando-as claramente no hover/corte
      drawerBodyGroup.traverse((child) => {
        if ((child as THREE.Mesh).isMesh && child.userData?.isWoodPart) {
          const pt = child.userData.partType;
          const pThickMm = child.userData.thicknessMm || tTrayMm;
          child.userData.moduleName = box.name;
          child.userData.isDrawerInner = true;
          if (pt === 'bottom') {
            child.userData.partLabel = `${box.name} • Fundo Base da Gaveta (${pThickMm}mm)`;
          } else if (pt === 'left') {
            child.userData.partLabel = `${box.name} • Lateral Esquerda da Gaveta (${pThickMm}mm)`;
          } else if (pt === 'right') {
            child.userData.partLabel = `${box.name} • Lateral Direita da Gaveta (${pThickMm}mm)`;
          } else if (pt === 'front') {
            child.userData.partLabel = `${box.name} • Contra-Frente Interna da Gaveta (${pThickMm}mm)`;
          } else if (pt === 'rear') {
            child.userData.partLabel = `${box.name} • Parede Traseira da Gaveta (${pThickMm}mm)`;
          }
        }
      });

      // Frente externa da gaveta e puxador náutico na direção correspondente (puxador opcional, padrão true)
      const hasHandle = box.drawerHandle ?? true;

      if (slideDir === 'rear') {
        addPanel(
          drawerGroup,
          w - 0.008,
          h - 0.008,
          tDoor,
          0,
          0,
          -l / 2 - tDoor / 2,
          mat,
          edgeMat,
          box.id,
          container,
          `${box.name} • Frente Externa Gaveta (${tDoorMm}mm)`,
          { thicknessMm: tDoorMm, woodMaterial: woodMat, moduleName: box.name, partType: 'door', material: `${woodMat} ${tDoorMm}mm` }
        );
        if (hasHandle) {
          const handleGroup = createDrawerHandleGroup(dW, 'rear', 0, 0, -l / 2 - tDoor, box, container);
          drawerGroup.add(handleGroup);
        }
      } else if (slideDir === 'front') {
        addPanel(
          drawerGroup,
          w - 0.008,
          h - 0.008,
          tDoor,
          0,
          0,
          l / 2 + tDoor / 2,
          mat,
          edgeMat,
          box.id,
          container,
          `${box.name} • Frente Externa Gaveta (${tDoorMm}mm)`,
          { thicknessMm: tDoorMm, woodMaterial: woodMat, moduleName: box.name, partType: 'door', material: `${woodMat} ${tDoorMm}mm` }
        );
        if (hasHandle) {
          const handleGroup = createDrawerHandleGroup(dW, 'front', 0, 0, l / 2 + tDoor, box, container);
          drawerGroup.add(handleGroup);
        }
      } else if (slideDir === 'left') {
        const doorLeft = box.panelThickness?.door !== undefined ? tDoor : tLeft;
        const doorLeftMm = Math.round(doorLeft * 1000);
        addPanel(
          drawerGroup,
          doorLeft,
          h - 0.008,
          l - 0.008,
          w / 2 + doorLeft / 2,
          0,
          0,
          mat,
          edgeMat,
          box.id,
          container,
          `${box.name} • Frente Externa Gaveta (${doorLeftMm}mm)`,
          { thicknessMm: doorLeftMm, woodMaterial: woodMat, moduleName: box.name, partType: 'door', material: `${woodMat} ${doorLeftMm}mm` }
        );
        if (hasHandle) {
          const handleGroup = createDrawerHandleGroup(dL, 'left', w / 2 + doorLeft, 0, 0, box, container);
          drawerGroup.add(handleGroup);
        }
      } else { // 'right'
        const doorRight = box.panelThickness?.door !== undefined ? tDoor : tRight;
        const doorRightMm = Math.round(doorRight * 1000);
        addPanel(
          drawerGroup,
          doorRight,
          h - 0.008,
          l - 0.008,
          -w / 2 - doorRight / 2,
          0,
          0,
          mat,
          edgeMat,
          box.id,
          container,
          `${box.name} • Frente Externa Gaveta (${doorRightMm}mm)`,
          { thicknessMm: doorRightMm, woodMaterial: woodMat, moduleName: box.name, partType: 'door', material: `${woodMat} ${doorRightMm}mm` }
        );
        if (hasHandle) {
          const handleGroup = createDrawerHandleGroup(dL, 'right', -w / 2 - doorRight, 0, 0, box, container);
          drawerGroup.add(handleGroup);
        }
      }
    }

    drawerGroup.add(drawerBodyGroup);

    // Trava Basculante 180° (3" • 70×50×20 mm, Aço Preto Fosco) — trava a gaveta/bandeja corrediça na carcaça
    {
      const latchMat = new THREE.MeshStandardMaterial({ color: 0x1a1d22, roughness: 0.48, metalness: 0.65 });
      const screwMat = new THREE.MeshStandardMaterial({ color: 0x0f1115, roughness: 0.35, metalness: 0.8 });
      const latchData = {
        isInternalBox: true,
        isHardware: true,
        boxId: box.id,
        boxRoot: container,
        moduleName: box.name,
        partLabel: `${box.name} • Fecho / Trava Basculante 180° (3" Preto Fosco)`,
        profileSpec: 'Fecho Basculante 180° 70×50×20 mm Aço Preto Fosco (entre furos 43 mm)',
        category: '🔩 Fechos & Travas Náuticas'
      };

      const buildPlate = (withHook: boolean, armDir: 1 | -1 = 1) => {
        const g = new THREE.Group();
        // Chapa base 20×50×3 mm
        const plate = new THREE.Mesh(new THREE.BoxGeometry(0.020, 0.050, 0.003), latchMat);
        plate.userData = latchData;
        g.add(plate);
        // 2 parafusos Philips (entre centros ~36 mm)
        [-0.017, 0.017].forEach((sy) => {
          const sc = new THREE.Mesh(new THREE.CylinderGeometry(0.0032, 0.0032, 0.004, 10), screwMat);
          sc.rotation.x = Math.PI / 2;
          sc.position.set(0, sy, 0.0018);
          sc.userData = latchData;
          g.add(sc);
        });
        if (withHook) {
          // Gancho receptor dobrado (aba em U para encaixar a haste de 70 mm)
          const hook = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.024, 0.010), latchMat);
          hook.position.set(armDir * 0.003, -0.003, 0.006);
          hook.userData = latchData;
          g.add(hook);
        } else {
          // Pino pivô + haste basculante vazada 70 mm + pino puxador redondo na ponta
          const pivotPin = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.007, 12), latchMat);
          pivotPin.rotation.x = Math.PI / 2;
          pivotPin.position.set(0, 0, 0.0045);
          pivotPin.userData = latchData;
          g.add(pivotPin);

          const armPivot = new THREE.Group();
          armPivot.position.set(0, 0, 0.0055);
          // Quando fechada trava horizontalmente no gancho; quando aberta gira ~55° para cima
          armPivot.rotation.z = isOpen ? (armDir * 0.95) : 0;

          const armLen = 0.070;
          const armBar = new THREE.Mesh(new THREE.BoxGeometry(armLen, 0.016, 0.003), latchMat);
          armBar.position.set(armDir * (armLen / 2 - 0.006), 0, 0);
          armBar.userData = latchData;
          armPivot.add(armBar);

          // Rasgo central escuro na haste (detalhe visual da fenda)
          const slotMark = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.006, 0.0034), screwMat);
          slotMark.position.set(armDir * 0.024, 0, 0);
          armPivot.add(slotMark);

          // Pino puxador cilíndrico na ponta livre da haste
          const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.010, 12), latchMat);
          knob.rotation.x = Math.PI / 2;
          knob.position.set(armDir * (armLen - 0.010), 0, 0.005);
          knob.userData = latchData;
          armPivot.add(knob);

          g.add(armPivot);
        }
        return g;
      };

      const latchY = isSlideTray
        ? (-h / 2 + tBottom + Math.min(0.045, SLIDE_TRAY_LIP_H * 0.65))
        : (h / 2 - tTop - 0.045);

      // Instala 1 trava basculante 180° em CADA lado (esquerdo e direito da abertura da gaveta)
      ([1, -1] as const).forEach((armDir) => {
        const basePlate = buildPlate(false, armDir);
        const catchPlate = buildPlate(true, armDir);

        if (slideDir === 'rear') {
          const faceZ = -l / 2 - (isSlideTray ? 0.002 : tDoor + 0.002);
          basePlate.rotation.y = Math.PI;
          basePlate.position.set(armDir * (w / 2 - 0.014), latchY, faceZ);
          catchPlate.rotation.y = Math.PI;
          catchPlate.position.set(armDir * (w / 2 - 0.068), latchY, faceZ);
        } else if (slideDir === 'front') {
          const faceZ = l / 2 + (isSlideTray ? 0.002 : tDoor + 0.002);
          basePlate.position.set(-armDir * (w / 2 - 0.014), latchY, faceZ);
          catchPlate.position.set(-armDir * (w / 2 - 0.068), latchY, faceZ);
        } else if (slideDir === 'left') {
          const doorLeft = box.panelThickness?.door !== undefined ? tDoor : tLeft;
          const faceX = w / 2 + (isSlideTray ? 0.002 : doorLeft + 0.002);
          basePlate.rotation.y = Math.PI / 2;
          basePlate.position.set(faceX, latchY, armDir * (l / 2 - 0.014));
          catchPlate.rotation.y = Math.PI / 2;
          catchPlate.position.set(faceX, latchY, armDir * (l / 2 - 0.068));
        } else {
          const doorRight = box.panelThickness?.door !== undefined ? tDoor : tRight;
          const faceX = -w / 2 - (isSlideTray ? 0.002 : doorRight + 0.002);
          basePlate.rotation.y = -Math.PI / 2;
          basePlate.position.set(faceX, latchY, -armDir * (l / 2 - 0.014));
          catchPlate.rotation.y = -Math.PI / 2;
          catchPlate.position.set(faceX, latchY, -armDir * (l / 2 - 0.068));
        }

        container.add(basePlate);
        drawerGroup.add(catchPlate);
      });
    }

    // Hitbox da gaveta quando estendida para fora
    const drawerHitGeo = new THREE.BoxGeometry(dW, dH, dL);
    const drawerHitMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false
    });
    const drawerHitMesh = new THREE.Mesh(drawerHitGeo, drawerHitMat);
    drawerHitMesh.name = '__box_hitbox';
    drawerHitMesh.position.set(trayCenterX, 0, trayCenterZ);
    drawerHitMesh.userData = {
      isInternalBoxHitbox: true,
      isInternalBox: true,
      boxId: box.id,
      boxRoot: container
    };
    drawerGroup.add(drawerHitMesh);

    container.add(drawerGroup);
  }
}
