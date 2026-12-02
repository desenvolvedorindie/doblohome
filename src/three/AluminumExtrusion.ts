import * as THREE from 'three';
import { MaterialLibrary } from './Materials';
import { attachEndCapsToMesh } from './metalon/MetalonRectGeometry';

/**
 * Fábrica de Perfis de Alumínio Estrutural (Aluminium Extrusion Factory)
 * Modelação paramétrica de alta precisão baseada no desenho técnico de perfis T-Slot 40x40 (Série 40 Base 8).
 */
export class AluminumExtrusionFactory {
  static geoCache = new Map<string, THREE.BufferGeometry>();
  static shapes = new Map<number, THREE.Shape>();
  static bracketGeoCache: THREE.BufferGeometry | null = null;
  static screwMeshCache: THREE.Mesh | null = null;

  /**
   * Retorna o shape 2D em cache para o tamanho especificado (ex: 30mm ou 40mm)
   */
  static getProfileShape(size = 0.040): THREE.Shape {
    const key = Math.round(size * 1000);
    if (!this.shapes.has(key)) {
      this.shapes.set(key, this.buildProfileShape(size));
    }
    return this.shapes.get(key)!;
  }

  /**
   * Constrói o THREE.Shape 2D exatamente conforme o desenho técnico de extrusão de alumínio
   */
  static buildProfileShape(size = 0.040): THREE.Shape {
    const hs = size / 2.0;               // 20.0 mm
    const slotW = 0.0082 / 2.0;          // 4.1 mm
    const innerW = 0.0196 / 2.0;         // 9.8 mm
    const lipT = 0.0025;                 // 2.5 mm
    const slotDepth = 0.0095;            // 9.5 mm
    const chamfer = 0.0015;              // 1.5 mm chanfro de canto
    const mouthChamfer = 0.0008;         // 0.8 mm chanfro de entrada da ranhura

    function rot(x: number, y: number, angle: number): [number, number] {
      const c = Math.cos(angle);
      const s = Math.sin(angle);
      return [x * c - y * s, x * s + y * c];
    }

    const sidePts: [number, number][] = [
      [-hs + chamfer, hs],
      [-slotW - mouthChamfer, hs],
      [-slotW, hs - mouthChamfer],
      [-slotW, hs - lipT],
      [-innerW, hs - lipT - 0.0014],
      [-innerW, hs - slotDepth],
      [innerW, hs - slotDepth],
      [innerW, hs - lipT - 0.0014],
      [slotW, hs - lipT],
      [slotW, hs - mouthChamfer],
      [slotW + mouthChamfer, hs],
      [hs - chamfer, hs],
      [hs, hs - chamfer]
    ];

    const fullPts: [number, number][] = [];
    for (let side = 0; side < 4; side++) {
      const angle = -side * (Math.PI / 2.0);
      for (let i = 0; i < sidePts.length; i++) {
        const p = sidePts[i];
        const r = rot(p[0], p[1], angle);
        if (fullPts.length > 0) {
          const last = fullPts[fullPts.length - 1];
          if (Math.hypot(last[0] - r[0], last[1] - r[1]) < 1e-6) continue;
        }
        fullPts.push(r);
      }
    }

    const shape = new THREE.Shape();
    shape.moveTo(fullPts[0][0], fullPts[0][1]);
    for (let i = 1; i < fullPts.length; i++) {
      shape.lineTo(fullPts[i][0], fullPts[i][1]);
    }
    shape.closePath();

    // 1. Furo cilíndrico central (Ø 6.8 mm, rosca M8)
    const centerHole = new THREE.Path();
    const centerRadius = 0.0034;
    const centerSegments = 20;
    for (let i = 0; i <= centerSegments; i++) {
      const theta = (i / centerSegments) * Math.PI * 2;
      const x = Math.cos(theta) * centerRadius;
      const y = Math.sin(theta) * centerRadius;
      if (i === 0) centerHole.moveTo(x, y);
      else centerHole.lineTo(x, y);
    }
    shape.holes.push(centerHole);

    // 2. Quatro furos de alívio estrutural nos cantos (Ø 4.0 mm a ±13 mm do centro)
    const cornerR = 0.0020;
    const cornerDist = 0.0130;
    const cornerPositions: [number, number][] = [
      [-cornerDist, -cornerDist],
      [cornerDist, -cornerDist],
      [cornerDist, cornerDist],
      [-cornerDist, cornerDist]
    ];

    cornerPositions.forEach(([cx, cy]) => {
      const hole = new THREE.Path();
      const holeSegments = 14;
      for (let i = 0; i <= holeSegments; i++) {
        const theta = (i / holeSegments) * Math.PI * 2;
        const x = cx + Math.cos(theta) * cornerR;
        const y = cy + Math.sin(theta) * cornerR;
        if (i === 0) hole.moveTo(x, y);
        else hole.lineTo(x, y);
      }
      shape.holes.push(hole);
    });

    return shape;
  }

