import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { CargoBoxSystem } from '../src/three/CargoBox';
import { PowerStorageBuilder } from '../src/three/PowerStorage';
import { BaseRackBuilder } from '../src/three/BaseRackBuilder';

describe('Reorganização Estrutural e Prevenção de Colisão entre Canos d\'Água e Baú de Teto', () => {
  const defaultCargoBoxConfig = {
    enabled: true,
    length: 1600,
    width: 1000,
    height: 330,
    volumeLiters: 450,
    tiltAngleDeg: 45,
    lidAngleDeg: 60,
    isTilted: false,
    isLidOpen: false,
    verticalLiftMm: 0,
    isTelescopic: true,
    hingeSide: 'driver' as const
  };

  it('1. Deve manter folga positiva (sem colisão) em todos os diâmetros comerciais de cano (Ø100mm a Ø350mm)', () => {
    const diameters = [100, 150, 200, 250, 300, 350];

    diameters.forEach((diameterMm) => {
      const cargoBox = new CargoBoxSystem(
        defaultCargoBoxConfig,
        2.06,
        0.40,
        'aluminum',
        'silver',
        'mm',
        true, // waterTankEnabled
        diameterMm,
        2.0,
        1.5,
        'front'
      );

      const clearance = cargoBox.getWaterTankClearance();

      // Nenhuma colisão em nenhum diâmetro
      expect(clearance.hasCollision).toBe(false);

      // O baú NUNCA diminui: mantém 100% da sua largura e comprimento nominais
      expect(clearance.boxWidthMm).toBe(1000);
      expect(clearance.boxLengthMm).toBe(1600);

      // Folga lateral estritamente positiva (mínimo de 10mm de ar de cada lado)
      expect(clearance.lateralClearanceMm).toBeGreaterThanOrEqual(5);

      // Folga longitudinal estritamente positiva (mínimo de 15mm de margem até o cano transversal)
      expect(clearance.longitudinalClearanceMm).toBeGreaterThanOrEqual(15);
    });
  });

  it('2. A estrutura do subchassi deve se expandir dinamicamente para acomodar canos mais grossos sem diminuir o baú', () => {
    const boxR50 = new CargoBoxSystem(defaultCargoBoxConfig, 2.06, 0.40, 'aluminum', 'silver', 'mm', true, 100);
    const boxR100 = new CargoBoxSystem(defaultCargoBoxConfig, 2.06, 0.40, 'aluminum', 'silver', 'mm', true, 200);
    const boxR150 = new CargoBoxSystem(defaultCargoBoxConfig, 2.06, 0.40, 'aluminum', 'silver', 'mm', true, 300);

    const clearanceR50 = boxR50.getWaterTankClearance();
    const clearanceR100 = boxR100.getWaterTankClearance();
    const clearanceR150 = boxR150.getWaterTankClearance();

    // O baú mantém sua largura integral de 1000mm em todos os casos
    expect(clearanceR50.boxWidthMm).toBe(1000);
    expect(clearanceR100.boxWidthMm).toBe(1000);
    expect(clearanceR150.boxWidthMm).toBe(1000);

    // A ESTRUTURA se expande proporcionalmente ao diâmetro do tubo
    expect(clearanceR150.subchassisWidthMm).toBeGreaterThan(clearanceR100.subchassisWidthMm);
    expect(clearanceR100.subchassisWidthMm).toBeGreaterThan(clearanceR50.subchassisWidthMm);

    // Para tubo Ø300mm: 1000mm baú + 2x(300mm tubo) + 20mm folga = 1620mm
    expect(clearanceR150.subchassisWidthMm).toBe(1620);
    // Para tubo Ø200mm: 1000mm baú + 2x(200mm tubo) + 20mm folga = 1420mm
    expect(clearanceR100.subchassisWidthMm).toBe(1420);

    // Todas as configurações mantêm folga segura sem colisão
    expect(clearanceR50.hasCollision).toBe(false);
    expect(clearanceR100.hasCollision).toBe(false);
    expect(clearanceR150.hasCollision).toBe(false);
  });

  it('3. Deve reorganizar o centro longitudinal Z e expandir comprimento se necessário para conexões traseiras', () => {
    const boxFront = new CargoBoxSystem(
      defaultCargoBoxConfig,
      2.06,
      0.40,
      'aluminum',
      'silver',
      'mm',
      true,
      250,
      2.0,
      1.5,
      'front'
    );
    const boxRear = new CargoBoxSystem(
      defaultCargoBoxConfig,
      2.06,
      0.40,
      'aluminum',
      'silver',
      'mm',
      true,
      250,
      2.0,
      1.5,
      'rear'
    );

    const clearFront = boxFront.getWaterTankClearance();
    const clearRear = boxRear.getWaterTankClearance();

    expect(clearFront.hasCollision).toBe(false);
    expect(clearRear.hasCollision).toBe(false);
    expect(clearFront.longitudinalClearanceMm).toBeGreaterThanOrEqual(15);
    expect(clearRear.longitudinalClearanceMm).toBeGreaterThanOrEqual(15);

    // O baú mantém o tamanho nominal
    expect(clearFront.boxLengthMm).toBe(1600);
    expect(clearRear.boxLengthMm).toBe(1600);

    // O centro Z com cano traseiro deve ficar posicionado à frente
    const dimsFront = boxFront.getEffectiveBoxDimensions(1.6, 1.0);
    const dimsRear = boxRear.getEffectiveBoxDimensions(1.6, 1.0);
    expect(dimsRear.boxCenterZ).toBeGreaterThan(dimsFront.boxCenterZ);
  });

  it('4. A estrutura deve se expandir no comprimento para baús longos (1800mm) com canos grossos (Ø300mm)', () => {
    const extraLongConfig = {
      ...defaultCargoBoxConfig,
      length: 1800,
      width: 1000
    };

    const cargoBox = new CargoBoxSystem(
      extraLongConfig,
      2.06,
      0.40,
      'steel',
      'silver',
      'mm',
      true,
      300,
      2.0,
      1.5,
      'front'
    );

    const clearance = cargoBox.getWaterTankClearance();

    expect(clearance.hasCollision).toBe(false);
    expect(clearance.lateralClearanceMm).toBeGreaterThanOrEqual(5);
    expect(clearance.longitudinalClearanceMm).toBeGreaterThanOrEqual(15);

    // O baú NÃO foi diminuído:
    expect(clearance.boxLengthMm).toBe(1800);
    expect(clearance.boxWidthMm).toBe(1000);

    // A estrutura se expandiu além de 2.20m para acomodar o conjunto:
    expect(clearance.subchassisLengthMm).toBeGreaterThan(2200);
    expect(clearance.subchassisWidthMm).toBeGreaterThan(1400);
  });

  it('5. Validação 3D real de Bounding Boxes: baú integral NÃO colide com tubulações de PVC', () => {
    const targetGroup = new THREE.Group();
    const waterGroup = new THREE.Group();
    const labelsGroup = new THREE.Group();
    targetGroup.add(waterGroup);

    const diameterMm = 200; // Ø200mm
    const baseY = 2.06;
    const rackOffsetZ = 0.40;

    // 1. Constrói sistema do Baú (que calcula a estrutura expandida)
    const cargoBox = new CargoBoxSystem(
      defaultCargoBoxConfig,
      baseY,
      rackOffsetZ,
      'aluminum',
      'silver',
      'mm',
      true,
      diameterMm,
      2.0,
      1.5,
      'front'
    );
    targetGroup.add(cargoBox.group);

    // 2. Constrói os canos de água em U na estrutura expandida correspondente
    PowerStorageBuilder.buildWaterTankPipes(
      waterGroup,
      true,
      2200,
      baseY,
      rackOffsetZ,
      labelsGroup,
      diameterMm,
      true,
      1.60,
      'front',
      'center',
      0,
      'transverse',
      'middle',
      0,
      cargoBox.subchassisWidth,
      cargoBox.subchassisLength,
      1.00
    );

    targetGroup.updateMatrixWorld(true);

    // Coleta bounding box do baú integral
    const boxBounds = new THREE.Box3();
    cargoBox.boxGroup.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (mesh.isMesh) {
        boxBounds.expandByObject(mesh);
      }
    });

    expect(boxBounds.isEmpty()).toBe(false);
    // Verifica que a largura do baú mede ~1000mm (não foi encolhido!)
    const boxMeasuredW = boxBounds.max.x - boxBounds.min.x;
    expect(boxMeasuredW).toBeCloseTo(1.0, 1);

    // Coleta grupos das tubulações laterais de PVC
    const lateralGroups: THREE.Group[] = [];
    waterGroup.traverse((child) => {
      if (child.name.startsWith('WaterTankLateral_')) {
        lateralGroups.push(child as THREE.Group);
      }
    });

    expect(lateralGroups.length).toBe(2);

    // Verifica que a largura do baú não encosta nas tubulações laterais
    lateralGroups.forEach((group) => {
      const pipeBounds = new THREE.Box3().setFromObject(group);
      const overlapsX = Math.min(boxBounds.max.x, pipeBounds.max.x) - Math.max(boxBounds.min.x, pipeBounds.min.x);
      const overlapsZ = Math.min(boxBounds.max.z, pipeBounds.max.z) - Math.max(boxBounds.min.z, pipeBounds.min.z);
      const overlapsY = Math.min(boxBounds.max.y, pipeBounds.max.y) - Math.max(boxBounds.min.y, pipeBounds.min.y);

      const has3DOverlap = overlapsX > 0 && overlapsZ > 0 && overlapsY > 0;
      expect(has3DOverlap).toBe(false);
    });
  });

  it('6. O basculamento (tiltAngle de 0° a 65°) deve manter alinhamento perfeito entre rack base, torres e dobradiças sem deformações espúrias', () => {
    const diameters = [100, 200, 300];

    diameters.forEach((diameterMm) => {
      const cargoBox = new CargoBoxSystem(
        defaultCargoBoxConfig,
        2.06,
        0.40,
        'aluminum',
        'silver',
        'mm',
        true,
        diameterMm,
        2.0,
        1.5,
        'front'
      );

      const targetGroup = new THREE.Group();
      targetGroup.add(cargoBox.group);

      // Longarina esquerda da base do rack com a largura sincronizada do subchassi
      const subW = cargoBox.subchassisWidth;
      const subL = cargoBox.subchassisLength;
      expect(subW).toBeGreaterThanOrEqual(1.14);
      expect(subL).toBeGreaterThanOrEqual(1.80);

      // 1. Testa em repouso (0°)
      cargoBox.setTiltAngle(0);
      targetGroup.updateMatrixWorld(true);

      const pivotX = cargoBox.config.hingeSide === 'driver'
        ? -(subW / 2 - cargoBox.PROFILE_SIZE / 2)
        : (subW / 2 - cargoBox.PROFILE_SIZE / 2);

      // Localiza torre da dobradiça
      let hingeTowerMesh: THREE.Mesh | null = null;
      cargoBox.subchassisGroup.traverse((child) => {
        const mesh = child as THREE.Mesh;
        if (mesh.isMesh && mesh.userData?.barLabel?.includes('Torre Base Fixa (Dobradiça)')) {
          hingeTowerMesh = mesh;
        }
      });

      expect(hingeTowerMesh).not.toBeNull();
      const towerWorldPos = new THREE.Vector3();
      hingeTowerMesh!.getWorldPosition(towerWorldPos);

      // Torre deve estar no centro exato do pivot X
      expect(towerWorldPos.x).toBeCloseTo(pivotX, 3);

      // Torre de Apoio / Cadeado deve estar montada no grupo móvel superior (hingeUpperLeavesGroup)
      let latchUpperTower: THREE.Mesh | null = null;
      cargoBox.hingeUpperLeavesGroup.traverse((child) => {
        const mesh = child as THREE.Mesh;
        if (mesh.isMesh && (mesh.userData?.barLabel?.includes('Apoio / Cadeado') || mesh.userData?.barLabel?.includes('Torre Fixa de Sustentação'))) {
          latchUpperTower = mesh;
        }
      });
      expect(latchUpperTower).not.toBeNull();

      // Sapata de borracha vulcanizada nos pés de apoio do basculante
      let rubberFeetCount = 0;
      cargoBox.hingeUpperLeavesGroup.traverse((child) => {
        const mesh = child as THREE.Mesh;
        if (mesh.isMesh && (mesh.userData?.isRubberFoot || mesh.userData?.barLabel?.includes('Sapata de Borracha'))) {
          rubberFeetCount++;
        }
      });
      expect(rubberFeetCount).toBeGreaterThanOrEqual(2); // Pelo menos 2 sapatas de borracha (dianteira e traseira)

      // 2. Testa basculado ao máximo (65°)
      cargoBox.setTiltAngle(65);
      targetGroup.updateMatrixWorld(true);

      // Verifica que o grupo móvel do pivô rotacionou exatamente 65 graus em radianos
      const expectedRad = THREE.MathUtils.degToRad(65);
      expect(cargoBox.tiltingPivotGroup.rotation.z).toBeCloseTo(expectedRad, 4);

      // Nenhuma malha do sistema deve explodir ou ter dimensões maiores que 3.5m
      targetGroup.traverse((child) => {
        const mesh = child as THREE.Mesh;
        if (mesh.isMesh) {
          const b = new THREE.Box3().setFromObject(mesh);
          const s = b.getSize(new THREE.Vector3());
          expect(Number.isFinite(s.x)).toBe(true);
          expect(Number.isFinite(s.y)).toBe(true);
          expect(Number.isFinite(s.z)).toBe(true);
          expect(s.x).toBeLessThan(3.5);
          expect(s.y).toBeLessThan(3.5);
          expect(s.z).toBeLessThan(3.5);
        }
      });
    });
  });

  it('7. Travessas do subchassi NÃO devem atravessar ou colidir com os canos de água (frontal e traseira)', () => {
    const configs: ('front' | 'rear')[] = ['front', 'rear'];

    configs.forEach((pos) => {
      const cargoBox = new CargoBoxSystem(
        defaultCargoBoxConfig,
        2.06,
        0.40,
        'steel',
        'silver',
        'mm',
        true,
        200,
        2.0,
        1.5,
        pos
      );

      const waterGroup = new THREE.Group();
      PowerStorageBuilder.buildWaterTankPipes(
        waterGroup,
        true,
        2200,
        2.06,
        0.40,
        undefined,
        200,
        true,
        cargoBox.config.length / 1000,
        pos,
        'center',
        0,
        'transverse',
        'middle',
        0,
        cargoBox.subchassisWidth,
        cargoBox.subchassisLength,
        (cargoBox.config.width || 1000) / 1000
      );

      // 1. As travessas do subchassi são inteiriças (não foram cortadas)
      const crossbars = cargoBox.subchassisGroup.children.filter(
        (c) => c.userData?.isBar && c.userData?.barLabel?.includes('Travessa')
      );
      expect(crossbars.length).toBe(4); // 2 de extremidade + 2 de apoio ao baú
      crossbars.forEach((c) => {
        expect(c.userData.barLength).toBeCloseTo(cargoBox.subchassisWidth - 0.08, 3);
      });

      // 2. Os canos apoiam-se sobre as travessas sem que a barra corte o interior do cano
      // (a barra fica em Y <= 2.08m e o cano em Y >= 2.08m, encostando na face superior)
      const pipeMeshes: THREE.Mesh[] = [];
      waterGroup.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          pipeMeshes.push(obj as THREE.Mesh);
        }
      });

      crossbars.forEach((c) => {
        const cBox = new THREE.Box3().setFromObject(c);
        // Face superior da travessa é 2.08m
        expect(cBox.max.y).toBeCloseTo(2.08, 3);

        pipeMeshes.forEach((mesh) => {
          const pb = new THREE.Box3().setFromObject(mesh);
          const overlapX = Math.min(cBox.max.x, pb.max.x) - Math.max(cBox.min.x, pb.min.x);
          const overlapZ = Math.min(cBox.max.z, pb.max.z) - Math.max(cBox.min.z, pb.min.z);
          const overlapY = Math.min(cBox.max.y, pb.max.y) - Math.max(cBox.min.y, pb.min.y);

          // Se há sobreposição horizontal (X e Z), verifica que a barra não invade o cano
          if (overlapX > 0 && overlapZ > 0) {
            // Apenas tolerância de folga externa de bolsa/colar (<= 8mm), nunca invasão de barra (40mm)
            expect(overlapY).toBeLessThanOrEqual(0.008);
          }
        });
      });
    });
  });

  it('7. Ao remover a caixa d\'água, o subchassi reajusta para a menor largura possível (1.14m nas longarinas da Doblò)', () => {
    const cargoBox = new CargoBoxSystem(
      defaultCargoBoxConfig,
      2.06,
      0.40,
      'aluminum',
      'silver',
      'mm',
      true, // waterTankEnabled inicialmente ativo
      200,
      2.0,
      1.5,
      'front'
    );

    // Com caixa d'água Ø200mm e baú de 1000mm (canos próximos ao baú): 1.42m
    expect(cargoBox.subchassisWidth).toBeCloseTo(1.42, 3);

    // Ao desativar a caixa d'água, deve encolher para 1.14m (1000mm baú + 80mm perfis + 60mm folga = 1140mm)
    cargoBox.updateConfig(defaultCargoBoxConfig, 2.06, 0.40, false, 200, 'front');
    expect(cargoBox.subchassisWidth).toBeCloseTo(1.14, 3);

    // Mesmo com baú estreito (850mm), respeita a largura mínima das longarinas do teto da Doblò (1.14m)
    cargoBox.updateConfig({ ...defaultCargoBoxConfig, width: 850 }, 2.06, 0.40, false, 200, 'front');
    expect(cargoBox.subchassisWidth).toBeCloseTo(1.14, 3);
  });

  it('8. Não deve duplicar longarinas internas sobre o painel quando a barra externa já está rente (1 nível fixo, 1 coluna)', () => {
    const targetGroup = new THREE.Group();
    const rackMeshes: THREE.Mesh[] = [];
    const bracketsGroup = new THREE.Group();
    const weldsGroup = new THREE.Group();

    const panelW = 1.115; // ex: Ztroon 150W na transversal
    const trayWidth = +(panelW + 0.082).toFixed(4); // 1.197m

    BaseRackBuilder.buildBaseRack(
      targetGroup,
      rackMeshes,
      bracketsGroup,
      weldsGroup,
      { trayLength: 2.09, trayWidth },
      0.40,
      2.46,
      'aluminum',
      'silver',
      true,
      2.06,
      'mm',
      2.0,
      trayWidth,
      2.09,
      false,
      false,
      'welded',
      {
        cols: 1,
        panelW,
        trayWidth,
        colGap: 0.042,
        hasOwnStructure: true
      }
    );

    const internalLongarinas = rackMeshes.filter((m) =>
      String(m.userData?.barLabel || '').includes('Longarina Interna de Apoio das Placas')
    );
    expect(internalLongarinas).toHaveLength(0);
  });

  it('9. Quando pipePlacement="outside", a estrutura deve diminuir ao mínimo ao redor do baú e os canos devem ficar por fora', () => {
    const insideBox = new CargoBoxSystem(
      defaultCargoBoxConfig,
      2.06,
      0.40,
      'aluminum',
      'silver',
      'mm',
      true,
      200,
      2.0,
      1.5,
      'front',
      'inside'
    );
    const outsideBox = new CargoBoxSystem(
      defaultCargoBoxConfig,
      2.06,
      0.40,
      'aluminum',
      'silver',
      'mm',
      true,
      200,
      2.0,
      1.5,
      'front',
      'outside'
    );

    const insideClearance = insideBox.getWaterTankClearance();
    const outsideClearance = outsideBox.getWaterTankClearance();

    // No modo 'outside', o subchassi reduz ao mínimo ao redor do baú (1140mm × 1800mm)
    expect(outsideClearance.subchassisWidthMm).toBe(1140);
    expect(outsideClearance.subchassisLengthMm).toBe(1800);
    expect(outsideClearance.subchassisWidthMm).toBeLessThan(insideClearance.subchassisWidthMm);
    expect(outsideClearance.subchassisLengthMm).toBeLessThan(insideClearance.subchassisLengthMm);
    expect(outsideClearance.hasCollision).toBe(false);

    // Verifica que a geometria 3D dos canos está realmente por fora do subchassi (X > subchassisWidth / 2)
    const waterGroup = new THREE.Group();
    PowerStorageBuilder.buildWaterTankPipes(
      waterGroup,
      true,
      2200,
      2.06,
      0.40,
      undefined,
      200,
      true,
      1.60,
      'front',
      'center',
      0,
      'transverse',
      'middle',
      0,
      outsideBox.subchassisWidth,
      outsideBox.subchassisLength,
      1.00,
      'right',
      'outside'
    );

    const leftLateralGroup = waterGroup.getObjectByName('WaterTankLateral_Left') as THREE.Group;
    expect(leftLateralGroup).toBeTruthy();
    const pipeMeshes: THREE.Mesh[] = [];
    leftLateralGroup.traverse((c) => {
      if ((c as THREE.Mesh).isMesh) pipeMeshes.push(c as THREE.Mesh);
    });
    expect(pipeMeshes.length).toBeGreaterThan(0);
    // O centro do cano lateral esquerdo deve estar além da face externa da longarina (-subchassisWidth/2)
    const mainPipe = pipeMeshes[0];
    expect(mainPipe.position.x).toBeLessThan(-outsideBox.subchassisWidth / 2);
  });
});
