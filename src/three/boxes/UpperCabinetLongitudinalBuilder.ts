import * as THREE from 'three';
import { addPanel } from './BoxGeometryHelpers';
import { UpperCabinetContext } from './UpperCabinetContext';
import { GasStrutBuilder } from './accessories/GasStrutBuilder';

export class UpperCabinetLongitudinalBuilder {
  buildLongitudinalCabinet(ctx: UpperCabinetContext) {
    const {
      container,
      upperGroup,
      box,
      side,
      boxWM,
      boxLM,
      cabinetH,
      cabinetCenterY,
      t,
      tMm,
      doorT,
      doorTMm,
      woodMat,
      cabinetUserData,
      cabinetMat,
      edgeMat,
      offsetM,
      depthOffsetM,
      positionMode,
      behindOffsetM,
      transverseMode,
      besideSide,
      besideOffsetM,
      closure,
      hasDoors,
      isSlidingDoors,
      isDrawer,
      numShelves,
      shelfDoorDiscountM,
      shelfDoorDiscountMm,
      isOpen,
      isSelected,
      innerH,
      interiorBottomY,
      backY,
      hasBasePanel
    } = ctx;

    // --- ARMARIO LONGITUDINAL (LATERAL ESQUERDA OU LATERAL DIREITA) ---
    // Profundidade (avanço da parede para o centro da van, eixo X):
    const maxDepthMm = Math.max(Math.round(boxWM * 1000), 1000);
    const depthMm = Math.max(50, Math.min(maxDepthMm, box.upperCabinetDepthMm ?? 250));
    const cabinetDepthM = depthMm / 1000;

    // Comprimento útil ao longo da van (eixo Z) com redução independente na frente e atrás:
    const boxLMm = Math.max(100, Math.round(boxLM * 1000));
    const hasTrimFields = box.upperCabinetTrimStartMm !== undefined || box.upperCabinetTrimEndMm !== undefined;
    const trimStartMm = positionMode === 'on_box' ? Math.max(0, Math.min(boxLMm - 100, box.upperCabinetTrimStartMm ?? 0)) : 0;
    const trimEndMm = positionMode === 'on_box' ? Math.max(0, Math.min(boxLMm - 100 - trimStartMm, box.upperCabinetTrimEndMm ?? 0)) : 0;
    const useTrimMode = positionMode === 'on_box' && (hasTrimFields || box.upperCabinetWidthMm === undefined);
    const maxLMm = positionMode === 'behind_box' ? Math.max(boxLMm, 1800) : boxLMm;
    const lengthMm = useTrimMode
      ? Math.max(100, boxLMm - trimStartMm - trimEndMm)
      : Math.max(100, Math.min(maxLMm, box.upperCabinetWidthMm ?? boxLMm));
    const cabinetLengthM = lengthMm / 1000;

    let cabinetCenterX = side === 'left'
      ? (boxWM / 2 - cabinetDepthM / 2 - depthOffsetM)
      : (-boxWM / 2 + cabinetDepthM / 2 + depthOffsetM);

    if (transverseMode === 'beside_box') {
      if (side === 'left') {
        // Face lateral esquerda (+X). O corredor fica em -X (além da face interna -boxWM/2):
        cabinetCenterX = (besideSide === 'outer')
          ? (boxWM / 2 + cabinetDepthM / 2 + besideOffsetM)
          : (-boxWM / 2 - cabinetDepthM / 2 - besideOffsetM);
      } else {
        // Face lateral direita (-X). O corredor fica em +X (além da face interna +boxWM/2):
        cabinetCenterX = (besideSide === 'outer')
          ? (-boxWM / 2 - cabinetDepthM / 2 - besideOffsetM)
          : (boxWM / 2 + cabinetDepthM / 2 + besideOffsetM);
      }
    }

    // Se houver redução por ambos os lados (ou 0 e 0), alinha exatamente no intervalo [-boxLM/2 + trimEnd, +boxLM/2 - trimStart]
    let cabinetCenterZ = useTrimMode
      ? ((trimEndMm - trimStartMm) / 2000)
      : ((boxLM / 2 - cabinetLengthM / 2) - offsetM);
    if (positionMode === 'behind_box') {
      // A face frontal do aéreo encosta na face traseira da caixa base (-boxLM / 2) menos o recuo para trás
      cabinetCenterZ = (-boxLM / 2 - cabinetLengthM / 2) - behindOffsetM;
    }

    upperGroup.position.set(cabinetCenterX, cabinetCenterY, cabinetCenterZ);

    const jointStyle = box.upperCabinetJointStyle || 'sides_outside';
    const backCoverMode = box.upperCabinetBackCoverMode || (jointStyle === 'back_over_all' ? 'overlay_all' : 'inset');
    const isBackOverlay = backCoverMode === 'overlay_all' || jointStyle === 'back_over_all';
    const isTopBottomCap = jointStyle === 'top_bottom_cap';

    const innerL = cabinetLengthM - 2 * t;
    const innerD = cabinetDepthM - t;

    // Se o fundo (encostado na parede lateral) for sobreposto (overlay_all), ele fecha todas as bordas naquela face,
    // portanto as laterais (-Z/+Z), o tampo e a base têm profundidade innerD (cabinetDepthM - t) e deslocam na direção do corredor:
    const sideAndCapDepth = isBackOverlay ? innerD : cabinetDepthM;
    const sideAndCapX = isBackOverlay ? (side === 'left' ? -t / 2 : t / 2) : 0;

    // Se 'top_bottom_cap' (em cima e embaixo maiores), o tampo e a base têm comprimento total cabinetLengthM,
    // e as paredes de fechamento (-Z/+Z) ficam entre o tampo e a base (altura innerH, centradas em backY).
    // Se 'sides_outside' (laterais maiores), as paredes -Z/+Z têm altura total cabinetH, e o tampo/base têm comprimento innerL.
    const sideHeight = isTopBottomCap ? innerH : cabinetH;
    const sideCenterY = isTopBottomCap ? backY : 0;
    const capLength = isTopBottomCap ? cabinetLengthM : innerL;

    // 1. Fechamento Traseiro (-Z) 15mm
    addPanel(
      upperGroup,
      sideAndCapDepth,
      sideHeight,
      t,
      sideAndCapX,
      sideCenterY,
      -cabinetLengthM / 2 + t / 2,
      cabinetMat,
      edgeMat,
      box.id,
      container,
      `${box.name} • Armário Aéreo (${side === 'left' ? 'Esq.' : 'Dir.'}) Fechamento Traseiro (${Math.round(sideAndCapDepth * 1000)}×${Math.round(sideHeight * 1000)}mm)`,
      cabinetUserData
    );

    // 2. Fechamento Dianteiro (+Z) 15mm
    addPanel(
      upperGroup,
      sideAndCapDepth,
      sideHeight,
      t,
      sideAndCapX,
      sideCenterY,
      cabinetLengthM / 2 - t / 2,
      cabinetMat,
      edgeMat,
      box.id,
      container,
      `${box.name} • Armário Aéreo (${side === 'left' ? 'Esq.' : 'Dir.'}) Fechamento Frontal (${Math.round(sideAndCapDepth * 1000)}×${Math.round(sideHeight * 1000)}mm)`,
      cabinetUserData
    );

    // 3. Tampo Superior (Teto) 15mm
    addPanel(
      upperGroup,
      sideAndCapDepth,
      t,
      capLength,
      sideAndCapX,
      cabinetH / 2 - t / 2,
      0,
      cabinetMat,
      edgeMat,
      box.id,
      container,
      `${box.name} • Armário Aéreo (${side === 'left' ? 'Esq.' : 'Dir.'}) Tampo Teto (${Math.round(sideAndCapDepth * 1000)}×${Math.round(capLength * 1000)}mm)`,
      cabinetUserData
    );

    // 4. Base Inferior 15mm
    if (hasBasePanel) {
      addPanel(
        upperGroup,
        sideAndCapDepth,
        t,
        capLength,
        sideAndCapX,
        -cabinetH / 2 + t / 2,
        0,
        cabinetMat,
        edgeMat,
        box.id,
        container,
        `${box.name} • Armário Aéreo (${side === 'left' ? 'Esq.' : 'Dir.'}) Base Inferior (${Math.round(sideAndCapDepth * 1000)}×${Math.round(capLength * 1000)}mm)`,
        cabinetUserData
      );
    }

    // 5. Fundo encostado na lataria lateral (X) — Embutido nas 4 partes vs Sobreposto fechando as 5 partes
    const backX = side === 'left' ? (cabinetDepthM / 2 - t / 2) : (-cabinetDepthM / 2 + t / 2);
    const backL = isBackOverlay ? cabinetLengthM : innerL;
    const backH = isBackOverlay ? cabinetH : innerH;
    const backPanelY = isBackOverlay ? 0 : backY;
    const backLabel = isBackOverlay
      ? `${box.name} • Armário Aéreo (${side === 'left' ? 'Esq.' : 'Dir.'}) Tampo de Fundo Sobreposto (${Math.round(backL * 1000)}×${Math.round(backH * 1000)}mm)`
      : `${box.name} • Armário Aéreo (${side === 'left' ? 'Esq.' : 'Dir.'}) Fundo Embutido (${Math.round(backL * 1000)}×${Math.round(backH * 1000)}mm)`;
    addPanel(
      upperGroup,
      t,
      backH,
      backL,
      backX,
      backPanelY,
      0,
      cabinetMat,
      edgeMat,
      box.id,
      container,
      backLabel,
      cabinetUserData
    );

    // 6. Prateleiras Internas (com desconto frontal para as portas/trilhos e encostadas no fundo)
    const shelfSpacing = innerH / (numShelves + 1);
    const getShelfY = (s: number) => {
      const customMm = box.upperCabinetShelfHeightsMm?.[s - 1];
      if (typeof customMm === 'number' && Number.isFinite(customMm)) {
        return interiorBottomY + Math.max(0.03, Math.min(innerH - 0.03, customMm / 1000));
      }
      return interiorBottomY + s * shelfSpacing;
    };
    if (!isDrawer && numShelves > 0) {
      const shelfDepthM = Math.max(0.05, innerD - shelfDoorDiscountM);
      // O fundo do armário (face interna) encostado na lataria lateral está em:
      // side === 'left' ? (+cabinetDepthM / 2 - t) : (-cabinetDepthM / 2 + t)
      // A prateleira encosta no fundo e termina recuada da frente (corredor) por shelfDoorDiscountM.
      // Centro da prateleira no eixo X:
      const shelfX = (side === 'left')
        ? (-t + shelfDoorDiscountM) / 2
        : (t - shelfDoorDiscountM) / 2;

      for (let s = 1; s <= numShelves; s++) {
        const shelfY = getShelfY(s);
        addPanel(
          upperGroup,
          shelfDepthM,
          t,
          innerL,
          shelfX,
          shelfY,
          0,
          cabinetMat,
          edgeMat,
          box.id,
          container,
          `${box.name} • Armário Aéreo (${side === 'left' ? 'Esq.' : 'Dir.'}) Prateleira #${s} (${Math.round(shelfDepthM * 1000)}×${Math.round(innerL * 1000)}mm)`,
          {
            ...cabinetUserData,
            isUpperCabinetShelf: true,
            shelfIndex: s,
            doorDiscountMm: Math.round(shelfDoorDiscountM * 1000)
          }
        );
      }
    }

    // 7. Fechamento Frontal: Portas de Correr vs Porta Basculante vs Nicho Aberto
    const frontX = side === 'left' ? (-cabinetDepthM / 2) : (cabinetDepthM / 2);
    if (isSlidingDoors) {
      // ─── PORTAS DE CORRER BIPARTIDAS (2 FOLHAS CENTRAIS C/ TRILHOS) ───
      const slidingGroup = new THREE.Group();
      slidingGroup.name = `UpperCabinetSlidingDoors_${box.id}_${side}`;

      // Transpasse central padrão (30mm)
      const overlap = 0.030;
      const leafL = (innerL + overlap) / 2;
      const leafH = Math.max(0.08, innerH - 0.008);
      const corridorDir = side === 'left' ? -1 : 1;
      const centerY = interiorBottomY + innerH / 2;

      const doorUserData = {
        ...cabinetUserData,
        partType: 'door',
        thicknessMm: doorTMm,
        material: `${woodMat} ${doorTMm}mm Impermeabilizado`
      };

      // Posições no eixo longitudinal Z quando fechado:
      // Folha 1 (Traseira, -Z): cobre de -innerL / 2 até +overlap / 2
      const leaf1ClosedZ = -innerL / 4 + overlap / 4;
      // Folha 2 (Dianteira, +Z): cobre de -overlap / 2 até +innerL / 2
      const leaf2ClosedZ = innerL / 4 - overlap / 4;

      // Posições no eixo X dos trilhos paralelos (folha 2 externa rente à face do armário, folha 1 interna deslizando por trás):
      // A folha 2 (externa) tem sua face externa exatamente no plano frontX (rente ao armário):
      const leaf2X = frontX - corridorDir * (doorT / 2);
      // A folha 1 (interna) fica recuada para dentro do armário com folga de 2mm para correr livre:
      const leaf1X = frontX - corridorDir * (doorT * 1.5 + 0.002);

      // Deslocamento de abertura no trilho:
      // 'left': Folha 1 desliza sobre a Folha 2 liberando o lado traseiro;
      // 'right': Folha 2 desliza sobre a Folha 1 liberando o lado dianteiro;
      // 'closed': ambas fechadas.
      const slidingSide = box.upperCabinetSlidingSide ?? (isOpen ? 'right' : 'closed');
      const slideDistanceZ = leaf2ClosedZ - leaf1ClosedZ;
      const leaf1Z = slidingSide === 'left' ? (leaf1ClosedZ + slideDistanceZ) : leaf1ClosedZ;
      const leaf2Z = slidingSide === 'right' ? (leaf2ClosedZ - slideDistanceZ) : leaf2ClosedZ;

      // ── FOLHA 1 (Traseira - Trilho Interno) ──
      const leaf1Group = new THREE.Group();
      leaf1Group.name = `UpperCabinetSlidingDoor1_${box.id}_${side}`;
      addPanel(
        leaf1Group,
        doorT,
        leafH,
        leafL,
        leaf1X,
        centerY,
        leaf1Z,
        cabinetMat,
        edgeMat,
        box.id,
        container,
        `${box.name} • Armário Aéreo (${side === 'left' ? 'Esq.' : 'Dir.'}) Porta de Correr (#1) (${Math.round(leafL * 1000)}×${Math.round(leafH * 1000)}mm)`,
        doorUserData
      );

      // Puxador concha embutido náutico Folha 1
      const pullGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.002, 24);
      pullGeo.rotateZ(Math.PI / 2);
      const pullMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.85, roughness: 0.2 });
      const pull1Mesh = new THREE.Mesh(pullGeo, pullMat);
      pull1Mesh.position.set(
        leaf1X + corridorDir * (doorT / 2 + 0.0005),
        centerY,
        leaf1Z - leafL / 2 + 0.05
      );
      pull1Mesh.userData = {
        isHardware: true,
        partLabel: 'Puxador Concha Embutido Náutico (Folha 1)',
        category: '🔩 Ferragens Marítimas & Camper'
      };
      leaf1Group.add(pull1Mesh);
      slidingGroup.add(leaf1Group);

      // ── FOLHA 2 (Dianteira - Móvel, corre no Trilho Externo) ──
      const leaf2Group = new THREE.Group();
      leaf2Group.name = `UpperCabinetSlidingDoor2_${box.id}_${side}`;
      addPanel(
        leaf2Group,
        doorT,
        leafH,
        leafL,
        leaf2X,
        centerY,
        leaf2Z,
        cabinetMat,
        edgeMat,
        box.id,
        container,
        `${box.name} • Armário Aéreo (${side === 'left' ? 'Esq.' : 'Dir.'}) Porta de Correr (#2) (${Math.round(leafL * 1000)}×${Math.round(leafH * 1000)}mm)`,
        doorUserData
      );

      // Puxador concha embutido náutico Folha 2
      const pull2Mesh = new THREE.Mesh(pullGeo, pullMat);
      pull2Mesh.position.set(
        leaf2X + corridorDir * (doorT / 2 + 0.0005),
        centerY,
        leaf2Z + leafL / 2 - 0.05
      );
      pull2Mesh.userData = {
        isHardware: true,
        partLabel: 'Puxador Concha Embutido Náutico (Folha 2)',
        category: '🔩 Ferragens Marítimas & Camper'
      };
      leaf2Group.add(pull2Mesh);

      // Trava Náutica Trava-Porta de Correr
      const lockGeo = new THREE.BoxGeometry(0.008, 0.020, 0.016);
      const lockMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.2 });
      const lockMesh = new THREE.Mesh(lockGeo, lockMat);
      lockMesh.position.set(
        leaf2X + corridorDir * (doorT / 2 + 0.004),
        centerY - leafH / 2 + 0.03,
        leaf2Z - leafL / 2 + 0.02
      );
      lockMesh.userData = {
        isHardware: true,
        partLabel: 'Trava Náutica para Porta de Correr (Anti-Abertura)',
        category: '🔩 Ferragens Marítimas & Camper'
      };
      leaf2Group.add(lockMesh);
      slidingGroup.add(leaf2Group);

      // Trilho Duplo Superior e Inferior em Alumínio Anodizado
      const trackMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.25 });
      const trackThickness = 0.008;
      const trackDepth = doorT * 2 + 0.004;
      [-1, 1].forEach((dirY) => {
        const trackY = dirY === 1 ? (cabinetH / 2 - t - trackThickness / 2) : (interiorBottomY + trackThickness / 2);
        const trackGeo = new THREE.BoxGeometry(trackDepth, trackThickness, innerL);
        const trackMesh = new THREE.Mesh(trackGeo, trackMat);
        trackMesh.position.set(frontX - corridorDir * (trackDepth / 2), trackY, 0);
        trackMesh.userData = {
          isHardware: true,
          partLabel: `Trilho Duplo Alumínio para Portas de Correr (${dirY === 1 ? 'Superior' : 'Inferior'})`,
          category: '🔩 Ferragens Marítimas & Camper'
        };
        slidingGroup.add(trackMesh);
      });

      upperGroup.add(slidingGroup);
    } else if (hasDoors) {
      const doorL = cabinetLengthM - 0.006;
      const doorH = cabinetH - 0.006;
      const doorX = frontX + (side === 'left' ? -doorT / 2 : doorT / 2);

      // Eixo pivotante superior para porta basculante
      const doorPivot = new THREE.Group();
      doorPivot.name = `UpperCabinetDoorPivot_${box.id}_${side}`;
      doorPivot.position.set(doorX, cabinetH / 2, 0);

      const openAngle = Math.PI * 0.42; // ~75 graus basculante para cima
      if (isOpen) {
        // Se o armário está no lado esquerdo (+X), abrir para o corredor (-X) requer rotZ negativo
        // Se está no lado direito (-X), abrir para o corredor (+X) requer rotZ positivo
        doorPivot.rotation.z = side === 'left' ? -openAngle : openAngle;
      }

      addPanel(
        doorPivot,
        doorT,
        doorH,
        doorL,
        0,
        -doorH / 2,
        0,
        cabinetMat,
        edgeMat,
        box.id,
        container,
        `${box.name} • Armário Aéreo (${side === 'left' ? 'Esq.' : 'Dir.'}) Porta c/ Trava (${Math.round(doorL * 1000)}×${Math.round(doorH * 1000)}×${doorTMm}mm)`,
        {
          ...cabinetUserData,
          partType: 'door',
          thicknessMm: doorTMm,
          material: `${woodMat} ${doorTMm}mm Impermeabilizado`
        }
      );

      // Dobradiça articuladora superior contínua
      const hingeGeo = new THREE.CylinderGeometry(0.005, 0.005, doorL * 0.94, 12);
      hingeGeo.rotateX(Math.PI / 2);
      const hingeMat = new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        metalness: 0.85,
        roughness: 0.25
      });
      const hingeMesh = new THREE.Mesh(hingeGeo, hingeMat);
      hingeMesh.position.set(0, 0, 0);
      hingeMesh.userData = { isHardware: true, partLabel: 'Dobradiça Articulador Superior para Aéreo', category: '🔩 Ferragens Marítimas & Camper' };
      doorPivot.add(hingeMesh);

      // Botão Push-Lock Náutico apontando em X na parte inferior da porta
      const knobGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.018, 20);
      knobGeo.rotateZ(Math.PI / 2);
      const knobMat = new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        metalness: 0.95,
        roughness: 0.15
      });
      const knobMesh = new THREE.Mesh(knobGeo, knobMat);
      knobMesh.position.set(
        side === 'left' ? (-doorT / 2 - 0.009) : (doorT / 2 + 0.009),
        -doorH + 0.04,
        cabinetLengthM / 2 - 0.05
      );
      knobMesh.userData = {
        isHardware: true,
        partLabel: 'Botão Trava Push-Lock Náutico Cromado',
        category: '🔩 Ferragens Marítimas & Camper'
      };
      doorPivot.add(knobMesh);

      // 2× Pistões a Gás Pneumáticos 80N (esquerdo e direito) ligando a lateral interna à porta
      const dDoor = Math.min(doorH * 0.45, 0.14);
      const insetFromFront = 0.095;
      const yBase = cabinetH / 2 - Math.min(doorH * 0.68, 0.22);
      const endOffsetZ = cabinetLengthM / 2 - t - 0.014;
      const doorNormal = new THREE.Vector3(side === 'left' ? 1 : -1, 0, 0).applyEuler(doorPivot.rotation);
      [-endOffsetZ, endOffsetZ].forEach((endZ) => {
        const pDoor = new THREE.Vector3(side === 'left' ? doorT / 2 : -doorT / 2, -dDoor, endZ)
          .applyEuler(doorPivot.rotation)
          .add(doorPivot.position);
        const pBase = new THREE.Vector3(
          frontX + (side === 'left' ? t + insetFromFront : -t - insetFromFront),
          yBase,
          endZ
        );
        const baseNormal = new THREE.Vector3(0, 0, endZ > 0 ? -1 : 1);
        const gasStrut = GasStrutBuilder.createGasStrutBetweenPoints(box, pBase, pDoor, {
          forceN: 80,
          label: 'Pistão a Gás Pneumático 80N para Porta Basculante',
          isOpen,
          baseNormal,
          doorNormal
        });
        upperGroup.add(gasStrut);
      });

      upperGroup.add(doorPivot);
    } else {
      const lipH = 0.025;
      const lipY = interiorBottomY + lipH / 2;
      const lipX = frontX + (side === 'left' ? doorT / 2 : -doorT / 2);
      const lipUserData = {
        ...cabinetUserData,
        thicknessMm: doorTMm,
        material: `${woodMat} ${doorTMm}mm Impermeabilizado`
      };

      // Friso anti-queda na base inferior do nicho aberto
      addPanel(
        upperGroup,
        doorT,
        lipH,
        innerL,
        lipX,
        lipY,
        0,
        cabinetMat,
        edgeMat,
        box.id,
        container,
        `${box.name} • Armário Aéreo (${side === 'left' ? 'Esq.' : 'Dir.'}) Friso Anti-Queda Base (25×${doorTMm}mm)`,
        lipUserData
      );

      // Friso anti-queda (beradinha) em TODAS as prateleiras do nicho aberto
      if (!isDrawer && numShelves > 0) {
        for (let s = 1; s <= numShelves; s++) {
          const shelfY = getShelfY(s);
          const shelfLipY = shelfY + t / 2 + lipH / 2;
          addPanel(
            upperGroup,
            doorT,
            lipH,
            innerL,
            lipX,
            shelfLipY,
            0,
            cabinetMat,
            edgeMat,
            box.id,
            container,
            `${box.name} • Armário Aéreo (${side === 'left' ? 'Esq.' : 'Dir.'}) Friso Anti-Queda Prateleira #${s} (25×${doorTMm}mm)`,
            {
              ...lipUserData,
              isUpperCabinetShelfLip: true,
              shelfIndex: s
            }
          );
        }
      }
    }
  }
}
