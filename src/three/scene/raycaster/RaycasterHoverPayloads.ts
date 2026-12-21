import * as THREE from 'three';
import { BarMeasurementData } from '../../../types';

const WOOD_PART_PURPOSE: Record<string, string> = {
  top: 'Tampo ou tampa superior de fechamento e apoio estrutural do módulo',
  bottom: 'Fundo ou base estrutural de sustentação do módulo',
  left: 'Lateral esquerda estrutural do módulo (+X / motorista)',
  right: 'Lateral direita estrutural do módulo (-X / passageiro)',
  front: 'Parede ou frente estrutural do módulo (+Z / cabine)',
  rear: 'Fechamento ou parede traseira do módulo (-Z / porta-malas)',
  divider: 'Divisória interna para compartimentação e travamento estrutural',
  shelf: 'Prateleira ou bancada do módulo',
  slat: 'Ripa ou aba do estrado retrátil articulado da cama',
  leg: 'Pé de apoio articulado no assoalho quando o estrado está estendido',
  cabinet: 'Chapa estrutural do armário aéreo superior do módulo'
};

export function extractCleanPartName(partLabel?: string, moduleName?: string): string {
  if (!partLabel) return '';
  if (moduleName && partLabel.startsWith(`${moduleName} • `)) {
    return partLabel.slice(moduleName.length + 3);
  }
  return partLabel;
}

export function buildWoodHoverPayload(d: Record<string, any>, fallbackModuleName?: string): BarMeasurementData {
  const dimsM = [Number(d.dimW) || 0, Number(d.dimH) || 0, Number(d.dimL) || 0].filter((v) => v > 0);
  const sortedDescM = [...dimsM].sort((a, b) => b - a);
  const maxDimM = sortedDescM[0] || 0;
  const midDimM = sortedDescM[1] || maxDimM;
  const minDimMm = sortedDescM.length >= 3 ? Math.round(sortedDescM[2] * 1000) : (d.thicknessMm || 15);
  const thickMm = d.thicknessMm || minDimMm;
  const maxDimMm = Math.round(maxDimM * 1000);
  const midDimMm = Math.round(midDimM * 1000);

  const modName = d.moduleName || fallbackModuleName || '';
  const name = d.name || extractCleanPartName(d.partLabel, modName)
    || `Chapa ${d.woodMaterial || 'Compensado Naval'} ${thickMm}mm`;
  const moduleSuffix = modName ? ` • ${modName}` : '';
  const roleDescription = d.isRearShelf
    ? 'Prateleira/bancada traseira rebatível com acabamento decorativo'
    : (WOOD_PART_PURPOSE[d.partType] || 'Peça estrutural de marcenaria do módulo');
  const purpose = d.purpose || (modName
    ? `Peça "${name}" do módulo "${modName}". ${roleDescription}`
    : roleDescription);

  return {
    name,
    category: d.category || `🪵 Peça de Madeira${moduleSuffix}`,
    barLength: maxDimM > 0 ? maxDimM : undefined,
    barWidth: midDimM > 0 ? midDimM : undefined,
    barProfile: d.barProfile || (maxDimMm > 0 ? `${maxDimMm} × ${midDimMm} mm (Espessura: ${thickMm} mm)` : `Espessura: ${thickMm} mm`),
    material: d.material || `${d.woodMaterial || 'Compensado Naval'} ${thickMm}mm`,
    purpose
  };
}

export function buildUpholsteryHoverPayload(d: Record<string, any>): BarMeasurementData {
  const dimsM = [Number(d.dimW) || 0, Number(d.dimH) || 0, Number(d.dimL) || 0].filter((v) => v > 0);
  const sortedDescM = [...dimsM].sort((a, b) => b - a);
  const maxDimM = sortedDescM[0] || 0;
  const midDimM = sortedDescM[1] || maxDimM;
  const thickMm = d.thicknessMm || Math.round((sortedDescM[2] || 0) * 1000);
  const maxDimMm = Math.round(maxDimM * 1000);
  const midDimMm = Math.round(midDimM * 1000);

  return {
    name: extractCleanPartName(d.partLabel, d.moduleName) || 'Almofada / Estofado',
    category: d.category || `🛏️ Estofaria${d.moduleName ? ` • ${d.moduleName}` : ''}`,
    barLength: maxDimM > 0 ? maxDimM : undefined,
    barProfile: maxDimMm > 0 ? `${maxDimMm} × ${midDimMm} × ${thickMm} mm` : `${thickMm} mm`,
    material: d.material || 'Espuma D33 Revestida em Tecido Impermeável',
    purpose: d.hasCabinetCutout
      ? 'Estofado modular sob medida com recorte para interferência de módulo/armário'
      : 'Estofado modular removível do módulo cama/sofá'
  };
}

