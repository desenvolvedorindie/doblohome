import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as THREE from 'three';
import { SceneRaycaster } from '../src/three/scene/SceneRaycaster';

describe('Modo Solo e Transparência das Barras do Rack', () => {
  let mockSceneManager: any;
  let barA: THREE.Mesh;
  let barB: THREE.Mesh;
  let otherMesh: THREE.Mesh;
  let onSoloBarChange: any;

  beforeEach(() => {
    const scene = new THREE.Scene();
    const solarGroup = new THREE.Group();
    const vehicleGroup = new THREE.Group();
    scene.add(solarGroup);
    scene.add(vehicleGroup);

    // Barra A do rack
    const geoA = new THREE.BoxGeometry(0.04, 0.04, 1.5);
    const matA = new THREE.MeshStandardMaterial({ color: 0xcccccc, transparent: false, opacity: 1.0 });
    barA = new THREE.Mesh(geoA, matA);
    barA.position.set(0, 2.06, 0);
    barA.userData = { isBar: true, barLabel: 'Longarina Lateral A', barLength: 1.5, profileSpec: 'Metalon 40x40' };
    solarGroup.add(barA);

    // Barra B do rack
    const geoB = new THREE.BoxGeometry(1.4, 0.04, 0.04);
    const matB = new THREE.MeshStandardMaterial({ color: 0xaaaaaa, transparent: false, opacity: 1.0 });
    barB = new THREE.Mesh(geoB, matB);
    barB.position.set(0, 2.06, 0.5);
    barB.userData = { isBar: true, barLabel: 'Travessa Transversal B', barLength: 1.4, profileSpec: 'Metalon 40x40' };
    solarGroup.add(barB);

    // Outro objeto do veículo / painel
    const geoOther = new THREE.BoxGeometry(1, 1, 1);
    const matOther = new THREE.MeshStandardMaterial({ color: 0x111111, transparent: false, opacity: 1.0 });
    otherMesh = new THREE.Mesh(geoOther, matOther);
    vehicleGroup.add(otherMesh);

    scene.updateMatrixWorld(true);

    onSoloBarChange = vi.fn();

    const soloOriginalMaterials = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>();

    mockSceneManager = {
      scene,
      camera: new THREE.PerspectiveCamera(45, 800 / 600, 0.1, 1000),
      viewMode: 'assembled',
      raycaster: new THREE.Raycaster(),
      mouse: new THREE.Vector2(),
      solarSystem: { group: solarGroup },
      vehicle: { group: vehicleGroup },
      internalBoxesBuilder: { group: new THREE.Group() },
      soloedBar: null as THREE.Object3D | null,
      soloOriginalMaterials,
      onSoloBarChange,
      renderer: {
        domElement: {
          style: { cursor: '' },
          getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 })
        }
      },
      audio: { playLockClick: vi.fn() },

      clearSoloBar(notify = true) {
        if (this.soloOriginalMaterials.size > 0) {
          this.soloOriginalMaterials.forEach((origMat: any, mesh: any) => {
            if (mesh && origMat) {
              mesh.material = origMat;
            }
          });
          this.soloOriginalMaterials.clear();
        }
        this.soloedBar = null;
        if (notify && this.onSoloBarChange) {
          this.onSoloBarChange(null);
        }
      },

      toggleSoloBar(bar: THREE.Object3D) {
        if (this.soloedBar === bar) {
          this.clearSoloBar();
        } else {
          this.setSoloBar(bar);
        }
      },

      setSoloBar(targetBar: THREE.Object3D | null) {
        if (!targetBar) {
          this.clearSoloBar();
          return;
        }

        if (this.soloOriginalMaterials.size > 0) {
          this.soloOriginalMaterials.forEach((origMat: any, mesh: any) => {
            if (mesh && origMat) {
              mesh.material = origMat;
            }
          });
          this.soloOriginalMaterials.clear();
        }

        this.soloedBar = targetBar;

        const soloMeshes = new Set<THREE.Object3D>();
        targetBar.traverse((child) => {
          if ((child as any).isMesh) {
            soloMeshes.add(child);
          }
        });

        const rootGroups = [this.solarSystem.group, this.vehicle.group];
        rootGroups.forEach((group) => {
          group.traverse((child: any) => {
            if (child.isMesh && child.material) {
              if (soloMeshes.has(child)) {
                if (!this.soloOriginalMaterials.has(child)) {
                  this.soloOriginalMaterials.set(child, child.material);
                }
                const cloneActive = (m: any) => {
                  const clone = m.clone();
                  if (clone.emissive) {
                    clone.emissive.setHex(0x38bdf8);
                    clone.emissiveIntensity = 0.45;
                  }
                  return clone;
                };
                child.material = Array.isArray(child.material)
                  ? child.material.map(cloneActive)
                  : cloneActive(child.material);
              } else {
                if (!this.soloOriginalMaterials.has(child)) {
                  this.soloOriginalMaterials.set(child, child.material);
                }
                const cloneGhost = (m: any) => {
                  const clone = m.clone();
                  clone.transparent = true;
                  clone.opacity = Math.min(typeof clone.opacity === 'number' ? clone.opacity : 1, 0.20);
                  clone.depthWrite = false;
                  return clone;
                };
                child.material = Array.isArray(child.material)
                  ? child.material.map(cloneGhost)
                  : cloneGhost(child.material);
              }
            }
          });
        });

        if (this.onSoloBarChange) {
          this.onSoloBarChange({
            name: targetBar.userData?.barLabel || 'Barra',
            barLength: targetBar.userData?.barLength,
            barProfile: targetBar.userData?.profileSpec
          });
        }
      }
    };
  });

  it('1. Deve isolar a barra clicada em modo solo e deixar os outros objetos meio transparentes', () => {
    mockSceneManager.setSoloBar(barA);

    expect(mockSceneManager.soloedBar).toBe(barA);
    expect(onSoloBarChange).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Longarina Lateral A',
        barLength: 1.5
      })
    );

    // Barra A permanece opaca e destacada
    const currentMatA = barA.material as THREE.MeshStandardMaterial;
    expect(currentMatA.transparent).toBe(false);
    expect(currentMatA.opacity).toBe(1.0);
    expect(currentMatA.emissive.getHex()).toBe(0x38bdf8);

    // Barra B e demais objetos tornam-se semitransparentes (opacidade 0.20)
    const currentMatB = barB.material as THREE.MeshStandardMaterial;
    expect(currentMatB.transparent).toBe(true);
    expect(currentMatB.opacity).toBeCloseTo(0.20, 2);
    expect(currentMatB.depthWrite).toBe(false);

    const currentMatOther = otherMesh.material as THREE.MeshStandardMaterial;
    expect(currentMatOther.transparent).toBe(true);
    expect(currentMatOther.opacity).toBeCloseTo(0.20, 2);
  });

  it('2. Deve alternar (toggle) e restaurar os materiais originais ao clicar na mesma barra', () => {
    const origMatA = barA.material;
    const origMatB = barB.material;
    const origMatOther = otherMesh.material;

    // Primeiro clique: entra em solo
    mockSceneManager.toggleSoloBar(barA);
    expect(mockSceneManager.soloedBar).toBe(barA);
    expect((barB.material as any).transparent).toBe(true);

    // Segundo clique na mesma barra: sai do solo e restaura tudo
    mockSceneManager.toggleSoloBar(barA);
    expect(mockSceneManager.soloedBar).toBeNull();
    expect(barA.material).toBe(origMatA);
    expect(barB.material).toBe(origMatB);
    expect(otherMesh.material).toBe(origMatOther);
    expect(onSoloBarChange).toHaveBeenLastCalledWith(null);
  });

  it('3. Deve trocar o solo diretamente para outra barra quando clicada', () => {
    // Sola Barra A
    mockSceneManager.setSoloBar(barA);
    expect(mockSceneManager.soloedBar).toBe(barA);
    expect((barA.material as any).transparent).toBe(false);
    expect((barB.material as any).transparent).toBe(true);

    // Clica na Barra B: Barra B torna-se o novo solo
    mockSceneManager.setSoloBar(barB);
    expect(mockSceneManager.soloedBar).toBe(barB);
    expect((barB.material as any).transparent).toBe(false);
    expect((barB.material as any).emissive.getHex()).toBe(0x38bdf8);
    expect((barA.material as any).transparent).toBe(true);
    expect((barA.material as any).opacity).toBeCloseTo(0.20, 2);
  });

  it('4. Deve limpar o modo solo através de clearSoloBar', () => {
    mockSceneManager.setSoloBar(barA);
    expect(mockSceneManager.soloedBar).toBe(barA);

    mockSceneManager.clearSoloBar();
    expect(mockSceneManager.soloedBar).toBeNull();
    expect((barA.material as any).transparent).toBe(false);
    expect((barB.material as any).transparent).toBe(false);
    expect((otherMesh.material as any).transparent).toBe(false);
  });

  it('5. Integração com SceneRaycaster: clique na barra aciona toggleSoloBar', () => {
    // Posiciona a câmera olhando diretamente para barA
    mockSceneManager.camera.position.set(0, 2.06, 5);
    mockSceneManager.camera.lookAt(0, 2.06, 0);
    mockSceneManager.camera.updateMatrixWorld(true);

    // Simula clique no centro da tela (onde barA está localizada)
    SceneRaycaster.handleCanvasClick(mockSceneManager, 400, 300);

    expect(mockSceneManager.soloedBar).toBe(barA);
    expect((barB.material as any).transparent).toBe(true);
    expect((barA.material as any).transparent).toBe(false);

    // Clica novamente no centro da tela para desativar
    SceneRaycaster.handleCanvasClick(mockSceneManager, 400, 300);
    expect(mockSceneManager.soloedBar).toBeNull();
    expect((barB.material as any).transparent).toBe(false);
  });

  it('6. Integração com SceneRaycaster: clique no espaço vazio limpa o modo solo ativo', () => {
    mockSceneManager.setSoloBar(barA);
    expect(mockSceneManager.soloedBar).toBe(barA);

    mockSceneManager.camera.position.set(0, 2.06, 5);
    mockSceneManager.camera.lookAt(0, 2.06, 0);
    mockSceneManager.camera.updateMatrixWorld(true);

    // Simula clique no canto superior extremo onde não há objetos
    SceneRaycaster.handleCanvasClick(mockSceneManager, 10, 10);

    expect(mockSceneManager.soloedBar).toBeNull();
    expect((barB.material as any).transparent).toBe(false);
    expect(mockSceneManager.audio.playLockClick).toHaveBeenCalled();
  });
});
