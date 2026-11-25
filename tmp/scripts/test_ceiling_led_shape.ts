import * as THREE from 'three';

console.log('--- TESTANDO GEOMETRIA DO PERFIL LINEAR DE TETO ---');

const profW = 0.016; // 16mm largura externa
const profH = 0.010; // 10mm altura
const wall = 0.0012; // 1.2mm parede
const baseWall = 0.0014; // 1.4mm base superior
const toothW = 0.0006; // 0.6mm dente de retenção
const toothY = 0.0022; // 2.2mm do fundo aberto

// Shape do perfil U técnico (visto na seção XY transversal):
// Aberto em Y = 0 (voltado para baixo, onde o difusor encaixa), fechado no topo em Y = profH
const uShape = new THREE.Shape();
// Inicia no canto inferior esquerdo externo (-profW/2, 0)
uShape.moveTo(-profW / 2, 0);
// Sobe até o topo (-profW/2, profH)
uShape.lineTo(-profW / 2, profH);
// Vai até o canto superior direito (profW/2, profH)
uShape.lineTo(profW / 2, profH);
// Desce até o canto inferior direito (profW/2, 0)
uShape.lineTo(profW / 2, 0);
// Borda frontal direita
uShape.lineTo(profW / 2 - 0.0008, 0);
// Chanfro de entrada do difusor
uShape.lineTo(profW / 2 - wall, 0.0008);
// Parede interna direita subindo até o dente de retenção
uShape.lineTo(profW / 2 - wall, toothY - 0.0006);
// Dente de retenção direito (trava snap-in do difusor)
uShape.lineTo(profW / 2 - wall - toothW, toothY);
uShape.lineTo(profW / 2 - wall, toothY + 0.0006);
// Sobe pela parede interna direita até o teto do canal (leito da fita)
uShape.lineTo(profW / 2 - wall, profH - baseWall);
// Leito metálico horizontal superior para a fita LED
uShape.lineTo(-profW / 2 + wall, profH - baseWall);
// Desce pela parede interna esquerda até o dente de retenção esquerdo
uShape.lineTo(-profW / 2 + wall, toothY + 0.0006);
// Dente de retenção esquerdo (trava snap-in do difusor)
uShape.lineTo(-profW / 2 + wall + toothW, toothY);
uShape.lineTo(-profW / 2 + wall, toothY - 0.0006);
// Desce até o chanfro de entrada
uShape.lineTo(-profW / 2 + wall, 0.0008);
uShape.lineTo(-profW / 2 + 0.0008, 0);
uShape.closePath();

const extrudeSettings = { depth: 1.0, bevelEnabled: false };
const aluGeo = new THREE.ExtrudeGeometry(uShape, extrudeSettings);
aluGeo.computeBoundingBox();
const bb = aluGeo.boundingBox!;
console.log('Perfil Teto Alumínio BB:', {
  x: [(bb.min.x * 1000).toFixed(1), (bb.max.x * 1000).toFixed(1)],
  y: [(bb.min.y * 1000).toFixed(1), (bb.max.y * 1000).toFixed(1)],
  z: [(bb.min.z * 1000).toFixed(1), (bb.max.z * 1000).toFixed(1)]
});

// Shape do Difusor de Teto com travas snap-in:
const diffShape = new THREE.Shape();
const diffProtrusion = 0.0012; // 1.2mm de projeção inferior arredondada
diffShape.moveTo(-profW / 2 + 0.0006, -diffProtrusion);
diffShape.lineTo(profW / 2 - 0.0006, -diffProtrusion);
diffShape.lineTo(profW / 2 - 0.0006, 0);
// Garra de retenção direita
diffShape.lineTo(profW / 2 - wall + 0.0002, 0);
diffShape.lineTo(profW / 2 - wall + 0.0002, toothY - 0.0004);
diffShape.lineTo(profW / 2 - wall - toothW + 0.0002, toothY + 0.0004);
diffShape.lineTo(profW / 2 - wall - 0.0008, toothY + 0.0004);
diffShape.lineTo(profW / 2 - wall - 0.0008, 0.0006);
// Face interna da lente difusora
diffShape.lineTo(-profW / 2 + wall + 0.0008, 0.0006);
// Garra de retenção esquerda
diffShape.lineTo(-profW / 2 + wall + 0.0008, toothY + 0.0004);
diffShape.lineTo(-profW / 2 + wall + toothW - 0.0002, toothY + 0.0004);
diffShape.lineTo(-profW / 2 + wall - 0.0002, toothY - 0.0004);
diffShape.lineTo(-profW / 2 + wall - 0.0002, 0);
diffShape.lineTo(-profW / 2 + 0.0006, 0);
diffShape.closePath();

const diffGeo = new THREE.ExtrudeGeometry(diffShape, extrudeSettings);
diffGeo.computeBoundingBox();
const diffBb = diffGeo.boundingBox!;
console.log('Difusor Teto BB:', {
  x: [(diffBb.min.x * 1000).toFixed(1), (diffBb.max.x * 1000).toFixed(1)],
  y: [(diffBb.min.y * 1000).toFixed(1), (diffBb.max.y * 1000).toFixed(1)],
  z: [(diffBb.min.z * 1000).toFixed(1), (diffBb.max.z * 1000).toFixed(1)]
});

console.log('--- TESTE CONCLUÍDO COM SUCESSO ---');
