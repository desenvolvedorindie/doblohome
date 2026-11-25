import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { attachEndCapsToMesh, buildMetalonCapMesh } from '../src/three/metalon/MetalonRectGeometry';
import { findCoverTarget, resolveSceneHoverTarget } from '../src/three/scene/raycaster/RaycasterTargetResolver';
import { buildTargetHoverPayload } from '../src/three/scene/raycaster/RaycasterHoverPayloads';

describe('Detecção e Identificação de Covers no Raycaster', () => {
  it('1. buildMetalonCapMesh deve possuir userData de Cover completo', () => {
    const capGroup = buildMetalonCapMesh(0.030, 0.030, 0.0015);

    expect(capGroup.userData.isCover).toBe(true);
    expect(capGroup.userData.isMetalonCap).toBe(true);
    expect(capGroup.userData.name).toContain('Cover / Ponteira Plástica');
    expect(capGroup.userData.category).toBe('🛡️ Cover / Acabamento');

    const payload = buildTargetHoverPayload(capGroup);
    expect(payload.isCover).toBe(true);
    expect(payload.name).toContain('Cover / Ponteira Plástica');
    expect(payload.category).toContain('Cover');
    expect(payload.material).toBe('Polietileno de Alta Densidade (PEAD)');
  });

  it('2. attachEndCapsToMesh deve anexar ponteiras com userData isCover no mesh pai', () => {
    const parentBar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 1.0));
    parentBar.userData = { isBar: true, name: 'Longarina Principal' };

    attachEndCapsToMesh(parentBar, 1.0, 0.040, 0.040, 0.002, 'z');

    const caps = parentBar.children.filter((c) => c.name === 'MetalonCapMesh');
    expect(caps.length).toBe(2);
    const capPos = caps[0];
    const capNeg = caps[1];

    expect(capPos).toBeDefined();
    expect(capNeg).toBeDefined();
    expect(capPos?.userData.isCover).toBe(true);
    expect(capPos?.userData.name).toContain('40×40 mm');

    // Ao testar com uma das peças filhas da ponteira (ex: flange), findCoverTarget deve encontrar capPos
    const flange = capPos?.getObjectByName('MetalonCap_Flange');
    expect(flange).toBeDefined();

    const target = findCoverTarget(flange!);
    expect(target).toBe(capPos);
  });

  it('3. resolveSceneHoverTarget deve priorizar o Cover sobre a barra pai quando o raio atingir a ponteira', () => {
    const scene = new THREE.Scene();
    const parentBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 0.04, 1.0),
      new THREE.MeshBasicMaterial()
    );
    parentBar.userData = { isBar: true, name: 'Longarina da Bandeja' };
    scene.add(parentBar);

    attachEndCapsToMesh(parentBar, 1.0, 0.040, 0.040, 0.002, 'z');

    const capPos = parentBar.children.find((c) => c.name === 'MetalonCapMesh')!;
    const flange = capPos.getObjectByName('MetalonCap_Flange') as THREE.Mesh;

    // Configura Raycaster fake apontando para o flange
    const raycaster = {
      intersectObjects: () => [{ object: flange, point: new THREE.Vector3(0, 0, 0.502) }]
    };

    const mockSceneManager = {
      scene,
      raycaster,
      viewMode: 'assembled',
      solarSystem: { group: scene },
      vehicle: { group: new THREE.Group() },
      internalBoxesBuilder: { group: new THREE.Group() }
    };

    const resolved = resolveSceneHoverTarget(mockSceneManager, null);
    expect(resolved).toBe(capPos);

    const payload = buildTargetHoverPayload(resolved!);
    expect(payload.isCover).toBe(true);
    expect(payload.name).toContain('Cover / Ponteira Plástica');
  });

  it('4. Cover com passa-fio de LED no teto deve retornar payload de Cover', () => {
    const ledCap = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.010, 0.002));
    ledCap.name = 'CeilingLedCap_Front_1';
    ledCap.userData = {
      isCover: true,
      name: 'Cover / Ponteira Plástica com Passa-fio Ø3mm',
      category: '🛡️ Cover / Ponteira LED',
      material: 'Termoplástico ABS Preto / Anti-chama'
    };

    const target = findCoverTarget(ledCap);
    expect(target).toBe(ledCap);

    const payload = buildTargetHoverPayload(target!);
    expect(payload.isCover).toBe(true);
    expect(payload.name).toBe('Cover / Ponteira Plástica com Passa-fio Ø3mm');
    expect(payload.category).toBe('🛡️ Cover / Ponteira LED');
  });
});
