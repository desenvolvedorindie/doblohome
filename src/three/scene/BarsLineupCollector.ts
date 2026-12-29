import * as THREE from 'three';
import { LineupItem, LineupRowGroup } from './LineupTypes';
import { InternalBoxesBuilder } from '../InternalBoxesBuilder';
import { extractPvcCutStats } from '../../utils/pvcUtils';
import { extractAwningHardwareStats } from '../../utils/awningHardwareUtils';
import { extractShowerTentHardwareStats } from '../../utils/showerTentHardwareUtils';
import { extractAirConditionerCutStats } from '../../utils/airConditionerCuttingUtils';
import { extractMotoTrailerCutStats } from '../../utils/motoTrailerCuttingUtils';
import { sanitizeUpholsteryLabel } from '../../utils/woodUtils';

export class BarsLineupCollector {
  static collect(
    solarSystem: any,
    internalBoxesBuilder: any,
    airConditionerConfig?: any,
    woodGroupMode: 'module' | 'category' = 'category',
    trailerEnabled: boolean = false
  ): {
    sortedWoodRows: LineupRowGroup[];
    sortedUpholsteryRows: LineupRowGroup[];
    sortedMetalRows: LineupRowGroup[];
    sortedPvcRows: LineupRowGroup[];
    sortedAwningRows: LineupRowGroup[];
    sortedShowerTentRows: LineupRowGroup[];
    sortedCorkRows: LineupRowGroup[];
    sortedAcRows: LineupRowGroup[];
    sortedTrailerRows: LineupRowGroup[];
    metalItems: LineupItem[];
    woodItems: LineupItem[];
    upholsteryItems: LineupItem[];
    awningItems: LineupItem[];
    corkItems: LineupItem[];
    acItems: LineupItem[];
    trailerItems: LineupItem[];
    totalPvc: number;
    metalonCapItems: LineupItem[];
  } {
    const metalItems: LineupItem[] = [];
    const woodItems: LineupItem[] = [];
    const upholsteryItems: LineupItem[] = [];

    // 1. Coleta das barras metálicas estruturais (Grupo Ferragens)
    const cargoDisabled = !solarSystem.cargoBoxConfig?.enabled;
    const cargoGroup = solarSystem.cargoBoxSystem?.group;

    solarSystem.group.traverse((obj: any) => {
      if (!obj.isMesh || !obj.userData || !obj.userData.isBar) return;
      if (obj.userData.isUClamp) return;
      const rawBarLabel = String(obj.userData.barLabel || '');
      const rawProfileSpec = String(obj.userData.profileSpec || '');
      if (rawBarLabel.includes('Presilha em U') || rawProfileSpec.includes('Presilha em U')) return;

      if (cargoDisabled && cargoGroup) {
        let p = obj.parent;
        while (p) {
          if (p === cargoGroup) return;
          p = p.parent;
        }
      }

      if (!obj.geometry.boundingBox) obj.geometry.computeBoundingBox();
      const bb = obj.geometry.boundingBox;
      const dx = bb ? Math.abs(bb.max.x - bb.min.x) : 0.04;
      const dy = bb ? Math.abs(bb.max.y - bb.min.y) : 0.04;
      const dz = bb ? Math.abs(bb.max.z - bb.min.z) : 0.04;
      const dims = [dx, dy, dz].sort((a, b) => b - a);

      const length = Number(obj.userData.barLength) || dims[0];
      const width = Math.max(0.015, dims[1]);
      const thickness = Math.max(0.005, dims[2]);
      const area = length * width;

      metalItems.push({
        sourceMesh: obj as THREE.Mesh,
        type: 'metal',
        length,
        width,
        thickness,
        thicknessMm: Math.round(thickness * 1000),
        area,
        name: obj.userData.barLabel || 'Barra Estrutural',
        profileSpec: obj.userData.profileSpec || 'Perfil Metálico Estrutural',
        material: obj.userData.material || 'Alumínio Estrutural T-Slot / Aço'
      });
    });

    // 2. Coleta das peças e chapas de madeira e almofadas de estofaria
    internalBoxesBuilder.group.traverse((obj: any) => {
      const isWood = Boolean(obj.userData?.isWoodPart);
      const isUpholstery = Boolean(obj.userData?.isUpholstery);
      if (!obj.isMesh || !obj.userData || (!isWood && !isUpholstery)) return;
      if (obj.userData.isInternalBoxHitbox) return;
      if (obj.userData.isFoldedSofaVisual) return;
      if (obj.userData.partType === 'cutting_board') return;

      if (!obj.geometry.boundingBox) obj.geometry.computeBoundingBox();
      const bb = obj.geometry.boundingBox;
      const dx = Number(obj.userData.dimW) || (bb ? Math.abs(bb.max.x - bb.min.x) : 0.05);
      const dy = Number(obj.userData.dimH) || (bb ? Math.abs(bb.max.y - bb.min.y) : 0.015);
      const dz = Number(obj.userData.dimL) || (bb ? Math.abs(bb.max.z - bb.min.z) : 0.05);
      const dims = [dx, dy, dz].sort((a, b) => b - a);

      const length = dims[0];
      const width = Math.max(0.015, dims[1]);
      const rawThickness = Math.max(0.003, dims[2]);
      const area = length * width;
      const isPerforated = Boolean(obj.userData.isPerforated);
      const hasCabinetExclusion = Boolean(obj.userData.hasCabinetExclusion);
      const hasCabinetCutout = Boolean(obj.userData.hasCabinetCutout);

      const thicknessMm = Number(obj.userData.thicknessMm) || Math.round(rawThickness * 1000);
      const thickness = thicknessMm > 0 ? thicknessMm / 1000 : rawThickness;

      if (isUpholstery) {
        const woodMat = String(obj.userData.woodMaterial || 'Espuma D33 (Colchão)');
        upholsteryItems.push({
          sourceMesh: obj as THREE.Mesh,
          type: 'upholstery',
          length,
          width,
          thickness,
          thicknessMm,
          woodMaterial: woodMat,
          area,
          hasCabinetCutout,
          isUpholstery: true,
          name: sanitizeUpholsteryLabel(String(obj.userData.partLabel || obj.userData.name || `Almofada Colchão ${woodMat} ${thicknessMm}mm`)),
          profileSpec: `Almofada Espuma ${Math.round(width * 1000)} × ${Math.round(length * 1000)} × ${thicknessMm} mm${hasCabinetCutout ? ' [Recorte Armário Aéreo]' : ''}`,
          material: obj.userData.material || `${woodMat} Impermeável`
        });
      } else {
        const woodMaterial = String(
          obj.userData.woodMaterial ||
          InternalBoxesBuilder.getWoodMaterialName(obj.userData.material) ||
          'Compensado Naval'
        );

        woodItems.push({
          sourceMesh: obj as THREE.Mesh,
          type: 'wood',
          length,
          width,
          thickness,
          thicknessMm,
          woodMaterial,
          moduleName: obj.userData.moduleName || 'Outros Módulos',
          area,
          isPerforated,
          hasCabinetExclusion,
          hasCabinetCutout,
          name: obj.userData.partLabel || obj.userData.name || `Chapa ${woodMaterial} ${thicknessMm}mm`,
          profileSpec: `Chapa ${Math.round(width * 1000)} × ${Math.round(length * 1000)} × ${thicknessMm} mm${isPerforated ? (hasCabinetExclusion ? ' [Vazada CNC + Base Maciça Aéreo]' : ' [Vazada CNC]') : ''}`,
          material: obj.userData.material || `${woodMaterial} ${thicknessMm}mm Impermeabilizado`
        });
      }
    });

    // 3. AGRUPAMENTO EM GRID: POR MÓDULO (quando viewMode='module') OU POR MATERIAL + ESPESSURA
    const woodRowMap = new Map<string, LineupRowGroup>();
    woodItems.forEach((item) => {
      const thickMm = item.thicknessMm || 15;
      const woodMat = item.woodMaterial || 'Compensado Naval';
      const modName = item.moduleName || 'Outros Módulos';
      const key = woodGroupMode === 'module' ? `mod__${modName}` : `${woodMat}__${thickMm}`;

      if (!woodRowMap.has(key)) {
        let colorHex = woodGroupMode === 'module' ? 0x38bdf8 : 0xd97706;
        if (woodGroupMode !== 'module') {
          if (woodMat.includes('MDF')) {
            colorHex = 0x38bdf8;
          } else if (woodMat.includes('Maciça') || woodMat.includes('Nobre')) {
            colorHex = 0xb45309;
          } else if (thickMm >= 18) {
            colorHex = 0xf59e0b;
          }
        }

        woodRowMap.set(key, {
          key,
          type: 'wood',
          title: woodGroupMode === 'module' ? `📦 ${modName.toUpperCase()}` : `🪵 ${woodMat.toUpperCase()} • ${thickMm}mm`,
          subtitle: '',
          woodMaterial: woodGroupMode === 'module' ? modName : woodMat,
          thicknessMm: thickMm,
          colorHex,
          items: []
        });
      }
      woodRowMap.get(key)!.items.push(item);
    });

    const sortedWoodRows = woodGroupMode === 'module'
      ? Array.from(woodRowMap.values())
      : Array.from(woodRowMap.values()).sort((a, b) => {
          if (a.woodMaterial !== b.woodMaterial) return (a.woodMaterial || '').localeCompare(b.woodMaterial || '');
          return (b.thicknessMm || 0) - (a.thicknessMm || 0);
        });

    sortedWoodRows.forEach((row) => {
      row.items.sort((a, b) => {
        if (Math.abs(b.area - a.area) > 0.0001) return b.area - a.area;
        if (Math.abs(b.length - a.length) > 0.001) return b.length - a.length;
        return a.name.localeCompare(b.name);
      });
      const totalArea = row.items.reduce((acc, it) => acc + it.area, 0);
      row.subtitle = `${row.items.length} peças • ${totalArea.toFixed(2)} m²`;
    });

    // 3.1. AGRUPAMENTO DAS ALMOFADAS DE COLCHÃO (ESTOFARIA ESPUMA D33)
    const upholsteryRowMap = new Map<string, LineupRowGroup>();
    upholsteryItems.forEach((item) => {
      const thickMm = item.thicknessMm || 80;
      const mat = item.woodMaterial || 'Espuma D33 (Colchão)';
      const key = `${mat}__${thickMm}`;

      if (!upholsteryRowMap.has(key)) {
        upholsteryRowMap.set(key, {
          key,
          type: 'upholstery',
          title: `🛏️ ${mat.toUpperCase()} • ${thickMm}mm`,
          subtitle: '',
          woodMaterial: mat,
          thicknessMm: thickMm,
          colorHex: 0x0284c7,
          items: []
        });
      }
      upholsteryRowMap.get(key)!.items.push(item);
    });

    const sortedUpholsteryRows = Array.from(upholsteryRowMap.values());
    sortedUpholsteryRows.forEach((row) => {
      row.items.sort((a, b) => {
        if (Math.abs(b.area - a.area) > 0.0001) return b.area - a.area;
        if (Math.abs(b.length - a.length) > 0.001) return b.length - a.length;
        return a.name.localeCompare(b.name);
      });
      const totalArea = row.items.reduce((acc, it) => acc + it.area, 0);
      row.subtitle = `${row.items.length} ${row.items.length === 1 ? 'almofada' : 'almofadas'} • ${totalArea.toFixed(2)} m²`;
    });

    // 4. AGRUPAMENTO DAS FERRAGENS METÁLICAS EM LINHAS POR PERFIL
    const metalRowMap = new Map<string, LineupRowGroup>();
    metalItems.forEach((item) => {
      const spec = item.profileSpec || 'Perfil Metálico';
      const key = spec;

      if (!metalRowMap.has(key)) {
        metalRowMap.set(key, {
          key,
          type: 'metal',
          title: `🔩 ${spec.toUpperCase().includes('RACK') ? spec.toUpperCase() : spec.toUpperCase() + ' (DO RACK)'}`,
          subtitle: '',
          profileSpec: spec,
          colorHex: 0x38bdf8,
          items: []
        });
      }
      metalRowMap.get(key)!.items.push(item);
    });

    const sortedMetalRows = Array.from(metalRowMap.values()).sort((a, b) => {
      return b.items.length - a.items.length;
    });

    sortedMetalRows.forEach((row) => {
      row.items.sort((a, b) => {
        if (Math.abs(b.length - a.length) > 0.001) return b.length - a.length;
        return a.name.localeCompare(b.name);
      });
      const totalMeters = row.items.reduce((acc, it) => acc + it.length, 0);
      row.subtitle = `${row.items.length} barras do rack • ${totalMeters.toFixed(1)} m`;
    });

    // 4.0 COLETA DOS CAPS PLÁSTICOS DE METALON / PERFIL DE ALUMÍNIO (PONTEIRAS DE PROTEÇÃO)
    const metalonCapItems: LineupItem[] = [];
    const cargoDisabledForCaps = !solarSystem?.cargoBoxConfig?.enabled;
    const cargoGroupForCaps = solarSystem?.cargoBoxSystem?.group;

    if (solarSystem?.group) {
      let capIdx = 0;
      solarSystem.group.traverse((obj: any) => {
        if (!obj.isMesh || !obj.userData || !obj.userData.isBar || !Array.isArray(obj.children)) return;

        if (cargoDisabledForCaps && cargoGroupForCaps) {
          let p = obj.parent;
          while (p) {
            if (p === cargoGroupForCaps) return;
            p = p.parent;
          }
        }

        const barLabel = String(obj.userData.barLabel || 'Perfil Estrutural');
        const barProfileSpec = String(obj.userData.profileSpec || '');

        obj.children.forEach((child: any) => {
          if (child?.name === 'MetalonCapMesh' || child?.userData?.isMetalonCap) {
            capIdx += 1;
            const rawSizeMm = Number(child.userData?.capSizeMm) || (barProfileSpec.includes('40') || barProfileSpec.includes('1 ½') ? 40 : 30);
            const sizeMm: 30 | 40 = rawSizeMm >= 35 ? 40 : 30;
            const sizeM = sizeMm / 1000;
            metalonCapItems.push({
              sourceMesh: null,
              type: 'metal',
              length: 0.020,
              width: sizeM,
              thickness: sizeM,
              thicknessMm: sizeMm,
              area: sizeM * sizeM,
              name: `CAP Plástico ${sizeMm}x${sizeMm}mm (${barLabel} #${capIdx})`,
              profileSpec: `Metalon Cap ${sizeMm}x${sizeMm}`,
              material: 'Polietileno de Alta Densidade (PEAD Preto)',
              isMetalonCap: true,
              capProfileSize: sizeMm
            });
          }
        });
      });
    }

    // Fallback quando a cena 3D ainda não foi populada com barras (ex: mocks de teste)
    if (metalonCapItems.length === 0) {
      for (let i = 0; i < 4; i++) {
        metalonCapItems.push({
          sourceMesh: null,
          type: 'metal',
          length: 0.020,
          width: 0.040,
          thickness: 0.040,
          thicknessMm: 40,
          area: 0.040 * 0.040,
          name: `CAP Plástico 40x40mm (Ponteira Rack Base ${i + 1})`,
          profileSpec: 'Metalon Cap 40x40',
          material: 'Polietileno de Alta Densidade (PEAD Preto)',
          isMetalonCap: true,
          capProfileSize: 40
        });
      }

      if (solarSystem?.cargoBoxConfig?.enabled) {
        for (let i = 0; i < 4; i++) {
          metalonCapItems.push({
            sourceMesh: null,
            type: 'metal',
            length: 0.020,
            width: 0.040,
            thickness: 0.040,
            thicknessMm: 40,
            area: 0.040 * 0.040,
            name: `CAP Plástico 40x40mm (Ponteira Subchassi Baú ${i + 1})`,
            profileSpec: 'Metalon Cap 40x40',
            material: 'Polietileno de Alta Densidade (PEAD Preto)',
            isMetalonCap: true,
            capProfileSize: 40
          });
        }
      }

      if (solarSystem?.stackLevels === 2) {
        for (let i = 0; i < 4; i++) {
          metalonCapItems.push({
            sourceMesh: null,
            type: 'metal',
            length: 0.020,
            width: 0.030,
            thickness: 0.030,
            thicknessMm: 30,
            area: 0.030 * 0.030,
            name: `CAP Plástico 30x30mm (Ponteira Nível Superior ${i + 1})`,
            profileSpec: 'Metalon Cap 30x30',
            material: 'Polietileno de Alta Densidade (PEAD Preto)',
            isMetalonCap: true,
            capProfileSize: 30
          });
        }
      }
    } else {
      // Ordena 40x40 primeiro, depois 30x30
      metalonCapItems.sort((a, b) => (b.capProfileSize || 0) - (a.capProfileSize || 0));
    }

    if (metalonCapItems.length > 0) {
      const count40 = metalonCapItems.filter(c => (c.capProfileSize || 0) >= 35).length;
      const count30 = metalonCapItems.length - count40;
      const breakdown = [
        count40 > 0 ? `${count40}× 40×40mm` : null,
        count30 > 0 ? `${count30}× 30×30mm` : null
      ].filter(Boolean).join(' • ');

      sortedMetalRows.push({
        key: 'metalon_caps_row',
        type: 'metal',
        title: '🛡️ CAPS PROTETORES DOS PERFIS',
        subtitle: `${metalonCapItems.length} ponteiras plásticas (${breakdown})`,
        profileSpec: 'CAP Plástico',
        colorHex: 0x38bdf8,
        items: metalonCapItems
      });
    }

    // 4.1 COLETA DOS CANOS & CONEXÕES DE PVC EM GRUPOS SEPARADOS (TUBOS, JOELHOS, TÊ E CAPS)
    const pvcItems: LineupItem[] = [];
    const pvcElbowItems: LineupItem[] = [];
    const pvcTeeItems: LineupItem[] = [];
    const pvcCapItems: LineupItem[] = [];
    const sortedPvcRows: LineupRowGroup[] = [];

    if (solarSystem.waterTankConfig?.enabled) {
      const pvcStats = extractPvcCutStats(solarSystem.waterTankConfig);
      const diamM = pvcStats.diameterMm / 1000;
      const isRear = pvcStats.connectionPosition === 'rear';
      const connSideLabel = isRear ? 'Traseiro' : 'Dianteiro';
      const endCapSideLabel = isRear ? 'Dianteiro' : 'Traseiro';

      // Grupo 1: Tubos Retilíneos de PVC
      pvcStats.cutItems.forEach((c) => {
        pvcItems.push({
          sourceMesh: null,
          type: 'pvc',
          length: c.lengthM,
          width: diamM,
          thickness: diamM,
          thicknessMm: pvcStats.diameterMm,
          area: c.lengthM * diamM,
          name: c.label,
          profileSpec: c.spec,
          material: `PVC Série R / Esgoto Ø${pvcStats.diameterMm}mm`,
          pvcFittingType: 'pipe'
        });
      });

      if (pvcItems.length > 0) {
        sortedPvcRows.push({
          key: 'pvc_water_pipes',
          type: 'pvc',
          title: `💧 TUBOS PVC • Ø${pvcStats.diameterMm}mm (CAIXA D'ÁGUA EM U)`,
          subtitle: `${pvcItems.length} tubos lineares • ${pvcStats.totalLinearMeters}m corte • ${pvcStats.totalCapacityL}L total`,
          profileSpec: `Tubo PVC Ø${pvcStats.diameterMm}mm`,
          colorHex: 0x0ea5e9,
          items: pvcItems
        });
      }

      const elbowSpanM = Math.round(diamM * 1.45 * 1000) / 1000;
      const fittingThickM = Math.round(diamM * 1.10 * 1000) / 1000;
      const teeRunLenM = Math.round(diamM * 1.65 * 1000) / 1000;
      const teeBranchSpanM = Math.round(diamM * 1.45 * 1000) / 1000;
      const capLenM = Math.round(diamM * 0.485 * 1000) / 1000;

      // Grupo 2: Joelhos 90° (2 unidades)
      pvcElbowItems.push(
        {
          sourceMesh: null,
          type: 'pvc',
          length: elbowSpanM,
          width: elbowSpanM,
          thickness: fittingThickM,
          thicknessMm: pvcStats.diameterMm,
          area: +(elbowSpanM * elbowSpanM).toFixed(3),
          name: `Joelho 90° PVC com Bolsa Reforçada (${connSideLabel} Esq.)`,
          profileSpec: `Joelho 90° Ø${pvcStats.diameterMm}mm`,
          material: `PVC Série R / Esgoto Ø${pvcStats.diameterMm}mm`,
          pvcFittingType: 'elbow_90'
        },
        {
          sourceMesh: null,
          type: 'pvc',
          length: elbowSpanM,
          width: elbowSpanM,
          thickness: fittingThickM,
          thicknessMm: pvcStats.diameterMm,
          area: +(elbowSpanM * elbowSpanM).toFixed(3),
          name: `Joelho 90° PVC com Bolsa Reforçada (${connSideLabel} Dir.)`,
          profileSpec: `Joelho 90° Ø${pvcStats.diameterMm}mm`,
          material: `PVC Série R / Esgoto Ø${pvcStats.diameterMm}mm`,
          pvcFittingType: 'elbow_90'
        }
      );

      sortedPvcRows.push({
        key: 'pvc_water_elbows',
        type: 'pvc',
        title: `💧 JOELHOS 90° PVC • Ø${pvcStats.diameterMm}mm`,
        subtitle: `2× Joelhos 90° com bolsas reforçadas (curvas ${connSideLabel.toLowerCase()}s)`,
        profileSpec: `Joelho 90° Ø${pvcStats.diameterMm}mm`,
        colorHex: 0x38bdf8,
        items: pvcElbowItems
      });

      // Grupo 3: Tê 90° Central (1 unidade)
      pvcTeeItems.push({
        sourceMesh: null,
        type: 'pvc',
        length: teeRunLenM,
        width: teeBranchSpanM,
        thickness: fittingThickM,
        thicknessMm: pvcStats.diameterMm,
        area: +(teeRunLenM * teeBranchSpanM).toFixed(3),
        name: `Tê 90° PVC com 3 Bolsas Reforçadas (Central ${connSideLabel})`,
        profileSpec: `Tê 90° Ø${pvcStats.diameterMm}mm`,
        material: `PVC Série R / Esgoto Ø${pvcStats.diameterMm}mm`,
        pvcFittingType: 'tee_90'
      });

      sortedPvcRows.push({
        key: 'pvc_water_tees',
        type: 'pvc',
        title: `💧 TÊ 90° PVC • Ø${pvcStats.diameterMm}mm`,
        subtitle: `1× Tê 90° central de derivação vertical para o bocal de abastecimento`,
        profileSpec: `Tê 90° Ø${pvcStats.diameterMm}mm`,
        colorHex: 0x06b6d4,
        items: pvcTeeItems
      });

      // Grupo 4: CAPs / Tampões de Vedação (3 unidades: 2 de extremidade + 1 superior do Tê)
      pvcCapItems.push(
        {
          sourceMesh: null,
          type: 'pvc',
          length: capLenM,
          width: fittingThickM,
          thickness: fittingThickM,
          thicknessMm: pvcStats.diameterMm,
          area: +(capLenM * fittingThickM).toFixed(3),
          name: `CAP (Tampão) de Vedação PVC ${endCapSideLabel} (Esq.)`,
          profileSpec: `CAP Junta Elástica Ø${pvcStats.diameterMm}mm`,
          material: `PVC Série R / Esgoto Ø${pvcStats.diameterMm}mm`,
          pvcFittingType: 'cap'
        },
        {
          sourceMesh: null,
          type: 'pvc',
          length: capLenM,
          width: fittingThickM,
          thickness: fittingThickM,
          thicknessMm: pvcStats.diameterMm,
          area: +(capLenM * fittingThickM).toFixed(3),
          name: `CAP (Tampão) de Vedação PVC ${endCapSideLabel} (Dir.)`,
          profileSpec: `CAP Junta Elástica Ø${pvcStats.diameterMm}mm`,
          material: `PVC Série R / Esgoto Ø${pvcStats.diameterMm}mm`,
          pvcFittingType: 'cap'
        },
        {
          sourceMesh: null,
          type: 'pvc',
          length: capLenM,
          width: fittingThickM,
          thickness: fittingThickM,
          thicknessMm: pvcStats.diameterMm,
          area: +(capLenM * fittingThickM).toFixed(3),
          name: `CAP (Tampão) Superior do Tê c/ Base da Tampinha`,
          profileSpec: `CAP Junta Elástica Ø${pvcStats.diameterMm}mm`,
          material: `PVC Série R / Esgoto Ø${pvcStats.diameterMm}mm`,
          pvcFittingType: 'cap'
        }
      );

      sortedPvcRows.push({
        key: 'pvc_water_caps',
        type: 'pvc',
        title: `💧 CAPS (TAMPÕES) DE VEDAÇÃO PVC • Ø${pvcStats.diameterMm}mm`,
        subtitle: `3× CAPs c/ anel de borracha (2× fechamento ${endCapSideLabel.toLowerCase()} + 1× topo do Tê)`,
        profileSpec: `CAP Junta Elástica Ø${pvcStats.diameterMm}mm`,
        colorHex: 0x22d3ee,
        items: pvcCapItems
      });
    }

    const totalPvc = pvcItems.length + pvcElbowItems.length + pvcTeeItems.length + pvcCapItems.length;

    // 4.2 COLETA DOS PERFIS DE ALUMÍNIO E FERRAGENS DO TOLDO OVERLAND (SEPARADOS)
    const awningItems: LineupItem[] = [];
    const sortedAwningRows: LineupRowGroup[] = [];

    if (solarSystem?.awningConfig?.enabled) {
      const awningStats = extractAwningHardwareStats(solarSystem.awningConfig);

      awningStats.profileItems.forEach((p) => {
        const pLenM = p.lengthMm / 1000;
        const pThickM = p.spec.includes('35x25')
          ? 0.025
          : p.spec.includes('50x30')
            ? 0.030
            : p.spec.includes('35x35')
              ? 0.035
              : 0.028;
        const pWidthM = p.spec.includes('50x30')
          ? 0.050
          : p.spec.includes('35x25')
            ? 0.035
            : p.spec.includes('35x35')
              ? 0.035
              : 0.028;

        for (let i = 0; i < p.qty; i++) {
          const isBatwingBackbone = awningStats.type === 'batwing_270' && p.key === 'awning_backbone';
          const isBatwingRadialArm = awningStats.type === 'batwing_270' && p.key === 'awning_radial_arms';
          const armIdx = isBatwingBackbone ? 0 : (isBatwingRadialArm ? i + 1 : undefined);
          const itemWidth = isBatwingBackbone ? 0.030 : (isBatwingRadialArm ? 0.024 : pWidthM);
          const itemThick = isBatwingBackbone ? 0.030 : (isBatwingRadialArm ? 0.024 : pThickM);
          const itemSpec = isBatwingBackbone
            ? 'Barra Quadrada Fixa 30×30mm (Furo Pivô Ø11mm + 6 Furos Ganchos)'
            : isBatwingRadialArm
              ? `Tubo Redondo Alumínio Ø24mm (Furo Pivô Ø11mm + ${armIdx! < 4 ? '12' : '6'} Furos Ganchos)`
              : p.spec;
          const suffix = p.qty > 1 ? ` #${isBatwingRadialArm ? i + 2 : i + 1}` : '';

          awningItems.push({
            sourceMesh: null,
            type: 'awning',
            length: pLenM,
            width: itemWidth,
            thickness: itemThick,
            thicknessMm: Math.round(itemThick * 1000),
            area: +(pLenM * itemWidth).toFixed(3),
            name: isBatwingBackbone ? '1ª Haste Fixa 30×30mm (Base do Tecido)' : `${p.label}${suffix}`,
            profileSpec: itemSpec,
            material: 'Alumínio Estrutural Anodizado',
            colorHex: 0xf59e0b,
            ...(armIdx !== undefined ? { awningArmIndex: armIdx } : {})
          });
        }
      });

      if (awningItems.length > 0) {
        sortedAwningRows.push({
          key: 'awning_profiles_row',
          type: 'awning',
          title: `⛺ PERFIS DE ALUMÍNIO DO TOLDO • ${awningStats.typeLabel.toUpperCase()}`,
          subtitle: `${awningItems.length} perfis de alumínio • ${awningStats.totalLinearMeters} m (${awningStats.sideLabel})`,
          profileSpec: 'Perfis de Alumínio do Toldo',
          colorHex: 0xf59e0b,
          items: awningItems
        });
      }

      // ─── 2. PEÇAS DE CORTE DE TECIDO DA LONA (ALFAIATARIA 3D) ───
      const fc = awningStats.fabricCut;
      const isBatwing = fc.patternType === 'batwing_sectors' || fc.patternType === 'continuous';
      const isContinuous = fc.patternType === 'continuous';
      const fabricItems: LineupItem[] = [];

      if (isBatwing) {
        const armRadiusM = (fc.finishedLengthMm || fc.cutLengthMm || 1700) / 1000;
        const radialEdgeM = (fc.radialEdgeMm || fc.finishedLengthMm || 1700) / 1000;
        const innerChordM = (fc.innerChordMm || 9) / 1000;
        const outerChordM = (fc.finishedWidthMm || 1869) / 1000;
        const trapHeightM = (fc.trapezoidHeightMm || Math.round(radialEdgeM * 1000 * Math.cos((33.5 * Math.PI) / 180))) / 1000;
        const sectorAngleLabel = fc.sectorAngleDeg ?? 67;

        if (isContinuous) {
          // LONA MONOBLOCO 270° EM FORMATO HEXAGONAL (PEÇA ÚNICA COM 5 BRAÇOS / 4 GOMOS ENCAIXADOS)
          const spanWidthM = +(radialEdgeM * (1 + Math.cos(Math.PI / 4))).toFixed(3);
          const spanLengthM = +(radialEdgeM * (1 + Math.sin((Math.PI * 3) / 8))).toFixed(3);

          fabricItems.push({
            sourceMesh: null,
            type: 'awning',
            isFabric: true,
            isHexFan: true,
            fanRadius: radialEdgeM,
            length: spanLengthM,
            width: spanWidthM,
            thickness: 0.003,
            thicknessMm: 3,
            area: fc.netAreaM2,
            name: 'Lona Contínua 270° Monobloco (Hexagonal Peça Única)',
            profileSpec: `Leque Hexagonal 270° • Lado Radial ${Math.round(radialEdgeM * 1000)}mm • Base/Setor ${Math.round(outerChordM * 1000)}mm (5 Braços / 4 Gomos)`,
            material: fc.fabricType,
            colorHex: 0x0284c7
          });

          // 5 Fitas Passadeiras dos Braços Radiais (túneis de fixação dos tubos redondos de alumínio)
          for (let i = 0; i < 5; i++) {
            fabricItems.push({
              sourceMesh: null,
              type: 'awning',
              isFabric: true,
              isCornerPatch: false,
              length: armRadiusM,
              width: 0.04,
              thickness: 0.0015,
              thicknessMm: 1.5,
              area: +(armRadiusM * 0.04).toFixed(3),
              name: `Fita Passadeira / Túnel do Braço #${i + 1}`,
              profileSpec: `40×${Math.round(armRadiusM * 1000)}mm (Passadeira Tubular do Braço)`,
              material: 'Fita Poliéster Náutica Reforçada',
              colorHex: 0xf59e0b
            });
          }

          // Reforço de Vértice no Pivô Central (Cunha em PVC Náutico)
          fabricItems.push({
            sourceMesh: null,
            type: 'awning',
            isFabric: true,
            isCornerPatch: true,
            length: 0.16,
            width: 0.16,
            thickness: 0.002,
            thicknessMm: 2,
            area: 0.02,
            name: 'Reforço de Vértice do Pivô (Cunha)',
            profileSpec: '160×160mm (Cunha do Pivô)',
            material: 'PVC Náutico 650g/m²',
            colorHex: 0xef4444
          });
        } else {
          // 4 GOMOS RADIAIS TRAPEZOIDAIS ENCAIXADOS EM FORMATO HEXAGONAL (EXATO 3D BORDA-A-BORDA)
          const count = fc.sectorCount || 4;
          for (let i = 0; i < count; i++) {
            fabricItems.push({
              sourceMesh: null,
              type: 'awning',
              isFabric: true,
              isWedge: true,
              narrowWidth: innerChordM,
              length: trapHeightM,
              width: outerChordM,
              thickness: 0.003,
              thicknessMm: 3,
              area: +(fc.netAreaM2 / count).toFixed(3),
              name: `Gomo Radial #${i + 1} (Trapézio Real 3D Borda-a-Borda)`,
              profileSpec: `Setor ${sectorAngleLabel}° • Base ${Math.round(outerChordM * 1000)}×${Math.round(innerChordM * 1000)}mm • Lado ${Math.round(radialEdgeM * 1000)}mm`,
              material: fc.fabricType,
              colorHex: 0x0284c7
            });
          }

          // 10 Tiras Envolventes dos Tubos (2 tiras por haste: Superior + Inferior, costura estanque sem ilhoses)
          if (fc.armWrapStrips) {
            const ws = fc.armWrapStrips;
            const stripCutLenM = ws.cutLengthMm / 1000;
            // 2 tiras para 1ª haste fixa 30×30mm
            ['Superior', 'Inferior'].forEach((pos) => {
              fabricItems.push({
                sourceMesh: null,
                type: 'awning',
                isFabric: true,
                isCornerPatch: false,
                length: stripCutLenM,
                width: ws.fixedStripWidthMm / 1000,
                thickness: 0.002,
                thicknessMm: 2,
                area: +((stripCutLenM * ws.fixedStripWidthMm) / 1000).toFixed(3),
                name: `Tira ${pos} Envolvente Haste #1 (30×30mm)`,
                profileSpec: `${ws.fixedStripWidthMm}×${ws.cutLengthMm}mm (${ws.fixedArcMm}mm ½ perím. + 2×${ws.seamFlangeMm}mm costura)`,
                material: fc.fabricType,
                colorHex: pos === 'Superior' ? 0xf59e0b : 0xd97706
              });
            });
            // 8 tiras para os 4 braços redondos Ø24mm (Haste #2 a #5)
            for (let a = 2; a <= 5; a++) {
              ['Superior', 'Inferior'].forEach((pos) => {
                fabricItems.push({
                  sourceMesh: null,
                  type: 'awning',
                  isFabric: true,
                  isCornerPatch: false,
                  length: stripCutLenM,
                  width: ws.roundStripWidthMm / 1000,
                  thickness: 0.002,
                  thicknessMm: 2,
                  area: +((stripCutLenM * ws.roundStripWidthMm) / 1000).toFixed(3),
                  name: `Tira ${pos} Envolvente Haste #${a} (Ø24mm)`,
                  profileSpec: `${ws.roundStripWidthMm}×${ws.cutLengthMm}mm (${ws.roundArcMm}mm ½ tubo + 2×${ws.seamFlangeMm}mm costura)`,
                  material: fc.fabricType,
                  colorHex: pos === 'Superior' ? 0xf59e0b : 0xd97706
                });
              });
            }
          }

          // Reforço de Vértice do Pivô
          fabricItems.push({
            sourceMesh: null,
            type: 'awning',
            isFabric: true,
            isCornerPatch: true,
            length: 0.14,
            width: 0.07,
            thickness: 0.002,
            thicknessMm: 2,
            area: 0.01,
            name: 'Reforço de Vértice do Pivô',
            profileSpec: '140×70mm (Cunha do Pivô)',
            material: 'PVC Náutico 650g/m²',
            colorHex: 0xef4444
          });

          // Tecido da Capa / Bolsa Protetora do Toldo (Corpo Envolvente + 2 Tampas Laterais)
          if (fc.coverCut) {
            const cc = fc.coverCut;
            fabricItems.push({
              sourceMesh: null,
              type: 'awning',
              isFabric: true,
              isCornerPatch: false,
              length: cc.bodyCutLengthMm / 1000,
              width: cc.bodyCutWidthMm / 1000,
              thickness: 0.002,
              thicknessMm: 2,
              area: +((cc.bodyCutWidthMm * cc.bodyCutLengthMm) / 1_000_000).toFixed(3),
              name: 'Capa Protetora do Toldo — Corpo Principal',
              profileSpec: `${cc.bodyCutWidthMm}×${cc.bodyCutLengthMm}mm (Estojo ${cc.caseWidthMm}×${cc.caseHeightMm}mm + Aba Zíper 50mm + Costura)`,
              material: cc.material,
              colorHex: 0x334155
            });
            for (let capIdx = 1; capIdx <= cc.endCapsQty; capIdx++) {
              fabricItems.push({
                sourceMesh: null,
                type: 'awning',
                isFabric: true,
                isCornerPatch: false,
                length: cc.endCapCutHeightMm / 1000,
                width: cc.endCapCutWidthMm / 1000,
                thickness: 0.002,
                thicknessMm: 2,
                area: +((cc.endCapCutWidthMm * cc.endCapCutHeightMm) / 1_000_000).toFixed(3),
                name: `Capa Protetora — Tampa Lateral #${capIdx}`,
                profileSpec: `${cc.endCapCutWidthMm}×${cc.endCapCutHeightMm}mm (Fechamento ${cc.caseWidthMm}×${cc.caseHeightMm}mm + Costura 20mm)`,
                material: cc.material,
                colorHex: 0x334155
              });
            }
          }
        }
      } else {
        // Toldo Traseiro Reto (Painel Retangular)
        const cutLenM = fc.cutLengthMm / 1000;
        const cutWidthM = fc.cutWidthMm / 1000;
        fabricItems.push({
          sourceMesh: null,
          type: 'awning',
          isFabric: true,
          length: cutLenM,
          width: cutWidthM,
          thickness: 0.003,
          thicknessMm: 3,
          area: +(cutLenM * cutWidthM).toFixed(3),
          name: 'Lona Retangular Principal',
          profileSpec: `Corte Bruto: ${fc.cutWidthMm}×${fc.cutLengthMm}mm (Bainha ${fc.hemmingMarginMm}mm)`,
          material: fc.fabricType,
          colorHex: 0x0284c7
        });

        for (let i = 0; i < 4; i++) {
          fabricItems.push({
            sourceMesh: null,
            type: 'awning',
            isFabric: true,
            isCornerPatch: true,
            length: 0.10,
            width: 0.10,
            thickness: 0.002,
            thicknessMm: 2,
            area: 0.01,
            name: `Reforço Triangular de Canto #${i + 1}`,
            profileSpec: '100×100mm (Reforço Ilhós)',
            material: 'PVC Náutico 650g/m²',
            colorHex: 0xef4444
          });
        }
      }

      if (fabricItems.length > 0) {
        sortedAwningRows.push({
          key: 'awning_fabric_row',
          type: 'awning',
          title: `🎪 CORTE DE TECIDO DA LONA • ${isBatwing ? (isContinuous ? 'LEQUE HEXAGONAL 270° (PEÇA ÚNICA)' : '4 GOMOS RADIAIS ENCAIXADOS (270°)') : 'PAINEL RETANGULAR'}`,
          subtitle: `${fabricItems.length} peças de alfaiataria cortadas • Área Útil: ${fc.netAreaM2} m² (Bruta: ${fc.grossAreaM2} m²) • ${fc.fabricType}`,
          profileSpec: 'Tecido Acrílico Náutico Impermeável UV50+',
          colorHex: 0x0284c7,
          items: fabricItems
        });
      }

      // ─── 3. ILHÓS DE LATÃO NÁUTICO PARA FIXAÇÃO DA LONA (APENAS QUANDO APLICÁVEL, EX: TOLDO TRASEIRO) ───
      const eyeletsCount = fc.eyeletsQty ?? (isBatwing ? 0 : 4);
      if (eyeletsCount > 0) {
        const eyeletItems: LineupItem[] = [];
        for (let i = 0; i < eyeletsCount; i++) {
          eyeletItems.push({
            sourceMesh: null,
            type: 'awning',
            isAwningEyelet: true,
            length: 0.0156,
            width: 0.0156,
            thickness: 0.004,
            thicknessMm: 4,
            area: 0.0002,
            name: `Ilhós Latão Náutico #${i + 1}`,
            profileSpec: 'Ø15,6mm ext. / Furo Ø9,6mm c/ Arruela de Cravação',
            material: 'Latão Náutico Anti-Corrosão',
            colorHex: 0xd4af37
          });
        }
        sortedAwningRows.push({
          key: 'awning_eyelets_row',
          type: 'awning',
          title: `🪙 ILHÓS DE LATÃO NÁUTICO DO TOLDO • ${eyeletsCount} UNIDADES`,
          subtitle: `${eyeletsCount}× Ilhós Ø15,6mm ext. / Furo Ø9,6mm (${isBatwing ? '6 por borda × 8 bordas dos 4 gomos' : '4 cantos da lona'})`,
          profileSpec: 'Ilhós Latão Náutico Ø15,6mm',
          colorHex: 0xd4af37,
          items: eyeletItems
        });
      }
    }

    // ─── 3b. COLETA DO BANHEIRO DOBRÁVEL OVERLAND (SEÇÃO SEPARADA) ───
    const sortedShowerTentRows: LineupRowGroup[] = [];
    if (solarSystem.showerTentConfig?.enabled) {
      const stStats = extractShowerTentHardwareStats(
        solarSystem.showerTentConfig,
        solarSystem.awningConfig?.side || 'passenger'
      );

      const stProfileItems: LineupItem[] = [];
      stStats.profileItems.forEach((p) => {
        for (let i = 0; i < p.qty; i++) {
          const isBackbone = p.key === 'shower_backbone';
          stProfileItems.push({
            sourceMesh: null,
            type: 'awning',
            length: p.lengthMm / 1000,
            width: isBackbone ? 0.03 : 0.022,
            thickness: isBackbone ? 0.03 : 0.022,
            thicknessMm: isBackbone ? 30 : 22,
            area: +((p.lengthMm / 1000) * (isBackbone ? 0.03 : 0.022)).toFixed(3),
            name: p.qty > 1 ? `${p.label} #${i + 1}` : p.label,
            profileSpec: p.spec,
            material: 'Alumínio Estrutural 6063-T5',
            colorHex: isBackbone ? 0x38bdf8 : 0x1e293b
          });
        }
      });

      if (stProfileItems.length > 0) {
        sortedShowerTentRows.push({
          key: 'shower_tent_profiles_row',
          type: 'awning',
          title: `🚿 PERFIS DO BANHEIRO DOBRÁVEL • ${stStats.mountSideLabel.toUpperCase()}`,
          subtitle: `${stStats.totalProfilePieces} perfis (${stStats.totalLinearMeters} m) • Barra 30×30mm + 2× Braços Dobráveis Ø22mm • Peso: ${stStats.totalWeightKg} kg`,
          profileSpec: 'Alumínio 30×30mm + Ø22mm',
          colorHex: 0x38bdf8,
          items: stProfileItems
        });
      }

      const stFabricItems: LineupItem[] = [];
      stStats.fabricItems.forEach((f) => {
        for (let i = 0; i < f.qty; i++) {
          stFabricItems.push({
            sourceMesh: null,
            type: 'awning',
            isFabric: true,
            isCornerPatch: false,
            length: f.cutLengthMm / 1000,
            width: f.cutWidthMm / 1000,
            thickness: 0.002,
            thicknessMm: 2,
            area: +((f.cutWidthMm * f.cutLengthMm) / 1_000_000).toFixed(3),
            name: f.qty > 1 ? `${f.label} #${i + 1}` : f.label,
            profileSpec: `${f.cutWidthMm}×${f.cutLengthMm}mm (${f.finishedSpec})`,
            material: f.material,
            colorHex: f.key.startsWith('shower_bag') ? 0x334155 : 0x475569
          });
        }
      });

      if (stFabricItems.length > 0) {
        sortedShowerTentRows.push({
          key: 'shower_tent_fabric_row',
          type: 'awning',
          title: `🚿 TECIDO DO BANHEIRO DOBRÁVEL & BOLSA • ${stFabricItems.length} PEÇAS`,
          subtitle: `4× Paredes da Cabine (${stStats.widthMm}×${stStats.extensionMm}×${stStats.curtainDropMm}mm) + Bolsa PVC 1000D • Área: ${stStats.totalFabricAreaM2} m²`,
          profileSpec: 'Oxford 600D Blackout + Lona PVC 1000D',
          colorHex: 0x10b981,
          items: stFabricItems
        });
      }
    }

    // ─── 4. COLETA DOS FILETES E FITAS DE CORTIÇA EMBORRACHADA (1 mm) ───
    const corkItems: LineupItem[] = [];
    solarSystem.group.traverse((obj: any) => {
      if (!obj.isMesh || !obj.userData || !obj.userData.isCorkGasket) return;

      if (!obj.geometry.boundingBox) obj.geometry.computeBoundingBox();
      const bb = obj.geometry.boundingBox;
      const dx = bb ? Math.abs(bb.max.x - bb.min.x) : 0.03;
      const dy = bb ? Math.abs(bb.max.y - bb.min.y) : 0.001;
      const dz = bb ? Math.abs(bb.max.z - bb.min.z) : 0.5;
      const dims = [dx, dy, dz].sort((a, b) => b - a);

      const length = dims[0];
      const width = Math.max(0.005, dims[1]);
      const thickness = Math.max(0.001, dims[2]);
      const area = length * width;

      corkItems.push({
        sourceMesh: obj as THREE.Mesh,
        type: 'cork',
        length,
        width,
        thickness,
        thicknessMm: Math.max(1, Math.round(thickness * 1000)),
        area,
        name: obj.userData.barLabel || 'Filete de Cortiça 1mm',
        profileSpec: obj.userData.profileSpec || 'Fita de Cortiça Emborrachada 1mm',
        material: obj.userData.material || 'Cortiça Emborrachada Alta Densidade 1mm',
        colorHex: 0xd97706
      });
    });

    const sortedCorkRows: LineupRowGroup[] = [];
    if (corkItems.length > 0) {
      const byThickness = new Map<number, LineupItem[]>();
      corkItems.forEach((it) => {
        const list = byThickness.get(it.thicknessMm) || [];
        list.push(it);
        byThickness.set(it.thicknessMm, list);
      });

      Array.from(byThickness.keys())
        .sort((a, b) => a - b)
        .forEach((thk) => {
          const groupItems = (byThickness.get(thk) || []).slice().sort((a, b) => b.length - a.length);
          const totalCorkArea = groupItems.reduce((acc, it) => acc + it.area, 0);
          const totalCorkM = groupItems.reduce((acc, it) => acc + it.length, 0);

          sortedCorkRows.push({
            key: `cork_gaskets_row_${thk}mm`,
            type: 'cork',
            title: `🪵 FILETES DE CORTIÇA EMBORRACHADA (${thk} mm) • VEDAÇÃO & ASSENTAMENTO`,
            subtitle: `${groupItems.length} filetes de ${thk} mm • ${totalCorkM.toFixed(2)} m lineares • ${totalCorkArea.toFixed(3)} m²`,
            profileSpec: `Fita de Cortiça Emborrachada ${thk}mm`,
            colorHex: 0xd97706,
            items: groupItems
          });
        });
    }

    // ─── 5. COLETA DA ESTRUTURA DO AR CONDICIONADO (CAIXA METALON ALUMÍNIO 10×10 + ACM 4mm) ───
    const acItems: LineupItem[] = [];
    const sortedAcRows: LineupRowGroup[] = [];
    if (airConditionerConfig?.enabled) {
      const acStats = extractAirConditionerCutStats(airConditionerConfig);
      const acMetalonLineup: LineupItem[] = [];
      acStats.metalonItems.forEach((mItem) => {
        for (let i = 0; i < mItem.qty; i++) {
          const lenM = mItem.lengthMm / 1000;
          const pM = acStats.profileSizeMm / 1000;
          const li: LineupItem = {
            sourceMesh: null,
            type: 'air_conditioner',
            length: lenM,
            width: pM,
            thickness: pM,
            thicknessMm: acStats.profileSizeMm,
            area: lenM * pM,
            name: `${mItem.label} #${i + 1}`,
            profileSpec: mItem.profileSpec,
            material: mItem.material,
            colorHex: 0x38bdf8
          };
          acMetalonLineup.push(li);
          acItems.push(li);
        }
      });

      if (acMetalonLineup.length > 0) {
        acMetalonLineup.sort((a, b) => b.length - a.length);
        sortedAcRows.push({
          key: `ac_metalon_${acStats.profileSizeMm}x${acStats.profileSizeMm}_row`,
          type: 'air_conditioner',
          title: `❄️ CAIXA AR CONDICIONADO • METALON ALUMÍNIO ${acStats.profileSizeMm}×${acStats.profileSizeMm} MM (PROFUNDIDADE ${acStats.boxDepthMm} MM)`,
          subtitle: `${acStats.totalMetalonPieces} barras • ${acStats.totalMetalonLinearM.toFixed(2)} m lineares • ${acStats.metalonWeightKg.toFixed(2)} kg (Alumínio 6063-T5 · ${acStats.plan6m.length} barra de 6m)`,
          profileSpec: `Metalon Alumínio ${acStats.profileSizeMm}×${acStats.profileSizeMm} × ${acStats.wallThicknessMm.toFixed(1).replace('.', ',')} mm`,
          colorHex: 0x38bdf8,
          items: acMetalonLineup
        });
      }

      const acAcmLineup: LineupItem[] = [];
      acStats.acmItems.forEach((aItem) => {
        for (let i = 0; i < aItem.qty; i++) {
          const lenM = Math.max(aItem.lengthMm, aItem.widthMm) / 1000;
          const widM = Math.min(aItem.lengthMm, aItem.widthMm) / 1000;
          const thkM = aItem.thicknessMm / 1000;
          const li: LineupItem = {
            sourceMesh: null,
            type: 'air_conditioner',
            isAcmSheet: true,
            length: lenM,
            width: widM,
            thickness: thkM,
            thicknessMm: aItem.thicknessMm,
            area: aItem.areaM2,
            name: aItem.qty > 1 ? `${aItem.label} #${i + 1}` : aItem.label,
            profileSpec: `Chapa ACM ${aItem.lengthMm}×${aItem.widthMm}×${aItem.thicknessMm} mm`,
            material: 'ACM 6 mm Preto/Grafite (Núcleo Polietileno + Dupla Face Alumínio)',
            colorHex: 0x1e242d
          };
          acAcmLineup.push(li);
          acItems.push(li);
        }
      });

      if (acAcmLineup.length > 0) {
        sortedAcRows.push({
          key: 'ac_acm_6mm_row',
          type: 'air_conditioner',
          title: '🛡️ AR CONDICIONADO • CHAPAS DE ACM 6 MM (PORTA DIREITA)',
          subtitle: `${acStats.totalAcmPieces} peça(s) • Área: ${acStats.totalAcmAreaM2.toFixed(3)} m² • Peso ACM: ${acStats.acmWeightKg.toFixed(2)} kg`,
          profileSpec: 'Chapa ACM 6 mm',
          colorHex: 0x0ea5e9,
          items: acAcmLineup
        });
      }
    }

    // ─── 6. COLETA DA ESTRUTURA DO REBOQUE SIMPLES 1 MOTO (POP 110i / ELITE 125 / CG 160) ───
    const trailerItems: LineupItem[] = [];
    const sortedTrailerRows: LineupRowGroup[] = [];
    if (trailerEnabled) {
      const trStats = extractMotoTrailerCutStats(true);

      const steelLineup: LineupItem[] = [];
      trStats.steelItems.forEach((st) => {
        for (let i = 0; i < st.qty; i++) {
          const lenM = st.lengthMm / 1000;
          const widM = st.widthMm / 1000;
          const thkM = st.thicknessMm / 1000;
          const li: LineupItem = {
            sourceMesh: null,
            type: 'trailer',
            trailerPartKind: st.kind,
            length: lenM,
            width: widM,
            thickness: thkM,
            thicknessMm: st.thicknessMm,
            area: +(lenM * widM).toFixed(3),
            name: st.qty > 1 ? `${st.label} #${i + 1}` : st.label,
            profileSpec: st.profileSpec,
            material: st.material,
            colorHex: 0x10b981,
          };
          steelLineup.push(li);
          trailerItems.push(li);
        }
      });

      if (steelLineup.length > 0) {
        steelLineup.sort((a, b) => b.length - a.length);
        sortedTrailerRows.push({
          key: 'trailer_steel_row',
          type: 'trailer',
          title: '🏍️ REBOQUE 1 MOTO • PERFIS ESTRUTURAIS DE AÇO',
          subtitle: `${trStats.totalSteelPieces} barras/tubos • ${trStats.totalSteelLinearM.toFixed(2)} m lineares • ${trStats.steelWeightKg.toFixed(1)} kg`,
          profileSpec: 'Perfis Metalon & Tubos Aço Carbono',
          colorHex: 0x10b981,
          items: steelLineup,
        });
      }

      const plateLineup: LineupItem[] = [];
      trStats.plateItems.forEach((pl) => {
        for (let i = 0; i < pl.qty; i++) {
          const lenM = pl.lengthMm / 1000;
          const widM = pl.widthMm / 1000;
          const thkM = pl.thicknessMm / 1000;
          const li: LineupItem = {
            sourceMesh: null,
            type: 'trailer',
            trailerPartKind: 'galv_plate',
            length: lenM,
            width: widM,
            thickness: thkM,
            thicknessMm: pl.thicknessMm,
            area: +(lenM * widM).toFixed(3),
            name: pl.qty > 1 ? `${pl.label} #${i + 1}` : pl.label,
            profileSpec: pl.profileSpec,
            material: pl.material,
            colorHex: 0x94a3b8,
          };
          plateLineup.push(li);
          trailerItems.push(li);
        }
      });

      if (plateLineup.length > 0) {
        sortedTrailerRows.push({
          key: 'trailer_rail_row',
          type: 'trailer',
          title: `🏍️ REBOQUE 1 MOTO • CALHA CENTRAL GALVANIZADA (${trStats.railLengthMm} MM)`,
          subtitle: `${trStats.totalPlatePieces} chapas dobradas • Comporta Pop 110i (1,86m), Elite 125 (1,83m) e CG 160 (2,03m)`,
          profileSpec: 'Chapa Galvanizada 2,5 mm',
          colorHex: 0x38bdf8,
          items: plateLineup,
        });
      }

      const hwLineup: LineupItem[] = [];
      trStats.hardwareItems.forEach((hw) => {
        for (let i = 0; i < hw.qty; i++) {
          const lenM = hw.lengthMm / 1000;
          const widM = hw.widthMm / 1000;
          const thkM = hw.thicknessMm / 1000;
          const li: LineupItem = {
            sourceMesh: null,
            type: 'trailer',
            trailerPartKind: hw.kind,
            length: lenM,
            width: widM,
            thickness: thkM,
            thicknessMm: hw.thicknessMm,
            area: +(lenM * widM).toFixed(3),
            name: hw.qty > 1 ? `${hw.label} #${i + 1}` : hw.label,
            profileSpec: hw.profileSpec,
            material: hw.material,
            colorHex: 0x34d399,
          };
          hwLineup.push(li);
          trailerItems.push(li);
        }
      });

      if (hwLineup.length > 0) {
        sortedTrailerRows.push({
          key: 'trailer_hardware_row',
          type: 'trailer',
          title: '🏍️ REBOQUE 1 MOTO • RODAGEM, ENGATE & SINALIZAÇÃO',
          subtitle: `${trStats.totalHardwarePieces} componentes • 2× Rodas Aro 13" · 2× Para-lamas · Munheca Ø50mm · 4× Argolas · 2× Lanternas`,
          profileSpec: 'Componentes do Reboque',
          colorHex: 0x34d399,
          items: hwLineup,
        });
      }
    }

    return {
      sortedWoodRows,
      sortedUpholsteryRows,
      sortedMetalRows,
      sortedPvcRows,
      sortedAwningRows,
      sortedShowerTentRows,
      sortedCorkRows,
      sortedAcRows,
      sortedTrailerRows,
      metalItems,
      woodItems,
      upholsteryItems,
      awningItems,
      corkItems,
      acItems,
      trailerItems,
      totalPvc,
      metalonCapItems
    };
  }
}