  /**
   * Retorna ou gera a geometria 3D extrudada do perfil (30x30 ou 40x40) com cache
   */
  static getProfileGeometry(length: number, size = 0.040, axis: 'x' | 'y' | 'z' = 'z'): THREE.BufferGeometry {
    const shape = this.getProfileShape(size);

    const cacheKey = `${size.toFixed(3)}_${length.toFixed(4)}_${axis}`;
    if (this.geoCache.has(cacheKey)) {
      return this.geoCache.get(cacheKey)!;
    }

    const extrudeSettings = {
      steps: 1,
      depth: length,
      bevelEnabled: false
    };

    const geo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
    geo.center();

    if (axis === 'x') {
      geo.rotateY(Math.PI / 2);
    } else if (axis === 'y') {
      geo.rotateX(Math.PI / 2);
    }

    geo.computeVertexNormals();
    // RECALCULA BoundingBox e BoundingSphere após rotações para precisão do Raycaster
    geo.computeBoundingBox();
    geo.computeBoundingSphere();

    this.geoCache.set(cacheKey, geo);
    return geo;
  }

  /**
   * Cria uma barra completa de extrusão de alumínio.
   * Adiciona uma hitbox BoxGeometry invisível para o Raycaster funcionar corretamente,
   * pois ExtrudeGeometry + center() + rotações causam bounding sphere desalinhada.
   */
  static createProfileMesh(
    length: number,
    material: THREE.Material,
    options: { axis?: 'x' | 'y' | 'z'; size?: number; showCutFace?: boolean; addCaps?: boolean; capMaterial?: THREE.Material } = {}
  ): THREE.Mesh {
    const axis = options.axis || 'z';
    const size = options.size || 0.040;
    const geo = this.getProfileGeometry(length, size, axis);

    // Mesh visual com a geometria extrudada precisa do perfil T-Slot
    const mesh = new THREE.Mesh(geo, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    // Hitbox invisível com BoxGeometry alinhada ao eixo — detectada com precisão pelo Raycaster
    let hitGeo: THREE.BoxGeometry;
    if (axis === 'z') {
      hitGeo = new THREE.BoxGeometry(size, size, length);
    } else if (axis === 'x') {
      hitGeo = new THREE.BoxGeometry(length, size, size);
    } else { // 'y'
      hitGeo = new THREE.BoxGeometry(size, length, size);
    }
    const hitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
    const hitMesh = new THREE.Mesh(hitGeo, hitMat);
    hitMesh.name = '__hitbox';
    // O raycaster ao acertar o hitMesh irá subir para o parent (mesh) para pegar userData
    mesh.add(hitMesh);

    if (options.showCutFace && MaterialLibrary.materials.aluminumCutFace) {
      const cutMat = MaterialLibrary.materials.aluminumCutFace;
      const endShape = this.getProfileShape(size);
      const endGeo = new THREE.ShapeGeometry(endShape);

      if (axis === 'z') {
        const endFront = new THREE.Mesh(endGeo, cutMat);
        endFront.position.set(0, 0, length / 2 + 0.0002);
        mesh.add(endFront);

        const endRear = new THREE.Mesh(endGeo, cutMat);
        endRear.rotation.y = Math.PI;
        endRear.position.set(0, 0, -length / 2 - 0.0002);
        mesh.add(endRear);
      } else if (axis === 'y') {
        const endTop = new THREE.Mesh(endGeo, cutMat);
        endTop.rotation.x = -Math.PI / 2;
        endTop.position.set(0, length / 2 + 0.0002, 0);
        mesh.add(endTop);

        const endBottom = new THREE.Mesh(endGeo, cutMat);
        endBottom.rotation.x = Math.PI / 2;
        endBottom.position.set(0, -length / 2 - 0.0002, 0);
        mesh.add(endBottom);
      }
    }

    if (options.addCaps) {
      attachEndCapsToMesh(mesh, length, size, size, 0.0020, axis, options.capMaterial);
    }

    return mesh;
  }

  /**
   * Constrói uma Cantoneira em L de alumínio (sem barra de reforço/nervura interna)
   * com furos de fixação e parafusos Allen nas abas a 90°.
   */
  static createCornerBracket(profileSize: number = 0.040): THREE.Group {
    const mats = MaterialLibrary.materials;
    const bracketMat = mats.extrusionBracket || mats.aluminumProfileBlack;
    const boltMat = mats.telescopicRail || mats.stainlessSteel || mats.metal || bracketMat;

    const group = new THREE.Group();
    group.name = profileSize === 0.030 ? "CornerBracket3030" : "CornerBracket4040";

    const bracketW = profileSize === 0.030 ? 0.026 : 0.036;
    const bracketL = profileSize === 0.030 ? 0.028 : 0.036;
    const bracketH = profileSize === 0.030 ? 0.028 : 0.036;
    const wallT = 0.0035;

    const holeRadius = profileSize === 0.030 ? 0.0035 : 0.0042; // ø7mm para M6 ou ø8.4mm para M8
    const holePosL = bracketL * 0.58;
    const holePosH = bracketH * 0.58;

    // 1. Aba 1 (Horizontal no plano X-Y, espessura wallT ao longo do eixo Z)
    const f1Shape = new THREE.Shape();
    f1Shape.moveTo(0, -bracketW / 2);
    f1Shape.lineTo(bracketL, -bracketW / 2);
    f1Shape.lineTo(bracketL, bracketW / 2);
    f1Shape.lineTo(0, bracketW / 2);
    f1Shape.closePath();

    const hole1 = new THREE.Path();
    hole1.absarc(holePosL, 0, holeRadius, 0, Math.PI * 2, true);
    f1Shape.holes.push(hole1);

    const f1Geo = new THREE.ExtrudeGeometry(f1Shape, {
      depth: wallT,
      bevelEnabled: true,
      bevelThickness: 0.0006,
      bevelSize: 0.0006,
      bevelSegments: 2
    });
    const f1Mesh = new THREE.Mesh(f1Geo, bracketMat);
    f1Mesh.position.set(-bracketL / 2, 0, -bracketH / 2);
    f1Mesh.castShadow = true;
    group.add(f1Mesh);

    // 2. Aba 2 (Vertical no plano Z-Y, espessura wallT ao longo do eixo X)
    // Conecta a 90° sem sobrepor o canto de f1
    const f2Shape = new THREE.Shape();
    f2Shape.moveTo(wallT, -bracketW / 2);
    f2Shape.lineTo(bracketH, -bracketW / 2);
    f2Shape.lineTo(bracketH, bracketW / 2);
    f2Shape.lineTo(wallT, bracketW / 2);
    f2Shape.closePath();

    const hole2 = new THREE.Path();
    hole2.absarc(holePosH, 0, holeRadius, 0, Math.PI * 2, true);
    f2Shape.holes.push(hole2);

    const f2Geo = new THREE.ExtrudeGeometry(f2Shape, {
      depth: wallT,
      bevelEnabled: true,
      bevelThickness: 0.0006,
      bevelSize: 0.0006,
      bevelSegments: 2
    });
    f2Geo.rotateY(Math.PI / 2);
    const f2Mesh = new THREE.Mesh(f2Geo, bracketMat);
    f2Mesh.position.set(-bracketL / 2, 0, -bracketH / 2);
    f2Mesh.castShadow = true;
    group.add(f2Mesh);

    // 3. Parafusos Allen com arruela plana inseridos nos furos das abas
    const boltHeadRadius = holeRadius * 1.5;
    const boltHeadH = 0.0035;
    const washerRadius = holeRadius * 1.85;
    const washerH = 0.0012;

    const washerGeo = new THREE.CylinderGeometry(washerRadius, washerRadius, washerH, 14);
    const boltHeadGeo = new THREE.CylinderGeometry(boltHeadRadius, boltHeadRadius, boltHeadH, 14);
    const socketGeo = new THREE.CylinderGeometry(boltHeadRadius * 0.55, boltHeadRadius * 0.55, 0.001, 6);
    const socketMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });

