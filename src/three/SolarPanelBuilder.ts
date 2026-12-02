import * as THREE from 'three';
import { MaterialLibrary } from './Materials';

/**
 * Construtor 3D Hiper-Realista de Painéis Solares (Flexíveis e com Moldura de Alumínio)
 * Suporta:
 * 1. Painéis com Estrutura/Moldura de Alumínio: Perfis perimetrais anodizados (prata ou preto),
 *    vidro solar temperado antirreflexo, células monocristalinas com corte chanfrado, barramentos condutores,
 *    grampos de fixação Z laterais, caixa de junção e cabos MC4.
 * 2. Painéis Flexíveis: Laminado de ETFE, ilhoses metálicos vazados, presilhas mecânicas,
 *    caixa de junção e cabos solares com conectores MC4.
 */
export interface PanelCorkSides {
  left?: boolean;
  right?: boolean;
  front?: boolean;
  rear?: boolean;
}

export class SolarPanelBuilder {
  static createFlexiblePanelMesh(
    width: number,
    length: number,
    thickness: number,
    labelText?: string,
    panelSpecs?: any,
    corkSides?: PanelCorkSides
  ): THREE.Group {
    // Se a placa foi solicitada na orientação transversal (width > length),
    // construímos na geometria física original (lado menor em X, lado maior em Z)
    // e rotacionamos o conjunto inteiro em 90° no eixo Y, mantendo o tamanho real das células,
    // molduras/ilhoses e caixa de junção inalterados!
    if (width > length) {
      const rotatedCorkSides = corkSides ? {
        left: corkSides.front !== false,
        right: corkSides.rear !== false,
        front: corkSides.right !== false,
        rear: corkSides.left !== false
      } : undefined;
      const innerPanel = this.createFlexiblePanelMesh(length, width, thickness, labelText, panelSpecs, rotatedCorkSides);
      const wrapperGroup = new THREE.Group();
      wrapperGroup.name = labelText || "SolarPanel_Transverse";
      wrapperGroup.userData = {
        ...innerPanel.userData,
        electricalRoot: wrapperGroup
      };
      innerPanel.rotation.y = Math.PI / 2;
      wrapperGroup.add(innerPanel);
      return wrapperGroup;
    }

    const mats = MaterialLibrary.materials;
    const panelGroup = new THREE.Group();

    const hasFrame = Boolean(panelSpecs?.hasAluminumFrame);
    const frameProfileMm = Number(panelSpecs?.frameProfileMm) || 30;
    const frameWidthMm = Number(panelSpecs?.frameWidthMm) || 30;
    const frameH = frameProfileMm / 1000;
    const frameW = frameWidthMm / 1000;
    const frameColor = panelSpecs?.frameColor || 'silver';
    const effectiveThickness = hasFrame ? frameH : thickness;

    panelGroup.name = labelText || (hasFrame ? "FramedSolarPanel" : "FlexibleSolarPanel");

    const powerW = panelSpecs?.powerWatts || (width > 0.7 ? 200 : 100);
    const weight = panelSpecs?.weightKg || (hasFrame ? 8.5 : (width > 0.7 ? 4.0 : 1.8));
    const frameColorLabel = frameColor === 'black' ? 'Preto Anodizado' : 'Prata Anodizado';
    const label = panelSpecs?.name || labelText || (hasFrame ? `Painel Solar com Moldura ${powerW}W` : `Painel Solar Flexível ${powerW}W`);

    const panelUserData = {
      isElectrical: true,
      isElectricalRoot: true,
      isPanel: true,
      isSolarPanel: true,
      hasAluminumFrame: hasFrame,
      frameProfileMm: hasFrame ? frameProfileMm : 0,
      frameColor: hasFrame ? frameColor : undefined,
      electricalType: 'panel' as const,
      name: label,
      category: 'Geração Solar Fotovoltaica',
      voltage: `Voc: ${panelSpecs?.voc || 18}V | Vmp: ${panelSpecs?.vmp || 15}V`,
      current: `Imp: ${panelSpecs?.imp || 6.67}A | Isc: ${panelSpecs?.isc || 7.32}A`,
      power: `${powerW}Wp (${weight} kg)`,
      efficiency: `${panelSpecs?.efficiencyPercent || 22.3}% • ${panelSpecs?.cellType || 'Silício Monocristalino'}`,
      material: hasFrame
        ? `Moldura Alumínio (${frameProfileMm}mm, ${frameColorLabel}) • ${Math.round(width * 1000)} × ${Math.round(length * 1000)} mm`
        : `${panelSpecs?.material || 'ETFE Flexível'} • ${Math.round(width * 1000)} × ${Math.round(length * 1000)} mm`,
      purpose: hasFrame
        ? 'Painel fotovoltaico estruturado com moldura perimetral de alumínio anodizado e vidro temperado para captação solar'
        : 'Painel fotovoltaico flexível com células monocristalinas para captação solar e recarga do banco LiFePO4',
      features: panelSpecs?.features || (hasFrame ? [
        `${powerW}W Potência Nominal`,
        `Moldura Perimetral Alumínio ${frameProfileMm}mm (${frameColorLabel})`,
        'Vidro Solar Temperado Antirreflexo',
        'Caixa de Junção IP67 com Conectores MC4'
      ] : [
        `${powerW}W Potência Nominal`,
        'Células Monocristalinas de Alta Eficiência',
        'Revestimento Polimérico ETFE Ultrarresistente',
        'Caixa de Junção IP67 com Conectores MC4'
      ])
    };

    panelGroup.userData = { ...panelUserData };

    // Hitbox invisível para captura precisa pelo Raycaster no hover do mouse
    const hitGeo = new THREE.BoxGeometry(width, Math.max(0.012, effectiveThickness + 0.008), length);
    const hitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
    const hitMesh = new THREE.Mesh(hitGeo, hitMat);
    hitMesh.name = '__hitbox';
    hitMesh.position.set(0, 0, 0);
    hitMesh.userData = {
      isElectrical: true,
      electricalRoot: panelGroup
    };
    panelGroup.add(hitMesh);

    // ==========================================
    // ESTRUTURA / MOLDURA DE ALUMÍNIO OU LAMINADO
    // ==========================================
    if (hasFrame) {
      // 1. Moldura Perimetral em Alumínio Anodizado (4 perfis extrudados)
      const frameMat = (frameColor === 'black')
        ? mats.aluminumProfileBlack
        : (mats.panelFrame || mats.aluminumProfileSilver);

      // Longarina Lateral Esquerda (-X)
      const sideGeo = new THREE.BoxGeometry(frameW, frameH, length);
      const sideL = new THREE.Mesh(sideGeo, frameMat);
      sideL.position.set(-width / 2 + frameW / 2, 0, 0);
      sideL.castShadow = true;
      sideL.receiveShadow = true;
      sideL.userData = { isBar: false, isFrame: true, label: `Moldura Lateral Alumínio (${frameProfileMm}mm)` };
      panelGroup.add(sideL);

      // Longarina Lateral Direita (+X)
      const sideR = new THREE.Mesh(sideGeo, frameMat);
      sideR.position.set(width / 2 - frameW / 2, 0, 0);
      sideR.castShadow = true;
      sideR.receiveShadow = true;
      sideR.userData = { isBar: false, isFrame: true, label: `Moldura Lateral Alumínio (${frameProfileMm}mm)` };
      panelGroup.add(sideR);

      // Travessa Frontal (+Z)
      const crossW = width - (2 * frameW);
      const crossGeo = new THREE.BoxGeometry(crossW, frameH, frameW);
      const crossF = new THREE.Mesh(crossGeo, frameMat);
      crossF.position.set(0, 0, length / 2 - frameW / 2);
      crossF.castShadow = true;
      crossF.receiveShadow = true;
      crossF.userData = { isBar: false, isFrame: true, label: `Moldura Frontal Alumínio (${frameProfileMm}mm)` };
      panelGroup.add(crossF);

      // Travessa Traseira (-Z)
      const crossR = new THREE.Mesh(crossGeo, frameMat);
      crossR.position.set(0, 0, -length / 2 + frameW / 2);
      crossR.castShadow = true;
      crossR.receiveShadow = true;
      crossR.userData = { isBar: false, isFrame: true, label: `Moldura Traseira Alumínio (${frameProfileMm}mm)` };
      panelGroup.add(crossR);

      // Substrato Backsheet Traseiro Branco (dentro do requadro de alumínio)
      const backsheetGeo = new THREE.BoxGeometry(crossW, 0.0015, length - (2 * frameW));
      const backsheetMesh = new THREE.Mesh(backsheetGeo, mats.panelBacksheet || mats.flexiblePanelSubstrate);
      backsheetMesh.position.set(0, frameH / 2 - 0.006, 0);
      backsheetMesh.castShadow = true;
      backsheetMesh.receiveShadow = true;
      backsheetMesh.userData = {
        isPanel: true,
        isElectrical: true,
        electricalRoot: panelGroup,
        panelLength: length,
        panelWidth: width,
        panelLabel: label,
        spec: `${Math.round(width * 1000)} x ${Math.round(length * 1000)} mm • ${powerW}Wp • ${weight}kg`
      };
      panelGroup.add(backsheetMesh);

      // Vidro Solar Temperado Antirreflexo Frontal
      const glassGeo = new THREE.BoxGeometry(crossW, 0.0032, length - (2 * frameW));
      const glassMesh = new THREE.Mesh(glassGeo, mats.solarCell);
      glassMesh.position.set(0, frameH / 2 - 0.0016, 0);
      glassMesh.receiveShadow = true;
      glassMesh.userData = {
        isPanel: true,
        isElectrical: true,
        electricalRoot: panelGroup
      };
      panelGroup.add(glassMesh);

      // Grampos Z / Presilhas Laterais de Fixação em Alumínio na Bandeja
      const clampGeo = new THREE.BoxGeometry(0.016, 0.008, 0.038);
      const boltGeo = new THREE.CylinderGeometry(0.0035, 0.0035, 0.012, 10);
      const clampPositions = [
        [-width / 2, length * 0.28],
        [-width / 2, -length * 0.28],
        [width / 2, length * 0.28],
        [width / 2, -length * 0.28]
      ];
      clampPositions.forEach(([cx, cz]) => {
        const clampMesh = new THREE.Mesh(clampGeo, mats.grommetMetal || mats.aluminumProfileSilver);
        clampMesh.position.set(cx + (cx < 0 ? -0.004 : 0.004), -frameH / 2 + 0.004, cz);
        panelGroup.add(clampMesh);

        const boltMesh = new THREE.Mesh(boltGeo, mats.eyeletBolt);
        boltMesh.position.set(cx + (cx < 0 ? -0.004 : 0.004), -frameH / 2 + 0.008, cz);
        panelGroup.add(boltMesh);
      });

      // 2. Filetes de Cortiça 1mm sob a moldura de alumínio (Assentamento sobre a Estrutura do Rack)
      const corkMat = mats.corkGasket || mats.flexiblePanelSubstrate;
      const corkThick = 0.001; // 1mm de espessura de cortiça
      const corkY = -frameH / 2 - corkThick / 2;

      const incL = corkSides ? corkSides.left !== false : true;
      const incR = corkSides ? corkSides.right !== false : true;
      const incF = corkSides ? corkSides.front !== false : true;
      const incRear = corkSides ? corkSides.rear !== false : true;

      const corkSideGeo = new THREE.BoxGeometry(frameW, corkThick, length);
      if (incL) {
        const corkL = new THREE.Mesh(corkSideGeo, corkMat);
        corkL.position.set(-width / 2 + frameW / 2, corkY, 0);
        corkL.castShadow = false;
        corkL.userData = {
          isCorkGasket: true,
          barLabel: 'Filete de Cortiça 1mm (Assentamento da Moldura na Estrutura)',
          profileSpec: 'Fita de Cortiça Emborrachada 1mm × 30mm',
          material: 'Cortiça Emborrachada Alta Densidade 1mm',
          purpose: 'Amortecimento de vibrações veiculares e isolamento galvânico entre a moldura de alumínio e o rack de metalon'
        };
        panelGroup.add(corkL);
      }

      if (incR) {
        const corkR = new THREE.Mesh(corkSideGeo, corkMat);
        corkR.position.set(width / 2 - frameW / 2, corkY, 0);
        corkR.castShadow = false;
        corkR.userData = {
          isCorkGasket: true,
          barLabel: 'Filete de Cortiça 1mm (Assentamento da Moldura na Estrutura)',
          profileSpec: 'Fita de Cortiça Emborrachada 1mm × 30mm',
          material: 'Cortiça Emborrachada Alta Densidade 1mm',
          purpose: 'Amortecimento de vibrações veiculares e isolamento galvânico entre a moldura de alumínio e o rack de metalon'
        };
        panelGroup.add(corkR);
      }

      const corkCrossGeo = new THREE.BoxGeometry(crossW, corkThick, frameW);
      if (incF) {
        const corkF = new THREE.Mesh(corkCrossGeo, corkMat);
        corkF.position.set(0, corkY, length / 2 - frameW / 2);
        corkF.castShadow = false;
        corkF.userData = {
          isCorkGasket: true,
          barLabel: 'Filete de Cortiça 1mm (Assentamento da Moldura na Estrutura)',
          profileSpec: 'Fita de Cortiça Emborrachada 1mm × 30mm',
          material: 'Cortiça Emborrachada Alta Densidade 1mm',
          purpose: 'Amortecimento de vibrações veiculares e isolamento galvânico entre a moldura de alumínio e o rack de metalon'
        };
        panelGroup.add(corkF);
      }

      if (incRear) {
        const corkRear = new THREE.Mesh(corkCrossGeo, corkMat);
        corkRear.position.set(0, corkY, -length / 2 + frameW / 2);
        corkRear.castShadow = false;
        corkRear.userData = {
          isCorkGasket: true,
          barLabel: 'Filete de Cortiça 1mm (Assentamento da Moldura na Estrutura)',
          profileSpec: 'Fita de Cortiça Emborrachada 1mm × 30mm',
          material: 'Cortiça Emborrachada Alta Densidade 1mm',
          purpose: 'Amortecimento de vibrações veiculares e isolamento galvânico entre a moldura de alumínio e o rack de metalon'
        };
        panelGroup.add(corkRear);
      }
    } else {
      // 1. Substrato Laminado Polimérico Branco (Base física do painel flexível)
      const baseGeo = new THREE.BoxGeometry(width, thickness, length);
      const baseMesh = new THREE.Mesh(baseGeo, mats.flexiblePanelSubstrate);
      baseMesh.castShadow = true;
      baseMesh.receiveShadow = true;
      baseMesh.userData = {
        isPanel: true,
        isElectrical: true,
        electricalRoot: panelGroup,
        panelLength: length,
        panelWidth: width,
        panelLabel: label,
        spec: `${Math.round(width * 1000)} x ${Math.round(length * 1000)} mm • ${powerW}Wp • ${weight}kg`
      };
      panelGroup.add(baseMesh);

      // Filetes de Cortiça 1mm sob as bordas do painel flexível (Assentamento sobre a Estrutura)
      const corkMat = mats.corkGasket || mats.flexiblePanelSubstrate;
      const corkThick = 0.001;
      const corkY = -thickness / 2 - corkThick / 2;
      const borderW = 0.030;

      const incL = corkSides ? corkSides.left !== false : true;
      const incR = corkSides ? corkSides.right !== false : true;

      const corkSideGeo = new THREE.BoxGeometry(borderW, corkThick, length);
      if (incL) {
        const corkL = new THREE.Mesh(corkSideGeo, corkMat);
        corkL.position.set(-width / 2 + borderW / 2, corkY, 0);
        corkL.castShadow = false;
        corkL.userData = {
          isCorkGasket: true,
          barLabel: 'Filete de Cortiça 1mm (Assentamento do Painel Flexível)',
          profileSpec: 'Fita de Cortiça Emborrachada 1mm × 30mm',
          material: 'Cortiça Emborrachada Alta Densidade 1mm',
          purpose: 'Proteção contra abrasão por atrito e amortecimento acústico sobre a travessa do rack'
        };
        panelGroup.add(corkL);
      }

      if (incR) {
        const corkR = new THREE.Mesh(corkSideGeo, corkMat);
        corkR.position.set(width / 2 - borderW / 2, corkY, 0);
        corkR.castShadow = false;
        corkR.userData = {
          isCorkGasket: true,
          barLabel: 'Filete de Cortiça 1mm (Assentamento do Painel Flexível)',
          profileSpec: 'Fita de Cortiça Emborrachada 1mm × 30mm',
          material: 'Cortiça Emborrachada Alta Densidade 1mm',
          purpose: 'Proteção contra abrasão por atrito e amortecimento acústico sobre a travessa do rack'
        };
        panelGroup.add(corkR);
      }

      // Lâmina Protetora Superior ETFE Translúcida cobrindo toda a extensão até a borda
      const etfeGeo = new THREE.BoxGeometry(width, 0.0006, length);
      const etfeMesh = new THREE.Mesh(etfeGeo, mats.etfeEncapsulant);
      etfeMesh.position.set(0, thickness / 2 + 0.0008, 0);
      panelGroup.add(etfeMesh);

      // Ilhoses Metálicos Vazados 3D com parafusos de amarração (Somente para painel flexível)
      const eyeletPositions = [
        [-width / 2 + 0.022, length / 2 - 0.022],
        [width / 2 - 0.022, length / 2 - 0.022],
        [-width / 2 + 0.022, -length / 2 + 0.022],
        [width / 2 - 0.022, -length / 2 + 0.022],
        [-width / 2 + 0.022, 0],
        [width / 2 - 0.022, 0]
      ];

      const grommetGeo = new THREE.TorusGeometry(0.0065, 0.0022, 8, 18);
      grommetGeo.rotateX(Math.PI / 2);

      const grommetHoleGeo = new THREE.CylinderGeometry(0.0042, 0.0042, thickness + 0.002, 14);
      const holeMat = new THREE.MeshBasicMaterial({ color: 0x111827 });

      const boltGeo = new THREE.CylinderGeometry(0.0035, 0.0035, 0.008, 12);
      const bracketGeo = new THREE.BoxGeometry(0.022, 0.004, 0.026);

      eyeletPositions.forEach(([gx, gz]) => {
        const holeMesh = new THREE.Mesh(grommetHoleGeo, holeMat);
        holeMesh.position.set(gx, 0, gz);
        panelGroup.add(holeMesh);

        const grommetTop = new THREE.Mesh(grommetGeo, mats.grommetMetal);
        grommetTop.position.set(gx, thickness / 2 + 0.0012, gz);
        panelGroup.add(grommetTop);

        const grommetBottom = new THREE.Mesh(grommetGeo, mats.grommetMetal);
        grommetBottom.position.set(gx, -thickness / 2 - 0.0012, gz);
        panelGroup.add(grommetBottom);

        const bracket = new THREE.Mesh(bracketGeo, mats.eyeletBracket);
        bracket.position.set(gx, thickness / 2 + 0.0038, gz);
        panelGroup.add(bracket);

        const bolt = new THREE.Mesh(boltGeo, mats.eyeletBolt);
        bolt.position.set(gx, thickness / 2 + 0.0075, gz);
        panelGroup.add(bolt);
      });
    }

    // ==========================================
    // 2. CÉLULAS MONOCRISTALINAS E BARRAMENTOS
    // ==========================================
    let cols = 4;
    let rows = 8;
    if (panelSpecs?.cols && panelSpecs?.rows) {
      cols = panelSpecs.cols;
      rows = panelSpecs.rows;
    } else if (panelSpecs?.cellCount === 27) {
      cols = 3;
      rows = 9;
    } else if (panelSpecs?.cellCount === 60) {
      cols = 6;
      rows = 10;
    } else if (panelSpecs?.cellCount === 72) {
      cols = 6;
      rows = 12;
    } else if (panelSpecs?.cellCount === 36) {
      cols = 4;
      rows = 9;
    } else if (panelSpecs?.cellCount === 32) {
      cols = 4;
      rows = 8;
    } else if (width > 0.75 || length > 1.05) {
      cols = 6;
      rows = 10;
    }

    const totalCells = cols * rows;

    const marginX = hasFrame ? (frameW + 0.010) : 0.026;
    const marginTop = hasFrame ? (frameW + 0.014) : 0.048;
    const marginBottom = hasFrame ? (frameW + 0.010) : 0.026;
    const cellGap = 0.0035;

    const activeW = width - (marginX * 2);
    const activeH = length - marginTop - marginBottom;

    const cellW = (activeW - (cellGap * (cols - 1))) / cols;
    const cellH = (activeH - (cellGap * (rows - 1))) / rows;

    // Geometria 3D de cada célula monocristalina com cantos chanfrados (corte de wafer)
    const chamfer = Math.min(cellW, cellH) * 0.12;
    const cellShape = new THREE.Shape();
    const hw = cellW / 2;
    const hh = cellH / 2;

    cellShape.moveTo(-hw + chamfer, hh);
    cellShape.lineTo(hw - chamfer, hh);
    cellShape.lineTo(hw, hh - chamfer);
    cellShape.lineTo(hw, -hh + chamfer);
    cellShape.lineTo(hw - chamfer, -hh);
    cellShape.lineTo(-hw + chamfer, -hh);
    cellShape.lineTo(-hw, -hh + chamfer);
    cellShape.lineTo(-hw, hh - chamfer);
    cellShape.closePath();

    const waferGeo = new THREE.ShapeGeometry(cellShape);
    waferGeo.rotateX(-Math.PI / 2);

    // InstancedMesh de alto desempenho para as células de silício fotovoltaico
    const waferInstanced = new THREE.InstancedMesh(waferGeo, mats.monocrystallineWafer, totalCells);
    waferInstanced.receiveShadow = true;

    // Fitas Condutoras de Circuito Traseiro (Circuitos montados em baixo da placa)
    const busbarsPerCell = 2;
    const totalBusbars = totalCells * busbarsPerCell;
    const busbarGeo = new THREE.BoxGeometry(0.0022, 0.0004, cellH);
    const busbarInstanced = new THREE.InstancedMesh(busbarGeo, mats.silverBusbar, totalBusbars);
    busbarInstanced.castShadow = false;

    const dummy = new THREE.Object3D();
    const dummyBB = new THREE.Object3D();

    const startX = -width / 2 + marginX + cellW / 2;
    const startZ = length / 2 - marginTop - cellH / 2;

    let cellIndex = 0;
    let bbIndex = 0;
    const waferY = hasFrame ? (frameH / 2 - 0.0035) : (thickness / 2 + 0.0004);
    const circuitY = hasFrame ? (frameH / 2 - 0.0055) : (-thickness / 2 - 0.0004);

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cx = startX + c * (cellW + cellGap);
        const cz = startZ - r * (cellH + cellGap);

        // Células de silício fotovoltaico
        dummy.position.set(cx, waferY, cz);
        dummy.updateMatrix();
        waferInstanced.setMatrixAt(cellIndex, dummy.matrix);

        // Fitas condutoras
        const bbOffset = cellW * 0.24;
        dummyBB.position.set(cx - bbOffset, circuitY, cz);
        dummyBB.updateMatrix();
        busbarInstanced.setMatrixAt(bbIndex++, dummyBB.matrix);

        dummyBB.position.set(cx + bbOffset, circuitY, cz);
        dummyBB.updateMatrix();
        busbarInstanced.setMatrixAt(bbIndex++, dummyBB.matrix);

        cellIndex++;
      }
    }

    waferInstanced.instanceMatrix.needsUpdate = true;
    busbarInstanced.instanceMatrix.needsUpdate = true;
    panelGroup.add(waferInstanced);
    panelGroup.add(busbarInstanced);

    // Fitas de interconexão de circuito (Jumpers)
    const jumperGeo = new THREE.BoxGeometry(cellW * 0.52, 0.0004, 0.0024);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cx = startX + c * (cellW + cellGap);
        const czTop = startZ - r * (cellH + cellGap) + cellH / 2;
        const jumper = new THREE.Mesh(jumperGeo, mats.silverBusbar);
        jumper.position.set(cx, circuitY, czTop);
        panelGroup.add(jumper);
      }
    }

    // ==========================================
    // 3. CAIXA DE JUNÇÃO, CABOS E CONECTORES MC4
    // ==========================================
    const jBoxW = 0.082;
    const jBoxH = 0.016;
    const jBoxL = 0.054;
    const jBoxGeo = new THREE.BoxGeometry(jBoxW, jBoxH, jBoxL);
    const jBox = new THREE.Mesh(jBoxGeo, mats.junctionBox);
    const jBoxZ = length / 2 - 0.048;
    const baseBottomY = hasFrame ? (-frameH / 2) : (-thickness / 2);
    jBox.position.set(0, baseBottomY - jBoxH / 2 - 0.0005, jBoxZ);
    jBox.castShadow = true;
    panelGroup.add(jBox);

    const jBoxLidGeo = new THREE.BoxGeometry(jBoxW - 0.004, 0.002, jBoxL - 0.004);
    const jBoxLid = new THREE.Mesh(jBoxLidGeo, mats.junctionBox);
    jBoxLid.position.set(0, baseBottomY - jBoxH - 0.001, jBoxZ);
    panelGroup.add(jBoxLid);

    // Cabos Solares Fotovoltaicos 3D
    const cableR = 0.0024;
    const underY = baseBottomY - 0.014;

    const curveRed = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.022, baseBottomY - 0.008, jBoxZ),
      new THREE.Vector3(-0.055, underY, jBoxZ - 0.025),
      new THREE.Vector3(-0.085, underY - 0.004, jBoxZ - 0.050),
      new THREE.Vector3(-0.105, underY, jBoxZ - 0.025)
    ]);
    const geoCableRed = new THREE.TubeGeometry(curveRed, 16, cableR, 8, false);
    const meshCableRed = new THREE.Mesh(geoCableRed, mats.cableRed);
    panelGroup.add(meshCableRed);

    const curveBlack = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.022, baseBottomY - 0.008, jBoxZ),
      new THREE.Vector3(0.055, underY, jBoxZ - 0.025),
      new THREE.Vector3(0.085, underY - 0.004, jBoxZ - 0.050),
      new THREE.Vector3(0.105, underY, jBoxZ - 0.025)
    ]);
    const geoCableBlack = new THREE.TubeGeometry(curveBlack, 16, cableR, 8, false);
    const meshCableBlack = new THREE.Mesh(geoCableBlack, mats.cableBlack);
    panelGroup.add(meshCableBlack);

    // Conectores MC4
    const mc4Geo = new THREE.CylinderGeometry(0.0062, 0.0062, 0.038, 12);
    mc4Geo.rotateX(Math.PI / 2);

    const mc4Pos = new THREE.Mesh(mc4Geo, mats.mc4Connector);
    mc4Pos.position.set(-0.105, underY, jBoxZ - 0.025);
    panelGroup.add(mc4Pos);

    const mc4Neg = new THREE.Mesh(mc4Geo, mats.mc4Connector);
    mc4Neg.position.set(0.105, underY, jBoxZ - 0.025);
    panelGroup.add(mc4Neg);

    return panelGroup;
  }
}


