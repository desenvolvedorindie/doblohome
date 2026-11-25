import * as THREE from 'three';
import { InternalBoxItem, BoxLedEdge } from '../../../types';

export function buildBoxLedCornerAccessory(
  container: THREE.Group,
  w: number,
  l: number,
  h: number,
  box: InternalBoxItem,
  _isSelected: boolean
) {
  const ledCfg = box.ledCorner || { enabled: true };
  if (ledCfg.enabled === false && !box.hasLedCorner) return;

  const ledColorHex = new THREE.Color(ledCfg.color || '#fef3c7').getHex();
  const brightness = Math.max(0.1, Math.min(1.5, (ledCfg.brightness ?? 85) / 100));

  // Determina quais quinas inferiores receberão o perfil
  const edges: BoxLedEdge[] = (ledCfg.edges && ledCfg.edges.length > 0)
    ? ledCfg.edges
    : ['rear'];

  const hasRear = edges.includes('rear');
  const hasFront = edges.includes('front');

  const ledGroup = new THREE.Group();
  ledGroup.name = `BoxLedCorners_${box.id}`;

  // Materiais: Perfil de Alumínio Cinza + Capa Plástica Branca Leitosa + Ponteiras Brancas + Fita COB
  const aluminumMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8, // Alumínio anodizado cinza natural fosco
    metalness: 0.85,
    roughness: 0.32
  });

  const whitePlasticMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc, // Plástico branco leitoso puro (policarbonato fosco translúcido)
    roughness: 0.45,
    metalness: 0.0,
    emissive: ledColorHex,
    emissiveIntensity: brightness * 0.45 // Luz suave através do plástico preservando a tonalidade branca da capa plástica
  });

  const capMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9, // Ponteiras plásticas brancas de fechamento nas extremidades
    roughness: 0.55,
    metalness: 0.0
  });

  const stripMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24, // Fita COB interna amarelo fósforo
    emissive: ledColorHex,
    emissiveIntensity: brightness * 1.6,
    roughness: 0.3
  });

  const S = 0.016; // Perfil de quina 16x16mm
  const yBottom = -h / 2;

  edges.forEach((edge) => {
    // Ajuste de comprimento para junção limpa nos cantos sem sobreposição
    let length = (edge === 'rear' || edge === 'front') ? w : l;
    if (edge === 'left' || edge === 'right') {
      if (hasRear) length -= S;
      if (hasFront) length -= S;
    }
    length = Math.max(0.04, length);

    // 1. Perfil de Alumínio Cinza conforme Desenho Técnico (Cantoneira 45° 16×16mm com Leito de 10.5mm e Trilhos Snap-in)
    const wall = 0.0012; // 1.2mm espessura padrão de extrusão de alumínio liga 6063-T5
    const chamferCorner = 0.0006; // 0.6mm chanfro de assentamento no vértice (0,0)
    const bedEnd = 0.008625; // Define o leito diagonal plano a 45° com largura exata de 10.5mm

    const profileShape = new THREE.Shape();
    // Inicia no chanfro do canto de assentamento (0,0)
    profileShape.moveTo(chamferCorner, 0);
    // Face horizontal de assentamento contra o móvel / piso
    profileShape.lineTo(S, 0);
    // Extremidade frontal inferior do braço horizontal
    profileShape.lineTo(S, 0.0012);
    // Chanfro de entrada do difusor
    profileShape.lineTo(S - 0.0006, 0.0018);
    // Dente de retenção do difusor (trava snap-in tipo click)
    profileShape.lineTo(S - 0.0020, 0.0018);
    profileShape.lineTo(S - 0.0020, 0.0010);
    // Canal de encaixe da garra do difusor
    profileShape.lineTo(S - 0.0035, 0.0010);
    profileShape.lineTo(S - 0.0035, wall);
    // Parede interna horizontal até o início do leito metálico da fita
    profileShape.lineTo(bedEnd, wall);
    // Leito plano da fita LED a 45° (superfície metálica de dissipação térmica e colagem da fita)
    profileShape.lineTo(wall, bedEnd);
    // Parede interna vertical até o canal de encaixe superior
    profileShape.lineTo(wall, S - 0.0035);
    // Canal de encaixe da garra superior do difusor
    profileShape.lineTo(0.0010, S - 0.0035);
    profileShape.lineTo(0.0010, S - 0.0020);
    // Dente de retenção do difusor superior (trava snap-in tipo click)
    profileShape.lineTo(0.0018, S - 0.0020);
    // Chanfro de entrada do difusor superior
    profileShape.lineTo(0.0018, S - 0.0006);
    // Extremidade frontal superior do braço vertical
    profileShape.lineTo(0.0012, S);
    // Face vertical de assentamento contra o móvel
    profileShape.lineTo(0, S);
    profileShape.lineTo(0, chamferCorner);
    profileShape.closePath();

    const profileGeo = new THREE.ExtrudeGeometry(profileShape, {
      depth: length,
      bevelEnabled: false
    });

    const profileMesh = new THREE.Mesh(profileGeo, aluminumMat);
    profileMesh.name = `BoxLedProfile_Aluminum_${edge}_${box.id}`;

    // Linhas de quina metálicas no perfil para realçar os cantos de alumínio cinza conforme desenho técnico
    const profileEdgeGeo = new THREE.EdgesGeometry(profileGeo, 25);
    const profileEdgeMat = new THREE.LineBasicMaterial({ color: 0x334155, transparent: true, opacity: 0.55 });
    const profileEdgeLine = new THREE.LineSegments(profileEdgeGeo, profileEdgeMat);

    // 2. Capa Difusora em Policarbonato Branco Leitoso com Garras de Travamento Snap-in
    const diffuserShape = new THREE.Shape();
    // Extremidade superior da lente curva difusora
    diffuserShape.moveTo(0.0012, S);
    // Curva convexa externa difusora (arco óptico suave de 120° de distribuição luminosa)
    diffuserShape.quadraticCurveTo(S * 0.72, S * 0.72, S, 0.0012);
    // Extremidade frontal inferior
    diffuserShape.lineTo(S - 0.0006, 0.0018);
    // Garra de retenção inferior snap-in
    diffuserShape.lineTo(S - 0.0018, 0.0018);
    diffuserShape.lineTo(S - 0.0018, 0.0012);
    diffuserShape.lineTo(S - 0.0032, 0.0012);
    diffuserShape.lineTo(S - 0.0032, 0.0022);
    // Curva interna do difusor (espessura de parede óptica de 1.0mm)
    diffuserShape.quadraticCurveTo(S * 0.64, S * 0.64, 0.0022, S - 0.0032);
    // Garra de retenção superior snap-in
    diffuserShape.lineTo(0.0012, S - 0.0032);
    diffuserShape.lineTo(0.0012, S - 0.0018);
    diffuserShape.lineTo(0.0018, S - 0.0018);
    diffuserShape.lineTo(0.0018, S - 0.0006);
    diffuserShape.closePath();

    const diffuserGeo = new THREE.ExtrudeGeometry(diffuserShape, {
      depth: Math.max(0.02, length - 0.004),
      bevelEnabled: false
    });

    const diffuserMesh = new THREE.Mesh(diffuserGeo, whitePlasticMat);
    diffuserMesh.name = `BoxLedDiffuser_WhitePlastic_${edge}_${box.id}`;
    diffuserMesh.position.z = 0.002;

    // 3. Ponteiras Plásticas Brancas nas duas extremidades (com contorno técnico exato e passa-fio Ø3.5mm)
    const capShape = new THREE.Shape();
    capShape.moveTo(chamferCorner, 0);
    capShape.lineTo(S, 0);
    capShape.lineTo(S, 0.0012);
    capShape.quadraticCurveTo(S * 0.72, S * 0.72, 0.0012, S);
    capShape.lineTo(0, S);
    capShape.lineTo(0, chamferCorner);
    capShape.closePath();

    // Furo passa-fio central circular Ø3.5mm na ponteira
    const wireHole = new THREE.Path();
    const holeRadius = 0.00175;
    const holeCenterX = 0.0048;
    const holeCenterY = 0.0048;
    const holeSegments = 16;
    for (let i = 0; i <= holeSegments; i++) {
      const theta = (i / holeSegments) * Math.PI * 2;
      const hx = holeCenterX + Math.cos(theta) * holeRadius;
      const hy = holeCenterY + Math.sin(theta) * holeRadius;
      if (i === 0) wireHole.moveTo(hx, hy);
      else wireHole.lineTo(hx, hy);
    }
    capShape.holes.push(wireHole);

    const capGeo = new THREE.ExtrudeGeometry(capShape, {
      depth: 0.0018,
      bevelEnabled: false
    });

    const capStart = new THREE.Mesh(capGeo, capMat);
    capStart.name = `BoxLedCap_Start_${edge}_${box.id}`;
    capStart.position.set(0, 0, -0.0012);

    const capEnd = new THREE.Mesh(capGeo, capMat);
    capEnd.name = `BoxLedCap_End_${edge}_${box.id}`;
    capEnd.position.set(0, 0, length - 0.0006);

    // 4. Fita LED COB 12V assentada diretamente sobre o leito plano metálico a 45°
    const stripGeo = new THREE.BoxGeometry(0.009, 0.0014, Math.max(0.02, length - 0.006));
    const stripMesh = new THREE.Mesh(stripGeo, stripMat);
    stripMesh.name = `BoxLedStrip_${edge}_${box.id}`;
    const centerBed = (wall + bedEnd) / 2;
    const tapeElev = 0.0007; // Elevação correspondente à meia espessura da fita
    stripMesh.position.set(centerBed + tapeElev * Math.SQRT1_2, centerBed + tapeElev * Math.SQRT1_2, length / 2);
    stripMesh.rotation.z = -Math.PI / 4;

    const edgeGroup = new THREE.Group();
    edgeGroup.add(profileMesh);
    edgeGroup.add(profileEdgeLine);
    edgeGroup.add(diffuserMesh);
    edgeGroup.add(capStart);
    edgeGroup.add(capEnd);
    edgeGroup.add(stripMesh);

    const edgeLabel = edge === 'rear'
      ? 'Face Traseira (Porta-malas)'
      : edge === 'front'
        ? 'Face Frontal'
        : edge === 'left'
          ? 'Lateral Esquerda'
          : 'Lateral Direita';

    const partData = {
      isHardware: true,
      isElectrical: true,
      partLabel: `Perfil Quina LED 45° Alumínio 16×16mm c/ Difusor Leitoso (${Math.round(length * 1000)} mm) - ${box.name}`,
      name: 'Perfil Alumínio de Canto 45° 16×16mm c/ Difusor Snap-in e Fita LED COB',
      category: '💡 Iluminação de Quina do Módulo',
      barProfile: `${Math.round(length * 1000)} mm • 12V 10W/m`,
      capacity: 'Iluminação Indireta de Chão / Cortesia',
      specification: 'Perfil Extrudado Alumínio Liga 6063-T5 16x16mm • Leito 10.5mm • Capa PC Opalina Snap-in',
      purpose: `Perfil de canto 16×16mm conforme desenho técnico industrial em alumínio anodizado cinza com leito diagonal de 10.5mm, travas snap-in, capa difusora curva em policarbonato leitoso, fita LED COB 12V e ponteiras com passa-fio (${edgeLabel})`
    };

    profileMesh.userData = partData;
    diffuserMesh.userData = {
      ...partData,
      partLabel: `Difusor Plástico Branco Leitoso 45° (${Math.round(length * 1000)} mm) - ${box.name}`,
      name: 'Capa Plástica Branca Leitosa (Difusor Policarbonato)'
    };
    capStart.userData = {
      isHardware: true,
      partLabel: 'Ponteira Plástica Branca Terminal c/ Passa-fio',
      category: '💡 Acessórios Plásticos LED'
    };
    capEnd.userData = {
      isHardware: true,
      partLabel: 'Ponteira Plástica Branca Terminal c/ Passa-fio',
      category: '💡 Acessórios Plásticos LED'
    };

    if (edge === 'rear') {
      edgeGroup.rotation.y = Math.PI / 2;
      edgeGroup.position.set(-length / 2, yBottom, -l / 2);
    } else if (edge === 'front') {
      edgeGroup.rotation.y = -Math.PI / 2;
      edgeGroup.position.set(length / 2, yBottom, l / 2);
    } else if (edge === 'left') {
      const zOffset = hasRear ? -l / 2 + S : -l / 2;
      edgeGroup.position.set(w / 2, yBottom, zOffset);
    } else if (edge === 'right') {
      const zOffset = hasRear ? l / 2 - S : l / 2;
      edgeGroup.rotation.y = Math.PI;
      edgeGroup.position.set(-w / 2, yBottom, zOffset);
    }

    ledGroup.add(edgeGroup);
  });

  // Ponto de luz suave iluminando o chão próximo ao módulo
  const pointLight = new THREE.PointLight(ledColorHex, brightness * 0.7, 1.4, 1.6);
  pointLight.position.set(0, yBottom + 0.05, hasRear ? -l / 2 - 0.05 : 0);
  ledGroup.add(pointLight);

  container.add(ledGroup);
}