    // Parafuso na Aba 1 (eixo do parafuso ao longo de Z)
    washerGeo.rotateX(Math.PI / 2);
    boltHeadGeo.rotateX(Math.PI / 2);
    socketGeo.rotateX(Math.PI / 2);

    const posHole1X = holePosL - bracketL / 2;
    const posHole1Z = wallT - bracketH / 2;

    const washer1 = new THREE.Mesh(washerGeo, boltMat);
    washer1.position.set(posHole1X, 0, posHole1Z + washerH / 2);
    group.add(washer1);

    const bolt1 = new THREE.Mesh(boltHeadGeo, boltMat);
    bolt1.position.set(posHole1X, 0, posHole1Z + washerH + boltHeadH / 2);
    group.add(bolt1);

    const socket1 = new THREE.Mesh(socketGeo, socketMat);
    socket1.position.set(posHole1X, 0, posHole1Z + washerH + boltHeadH + 0.0001);
    group.add(socket1);

    // Parafuso na Aba 2 (eixo do parafuso ao longo de X)
    const washer2Geo = new THREE.CylinderGeometry(washerRadius, washerRadius, washerH, 14);
    const boltHead2Geo = new THREE.CylinderGeometry(boltHeadRadius, boltHeadRadius, boltHeadH, 14);
    const socket2Geo = new THREE.CylinderGeometry(boltHeadRadius * 0.55, boltHeadRadius * 0.55, 0.001, 6);
    washer2Geo.rotateZ(Math.PI / 2);
    boltHead2Geo.rotateZ(Math.PI / 2);
    socket2Geo.rotateZ(Math.PI / 2);

