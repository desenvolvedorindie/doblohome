import * as THREE from 'three';

// 1. Testa que BoxGeometry com EdgesGeometry tem exatamente 12 arestas (24 vértices) e ZERO diagonais
const boxGeo = new THREE.BoxGeometry(0.4, 0.5, 0.8);
const edgesGeo = new THREE.EdgesGeometry(boxGeo, 20);
const linesCount = edgesGeo.attributes.position.count / 2;

console.log('BoxGeometry edges count:', linesCount);
if (linesCount !== 12) {
  throw new Error(`Esperado 12 arestas, mas obteve ${linesCount}`);
}

console.log('Teste de EdgesGeometry sem diagonais passou com sucesso!');
