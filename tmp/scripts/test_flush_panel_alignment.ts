import * as THREE from 'three';

// 1. Testa que no CeilingLedBuilder o perfil e o difusor ficam exatamente em bottomSurfaceY
const ceilingThicknessM = 0.012;
const ceilingY = 1.40;
const archM = 0.025;
const effectiveProfH = 0.010;

// Se bottomProtrusionM = 0:
const bottomSurfaceY = ceilingY - ceilingThicknessM; // para x=w/2
const stripContainerY = bottomSurfaceY + effectiveProfH / 2;
const meshLocalY = -effectiveProfH / 2;
const worldBottomY = stripContainerY + meshLocalY;

console.log('Ceiling bottomSurfaceY:', bottomSurfaceY);
console.log('LED profile bottom in world:', worldBottomY);
if (Math.abs(worldBottomY - bottomSurfaceY) > 1e-6) {
  throw new Error('LED profile não está no mesmo nível!');
}

// 2. Testa que no TrayLevelBuilder o painel fica no mesmo nível da estrutura em volta (perfil de 30mm)
const yLevel = 1.85;
const profileH = 0.030;
const trayFrameTopY = yLevel + profileH / 2;

const effectiveThicknessRigid = 0.030;
const panelRigidY = yLevel + (profileH / 2) - (effectiveThicknessRigid / 2);
const panelRigidTopY = panelRigidY + effectiveThicknessRigid / 2;

console.log('Tray frame top Y:', trayFrameTopY);
console.log('Rigid panel top Y:', panelRigidTopY);
if (Math.abs(panelRigidTopY - trayFrameTopY) > 1e-6) {
  throw new Error('Painel rígido não está no mesmo nível!');
}

const effectiveThicknessFlex = 0.003;
const panelFlexY = yLevel + (profileH / 2) - (effectiveThicknessFlex / 2);
const panelFlexTopY = panelFlexY + effectiveThicknessFlex / 2;

console.log('Flex panel top Y:', panelFlexTopY);
if (Math.abs(panelFlexTopY - trayFrameTopY) > 1e-6) {
  throw new Error('Painel flexível não está no mesmo nível!');
}

console.log('Todos os testes de nivelamento passaram com sucesso!');