export function buildHardwareHoverPayload(d: Record<string, any>, fallbackName: string): BarMeasurementData {
  return {
    name: extractCleanPartName(d.partLabel || d.name || fallbackName, d.moduleName) || 'Ferragem / Acessório',
    category: d.category || `🔩 Ferragem${d.moduleName ? ` • ${d.moduleName}` : ''}`,
    barProfile: d.barProfile,
    capacity: d.capacity,
    material: d.material || 'Aço / Metal Náutico',
    purpose: d.purpose || 'Ferragem de sustentação, deslizamento ou travamento do módulo'
  };
}

export function buildTargetHoverPayload(target: THREE.Object3D): BarMeasurementData {
  const d = target.userData || {};
  if (d.isCover || d.isMetalonCap) {
    const sizeMm = d.capSizeMm || (d.capProfileSize ? Number(d.capProfileSize) : undefined);
    const sizeText = sizeMm ? `${sizeMm}×${sizeMm} mm` : undefined;
    return {
      name: d.name || d.partLabel || (sizeText ? `Cover / Ponteira Plástica (${sizeText})` : 'Cover / Ponteira Plástica'),
      category: d.category || '🛡️ Cover / Acabamento',
      isCover: true,
      isMetalonCap: d.isMetalonCap,
      barProfile: d.barProfile || (sizeText ? `${sizeText} (Encaixe Interno com Aletas)` : 'Ponteira de Acabamento'),
      material: d.material || 'Polietileno de Alta Densidade (PEAD)',
      purpose: d.purpose || 'Cover / Ponteira plástica de proteção contra cortes e vedação de perfis tubulares'
    };
  }
  if (d.isLineupPart) {
    return {
      name: d.name || 'Peça da Bancada',
      category: d.category || (d.isWoodPart ? '🪵 Madeira 15mm' : d.isFabric ? '🎪 Corte de Tecido & Alfaiataria do Toldo' : '🔩 Perfil Metálico'),
      isMetalonCap: d.isMetalonCap,
      isFabric: Boolean(d.isFabric),
      isAwningPart: Boolean(d.isAwningPart),
      isCorkGasket: Boolean(d.isCorkGasket),
      barLength: d.barLength,
      barWidth: d.barWidth,
      barThickness: d.barThickness,
      thicknessMm: d.thicknessMm,
      barProfile: d.profileSpec,
      material: d.material,
      purpose: d.purpose
    };
  }
  if (d.isInternalFloorPlywood || d.isBasePlywood || d.partType === 'floor') {
    return {
      name: d.name || 'Chapa Base Compensado Naval 15mm',
      category: d.category || '🪵 Assoalho Base Campervan',
      barProfile: d.barProfile || 'Compensado Naval 15mm',
      capacity: d.capacity || 'Fundo Comum dos Módulos',
      material: d.material || 'Compensado Naval 15mm Impermeabilizado',
      purpose: d.purpose || 'Base estrutural de nivelamento e fixação dos móveis internos da Doblò'
    };
  }
  if (d.isAcousticFelt) {
    return {
      name: d.name || 'Fundo Acústico do Teto (Feltro Automotivo 3mm)',
      category: d.category || '🪵 Teto & Forro Campervan',
      barProfile: d.barProfile || 'Feltro Automotivo 3mm',
      material: d.material || 'Feltro Acústico Automotivo Preto 3mm',
      purpose: d.purpose || 'Isolamento termoacústico e fundo escuro para acabamento do forro da Doblò'
    };
  }
  if (d.isAppliance) {
    const dims = d.dimensions || {};
    const applianceType = d.isWaterJug
      ? 'water_jug'
      : d.isStove
        ? 'stove'
        : d.isFridge
          ? 'fridge'
          : 'portapotti';
    const barProfile = d.isWaterJug && dims.diameterMm
      ? `Ø${dims.diameterMm} × ${dims.heightMm} mm (Boca Ø${dims.mouthDiameterMm || 50} mm)`
      : dims.widthMm
        ? `${dims.widthMm} × ${dims.depthMm} × ${dims.heightMm} mm`
        : undefined;
    return {
      name: d.partLabel || d.name || 'Equipamento Embarcado',
      category: d.category || 'Equipamento Camper',
      isAppliance: true,
      applianceType,
      barProfile,
      power: d.power,
      capacity: d.capacity,
      weightText: d.weightKg !== undefined ? `${d.weightKg} kg` : undefined,
      material: d.material,
      purpose: d.purpose || d.description,
      features: d.features,
      connections: d.connections
    };
  }
  if (d.isElectrical) {
    return {
      name: d.name || target.name || 'Componente Elétrico',
      category: d.category || 'Componente Elétrico',
      isElectrical: true,
      electricalType: d.electricalType,
      voltage: d.voltage,
      capacity: d.capacity,
      current: d.current,
      power: d.power,
      efficiency: d.efficiency,
      material: d.material,
      purpose: d.purpose || d.description,
      features: d.features,
      connections: d.connections
    };
  }
  if (d.isWeldBead) {
    return {
      name: d.barLabel || 'Cordão de Solda Contínuo (MIG)',
      category: '🔥 Junção por Solda do Rack',
      isWeldBead: true,
      weldType: d.weldType,
      barProfile: d.profileSpec || 'Cordão de Solda MIG Penetração Total',
      material: d.fillerMaterial || 'Arame AWS ER70S-6 (Aço Carbono Cobreado)',
      purpose: d.purpose || 'União estrutural rígida monolítica permanente entre os perfis de metalon do rack.',
      statusText: d.weldProcess || 'Solda MIG/MAG Contínua'
    };
  }
  if (d.isCargoBox || d.isCargoBoxVolume) {
    const L = d.boxLength || 1600;
    const W = d.boxWidth || 1000;
    const H = d.boxHeight || 330;
    return {
      name: d.barLabel || 'Baú de Teto Motobul Off Road',
      category: '🧰 Baú de Teto & Bagageiro',
      isCargoBox: true,
      barLength: L / 1000,
      barWidth: W / 1000,
      barProfile: `${L} × ${W} × ${H} mm`,
      capacity: d.volumeLiters ? `${d.volumeLiters} Litros (${d.maxLoadKg || 50} kg útil)` : '600 Litros (50 kg útil)',
      material: d.material || 'Plástico ABS com Proteção UV e Chassi Estrutural',
      purpose: d.purpose || 'Bagageiro de teto aerodinâmico para transporte seguro de bagagens e equipamentos off-road sobre a Fiat Doblò'
    };
  }
  if (d.isUnderbodyWaterTank) {
    return {
      name: d.name || 'Caixa d\'Água do Step',
      category: d.category || '💧 Hidráulica • Espaço do Step',
      barProfile: d.barProfile,
      capacity: d.capacity,
      material: d.material,
      purpose: d.purpose || 'Reservatório de água limpa instalado no vão livre do estepe sob o assoalho traseiro.'
    };
  }
  if (d.isCorkGasket) {
    return {
      name: d.barLabel || 'Filete de Cortiça 1mm',
      category: '🧱 Vedação & Isolamento de Cortiça',
      isCorkGasket: true,
      barProfile: d.profileSpec || 'Fita de Cortiça Emborrachada 1mm',
      material: d.material || 'Cortiça Emborrachada Alta Densidade 1mm',
      purpose: d.purpose || 'Isolamento acústico contra vibrações veiculares e separador galvânico entre as placas solares e a estrutura do rack'
    };
  }
  if (d.isWoodPart) {
    return buildWoodHoverPayload(d);
  }
  if (d.isUpholstery) {
    return buildUpholsteryHoverPayload(d);
  }
  if (d.isHardware) {
    return buildHardwareHoverPayload(d, target.name);
  }
  if (d.isInternalBox) {
    const dims = d.dimensions || {};
    return {
      name: d.boxName || 'Armazenador Interno',
      category: d.boxType === 'drawer' ? '📦 Gavetão Deslizante Camper' : '🧰 Baú de Armazenamento',
      barProfile: `${dims.widthMm} × ${dims.lengthMm} × ${dims.heightMm} mm`,
      capacity: `${dims.volumeLiters} Litros`,
      material: 'Compensado Naval / MDF Camper',
      purpose: 'Armazenamento interno modular no assoalho da Doblò'
    };
  }
  return {
    name: d.barLabel || target.name || 'Barra Estrutural',
    barLength: d.barLength,
    barProfile: d.profileSpec,
    cutAngle: d.cutAngle,
    material: d.material,
    level: d.level
  };
}
