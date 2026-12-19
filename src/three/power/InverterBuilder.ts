import * as THREE from 'three';
import { InverterTextures } from '../textures/InverterTextures';
import { loadInverterPresets, loadActiveInverterPresetId } from '../../data/inverterPresets';

export interface InverterBuildOptions {
  presetId?: string;
}

/**
 * Inversor de Tensão Spark Usina Connect (Onda Senoidal Pura).
 *
 * Convenção local (metros, conforme presets):
 *  - X = largura (275 mm no 2000W)
 *  - Y = altura/espessura (78 mm no 2000W); base em -Y, tampa serigrafada USINA em +Y
 *  - Z = profundidade total (320 mm no 2000W); face ENTRADA DC em +Z, face SAÍDA AC em -Z
 * Box3 total é exatamente width × height × depth (275 × 78 × 320 mm no 2000W).
 */
export class InverterBuilder {
  static createInverterMesh(options?: InverterBuildOptions): THREE.Group {
    const presets = loadInverterPresets();
    const targetId = options?.presetId || loadActiveInverterPresetId();
    const preset = presets.find((p) => p.id === targetId) || presets[0];

    const W = (preset?.dimensionsMm.width || 275) / 1000;
    const H = (preset?.dimensionsMm.height || 78) / 1000;
    const D = (preset?.dimensionsMm.depth || 320) / 1000;

    // Reserva exata para conectores frontais (+Z ENTRADA) e traseiros (-Z SAÍDA) dentro de D
    const entryProtrusion = 0.011;
    const exitProtrusion = 0.011;
    const bodyD = D - entryProtrusion - exitProtrusion;
    const zEntry = bodyD / 2;
    const zExit = -bodyD / 2;

    // Reserva exata de 2 mm no topo para botão ON/OFF e cabeças de parafuso
    const bodyH = H - 0.002;
    const yBodyCenter = -H / 2 + bodyH / 2;
    const yTop = -H / 2 + bodyH;

    const group = new THREE.Group();
    group.name =
      preset && preset.continuousWatts <= 1200
        ? 'UsinaInverter1000W'
        : 'UsinaInverter2000W';

    // Materiais locais (sem MaterialLibrary.init para compatibilidade headless)
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.48, metalness: 0.48 });
    const innerDarkMat = new THREE.MeshStandardMaterial({ color: 0x090b0e, roughness: 0.85, metalness: 0.2 });
    const screwMat = new THREE.MeshStandardMaterial({ color: 0x262a30, roughness: 0.35, metalness: 0.85 });
    const copperMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.35, metalness: 0.85 });
    const silverMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.24, metalness: 0.92 });
    const acrylicMat = new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      roughness: 0.14,
      metalness: 0.08,
      transparent: true,
      opacity: 0.44
    });
    const acGreenMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.42, metalness: 0.12 });
    const fanGrillMat = new THREE.MeshStandardMaterial({ color: 0x111317, roughness: 0.45, metalness: 0.55 });
    const socketMat = new THREE.MeshStandardMaterial({ color: 0x0f1115, roughness: 0.55, metalness: 0.15 });
    const statusLedMat = new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: new THREE.Color(0x22c55e),
      emissiveIntensity: 0.85,
      roughness: 0.2
    });

    const add = (
      geo: THREE.BufferGeometry,
      mat: THREE.Material,
      x: number,
      y: number,
      z: number,
      name: string,
      shadow = true
    ) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.name = name;
      m.castShadow = shadow;
      m.receiveShadow = true;
      group.add(m);
      return m;
    };

    // 1. Chassi metálico principal preto fosco
    add(new THREE.BoxGeometry(W, bodyH, bodyD), bodyMat, 0, yBodyCenter, 0, 'UsinaInvChassis');

    // 2. Adesivo/serigrafia da tampa superior (USINA / INVERTER CONNECT / 2000W / STATUS)
    const topTex = InverterTextures.createUsinaInverterTopTexture({
      dcVoltage: preset?.dcVoltage || 12,
      acVoltage: preset?.acVoltage || 220,
      continuousWatts: preset?.continuousWatts || 2000,
      peakWatts: preset?.peakWatts || 4000
    });
    const topLabelGeo = new THREE.PlaneGeometry(W - 0.004, bodyD - 0.004);
    topLabelGeo.rotateX(-Math.PI / 2);
    add(
      topLabelGeo,
      new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.44, metalness: 0.35 }),
      0,
      yTop + 0.0002,
      0,
      'UsinaInvTopLabel',
      false
    );

    // 3. Quatro parafusos Phillips nas laterais da tampa superior (2 esq., 2 dir.)
    const topScrewGeo = new THREE.CylinderGeometry(0.0032, 0.0032, 0.0014, 12);
    [-W / 2 + 0.008, W / 2 - 0.008].forEach((sx, xi) => {
      [-bodyD * 0.25, bodyD * 0.25].forEach((sz, zi) => {
        const s = add(topScrewGeo, screwMat, sx, yTop + 0.0007, sz, `UsinaInvTopScrew_${xi}_${zi}`, false);
        s.userData.isScrew = true;
      });
    });

    // 4. Botão físico ON/OFF + lente do LED de STATUS alinhados com a arte da tampa
    const btnX = -W * 0.296;
    const ledX = -W * 0.229;
    const ctrlZ = -bodyD * 0.005;
    add(new THREE.CylinderGeometry(0.0044, 0.0048, 0.0018, 16), socketMat, btnX, yTop + 0.0009, ctrlZ, 'UsinaInvOnOffBtn', false);
    add(new THREE.CylinderGeometry(0.0034, 0.0034, 0.0008, 16), statusLedMat, ledX, yTop + 0.0004, ctrlZ, 'UsinaInvStatusLed', false);

    // 5. Face ENTRADA DC (+Z): 2 coolers com grades, porta RJ Connect, bloco acrílico e etiqueta
    const fanR = Math.min(bodyH * 0.39, 0.029);
    const fanOffsets: Array<[number, string]> = [
      [-W * 0.325, 'L'],
      [W * 0.325, 'R']
    ];
    fanOffsets.forEach(([fx, side]) => {
      // Abertura escura do cooler
      const wellGeo = new THREE.CylinderGeometry(fanR, fanR, 0.002, 24);
      wellGeo.rotateX(Math.PI / 2);
      add(wellGeo, innerDarkMat, fx, yBodyCenter - 0.002, zEntry + 0.0005, `UsinaInvFan_${side}`, false);
      // Anéis concêntricos da grade protetora
      [0.92, 0.66, 0.38].forEach((k, ri) => {
        const ring = add(
          new THREE.TorusGeometry(fanR * k, 0.0011, 8, 22),
          fanGrillMat,
          fx,
          yBodyCenter - 0.002,
          zEntry + 0.0025,
          `UsinaInvFanGrill_${side}_${ri}`,
          false
        );
        ring.castShadow = false;
      });
      // Hastes diagonais da grade
      [Math.PI / 4, -Math.PI / 4].forEach((ang, bi) => {
        const bar = add(
          new THREE.BoxGeometry(fanR * 1.9, 0.0016, 0.0014),
          fanGrillMat,
          fx,
          yBodyCenter - 0.002,
          zEntry + 0.0028,
          `UsinaInvFanBar_${side}_${bi}`,
          false
        );
        bar.rotation.z = ang;
      });
      // 4 parafusos de fixação da grade do cooler
      const fScrewGeo = new THREE.CylinderGeometry(0.0026, 0.0026, 0.002, 10);
      fScrewGeo.rotateX(Math.PI / 2);
      [-1, 1].forEach((sx) => {
        [-1, 1].forEach((sy) => {
          const s = add(
            fScrewGeo,
            screwMat,
            fx + sx * fanR * 0.86,
            yBodyCenter - 0.002 + sy * fanR * 0.86,
            zEntry + 0.0018,
            `UsinaInvFanScrew_${side}`,
            false
          );
          s.userData.isScrew = true;
        });
      });
    });

    // Conector RJ (Usina Connect) à esquerda do bloco de entrada
    add(new THREE.BoxGeometry(0.017, 0.017, 0.004), innerDarkMat, -W * 0.165, yBodyCenter + 0.002, zEntry + 0.001, 'UsinaInvConnectPort', false);
    add(new THREE.BoxGeometry(0.012, 0.011, 0.003), new THREE.MeshStandardMaterial({ color: 0x050608, roughness: 0.9 }), -W * 0.165, yBodyCenter + 0.002, zEntry + 0.0022, 'UsinaInvConnectSlot', false);

    // Etiqueta amarela ENTRADA / ACIONAMENTO REMOTO acima do bloco acrílico
    const entryLabelGeo = new THREE.PlaneGeometry(0.068, 0.017);
    add(
      entryLabelGeo,
      new THREE.MeshStandardMaterial({ map: InverterTextures.createEntryLabelTexture(), roughness: 0.5 }),
      0,
      yBodyCenter + 0.014,
      zEntry + 0.0005,
      'UsinaInvEntryLabel',
      false
    );

    // Bloco central de alta corrente com capa acrílica (exato até +D/2)
    const dcBlockH = 0.028;
    const dcBlockW = 0.066;
    const dcBlockY = -H / 2 + dcBlockH / 2 + 0.002;
    add(
      new THREE.BoxGeometry(dcBlockW, dcBlockH, entryProtrusion),
      acrylicMat,
      0,
      dcBlockY,
      zEntry + entryProtrusion / 2,
      'UsinaInvDcBlock'
    );
    // Dois terminais prateados maciços (+ e -) p/ cabo 70mm² + furo central acionamento remoto
    [-0.019, 0.019].forEach((tx, ti) => {
      const lugGeo = new THREE.CylinderGeometry(0.0095, 0.0095, entryProtrusion - 0.0015, 18);
      lugGeo.rotateX(Math.PI / 2);
      add(lugGeo, silverMat, tx, dcBlockY, zEntry + (entryProtrusion - 0.0015) / 2, `UsinaInvDcLug_${ti === 0 ? 'Pos' : 'Neg'}`, false);
      const boreGeo = new THREE.CylinderGeometry(0.0062, 0.0062, 0.002, 16);
      boreGeo.rotateX(Math.PI / 2);
      add(boreGeo, innerDarkMat, tx, dcBlockY, zEntry + entryProtrusion - 0.0012, `UsinaInvDcBore_${ti}`, false);
    });
    const remGeo = new THREE.CylinderGeometry(0.003, 0.003, 0.006, 12);
    remGeo.rotateX(Math.PI / 2);
    add(remGeo, silverMat, 0, dcBlockY + 0.006, zEntry + 0.004, 'UsinaInvRemoteTerminal', false);

    // 6. Face SAÍDA AC (-Z): rasgos de ventilação, toroide interno visível, borne verde 3 vias e tomada NBR
    const ventGroupY = [-0.018, -0.009, 0, 0.009, 0.018];
    ventGroupY.forEach((vy, i) => {
      // Rasgos esquerdos
      add(new THREE.BoxGeometry(W * 0.24, 0.0038, 0.0015), innerDarkMat, -W * 0.34, yBodyCenter + vy, zExit - 0.0002, `UsinaInvVentL_${i}`, false);
      // Rasgos direitos
      add(new THREE.BoxGeometry(W * 0.24, 0.0038, 0.0015), innerDarkMat, W * 0.31, yBodyCenter + vy, zExit - 0.0002, `UsinaInvVentR_${i}`, false);
    });
    // Toroide de cobre visível sutilmente através da grade direita
    const toroidGeo = new THREE.TorusGeometry(0.015, 0.0055, 8, 18);
    add(toroidGeo, copperMat, W * 0.24, yBodyCenter + 0.004, zExit + 0.003, 'UsinaInvToroid', false);

    // Etiqueta SAÍDA AC (Terra / F / F)
    const exitLabelGeo = new THREE.PlaneGeometry(0.044, 0.015);
    exitLabelGeo.rotateY(Math.PI);
    add(
      exitLabelGeo,
      new THREE.MeshStandardMaterial({ map: InverterTextures.createExitLabelTexture(), roughness: 0.5 }),
      -W * 0.16,
      yBodyCenter + 0.017,
      zExit - 0.0005,
      'UsinaInvExitLabel',
      false
    );

    // Borne verde de 3 vias (Terra, Fase, Fase) — face frontal do borne 0,2 mm recuada para evitar z-fighting nos slots
    const acW = 0.042;
    const acH = 0.020;
    const acX = -W * 0.16;
    const acY = yBodyCenter - 0.001;
    const acBlockD = exitProtrusion - 0.0002;
    add(new THREE.BoxGeometry(acW, acH, acBlockD), acGreenMat, acX, acY, zExit - acBlockD / 2, 'UsinaInvAcBlock3Way');
    [-0.013, 0, 0.013].forEach((ox, oi) => {
      add(new THREE.BoxGeometry(0.0085, 0.010, 0.002), innerDarkMat, acX + ox, acY - 0.001, zExit - exitProtrusion + 0.001, `UsinaInvAcSlot_${oi}`, false);
    });

    // Tomada preta NBR 14.136 2P+T 20A embutida à direita inferior
    const sockW = 0.040;
    const sockH = 0.024;
    const sockX = W * 0.095;
    const sockY = -H / 2 + sockH / 2 + 0.004;
    const sockD = exitProtrusion - 0.0002;
    add(new THREE.BoxGeometry(sockW, sockH, sockD), socketMat, sockX, sockY, zExit - sockD / 2, 'UsinaInvNbrSocket');
    [
      [-0.009, 0.002],
      [0.009, 0.002],
      [0, -0.004]
    ].forEach(([px, py], pi) => {
      const pinGeo = new THREE.CylinderGeometry(0.0024, 0.0024, 0.002, 12);
      pinGeo.rotateX(Math.PI / 2);
      add(pinGeo, innerDarkMat, sockX + px, sockY + py, zExit - exitProtrusion + 0.001, `UsinaInvNbrPin_${pi}`, false);
    });

    // 7. Metadados elétricos para hover/tooltip
    const meta = {
      isElectrical: true,
      isElectricalRoot: true,
      electricalType: 'inverter' as const,
      name: preset?.name || 'Inversor Usina Connect 2000W (12V/220V)',
      category: 'Conversão DC → AC (Onda Senoidal Pura)',
      voltage: `Entrada: 10,5–16 Vcc • Saída: ${preset?.acVoltage || 220} Vca (±3%) · 60 Hz`,
      current: `Entrada máx.: ${preset?.maxInputAmps || 237} A • Saída: ${preset?.nominalOutputAmps || 9.1} A (pico ${preset?.peakOutputAmps || 18.2} A)`,
      power: `${preset?.continuousWatts || 2000} W contínuos · Pico ${preset?.peakWatts || 4000} W (1s)`,
      efficiency: `Eficiência máx. ${preset?.efficiencyPct || 92}%`,
      material: 'Chassi metálico preto fosco com dupla ventoinha termo-controlada',
      features: [
        'Onda Senoidal Pura estabilizada (SPWM)',
        'Saída borne 3 vias (Terra / F / F) + tomada NBR 14.136 20A',
        `Cabo recomendado: ${preset?.recommendedWireMm2 || 70} mm² · Fusível: ${preset?.recommendedFuseAmps || 250} A`,
        'Compatível com Central Usina Connect'
      ]
    };
    group.userData = meta;
    group.traverse((c) => {
      if ((c as THREE.Mesh).isMesh) {
        c.userData = { ...c.userData, ...meta, isElectricalRoot: false, electricalRoot: group };
      }
    });

    return group;
  }
}
