import * as THREE from 'three';
import { TextureGenerator } from '../Textures';

export function initVehicleMaterials(materials: Record<string, any>) {
  materials.telescopicRail = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    metalness: 0.65,
    roughness: 0.20,
    side: THREE.DoubleSide
  });

  materials.telescopicInner = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    metalness: 0.8,
    roughness: 0.25,
    emissive: new THREE.Color(0x0284c7),
    emissiveIntensity: 0.2
  });

  materials.cableChain = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.75,
    metalness: 0.15
  });

  materials.solarCableRed = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    roughness: 0.5,
    metalness: 0.2
  });
  materials.solarCableBlack = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.5,
    metalness: 0.2
  });

  materials.carPaint = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    metalness: 0.45,
    roughness: 0.25
  });

  materials.carBumper = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.8,
    metalness: 0.2
  });

  materials.carGlass = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    transparent: true,
    opacity: 0.65,
    roughness: 0.05,
    metalness: 0.8
  });

  materials.tireRubber = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.9,
    metalness: 0.05
  });

  materials.wheelRim = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    metalness: 0.85,
    roughness: 0.3
  });

  materials.dimensionLine = new THREE.LineBasicMaterial({
    color: 0x38bdf8,
    linewidth: 2,
    transparent: true,
    opacity: 0.85
  });

  materials.dimensionLineAccent = new THREE.LineBasicMaterial({
    color: 0xf59e0b,
    linewidth: 2,
    transparent: true,
    opacity: 0.85
  });

  materials.roofOutline = new THREE.LineDashedMaterial({
    color: 0x94a3b8,
    dashSize: 0.06,
    gapSize: 0.04,
    linewidth: 2
  });

  // 8.9 Bateria LiFePO4 Kingbo MB-12560 12.8V 560Ah (398 x 272 x 335 mm com JK BMS 4.3")
  const kingboFrontTex = TextureGenerator.createKingboBatteryFrontTexture();
  const kingboBackTex = TextureGenerator.createKingboBatteryBackTexture();
  const kingboScreenTex = TextureGenerator.createKingboBmsScreenTexture();
  const kingboTopTex = TextureGenerator.createKingboBatteryTopTexture();

  materials.kingboCase = new THREE.MeshStandardMaterial({
    color: 0x1b1d20, // Carcaça em aço carbono preto fosco eletrostático
    metalness: 0.35,
    roughness: 0.62,
    envMapIntensity: 0.8
  });

  materials.kingboFrontLabel = new THREE.MeshStandardMaterial({
    map: kingboFrontTex,
    roughness: 0.22,
    metalness: 0.08
  });

  materials.kingboBackLabel = new THREE.MeshStandardMaterial({
    map: kingboBackTex,
    roughness: 0.30,
    metalness: 0.05
  });

  materials.kingboTop = new THREE.MeshStandardMaterial({
    map: kingboTopTex,
    roughness: 0.58,
    metalness: 0.32
  });

  materials.kingboScreen = new THREE.MeshStandardMaterial({
    map: kingboScreenTex,
    emissive: new THREE.Color(0x2563eb),
    emissiveMap: kingboScreenTex,
    emissiveIntensity: 0.72,
    roughness: 0.10,
    metalness: 0.05
  });

  materials.kingboTerminalPos = new THREE.MeshStandardMaterial({
    color: 0xf95716, // Capa protetora positiva (+) ABS laranja segurança
    metalness: 0.08,
    roughness: 0.36
  });

  materials.kingboTerminalNeg = new THREE.MeshStandardMaterial({
    color: 0x15171a, // Capa protetora negativa (-) ABS preto fosco
    metalness: 0.08,
    roughness: 0.44
  });

  materials.kingboBrass = new THREE.MeshStandardMaterial({
    color: 0xf59e0b, // Barramentos/bornes de latão/cobre de alta condutividade (compartilhado)
    metalness: 0.95,
    roughness: 0.15
  });

  materials.kingboHandle = new THREE.MeshStandardMaterial({
    color: 0xdbe2ea, // Alças retráteis de transporte em aço inox polido
    metalness: 0.92,
    roughness: 0.16
  });

  materials.kingboRubber = new THREE.MeshStandardMaterial({
    color: 0x111317, // Punho emborrachado preto fosco da alça
    metalness: 0.05,
    roughness: 0.88
  });

  materials.kingboStainlessBolt = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0, // Parafusos sextavados M8, rebites e aro do botão power em inox escovado
    metalness: 0.90,
    roughness: 0.20
  });

  materials.kingboBlackScrew = new THREE.MeshStandardMaterial({
    color: 0x121417, // Parafusos perimetrais da tampa e fixação do disjuntor (aço oxidado preto)
    metalness: 0.72,
    roughness: 0.32
  });

  materials.kingboBreakerBody = new THREE.MeshStandardMaterial({
    color: 0xd4d4d8, // Corpo cinza claro do disjuntor de segurança embutido
    metalness: 0.05,
    roughness: 0.55
  });

  materials.kingboBreakerRed = new THREE.MeshStandardMaterial({
    color: 0xdc2626, // Chave basculante vermelha ON do disjuntor de segurança
    metalness: 0.12,
    roughness: 0.35
  });

  materials.kingboButtonRing = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe, // Anel LED ciano-branco do botão power
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.9,
    roughness: 0.2
  });

  materials.mpptCase = new THREE.MeshStandardMaterial({
    color: 0x1a1f2e,
    metalness: 0.55,
    roughness: 0.42
  });
  materials.mpptHeatsink = new THREE.MeshStandardMaterial({
    color: 0x2d3748,
    metalness: 0.88,
    roughness: 0.28,
    envMapIntensity: 1.3
  });
  materials.mpptScreen = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    emissive: new THREE.Color(0x0ea5e9),
    emissiveIntensity: 0.55,
    roughness: 0.08,
    metalness: 0.0
  });
  materials.mpptTerminalPV = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    metalness: 0.92,
    roughness: 0.18
  });
  materials.mpptTerminalBat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    metalness: 0.88,
    roughness: 0.20
  });
  materials.mpptButton = new THREE.MeshStandardMaterial({
    color: 0x3b82f6,
    metalness: 0.3,
    roughness: 0.5
  });

  // Texturas e materiais fiéis para os 3 modelos MPPT 60A
  const mpptKingboTex = TextureGenerator.createKingboMpk8FrontTexture();
  const mpptWhite150Tex = TextureGenerator.createCompactWhite150VFrontTexture();
  const mpptFglmvzTex = TextureGenerator.createFglmvz180VFrontTexture();

  materials.mpptFrontKingbo = new THREE.MeshStandardMaterial({
    map: mpptKingboTex,
    roughness: 0.30,
    metalness: 0.18
  });
  materials.mpptFrontWhite150 = new THREE.MeshStandardMaterial({
    map: mpptWhite150Tex,
    roughness: 0.34,
    metalness: 0.08
  });
  materials.mpptFrontFglmvz = new THREE.MeshStandardMaterial({
    map: mpptFglmvzTex,
    roughness: 0.28,
    metalness: 0.22
  });
  materials.mpptShellWhite = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    metalness: 0.12,
    roughness: 0.42
  });
  materials.mpptShellSilver = new THREE.MeshStandardMaterial({
    color: 0xd1d5db,
    metalness: 0.45,
    roughness: 0.36
  });
  materials.mpptSkirtBlack = new THREE.MeshStandardMaterial({
    color: 0x111317,
    metalness: 0.22,
    roughness: 0.55
  });
  materials.mpptRailBlack = new THREE.MeshStandardMaterial({
    color: 0x14161a,
    metalness: 0.65,
    roughness: 0.40
  });
  materials.mpptTempGreen = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    metalness: 0.10,
    roughness: 0.45
  });

  // 9.1 Carregador Inteligente DC-DC B2B1230 12V 30A (Alternador Doblò -> LiFePO4)
  materials.b2bCase = new THREE.MeshStandardMaterial({
    color: 0x1e3a8a, // Carcaça em alumínio anodizado azul cobalto automotivo
    metalness: 0.65,
    roughness: 0.32,
    envMapIntensity: 1.2
  });
  materials.b2bHeatsink = new THREE.MeshStandardMaterial({
    color: 0x0f172a, // Aletas de refrigeração preto acetinado
    metalness: 0.85,
    roughness: 0.25
  });
  materials.b2bLedGreen = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: new THREE.Color(0x22c55e),
    emissiveIntensity: 0.95,
    roughness: 0.1,
    metalness: 0.1
  });
  materials.b2bLedBlue = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: new THREE.Color(0x0284c7),
    emissiveIntensity: 1.2,
    roughness: 0.05,
    metalness: 0.1
  });
  materials.b2bTerminalAlt = new THREE.MeshStandardMaterial({
    color: 0xeab308, // Terminal alternador IN (dourado/amarelo de alta corrente)
    metalness: 0.92,
    roughness: 0.20
  });

  // 9.2 Fonte e Carregador Automotivo Smart Connect Usina 150A 12V Bivolt (360 × 200 × 80 mm)
  const usinaTopTex = TextureGenerator.createUsina150ATopTexture();
  materials.usinaCase = new THREE.MeshStandardMaterial({
    color: 0x16181c, // Corpo preto fosco eletrostático
    metalness: 0.42,
    roughness: 0.52,
    envMapIntensity: 0.9
  });
  materials.usinaEndCap = new THREE.MeshStandardMaterial({
    color: 0x101216, // Laterais moldadas em ABS preto fosco com aletas
    metalness: 0.10,
    roughness: 0.62
  });
  materials.usinaTopPanel = new THREE.MeshStandardMaterial({
    map: usinaTopTex,
    roughness: 0.34,
    metalness: 0.18
  });
  materials.usinaAluminumBlock = new THREE.MeshStandardMaterial({
    color: 0xdbe2ea, // Bloco borne duplo em alumínio usinado (cabos 35mm²)
    metalness: 0.90,
    roughness: 0.22
  });
  materials.usinaSwitchWhite = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0, // Chave gangorra AC branca/cinza clara
    roughness: 0.40,
    metalness: 0.08
  });
  materials.usinaFace = new THREE.MeshStandardMaterial({
    color: 0x18181b, // Frente preta serigrafada (legado/compatibilidade)
    metalness: 0.35,
    roughness: 0.65
  });
  materials.usinaDisplay = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe, // Display digital 7 segmentos branco-azulado ("14.4")
    emissive: new THREE.Color(0xbae6fd),
    emissiveIntensity: 1.15,
    roughness: 0.08,
    metalness: 0.0
  });
  materials.usinaBrassTerminal = new THREE.MeshStandardMaterial({
    color: 0xeab308, // Bornes de latão polido (legado/compatibilidade)
    metalness: 0.95,
    roughness: 0.15
  });
  materials.usinaCooler = new THREE.MeshStandardMaterial({
    color: 0x14171c,
    metalness: 0.35,
    roughness: 0.55
  });
}