    const posHole2X = wallT - bracketL / 2;
    const posHole2Z = holePosH - bracketH / 2;

    const washer2 = new THREE.Mesh(washer2Geo, boltMat);
    washer2.position.set(posHole2X + washerH / 2, 0, posHole2Z);
    group.add(washer2);

    const bolt2 = new THREE.Mesh(boltHead2Geo, boltMat);
    bolt2.position.set(posHole2X + washerH + boltHeadH / 2, 0, posHole2Z);
    group.add(bolt2);

    const socket2 = new THREE.Mesh(socket2Geo, socketMat);
    socket2.position.set(posHole2X + washerH + boltHeadH + 0.0001, 0, posHole2Z);
    group.add(socket2);

    group.userData = {
      isCornerBracket: true,
      hasHoles: true,
      hasNoReinforcementRib: true,
      barLabel: `Cantoneira de Alumínio em L ${Math.round(bracketL * 1000)}x${Math.round(bracketH * 1000)}mm c/ Furos`,
      profileSpec: `Cantoneira Alumínio em L ${Math.round(bracketL * 1000)}x${Math.round(bracketH * 1000)}x${Math.round(wallT * 1000)}mm c/ Furos e Parafusos Allen M8`
    };

    return group;
  }

  /**
   * Adiciona cantoneiras 4040 com parafusos Allen em todos os 8 nós de junção do rack
   */
  static addRackBrackets(
    targetGroup: THREE.Group,
    width: number,
    length: number,
    zCenter: number,
    baseY: number,
    profileSize = 0.040,
    customMidZs: number[] | null = null
  ) {
    const halfW = width / 2;
    const innerEdgeX = halfW - profileSize;
    const offsetBracket = 0.018;

    const crossZs: { z: number; type: 'front' | 'rear' | 'mid' }[] = [
      { z: zCenter + length / 2 - profileSize / 2, type: 'front' },
      { z: zCenter - length / 2 + profileSize / 2, type: 'rear' }
    ];

    if (customMidZs && customMidZs.length > 0) {
      customMidZs.forEach((mz) => {
        if (mz !== undefined) crossZs.splice(1, 0, { z: mz, type: 'mid' });
      });
    }

    crossZs.forEach(cross => {
      const bLeft = this.createCornerBracket(profileSize);
      if (cross.type === 'front') {
        bLeft.position.set(-innerEdgeX + offsetBracket, baseY, cross.z - profileSize / 2 - offsetBracket);
        bLeft.rotation.y = 0;
      } else if (cross.type === 'rear') {
        bLeft.position.set(-innerEdgeX + offsetBracket, baseY, cross.z + profileSize / 2 + offsetBracket);
        bLeft.rotation.y = -Math.PI / 2;
      } else {
        bLeft.position.set(-innerEdgeX + offsetBracket, baseY, cross.z - profileSize / 2 - offsetBracket);
        bLeft.rotation.y = 0;
      }
      targetGroup.add(bLeft);

      const bRight = this.createCornerBracket(profileSize);
      if (cross.type === 'front') {
        bRight.position.set(innerEdgeX - offsetBracket, baseY, cross.z - profileSize / 2 - offsetBracket);
        bRight.rotation.y = Math.PI / 2;
      } else if (cross.type === 'rear') {
        bRight.position.set(innerEdgeX - offsetBracket, baseY, cross.z + profileSize / 2 + offsetBracket);
        bRight.rotation.y = Math.PI;
      } else {
        bRight.position.set(innerEdgeX - offsetBracket, baseY, cross.z - profileSize / 2 - offsetBracket);
        bRight.rotation.y = Math.PI / 2;
      }
      targetGroup.add(bRight);
    });
  }
}

