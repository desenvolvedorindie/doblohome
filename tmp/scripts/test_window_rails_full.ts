import * as THREE from 'three';

console.log('Testing geometry generation for window rail and window roller...');

// Mat mockup
const mats = {
  telescopicRail: new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.85, roughness: 0.25 }),
  flexiblePanelSubstrate: new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 }),
  cableChain: new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 }),
};

// 1. Test Window Roller
function createWindowRoller(mats: any, axis: 'x' | 'z', headSide: 1 | -1): THREE.Group {
  const rollerGroup = new THREE.Group();

  // A. Caixa / suporte metálico da roldana (fixado na aba da bandeja móvel)
  const bracketW = axis === 'x' ? 0.016 : 0.028;
  const bracketL = axis === 'x' ? 0.028 : 0.016;
  const bracketGeo = new THREE.BoxGeometry(bracketW, 0.014, bracketL);
  const bracket = new THREE.Mesh(bracketGeo, mats.telescopicRail);
  bracket.position.y = 0.004;
  bracket.castShadow = true;
  rollerGroup.add(bracket);

  // B. Roda de Nylon da roldana (diâmetro 22mm, largura 7mm com canal côncavo)
  const wheelR = 0.011;
  const wheelThick = 0.007;
  const wheelGeo = new THREE.CylinderGeometry(wheelR, wheelR, wheelThick, 20);
  if (axis === 'x') {
    wheelGeo.rotateZ(Math.PI / 2);
  } else {
    wheelGeo.rotateX(Math.PI / 2);
  }
  const nylonMat = mats.flexiblePanelSubstrate || mats.telescopicRail;
  const wheel = new THREE.Mesh(wheelGeo, nylonMat);
  wheel.position.y = -0.002;
  wheel.castShadow = true;
  rollerGroup.add(wheel);

  // C. Rolamento blindado central em aço inox
  const bearingGeo = new THREE.CylinderGeometry(0.0055, 0.0055, wheelThick + 0.0015, 14);
  if (axis === 'x') {
    bearingGeo.rotateZ(Math.PI / 2);
  } else {
    bearingGeo.rotateX(Math.PI / 2);
  }
  const bearing = new THREE.Mesh(bearingGeo, mats.telescopicRail);
  bearing.position.y = -0.002;
  bearing.castShadow = true;
  rollerGroup.add(bearing);

  // D. Eixo do parafuso M8 Inox com cabeça sextavada flangeada e porca auto-travante
  const shaftLen = 0.026;
  const shaftGeo = new THREE.CylinderGeometry(0.004, 0.004, shaftLen, 12);
  if (axis === 'x') shaftGeo.rotateZ(Math.PI / 2);
  else shaftGeo.rotateX(Math.PI / 2);
  const shaft = new THREE.Mesh(shaftGeo, mats.telescopicRail);
  shaft.position.y = -0.002;
  shaft.castShadow = true;
  rollerGroup.add(shaft);

  // Cabeça do parafuso
  const headGeo = new THREE.CylinderGeometry(0.007, 0.007, 0.004, 12);
  if (axis === 'x') headGeo.rotateZ(Math.PI / 2);
  else headGeo.rotateX(Math.PI / 2);
  const head = new THREE.Mesh(headGeo, mats.telescopicRail);
  head.position.y = -0.002;
  if (axis === 'x') head.position.x = headSide * (shaftLen / 2);
  else head.position.z = headSide * (shaftLen / 2);
  head.castShadow = true;
  rollerGroup.add(head);

  // Porca Parlock M8
  const nutGeo = new THREE.CylinderGeometry(0.0065, 0.0065, 0.0045, 6);
  if (axis === 'x') nutGeo.rotateZ(Math.PI / 2);
  else nutGeo.rotateX(Math.PI / 2);
  const nut = new THREE.Mesh(nutGeo, mats.telescopicRail);
  nut.position.y = -0.002;
  if (axis === 'x') nut.position.x = -headSide * (shaftLen / 2);
  else nut.position.z = -headSide * (shaftLen / 2);
  nut.castShadow = true;
  rollerGroup.add(nut);

  rollerGroup.userData = {
    isBoltGuide: true,
    isWindowRoller: true,
    barLabel: 'Roldana de Nylon c/ Rolamento Inox p/ Trilho de Janela',
    profileSpec: 'Roldana de Nylon Blindada c/ Rolamento Inox 28mm p/ Janela de Correr',
  };

  return rollerGroup;
}

const roller = createWindowRoller(mats, 'x', 1);
console.log('Roller created successfully with children:', roller.children.length);
console.log('UserData:', roller.userData);
