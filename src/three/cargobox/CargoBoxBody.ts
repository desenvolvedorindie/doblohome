import * as THREE from 'three';
import { MaterialLibrary } from '../Materials';
import { TextureGenerator } from '../Textures';

export interface CargoBoxBodyParams {
  L: number;
  W: number;
  H: number;
  boxCenterZ: number;
  baseY: number;
  profileSize: number;
  waterTankDiameterMm: number;
  waterTankEnabled: boolean;
  hingeSide: 'driver' | 'passenger';
  subchassisWidth: number;
  boxGroup: THREE.Group;
  boxLidGroup: THREE.Group;
  getEmblemTexture: () => THREE.CanvasTexture;
}

export class CargoBoxBody {
  static build(params: CargoBoxBodyParams) {
    const {
      L,
      W,
      H,
      boxCenterZ,
      baseY,
      profileSize,
      waterTankDiameterMm,
      waterTankEnabled,
      hingeSide,
      subchassisWidth,
      boxGroup,
      boxLidGroup,
      getEmblemTexture
    } = params;

    const mats = MaterialLibrary.materials;
    const yBase = baseY + profileSize / 2;

    const tubH = H * 0.42; // Cuba inferior
    const lidH = H * 0.58; // Tampa superior

    // O baú mantém seu tamanho integral (W x L x H) sem redução; a estrutura é quem se expande
    const effectiveW = W;
    const effectiveTubW = W * 0.94;

    const cargoBoxData = {
      isCargoBox: true,
      cargoBoxRoot: boxGroup,
      barLabel: 'Baú de Teto Motobul Off Road',
      boxLength: Math.round(L * 1000),
      boxWidth: Math.round(effectiveW * 1000),
      boxHeight: Math.round(H * 1000),
      profileSpec: `${Math.round(L * 1000)} × ${Math.round(effectiveW * 1000)} × ${Math.round(H * 1000)} mm`,
      volumeLiters: 600,
      maxLoadKg: 50,
      material: 'Plástico ABS com Proteção UV',
      purpose: 'Bagageiro de teto aerodinâmico para transporte de bagagens e equipamentos com abertura assistida'
    };
    boxGroup.userData = cargoBoxData;

    // --- 1. CUBA INFERIOR ---
    const tubGroup = new THREE.Group();

    const tubGeo = new THREE.BoxGeometry(effectiveTubW, tubH, L * 0.96);
    const tubMesh = new THREE.Mesh(tubGeo, mats.cargoBoxBase);
    tubMesh.position.set(0, tubH / 2, 0);
    tubMesh.castShadow = true;
    tubMesh.receiveShadow = true;
    tubMesh.userData = { isCargoBoxVolume: true, barLabel: 'Baú de Teto (Cuba Inferior)', profileSpec: `${Math.round(L * 1000)}x${Math.round(effectiveW * 1000)}x${Math.round(H * 1000)}mm` };
    tubGroup.add(tubMesh);

    const flangeGeo = new THREE.BoxGeometry(effectiveW * 0.98, 0.018, L);
    const flangeMesh = new THREE.Mesh(flangeGeo, mats.cargoBoxBase);
    flangeMesh.position.set(0, tubH, 0);
    flangeMesh.castShadow = true;
    tubGroup.add(flangeMesh);

    const clampZOffsets = [-L * 0.35, L * 0.35];
    clampZOffsets.forEach(cz => {
      const uClampL = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, effectiveW * 0.18, 12), mats.stainlessHinge);
      uClampL.rotation.z = Math.PI / 2;
      uClampL.position.set(-effectiveW * 0.32, -0.01, cz);
      tubGroup.add(uClampL);

      const uClampR = uClampL.clone();
      uClampR.position.x = effectiveW * 0.32;
      tubGroup.add(uClampR);
    });

    tubGroup.position.set(0, yBase, boxCenterZ);
    boxGroup.add(tubGroup);

    // --- 2. TAMPA SUPERIOR NERVURADA ---
    boxLidGroup.position.set(
      hingeSide === 'driver' ? -effectiveW * 0.48 : effectiveW * 0.48,
      yBase + tubH,
      boxCenterZ
    );

    const lidInner = new THREE.Group();
    lidInner.position.set(hingeSide === 'driver' ? effectiveW * 0.48 : -effectiveW * 0.48, 0, 0);

    const lidShellGeo = new THREE.BoxGeometry(effectiveW * 0.96, lidH, L * 0.98);
    const lidShell = new THREE.Mesh(lidShellGeo, mats.cargoBoxShell);
    lidShell.position.set(0, lidH / 2, 0);
    lidShell.castShadow = true;
    lidShell.receiveShadow = true;
    lidShell.userData = { isCargoBoxVolume: true, barLabel: 'Baú de Teto (Tampa Superior)', profileSpec: `${Math.round(L * 1000)}x${Math.round(effectiveW * 1000)}x${Math.round(H * 1000)}mm` };
    lidInner.add(lidShell);

    const skirtGeo = new THREE.BoxGeometry(effectiveW, 0.038, L * 1.025);
    const skirtMesh = new THREE.Mesh(skirtGeo, mats.cargoBoxShell);
    skirtMesh.position.set(0, 0.019, 0);
    skirtMesh.castShadow = true;
    skirtMesh.receiveShadow = true;
    lidInner.add(skirtMesh);

    const noseGeo = new THREE.BoxGeometry(effectiveW * 0.94, lidH * 0.72, L * 0.20);
    const noseMesh = new THREE.Mesh(noseGeo, mats.cargoBoxShell);
    noseMesh.position.set(0, lidH * 0.44, -L * 0.43);
    noseMesh.rotation.x = -0.22;
    lidInner.add(noseMesh);

    const tailMesh = noseMesh.clone();
    tailMesh.position.z = L * 0.43;
    tailMesh.rotation.x = 0.22;
    lidInner.add(tailMesh);

    // Quadrantes waffle de reforço
    const ribRows = 5;
    const ribCols = 4;
    const ribPadX = (effectiveW * 0.82) / ribCols;
    const ribPadZ = (L * 0.74) / ribRows;

    for (let r = 0; r < ribRows; r++) {
      for (let c = 0; c < ribCols; c++) {
        const rx = -effectiveW * 0.41 + ribPadX * (c + 0.5);
        const rz = -L * 0.37 + ribPadZ * (r + 0.5);

        const ribBox = new THREE.Mesh(
          new THREE.BoxGeometry(ribPadX * 0.74, 0.015, ribPadZ * 0.70),
          mats.cargoBoxRib
        );
        ribBox.position.set(rx, lidH + 0.0075, rz);
        ribBox.castShadow = true;
        lidInner.add(ribBox);
      }
    }

    // Gomos verticais traseiros
    const rearRibCols = [-effectiveW * 0.38, -effectiveW * 0.24, -effectiveW * 0.09, effectiveW * 0.09, effectiveW * 0.24, effectiveW * 0.38];
    rearRibCols.forEach(rx => {
      const rib = new THREE.Mesh(
        new THREE.BoxGeometry(effectiveW * 0.09, lidH * 0.75, 0.024),
        mats.cargoBoxRib
      );
      rib.position.set(rx, lidH * 0.45, L * 0.495);
      rib.castShadow = true;
      lidInner.add(rib);
    });

    // Gomos laterais
    const sideGillsCount = 5;
    const gillSpacing = (L * 0.68) / (sideGillsCount - 1);
    for (let i = 0; i < sideGillsCount; i++) {
      const gz = -L * 0.34 + i * gillSpacing;

      const gillL = new THREE.Mesh(new THREE.BoxGeometry(0.020, lidH * 0.80, 0.065), mats.cargoBoxRib);
      gillL.position.set(-effectiveW * 0.485, lidH * 0.46, gz);
      lidInner.add(gillL);

      const gillR = gillL.clone();
      gillR.position.x = effectiveW * 0.485;
      lidInner.add(gillR);
    }

    // Fechadura central
    const lockHousing = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.08, 0.025), mats.cargoBoxLatch);
    lockHousing.position.set(0, lidH * 0.22, L * 0.498);
    lidInner.add(lockHousing);

    const lockPlate = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.05, 0.012), (mats as any).cargoBoxLock || mats.cargoBoxLatch);
    lockPlate.position.set(0, lidH * 0.20, L * 0.508);
    lidInner.add(lockPlate);

    const keyHole = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.015, 12), mats.cargoBoxLatch);
    keyHole.rotation.x = Math.PI / 2;
    keyHole.position.set(0, lidH * 0.22, L * 0.512);
    lidInner.add(keyHole);

    // Fivelas traseiras
    const rearBucklesX = [-effectiveW * 0.24, effectiveW * 0.24];
    rearBucklesX.forEach(bx => {
      const bMesh = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.07, 0.028), mats.cargoBoxLatch);
      bMesh.position.set(bx, lidH * 0.16, L * 0.502);
      lidInner.add(bMesh);
    });

    // Fecho dianteiro
    const frontLatch = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.07, 0.025), mats.cargoBoxLatch);
    frontLatch.position.set(0, lidH * 0.15, -L * 0.49);
    lidInner.add(frontLatch);

    // Fivelas laterais
    const buckleZOffsets = [-L * 0.26, 0, L * 0.26];
    buckleZOffsets.forEach(bz => {
      const bL = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.05, 0.032), mats.cargoBoxLatch);
      bL.position.set(-effectiveW * 0.49, lidH * 0.12, bz);
      lidInner.add(bL);

      const bR = bL.clone();
      bR.position.x = effectiveW * 0.49;
      lidInner.add(bR);
    });

    // Emblemas Motobul
    const emblemTex = getEmblemTexture();
    const emblemMat = new THREE.MeshBasicMaterial({
      map: emblemTex,
      transparent: true,
      side: THREE.DoubleSide
    });

    const emblemRearGeo = new THREE.PlaneGeometry(0.18, 0.09);
    const emblemRear = new THREE.Mesh(emblemRearGeo, emblemMat);
    emblemRear.position.set(-effectiveW * 0.36, lidH * 0.26, L * 0.505);
    lidInner.add(emblemRear);

    const emblemGeo = new THREE.PlaneGeometry(0.24, 0.12);
    const emblemL = new THREE.Mesh(emblemGeo, emblemMat);
    emblemL.rotation.y = -Math.PI / 2;
    emblemL.position.set(-effectiveW * 0.492, lidH * 0.45, -L * 0.25);
    lidInner.add(emblemL);

    const emblemR = new THREE.Mesh(emblemGeo, emblemMat);
    emblemR.rotation.y = Math.PI / 2;
    emblemR.position.set(effectiveW * 0.492, lidH * 0.45, -L * 0.25);
    lidInner.add(emblemR);

    boxLidGroup.add(lidInner);
    boxGroup.add(boxLidGroup);

    // Propaga metadados para todas as malhas do baú para detecção precisa no hover
    boxGroup.traverse((child: any) => {
      if (child.isMesh) {
        child.userData = {
          ...cargoBoxData,
          ...child.userData,
          isCargoBox: true,
          cargoBoxRoot: boxGroup
        };
      }
    });
  }
}
