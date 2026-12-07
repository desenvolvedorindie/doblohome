import * as THREE from 'three';

export interface SceneEnvRefs {
  ground: THREE.Mesh;
  grid: THREE.GridHelper;
}

export class SceneEnvironment {
  static createScene(): THREE.Scene {
    const scene = new THREE.Scene();
    const isLight = typeof document !== 'undefined' && document.documentElement.classList.contains('light');
    const skyHex = isLight ? 0xd6ecff : 0x1b3252;
    scene.background = new THREE.Color(skyHex);
    scene.fog = new THREE.FogExp2(skyHex, isLight ? 0.0055 : 0.0075);
    return scene;
  }

  static createRenderer(container: HTMLElement): THREE.WebGLRenderer {
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true
    });
    const width = container.clientWidth || window.innerWidth || 800;
    const height = container.clientHeight || window.innerHeight || 600;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.30;
    (renderer as any).outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);
    return renderer;
  }

  static createEnvironment(scene: THREE.Scene): SceneEnvRefs {
    const isLight = typeof document !== 'undefined' && document.documentElement.classList.contains('light');
    const groundGeo = new THREE.PlaneGeometry(140, 140);
    const groundMat = new THREE.MeshStandardMaterial({
      color: isLight ? 0xe2e8f0 : 0x13233a,
      roughness: isLight ? 0.82 : 0.70,
      metalness: isLight ? 0.05 : 0.15
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.name = 'SceneGround';
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = 0;
    ground.receiveShadow = true;
    scene.add(ground);

    const grid = new THREE.GridHelper(
      120,
      240,
      isLight ? 0x64748b : 0x38bdf8,
      isLight ? 0xcbd5e1 : 0x1d4ed8
    );
    grid.name = 'SceneGrid';
    grid.position.y = 0.002;
    scene.add(grid);

    return { ground, grid };
  }

  static applyTheme(scene: THREE.Scene, isLight: boolean, refs?: SceneEnvRefs | null) {
    const skyHex = isLight ? 0xd6ecff : 0x1b3252;
    scene.background = new THREE.Color(skyHex);
    scene.fog = new THREE.FogExp2(skyHex, isLight ? 0.0055 : 0.0075);

    if (refs?.ground) {
      const mat = refs.ground.material as THREE.MeshStandardMaterial;
      mat.color.setHex(isLight ? 0xe2e8f0 : 0x13233a);
      mat.roughness = isLight ? 0.82 : 0.70;
      mat.metalness = isLight ? 0.05 : 0.15;
    }

    if (refs?.grid) {
      scene.remove(refs.grid);
      refs.grid.geometry.dispose();
      if (Array.isArray(refs.grid.material)) {
        refs.grid.material.forEach((m) => m.dispose());
      } else {
        refs.grid.material.dispose();
      }
      const nextGrid = new THREE.GridHelper(
        120,
        240,
        isLight ? 0x64748b : 0x38bdf8,
        isLight ? 0xcbd5e1 : 0x1d4ed8
      );
      nextGrid.name = 'SceneGrid';
      nextGrid.position.y = 0.002;
      scene.add(nextGrid);
      refs.grid = nextGrid;
    }
  }
}
