import * as THREE from 'three';

console.log('--- TESTANDO GEOMETRIA DO PERFIL DE QUINA 45° ---');

const S = 0.016; // 16mm envelope
const wall = 0.0012; // 1.2mm espessura padrão de extrusão de alumínio 6063
const chamferCorner = 0.0006; // 0.6mm chanfro de assentamento no vértice (0,0)

// Leito da fita LED:
// P1 no braço vertical (x = wall = 1.2mm, y = 8.625mm)
// P2 no braço horizontal (x = 8.625mm, y = wall = 1.2mm)
const bedEnd = 0.008625;
const bedDist = Math.hypot(bedEnd - wall, wall - bedEnd);
console.log('Largura do leito da fita:', (bedDist * 1000).toFixed(2), 'mm');

// Coordenadas do Perfil de Alumínio de Canto 16x16mm conforme Desenho Técnico:
const profileShape = new THREE.Shape();
// 1. Inicia no chanfro do canto de assentamento (0,0)
profileShape.moveTo(chamferCorner, 0);
// 2. Face horizontal de assentamento contra o móvel
profileShape.lineTo(S, 0);
// 3. Extremidade frontal inferior do braço horizontal
profileShape.lineTo(S, 0.0012);
// 4. Chanfro de entrada do difusor
profileShape.lineTo(S - 0.0006, 0.0018);
// 5. Dente de retenção do difusor (trava snap-in)
profileShape.lineTo(S - 0.0020, 0.0018);
profileShape.lineTo(S - 0.0020, 0.0010);
// 6. Canal de encaixe da garra do difusor
profileShape.lineTo(S - 0.0035, 0.0010);
profileShape.lineTo(S - 0.0035, wall);
// 7. Parede interna horizontal até o leito da fita
profileShape.lineTo(bedEnd, wall);
// 8. Leito plano da fita LED a 45° (superfície metálica de dissipação térmica)
profileShape.lineTo(wall, bedEnd);
// 9. Parede interna vertical até o canal de encaixe superior
profileShape.lineTo(wall, S - 0.0035);
// 10. Canal de encaixe da garra superior do difusor
profileShape.lineTo(0.0010, S - 0.0035);
profileShape.lineTo(0.0010, S - 0.0020);
// 11. Dente de retenção do difusor superior (trava snap-in)
profileShape.lineTo(0.0018, S - 0.0020);
// 12. Chanfro de entrada do difusor superior
profileShape.lineTo(0.0018, S - 0.0006);
// 13. Extremidade frontal superior do braço vertical
profileShape.lineTo(0.0012, S);
// 14. Face vertical de assentamento contra o móvel
profileShape.lineTo(0, S);
profileShape.lineTo(0, chamferCorner);
profileShape.closePath();

const extrudeSettings = { depth: 0.1, bevelEnabled: false };
const geo = new THREE.ExtrudeGeometry(profileShape, extrudeSettings);
geo.computeBoundingBox();
const bb = geo.boundingBox!;
console.log('Alumínio Bounding Box:', {
  x: [(bb.min.x * 1000).toFixed(1), (bb.max.x * 1000).toFixed(1)],
  y: [(bb.min.y * 1000).toFixed(1), (bb.max.y * 1000).toFixed(1)],
  z: [(bb.min.z * 1000).toFixed(1), (bb.max.z * 1000).toFixed(1)]
});

// Agora o Difusor de Policarbonato Leitoso com Garras de Travamento Snap-in:
const diffuserShape = new THREE.Shape();
// Inicia na ponta superior
diffuserShape.moveTo(0.0012, S);
// Curva convexa externa difusora (arco suave de 120° de emissão de luz)
diffuserShape.quadraticCurveTo(S * 0.72, S * 0.72, S, 0.0012);
// Extremidade frontal inferior
diffuserShape.lineTo(S - 0.0006, 0.0018);
// Garra de retenção inferior snap-in
diffuserShape.lineTo(S - 0.0018, 0.0018);
diffuserShape.lineTo(S - 0.0018, 0.0012);
diffuserShape.lineTo(S - 0.0032, 0.0012);
diffuserShape.lineTo(S - 0.0032, 0.0022);
// Curva interna do difusor (espessura de 1.0mm)
diffuserShape.quadraticCurveTo(S * 0.64, S * 0.64, 0.0022, S - 0.0032);
// Garra de retenção superior snap-in
diffuserShape.lineTo(0.0012, S - 0.0032);
diffuserShape.lineTo(0.0012, S - 0.0018);
diffuserShape.lineTo(0.0018, S - 0.0018);
diffuserShape.lineTo(0.0018, S - 0.0006);
diffuserShape.closePath();

const diffGeo = new THREE.ExtrudeGeometry(diffuserShape, extrudeSettings);
diffGeo.computeBoundingBox();
const diffBb = diffGeo.boundingBox!;
console.log('Difusor Bounding Box:', {
  x: [(diffBb.min.x * 1000).toFixed(1), (diffBb.max.x * 1000).toFixed(1)],
  y: [(diffBb.min.y * 1000).toFixed(1), (diffBb.max.y * 1000).toFixed(1)],
  z: [(diffBb.min.z * 1000).toFixed(1), (diffBb.max.z * 1000).toFixed(1)]
});

// Fita LED COB 12V assentada diretamente sobre o leito plano a 45°:
// Centro do leito:
const centerBedX = (wall + bedEnd) / 2;
const centerBedY = (bedEnd + wall) / 2;
console.log('Centro do leito:', (centerBedX * 1000).toFixed(2), (centerBedY * 1000).toFixed(2));
console.log('Largura da fita LED: 9.0 mm, espessura: 1.5 mm');

console.log('--- TESTE CONCLUÍDO COM SUCESSO ---');
