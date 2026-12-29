import type { InternalBoxItem } from '../types';
import { getWoodMaterialName } from '../three/boxes/BoxGeometryHelpers';
import type { ExecutionStepDefinition } from './executionPlanData';

function getModuleTypeLabel(box: InternalBoxItem): string {
  if (box.type === 'slat_bed' || box.hasBed) {
    return box.bedMode === 'hinged' ? 'Cama Dobradiça' : 'Cama Ripada Retrátil';
  }
  switch (box.type) {
    case 'drawer':
      return box.drawerMode === 'slide_tray' ? 'Bandeja Deslizante' : 'Gavetão Telescópico';
    case 'slide_tray':
      return 'Bandeja Deslizante';
    case 'vertical_lift':
      return 'Módulo Elevatório';
    case 'chest':
      return 'Baú c/ Tampa';
    case 'open':
    default:
      return box.upperCabinet ? 'Nicho c/ Aéreo' : 'Nicho / Gabinete';
  }
}

/**
 * Gera um passo de montagem individual e detalhado para cada módulo cadastrado no projeto.
 */
export function buildModuleAssemblyStep(box: InternalBoxItem): ExecutionStepDefinition {
  const typeLabel = getModuleTypeLabel(box);
  const woodName = getWoodMaterialName(box.material);
  const thickMm = box.thicknessMm ?? 15;

  const parts: string[] = [
    `Separar as peças do módulo "${box.name}" em ${woodName} (${thickMm}mm) e montar a caixa base no esquadro com cola PVA D3 e parafusos.`,
  ];

  // Ventilação / furos CNC
  const ventSides = box.perforatedSides
    ? Object.entries(box.perforatedSides)
        .filter(([, enabled]) => Boolean(enabled))
        .map(([side]) => side)
    : [];
  if (ventSides.length > 0 || box.topPerforated) {
    parts.push('Conferir os furos CNC de ventilação/alívio de peso antes da montagem final e selar as bordas.');
  }

  // Mecanismo específico do módulo
  if (box.type === 'slat_bed' || box.hasBed) {
    if (box.bedMode === 'hinged') {
      parts.push(
        'Instalar as 3 dobradiças inox do tampo rebatível da cama e montar o par de pés articulados com trava de segurança.'
      );
    } else if ((box.slatBedSupportMode ?? 'hooks') === 'hooks') {
      parts.push(
        'Fixar as ripas fixas (extremidades fixas e centrais com dobradiças por baixo), unir o pente móvel à Ripa de Apoio dos Ganchos e parafusar os 4 ganchos inox (2 na frente + 2 atrás) alinhados aos 4 receptores.'
      );
    } else {
      parts.push(
        'Montar as ripas fixas intercaladas com o pente móvel em L invertido e instalar o painel frontal de apoio até o piso.'
      );
    }
  } else if (box.type === 'vertical_lift') {
    const actLabel = box.liftActuatorType === 'linear_actuator' ? '2× atuadores lineares 12V' : '2× pistões a gás';
    if (box.liftMechanism === 'telescopic') {
      parts.push(
        `Instalar os ${actLabel} em quinas opostas em diagonal e fixar os sarrafos de reforço sob o tampo móvel.`
      );
    } else {
      parts.push(
        `Montar o mecanismo pantográfico em X com acionamento central (${box.liftActuatorType === 'linear_actuator' ? 'atuador linear 12V' : 'pistão a gás'}) e sarrafos de reforço.`
      );
    }
  } else if (box.type === 'drawer' && box.drawerMode !== 'slide_tray') {
    parts.push(
      'Instalar o par de corrediças telescópicas H45 com trava (folga de 13mm por lado), montar a gaveta no esquadro e instalar fecho push-lock frontal.'
    );
  } else if (box.type === 'slide_tray' || (box.type === 'drawer' && box.drawerMode === 'slide_tray')) {
    parts.push(
      'Instalar as corrediças laterais e os rodízios inferiores sob a bandeja deslizante, garantindo travamento em posição fechada e aberta.'
    );
  } else if (box.type === 'chest') {
    parts.push(
      'Instalar dobradiças na tampa superior, pistão a gás pneumático 100N e fecho push-lock embutido.'
    );
  }

  if (box.upperCabinet) {
    parts.push(
      'Montar o armário aéreo acoplado com fechamento/porta, dobradiças ou trilhos de correr e fixação superior reforçada.'
    );
  }

  if ((box.openShelves ?? 0) > 0) {
    parts.push(`Fixar ${box.openShelves} prateleira(s) interna(s) com suportes ou parafusos.`);
  }

  // Equipamentos embarcados
  const appliances: string[] = [];
  if (box.hasSink) appliances.push('cuba da pia');
  if (box.hasStove) appliances.push('fogão');
  if (box.hasFridge) appliances.push('geladeira');
  if (box.hasPortaPotti) appliances.push('Porta Potti');
  if (box.hasBattery) appliances.push('banco de baterias');
  if (appliances.length > 0) {
    parts.push(`Preparar recorte/encaixe e fixação para: ${appliances.join(', ')}.`);
  }

  // Fixação no piso
  const anchorText =
    box.floorMountType === 'corner_bracket'
      ? 'Fixar o módulo no assoalho com cantoneiras L 90°.'
      : 'Posicionar e travar o módulo no assoalho utilizando os grampos rápidos (Toggle Clamp).';
  parts.push(anchorText);

  const tools = ['Parafusadeira', 'Cola madeira D3', 'Sargentos / esquadro'];
  if (box.hasSink || box.hasStove || ventSides.length > 0 || box.topPerforated) {
    tools.push('Serra tico-tico / serra copo');
  }
  if (box.type === 'drawer' || box.type === 'slide_tray' || box.type === 'chest' || box.upperCabinet) {
    tools.push('Fechos push-lock / ferragens');
  }

  const estimatedHours =
    box.type === 'slat_bed' || box.hasBed || box.type === 'vertical_lift'
      ? 4
      : box.type === 'drawer' || box.type === 'slide_tray'
        ? 3
        : 2;

  const safetyTip =
    box.type === 'drawer' || box.type === 'slide_tray' || box.type === 'chest' || box.upperCabinet
      ? 'Instale fecho mecânico (push-lock ou trinco) para evitar abertura acidental em curvas e frenagens.'
      : 'Confira o esquadro e a fixação rígida no assoalho antes de apoiar peso ou equipamentos.';

  return {
    id: `p6-mod-${box.id}`,
    phaseId: 'phase-6-carpentry',
    title: `Montar módulo "${box.name}" (${typeLabel})`,
    description: parts.join(' '),
    tools,
    estimatedHours,
    safetyTip,
    relatedView: 'bars_lineup',
    relatedViewLabel: 'Ver Peças do Módulo',
    isApplicable: true,
  };
}
