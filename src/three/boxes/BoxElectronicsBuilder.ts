import * as THREE from 'three';
import { InternalBoxItem, InstalledElectronicItem, InstalledWireRoute } from '../../types';
import { FLOOR_Y, PLYWOOD_THICKNESS, getBoxThickness, createBoxMaterial, getWoodMaterialName } from './BoxGeometryHelpers';
import { ELECTRONIC_COMPONENTS_CATALOG, getBreakerDimensionsMm, getBreakerEnclosurePreset } from '../../types/electronics';
import { PowerStorageBuilder } from '../PowerStorage';
import { DcdcConverterBuilder } from '../power/DcdcConverterBuilder';
import { getRealWireRadiusMm } from '../../utils/autoWireRouter';
import { BatteryBuilder } from '../power/BatteryBuilder';
import { FuseBoxBuilder } from '../power/FuseBoxBuilder';
import { BusbarBuilder } from '../power/BusbarBuilder';
import { SeafloPumpBuilder } from '../power/SeafloPumpBuilder';
import { InverterBuilder } from '../power/InverterBuilder';
import { getFuseBoxPreset } from '../../data/fuseBoxPresets';
import { getBusbarPreset } from '../../data/busbarPresets';
import { loadBatteryPresets, loadActiveBatteryPresetId } from '../../data/batteryPresets';
import { loadMpptPresets, loadActiveMpptPresetId } from '../../data/mpptPresets';
import { loadB2bPresets, loadActiveB2bPresetId } from '../../data/b2bPresets';
import { loadWaterPumpPresets, loadActiveWaterPumpPresetId } from '../../data/waterPumpPresets';
import { loadInverterPresets, loadActiveInverterPresetId } from '../../data/inverterPresets';
import { loadFridgePresets, DEFAULT_FRIDGE_PRESETS } from '../../data/fridgePresets';
import { getWaterJugPresetById } from '../../data/waterJugPresets';

export class BoxElectronicsBuilder {
  private createBreakerMesh(amps?: number, poles: 1 | 2 = 2): THREE.Group {
    const outer = new THREE.Group();
    const g = new THREE.Group();
    const dim = getBreakerDimensionsMm(amps, poles);
    g.scale.set(dim.width / 36, dim.height / 80, dim.depth / 68);
    outer.add(g);
    const housingMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.42, metalness: 0.06 });
    const recessMat = new THREE.MeshStandardMaterial({ color: 0xdbe2ea, roughness: 0.55, metalness: 0.08 });
    const toggleMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.32, metalness: 0.12 });
    const clearTieMat = new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.45,
      roughness: 0.15,
      metalness: 0.05,
    });
    const railMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.85, roughness: 0.28 });
    const screwMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.9, roughness: 0.22 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.88, roughness: 0.24 });
    const greenIndMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, emissive: 0x15803d, emissiveIntensity: 0.25, roughness: 0.3 });

    // Trilho DIN traseiro (36 mm padrão 2 módulos DIN)
    const dinRail = new THREE.Mesh(new THREE.BoxGeometry(0.040, 0.035, 0.007), railMat);
    dinRail.position.set(0, 0, -0.030);
    dinRail.castShadow = true;
    g.add(dinRail);

    // Corpo traseiro/base (36 × 80 × 30 mm)
    const rearBody = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.080, 0.030), housingMat);
    rearBody.position.set(0, 0, -0.012);
    rearBody.castShadow = true;
    rearBody.receiveShadow = true;
    g.add(rearBody);

    // Bloco central frontal elevado (36 × 46 × 22 mm)
    const centerBlock = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.046, 0.022), housingMat);
    centerBlock.position.set(0, 0.002, 0.014);
    centerBlock.castShadow = true;
    centerBlock.receiveShadow = true;
    g.add(centerBlock);

    // Degraus dos bornes superior (+Y) e inferior (-Y) (36 × 17 × 10 mm)
    [0.0315, -0.0315].forEach((py) => {
      const step = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.017, 0.010), housingMat);
      step.position.set(0, py, 0.008);
      step.castShadow = true;
      g.add(step);
    });

    // Vinco central vertical dividindo os 2 módulos (Polo - e Polo +)
    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.0012, 0.0804, 0.024), recessMat);
    seam.position.set(0, 0, 0.014);
    g.add(seam);

    // 4× Bornes com parafuso Phillips e cavidade de entrada do cabo (±9mm em X, ±31.5mm em Y)
    const poleXs = [-0.009, 0.009];
    const termYs = [0.0315, -0.0315];
    poleXs.forEach((px) => {
      termYs.forEach((py) => {
        const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.010, 0.011, 0.006), recessMat);
        pocket.position.set(px, py, 0.011);
        g.add(pocket);

        const screwHead = new THREE.Mesh(new THREE.CylinderGeometry(0.0038, 0.0038, 0.003, 14), screwMat);
        screwHead.rotation.x = Math.PI / 2;
        screwHead.position.set(px, py, 0.0135);
        g.add(screwHead);

        // Cavidade de entrada do fio no topo/base (±Y)
        const wireSlot = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.003, 0.010), recessMat);
        wireSlot.position.set(px, py > 0 ? 0.039 : -0.039, 0.005);
        g.add(wireSlot);
      });
    });

    // 3× Rebites/olhais de latão nas laterais externas (±18mm)
    [-0.0182, 0.0182].forEach((sx) => {
      [
        [0.022, 0.008],
        [-0.022, 0.008],
        [0.022, -0.018],
      ].forEach(([ry, rz]) => {
        const rivet = new THREE.Mesh(new THREE.CylinderGeometry(0.0024, 0.0024, 0.0012, 10), brassMat);
        rivet.rotation.z = Math.PI / 2;
        rivet.position.set(sx, ry, rz);
        g.add(rivet);
      });
    });

    // Painel frontal impresso (DIHOOL Electric DZ47B-125, - / +, esquema 1-2-3-4)
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 420;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(0, 0, 512, 420);

      // Linha divisória central dos 2 polos
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(256, 0);
      ctx.lineTo(256, 420);
      ctx.stroke();

      // Símbolos (-) e (+) no topo
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(196, 36, 20, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(185, 36);
      ctx.lineTo(207, 36);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(452, 36, 20, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(441, 36);
      ctx.lineTo(463, 36);
      ctx.moveTo(452, 25);
      ctx.lineTo(452, 47);
      ctx.stroke();

      // Faixas pretas superiores (DIHOOL Electric)
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(18, 92, 220, 44);
      ctx.fillRect(274, 92, 220, 44);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 26px sans-serif';
      ctx.fillText('DIHOOL', 28, 123);
      ctx.font = '14px sans-serif';
      ctx.fillText('Electric', 142, 123);

      // Textos técnicos polo esquerdo
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText('DZ47B-125', 20, 174);
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText('80A', 20, 212);
      ctx.font = 'bold 34px sans-serif';
      ctx.fillText('CE', 180, 212);

      ctx.font = '16px sans-serif';
      ctx.fillText('DC12~240V', 20, 246);
      ctx.fillText('Icu=6kA', 20, 268);
      ctx.fillText('IEC60898-2', 20, 294);
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText('ON', 136, 246);
      ctx.fillText('OFF', 136, 268);

      // Textos técnicos polo direito
      ctx.font = '18px sans-serif';
      ctx.fillText('DC12~240V', 320, 172);
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText('−  +   1  2', 324, 210);
      ctx.fillText('3  4', 346, 286);

      // Pequeno diagrama esquemático
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(356, 222);
      ctx.lineTo(356, 270);
      ctx.moveTo(384, 222);
      ctx.lineTo(384, 270);
      ctx.stroke();
    }
    const labelTex = new THREE.CanvasTexture(canvas);
    labelTex.colorSpace = THREE.SRGBColorSpace;
    const labelPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(0.034, 0.043),
      new THREE.MeshBasicMaterial({ map: labelTex })
    );
    labelPlane.position.set(0, 0.0025, 0.0253);
    g.add(labelPlane);

    // 2× Janelinhas indicadoras verdes (ON/OFF)
    [-0.0045, 0.0135].forEach((ix) => {
      const ind = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.0045, 0.002), greenIndMat);
      ind.position.set(ix, -0.004, 0.0252);
      g.add(ind);
    });

    // 2× Alavancas azuis + barra acopladora + capa translúcida frontal
    poleXs.forEach((px) => {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.010, 0.011, 0.016), toggleMat);
      arm.position.set(px, -0.014, 0.027);
      arm.rotation.x = 0.25;
      arm.castShadow = true;
      g.add(arm);
    });

    const tieBar = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.008, 0.008), toggleMat);
    tieBar.position.set(0, -0.016, 0.034);
    tieBar.castShadow = true;
    g.add(tieBar);

    const clearCap = new THREE.Mesh(new THREE.BoxGeometry(0.020, 0.010, 0.009), clearTieMat);
    clearCap.position.set(0, -0.016, 0.0365);
    g.add(clearCap);

    return outer;
  }

  private createBreakerEnclosureMesh(ways?: number, lidOpen = true): THREE.Group {
    const preset = getBreakerEnclosurePreset(ways);
    const ew = preset.dimensionsMm.width / 1000;
    const eh = preset.dimensionsMm.height / 1000;
    const ed = preset.dimensionsMm.depth / 1000;
    const wallT = 0.004;
    const frontD = 0.014;
    const rearD = ed - frontD;

    const g = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.38, metalness: 0.04 });
    const innerMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.5, metalness: 0.05 });
    const ribMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.5, metalness: 0.05 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.28 });
    const badgeMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.1 });
    const screwMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.4, roughness: 0.5 });
    const visorMat = new THREE.MeshPhysicalMaterial({
      color: 0x475569,
      transparent: true,
      opacity: 0.34,
      roughness: 0.12,
      metalness: 0.05,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    // ─── 1. CAIXA TRASEIRA BRANCA (FUNDO + 4 PAREDES + REFORÇOS) ───
    const back = new THREE.Mesh(new THREE.BoxGeometry(ew, eh, wallT), bodyMat);
    back.position.z = -ed / 2 + wallT / 2;
    back.castShadow = true;
    back.receiveShadow = true;
    g.add(back);

    // Cruz de reforço e buchas de fixação traseiras (estilo QDW)
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(ew - 0.016, 0.004, 0.002), ribMat);
    crossH.position.set(0, 0, -ed / 2 - 0.001);
    g.add(crossH);
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.004, eh - 0.016, 0.002), ribMat);
    crossV.position.set(0, 0, -ed / 2 - 0.001);
    g.add(crossV);

    // 4 paredes laterais da base traseira
    const sideGeo = new THREE.BoxGeometry(wallT, eh, rearD - wallT);
    [-ew / 2 + wallT / 2, ew / 2 - wallT / 2].forEach((sx) => {
      const side = new THREE.Mesh(sideGeo, bodyMat);
      side.position.set(sx, 0, -ed / 2 + wallT + (rearD - wallT) / 2);
      side.castShadow = true;
      g.add(side);
    });
    const topBotGeo = new THREE.BoxGeometry(ew - wallT * 2, wallT, rearD - wallT);
    [-eh / 2 + wallT / 2, eh / 2 - wallT / 2].forEach((sy) => {
      const tb = new THREE.Mesh(topBotGeo, bodyMat);
      tb.position.set(0, sy, -ed / 2 + wallT + (rearD - wallT) / 2);
      tb.castShadow = true;
      g.add(tb);
    });

    // Trilho(s) DIN internos metálicos
    const rowOffsets = preset.rows === 2 ? [eh * 0.22, -eh * 0.22] : [0];
    rowOffsets.forEach((ry) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(ew - 0.024, 0.035, 0.007), railMat);
      rail.position.set(0, ry, -ed / 2 + wallT + 0.004);
      g.add(rail);
    });

    // ─── 2. ESPELHO FRONTAL IP65 COM RECORTE ABERTO PARA OS DISJUNTORES ───
    const faceZ = ed / 2 - 0.012;
    const faceT = 0.004;
    const winW = ew < 0.08 ? Math.max(0.036, ew - 0.014) : Math.max(0.056, ew - 0.034);
    const winH = 0.048;
    const sideMargin = (ew - winW) / 2;

    // Saia lateral do espelho encaixando na caixa traseira
    const skirtSideGeo = new THREE.BoxGeometry(wallT, eh, frontD);
    [-ew / 2 + wallT / 2, ew / 2 - wallT / 2].forEach((sx) => {
      const s = new THREE.Mesh(skirtSideGeo, bodyMat);
      s.position.set(sx, 0, ed / 2 - frontD / 2 - 0.004);
      s.castShadow = true;
      g.add(s);
    });
    const skirtTBGeo = new THREE.BoxGeometry(ew - wallT * 2, wallT, frontD);
    [-eh / 2 + wallT / 2, eh / 2 - wallT / 2].forEach((sy) => {
      const s = new THREE.Mesh(skirtTBGeo, bodyMat);
      s.position.set(0, sy, ed / 2 - frontD / 2 - 0.004);
      s.castShadow = true;
      g.add(s);
    });

    // Colunas laterais do espelho (esquerda e direita da janela)
    const cheekGeo = new THREE.BoxGeometry(sideMargin, eh - wallT * 2, faceT);
    [-ew / 2 + sideMargin / 2, ew / 2 - sideMargin / 2].forEach((cx) => {
      const cheek = new THREE.Mesh(cheekGeo, bodyMat);
      cheek.position.set(cx, 0, faceZ);
      cheek.castShadow = true;
      g.add(cheek);
    });

    // Barras horizontais do espelho acima, entre e abaixo das janelas
    const sortedRows = [...rowOffsets].sort((a, b) => b - a);
    const topEdge = eh / 2 - wallT;
    const botEdge = -eh / 2 + wallT;

    const addHorizBar = (yTop: number, yBot: number) => {
      const barH = yTop - yBot;
      if (barH <= 0.001) return;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(winW, barH, faceT), bodyMat);
      bar.position.set(0, (yTop + yBot) / 2, faceZ);
      bar.castShadow = true;
      g.add(bar);
    };

    addHorizBar(topEdge, sortedRows[0] + winH / 2);
    for (let i = 0; i < sortedRows.length - 1; i++) {
      addHorizBar(sortedRows[i] - winH / 2, sortedRows[i + 1] + winH / 2);
    }
    addHorizBar(sortedRows[sortedRows.length - 1] - winH / 2, botEdge);

    // Detalhes frontais HT: badge escuro no canto superior direito e parafusos de canto
    if (ew >= 0.08) {
      const badgeW = Math.min(0.022, ew * 0.12);
      const badge = new THREE.Mesh(new THREE.BoxGeometry(badgeW, 0.007, 0.002), badgeMat);
      badge.position.set(ew / 2 - 0.024 - badgeW / 2, eh / 2 - 0.011, faceZ + faceT / 2 + 0.001);
      g.add(badge);
    }

    // Rebaixo inferior para puxar o visor
    const pullNotch = new THREE.Mesh(new THREE.BoxGeometry(Math.min(0.032, ew * 0.35), 0.006, 0.0025), innerMat);
    pullNotch.position.set(0, sortedRows[sortedRows.length - 1] - winH / 2 - 0.008, faceZ + faceT / 2 + 0.0005);
    g.add(pullNotch);

    // Parafusos de fechamento da tampa (2 na caixa 2M, 4 nos cantos nas demais)
    const screwCoords =
      ew < 0.08
        ? [[0, eh / 2 - 0.010], [0, -eh / 2 + 0.010]]
        : [
            [-ew / 2 + 0.011, eh / 2 - 0.011],
            [ew / 2 - 0.011, eh / 2 - 0.011],
            [-ew / 2 + 0.011, -eh / 2 + 0.011],
            [ew / 2 - 0.011, -eh / 2 + 0.011],
          ];
    screwCoords.forEach(([sx, sy]) => {
      const scr = new THREE.Mesh(new THREE.CylinderGeometry(0.0032, 0.0032, 0.0025, 12), screwMat);
      scr.rotation.x = Math.PI / 2;
      scr.position.set(sx, sy, faceZ + faceT / 2 + 0.001);
      g.add(scr);
    });

    // ─── 3. TAMPA / VISOR FUMÊ BASCULANTE POR FILEIRA (ABRE PARA CIMA) ───
    const visorH = winH + 0.016;
    const visorW = winW + 0.012;
    const visorFlangeGeo = new THREE.BoxGeometry(0.003, visorH, 0.013);

    sortedRows.forEach((ry, rowIdx) => {
      const visorTopY = ry + winH / 2 + 0.008;
      const visorPivot = new THREE.Group();
      visorPivot.name = `BreakerEnclosureLidPivot_${rowIdx}`;
      visorPivot.position.set(0, visorTopY, faceZ + faceT / 2 + 0.001);

      const visorPane = new THREE.Mesh(new THREE.BoxGeometry(visorW, visorH, 0.003), visorMat);
      visorPane.position.set(0, -visorH / 2, 0.012);
      visorPivot.add(visorPane);

      // Abas laterais do visor fumê
      [-visorW / 2 + 0.0015, visorW / 2 - 0.0015].forEach((fx) => {
        const fl = new THREE.Mesh(visorFlangeGeo, visorMat);
        fl.position.set(fx, -visorH / 2, 0.006);
        visorPivot.add(fl);
      });

      // Aba superior e inferior do visor fumê
      const visorTopLip = new THREE.Mesh(new THREE.BoxGeometry(visorW, 0.003, 0.013), visorMat);
      visorTopLip.position.set(0, -0.0015, 0.006);
      visorPivot.add(visorTopLip);

      const visorBotLip = new THREE.Mesh(new THREE.BoxGeometry(visorW, 0.003, 0.013), visorMat);
      visorBotLip.position.set(0, -visorH + 0.0015, 0.006);
      visorPivot.add(visorBotLip);

      // Quando aberta, bascula ~80 graus para cima (igual à foto de referência)
      visorPivot.rotation.x = lidOpen ? -Math.PI * 0.44 : 0;
      g.add(visorPivot);
    });

    return g;
  }

  private createInlineFuseMesh(): THREE.Group {
    const g = new THREE.Group();
    const baseMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.85, roughness: 0.25 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.038, 0.022), baseMat);
    base.castShadow = true;
    g.add(base);

    const fusePlate = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.014, 0.006), brassMat);
    fusePlate.position.z = 0.013;
    g.add(fusePlate);

    [-0.028, 0.028].forEach((sx) => {
      const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.012, 10), brassMat);
      nut.rotation.x = Math.PI / 2;
      nut.position.set(sx, 0, 0.014);
      g.add(nut);
    });
    return g;
  }

  private createBatterySwitchMesh(): THREE.Group {
    const g = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45 });
    const knobMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.070, 0.070, 0.050), bodyMat);
    body.castShadow = true;
    g.add(body);
    const knob = new THREE.Mesh(new THREE.BoxGeometry(0.020, 0.044, 0.022), knobMat);
    knob.position.z = 0.034;
    g.add(knob);
    return g;
  }

  private createShuntMesh(): THREE.Group {
    const g = new THREE.Group();
    const baseMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.88, roughness: 0.22 });
    const pcbMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.046, 0.014), baseMat);
    base.castShadow = true;
    g.add(base);
    const shuntBlock = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.022, 0.014), brassMat);
    shuntBlock.position.z = 0.012;
    g.add(shuntBlock);
    const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.024, 0.008), pcbMat);
    pcb.position.set(0, 0, 0.020);
    g.add(pcb);
    return g;
  }

  private createWireExitMesh(): THREE.Group {
    const g = new THREE.Group();
    const grommetMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.75, metalness: 0.1 });
    const innerHoleMat = new THREE.MeshStandardMaterial({ color: 0x020617, roughness: 0.9 });
    const ringMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4, metalness: 0.4 });

    const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.008, 20), grommetMat);
    flange.rotation.x = Math.PI / 2;
    flange.castShadow = true;
    g.add(flange);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.020, 0.016, 20), ringMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.z = 0.006;
    g.add(collar);

    const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.020, 16), innerHoleMat);
    hole.rotation.x = Math.PI / 2;
    hole.position.z = 0.004;
    g.add(hole);

    return g;
  }

  private createDcdcConverterMesh(): THREE.Group {
    return DcdcConverterBuilder.createDcdcConverterMesh({ includeLeads: true });
  }

  private createSwitch12vMesh(): THREE.Group {
    const g = new THREE.Group();
    const plateMat = new THREE.MeshStandardMaterial({ color: 0x111317, roughness: 0.58, metalness: 0.08 });
    const collarMat = new THREE.MeshStandardMaterial({ color: 0x181b20, roughness: 0.48, metalness: 0.1 });
    const rockerMat = new THREE.MeshStandardMaterial({ color: 0x1f242c, roughness: 0.42, metalness: 0.12 });
    const blackScrewMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.7 });
    const ledDotMat = new THREE.MeshStandardMaterial({
      color: 0x2563eb,
      emissive: 0x3b82f6,
      emissiveIntensity: 1.4,
      roughness: 0.2,
    });
    const silverTermMat = new THREE.MeshStandardMaterial({ color: 0xdbe2ea, metalness: 0.9, roughness: 0.2 });
    const brassTermMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.9, roughness: 0.22 });
    const blueBootMat = new THREE.MeshPhysicalMaterial({
      color: 0x0ea5e9,
      transparent: true,
      opacity: 0.72,
      roughness: 0.25,
    });

    // 1. Espelho quadrado com cantos arredondados (36 × 36 × 4 mm)
    const s = 0.018;
    const r = 0.004;
    const plateShape = new THREE.Shape();
    plateShape.moveTo(-s + r, -s);
    plateShape.lineTo(s - r, -s);
    plateShape.quadraticCurveTo(s, -s, s, -s + r);
    plateShape.lineTo(s, s - r);
    plateShape.quadraticCurveTo(s, s, s - r, s);
    plateShape.lineTo(-s + r, s);
    plateShape.quadraticCurveTo(-s, s, -s, s - r);
    plateShape.lineTo(-s, -s + r);
    plateShape.quadraticCurveTo(-s, -s, -s + r, -s);

    const plateGeo = new THREE.ExtrudeGeometry(plateShape, { depth: 0.004, bevelEnabled: false });
    plateGeo.translate(0, 0, -0.002);
    const plate = new THREE.Mesh(plateGeo, plateMat);
    plate.castShadow = true;
    plate.receiveShadow = true;
    g.add(plate);

    // 2. 4× Furos escareados e parafusos pretos nos cantos (±12.5 mm)
    const screwGeo = new THREE.CylinderGeometry(0.0022, 0.0022, 0.002, 12);
    screwGeo.rotateX(Math.PI / 2);
    [-0.0125, 0.0125].forEach((sx) => {
      [-0.0125, 0.0125].forEach((sy) => {
        const sc = new THREE.Mesh(screwGeo, blackScrewMat);
        sc.position.set(sx, sy, 0.0022);
        sc.userData.isScrew = true;
        g.add(sc);
      });
    });

    // 3. Anel / colar circular frontal (Ø 23 mm)
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.0115, 0.012, 0.0045, 24), collarMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.z = 0.0038;
    collar.castShadow = true;
    g.add(collar);

    // 4. Tecla gangorra preta curva + ponto LED azul
    const rocker = new THREE.Mesh(new THREE.BoxGeometry(0.0115, 0.0185, 0.0075), rockerMat);
    rocker.rotation.x = 0.22;
    rocker.position.set(0, 0, 0.0065);
    rocker.castShadow = true;
    g.add(rocker);

    const ledDot = new THREE.Mesh(new THREE.SphereGeometry(0.0014, 12, 12), ledDotMat);
    ledDot.position.set(0, -0.0045, 0.0108);
    g.add(ledDot);

    // 5. Corpo cilíndrico traseiro (Ø 20 mm × 16 mm)
    const rearBody = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.016, 20), plateMat);
    rearBody.rotation.x = Math.PI / 2;
    rearBody.position.z = -0.010;
    rearBody.castShadow = true;
    g.add(rearBody);

    // 6. 3× Terminais Faston traseiros (1 latão + 2 prata) + 2 capas azuis
    const bladeGeo = new THREE.BoxGeometry(0.0063, 0.0008, 0.009);
    const topBrass = new THREE.Mesh(bladeGeo, brassTermMat);
    topBrass.position.set(0, 0.0052, -0.022);
    g.add(topBrass);

    [0, -0.0052].forEach((ty) => {
      const blade = new THREE.Mesh(bladeGeo, silverTermMat);
      blade.position.set(0, ty, -0.022);
      g.add(blade);
    });

    [0.0052, -0.0052].forEach((by) => {
      const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.0032, 0.011, 12), blueBootMat);
      boot.rotation.x = Math.PI / 2;
      boot.position.set(0, by, -0.025);
      g.add(boot);
    });

    return g;
  }

  private createOutletUsbMesh(): THREE.Group {
    const g = new THREE.Group();
    const housingMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45 });
    const portMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 });
    const ledRingMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

    const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.023, 0.010, 24), housingMat);
    flange.rotation.x = Math.PI / 2;
    flange.castShadow = true;
    g.add(flange);

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.020, 20), housingMat);
    body.rotation.x = Math.PI / 2;
    body.position.z = -0.010;
    g.add(body);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.0018, 8, 24), ledRingMat);
    ring.position.z = 0.0055;
    g.add(ring);

    const usbA = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.006, 0.004), portMat);
    usbA.position.set(0, 0.005, 0.0045);
    g.add(usbA);

    const usbC = new THREE.Mesh(new THREE.BoxGeometry(0.010, 0.004, 0.004), portMat);
    usbC.position.set(0, -0.006, 0.0045);
    g.add(usbC);

    return g;
  }

  private createOutlet12vMesh(): THREE.Group {
    const g = new THREE.Group();
    const housingMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 });
    const innerMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.85, roughness: 0.25 });

    const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.010, 24), housingMat);
    flange.rotation.x = Math.PI / 2;
    flange.castShadow = true;
    g.add(flange);

    const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.028, 20), innerMat);
    socket.rotation.x = Math.PI / 2;
    socket.position.z = -0.012;
    g.add(socket);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.015, 0.0022, 8, 24), housingMat);
    rim.position.z = 0.006;
    g.add(rim);

    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 0.012, 12), brassMat);
    pin.rotation.x = Math.PI / 2;
    pin.position.z = 0.001;
    g.add(pin);

    return g;
  }

  buildBoxElectronics(
    container: THREE.Group,
    w: number,
    l: number,
    h: number,
    box: InternalBoxItem,
    isSelected: boolean,
    hoverContext?: {
      allElectronics?: InstalledElectronicItem[];
      allWireRoutes?: InstalledWireRoute[];
    }
  ) {
    if ((!box.electronics || box.electronics.length === 0) && (!box.wireRoutes || box.wireRoutes.length === 0)) return;

    const allHoverElectronics = hoverContext?.allElectronics ?? [
      ...(box.electronics || []),
      ...(box.upperCabinetElectronics || []),
    ];
    const allHoverRoutes = hoverContext?.allWireRoutes ?? [
      ...(box.wireRoutes || []),
      ...(box.upperCabinetWireRoutes || []),
    ];

    const getComponentConnections = (itemKey: string): string[] => {
      const polLabel: Record<InstalledWireRoute['polarity'], string> = {
        pos: '+ Pos',
        neg: '− Neg',
        signal: 'Sinal',
        ac: 'AC',
      };
      const out: string[] = [];
      for (const r of allHoverRoutes) {
        if (r.fromKey !== itemKey && r.toKey !== itemKey) continue;
        const isFrom = r.fromKey === itemKey;
        const peerKey = isFrom ? r.toKey : r.fromKey;
        const peerItem = allHoverElectronics.find((e) => (e.instanceId || e.id) === peerKey);
        const peerMeta = peerItem ? ELECTRONIC_COMPONENTS_CATALOG[peerItem.id] : undefined;
        const peerName = peerItem?.label || peerMeta?.shortName || peerKey;
        const arrow = isFrom ? '→' : '←';
        const gauge = r.gaugeMm2 || 10;
        out.push(`${polLabel[r.polarity]} (${gauge}mm²) ${arrow} ${peerName}`);
      }
      return out;
    };

    // Se for gaveta deslizante, anexa ao grupo da gaveta móvel para deslizar junto ao abrir
    const targetParent = (container.getObjectByName('DrawerSlide') as THREE.Group) || container;
    const tConfig = getBoxThickness(box);
    const t = tConfig.default || PLYWOOD_THICKNESS;
    const tTop = tConfig.top;
    const tBottom = tConfig.bottom;
    const tLeft = tConfig.left;
    const tRight = tConfig.right;
    const tFront = tConfig.front;
    const tRear = tConfig.rear;

    const drawerSlide = container.getObjectByName('DrawerSlide') as THREE.Group | undefined;
    const hasBottom = Boolean(box.panels?.bottom);
    const hasTop = box.panels?.top ?? (box.type === 'chest');
    const bottomThickness = hasBottom ? tBottom : 0;
    const topThickness = hasTop ? tTop : 0;

    // Dimensões internas úteis respeitando as espessuras reais das chapas
    const wIn = Math.max(0.10, w - tLeft - tRight);
    const lIn = Math.max(0.10, l - tFront - tRear);
    const hIn = Math.max(0.10, h - bottomThickness - topThickness);

    // Material dos parafusos de fixação (aço zincado brilhante / inox)
    const screwMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.92,
      roughness: 0.18
    });
    const screwHeadGeo = new THREE.CylinderGeometry(0.004, 0.004, 0.003, 10);
    screwHeadGeo.rotateX(Math.PI / 2);

    // Mapa de centros 3D de cada componente instalado (para roteamento de fios 3D)
    const mountedCenters = new Map<string, THREE.Vector3>();

    (box.electronics || []).forEach((item) => {
      const catalogMeta = ELECTRONIC_COMPONENTS_CATALOG[item.id];
      if (!catalogMeta) return;

      let mesh: THREE.Group;
      let compW = catalogMeta.dimensionsMm.width / 1000;
      let compH = catalogMeta.dimensionsMm.height / 1000;
      let compD = catalogMeta.dimensionsMm.depth / 1000;

      if (item.id === 'battery') {
        const presets = loadBatteryPresets();
        const activeId = item.presetId || box.batteryPresetId || loadActiveBatteryPresetId();
        const found = presets.find(p => p.id === activeId) || presets[0];
        if (found) {
          compW = found.dimensionsMm.width / 1000;
          compH = found.dimensionsMm.height / 1000;
          compD = found.dimensionsMm.depth / 1000;
        }
      } else if (item.id === 'mppt') {
        const presets = loadMpptPresets();
        const activeId = item.presetId || loadActiveMpptPresetId();
        const found = presets.find(p => p.id === activeId) || presets[0];
        if (found) {
          compW = found.dimensionsMm.width / 1000;
          compH = found.dimensionsMm.height / 1000;
          compD = found.dimensionsMm.depth / 1000;
        }
      } else if (item.id === 'b2b') {
        const presets = loadB2bPresets();
        const activeId = item.presetId || loadActiveB2bPresetId();
        const found = presets.find(p => p.id === activeId) || presets[0];
        if (found) {
          compW = found.dimensionsMm.width / 1000;
          compH = found.dimensionsMm.height / 1000;
          compD = found.dimensionsMm.depth / 1000;
        }
      } else if (item.id === 'seaflo_pump') {
        const presets = loadWaterPumpPresets();
        const activeId = item.presetId || loadActiveWaterPumpPresetId();
        const found = presets.find(p => p.id === activeId) || presets[0];
        if (found) {
          compW = found.dimensionsMm.width / 1000;
          compH = found.dimensionsMm.height / 1000;
          compD = found.dimensionsMm.depth / 1000;
        }
      } else if (item.id === 'inverter') {
        const presets = loadInverterPresets();
        const activeId = item.presetId || loadActiveInverterPresetId();
        const found = presets.find(p => p.id === activeId) || presets[0];
        if (found) {
          compW = found.dimensionsMm.width / 1000;
          compH = found.dimensionsMm.height / 1000;
          compD = found.dimensionsMm.depth / 1000;
        }
      }

      // Cria a malha do componente correspondente
      if (item.id === 'battery') {
        mesh = PowerStorageBuilder.createBatteryMesh();
        const scaleX = compW / (BatteryBuilder.BASE_DIMENSIONS_MM.width / 1000);
        const scaleY = compH / (BatteryBuilder.BASE_DIMENSIONS_MM.height / 1000);
        const scaleZ = compD / (BatteryBuilder.BASE_DIMENSIONS_MM.depth / 1000);
        if (Math.abs(scaleX - 1) > 0.01 || Math.abs(scaleY - 1) > 0.01 || Math.abs(scaleZ - 1) > 0.01) {
          mesh.scale.set(scaleX, scaleY, scaleZ);
        }
      } else if (item.id === 'mppt') {
        const mpptPresetId = item.presetId || loadActiveMpptPresetId();
        mesh = PowerStorageBuilder.createMPPTMesh({ includeCables: false, presetId: mpptPresetId });
        // MPPT: gira Math.PI para alinhar o verso (dissipador/abas) com -Z e frente LCD com +Z
        mesh.rotation.y = Math.PI;
      } else if (item.id === 'b2b') {
        mesh = PowerStorageBuilder.createB2BMesh({ includeCables: false, presetId: item.presetId || loadActiveB2bPresetId() });
      } else if (item.id === 'usina') {
        mesh = PowerStorageBuilder.createUsinaMesh({ includeCables: false });
        // A Usina tem a chapa/abas de parafusamento na face inferior (-Y);
        // ao fixar na parede, gira +90° em X para encostar a base plana na madeira.
        if ((item.mountFace || 'bottom') !== 'bottom') {
          mesh.rotation.x = Math.PI / 2;
        }
      } else if (item.id === 'seaflo_pump') {
        mesh = SeafloPumpBuilder.createSeafloPumpMesh();
        const scaleX = compW / (203 / 1000);
        const scaleY = compH / (111 / 1000);
        const scaleZ = compD / (125 / 1000);
        if (Math.abs(scaleX - 1) > 0.01 || Math.abs(scaleY - 1) > 0.01 || Math.abs(scaleZ - 1) > 0.01) {
          mesh.scale.set(scaleX, scaleY, scaleZ);
        }
        if ((item.mountFace || 'bottom') !== 'bottom') {
          mesh.rotation.x = Math.PI / 2;
        }
      } else if (item.id === 'inverter') {
        const invPresetId = item.presetId || loadActiveInverterPresetId();
        mesh = InverterBuilder.createInverterMesh({ presetId: invPresetId });
        if ((item.mountFace || 'bottom') !== 'bottom') {
          mesh.rotation.x = Math.PI / 2;
        }
      } else if (item.id === 'busbar_pos' || item.id === 'busbar_neg') {
        const bbPreset = getBusbarPreset({
          presetId: item.presetId,
          termCount: item.busbarTermCount,
          studSize: item.busbarStudSize,
        });
        compW = bbPreset.dimensionsMm.width / 1000;
        compH = bbPreset.dimensionsMm.height / 1000;
        compD = bbPreset.dimensionsMm.depth / 1000;
        mesh = BusbarBuilder.createBusbarMesh(item.id === 'busbar_pos', bbPreset.id);
      } else if (item.id === 'fuse_box') {
        const fbPreset = getFuseBoxPreset(item.presetId || item.fuseWayCount);
        compW = fbPreset.dimensionsMm.width / 1000;
        compH = fbPreset.dimensionsMm.height / 1000;
        compD = fbPreset.dimensionsMm.depth / 1000;
        mesh = FuseBoxBuilder.createFuseBoxMesh(fbPreset.id);
      } else if (item.id === 'breaker') {
        const bDim = getBreakerDimensionsMm(item.breakerAmps, item.breakerPoles);
        compW = bDim.width / 1000;
        compH = bDim.height / 1000;
        compD = bDim.depth / 1000;
        mesh = this.createBreakerMesh(item.breakerAmps, item.breakerPoles);
      } else if (item.id === 'breaker_enclosure') {
        const encPreset = getBreakerEnclosurePreset(item.enclosureWays);
        compW = encPreset.dimensionsMm.width / 1000;
        compH = encPreset.dimensionsMm.height / 1000;
        compD = encPreset.dimensionsMm.depth / 1000;
        mesh = this.createBreakerEnclosureMesh(item.enclosureWays, item.enclosureLidOpen !== false);
      } else if (item.id === 'inline_fuse') {
        mesh = this.createInlineFuseMesh();
      } else if (item.id === 'battery_switch') {
        mesh = this.createBatterySwitchMesh();
      } else if (item.id === 'shunt_monitor') {
        mesh = this.createShuntMesh();
      } else if (item.id === 'wire_exit') {
        mesh = this.createWireExitMesh();
      } else if (item.id === 'dcdc_converter') {
        mesh = this.createDcdcConverterMesh();
      } else if (item.id === 'switch_12v') {
        mesh = this.createSwitch12vMesh();
      } else if (item.id === 'outlet_usb') {
        mesh = this.createOutletUsbMesh();
      } else if (item.id === 'outlet_12v') {
        mesh = this.createOutlet12vMesh();
      } else if (item.id === 'fridge') {
        // Se a geladeira detalhada (FridgeAppliance) já existir no módulo, não duplica a malha
        const existingFridge = targetParent.getObjectByName(`FridgeAppliance_${box.id}`);
        if (existingFridge) {
          mountedCenters.set(item.instanceId || item.id, existingFridge.position.clone());
          return;
        }
        const allFridges = loadFridgePresets();
        const fp = (box.fridgePresetId && allFridges.find((p) => p.id === box.fridgePresetId)) || DEFAULT_FRIDGE_PRESETS[0];
        const fw = (fp?.width || 378) / 1000;
        const fh = (fp?.height || 386) / 1000;
        const fd = (fp?.depth || 652) / 1000;
        compW = fw;
        compH = fh;
        compD = fd;
        const fg = new THREE.Group();
        const body = new THREE.Mesh(
          new THREE.BoxGeometry(fw, fh * 0.88, fd),
          new THREE.MeshStandardMaterial({ color: 0x1f2630, roughness: 0.55, metalness: 0.15 })
        );
        body.position.y = -fh * 0.06;
        const lid = new THREE.Mesh(
          new THREE.BoxGeometry(fw * 0.98, fh * 0.12, fd * 0.98),
          new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45 })
        );
        lid.position.y = fh * 0.44;
        fg.add(body, lid);
        mesh = fg;
      } else if (item.id === 'water_jug') {
        const existingJug = targetParent.getObjectByName(`WaterJugAppliance_${box.id}`);
        if (existingJug) {
          mountedCenters.set(item.instanceId || item.id, existingJug.position.clone());
          return;
        }
        const jp = getWaterJugPresetById(item.presetId || box.waterJugPresetId);
        const jd = (jp?.diameterMm || 222) / 1000;
        const jh = (jp?.heightMm || 390) / 1000;
        compW = jd;
        compH = jh;
        compD = jd;
        const jg = new THREE.Group();
        const body = new THREE.Mesh(
          new THREE.CylinderGeometry(jd / 2, jd / 2, jh * 0.85, 20),
          new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.72, roughness: 0.2 })
        );
        body.position.y = -jh * 0.075;
        const cap = new THREE.Mesh(
          new THREE.CylinderGeometry(0.03, 0.03, jh * 0.15, 16),
          new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 })
        );
        cap.position.y = jh * 0.425;
        jg.add(body, cap);
        mesh = jg;
      } else if (item.id === 'sink') {
        const existingSink = targetParent.getObjectByName(`SinkAppliance_${box.id}`);
        if (existingSink) {
          mountedCenters.set(item.instanceId || item.id, existingSink.position.clone());
          return;
        }
        const sw = (box.sinkWidthMm || 300) / 1000;
        const sl = (box.sinkShape === 'rectangular' ? (box.sinkLengthMm || 300) : (box.sinkWidthMm || 300)) / 1000;
        const sd = (box.sinkDepthMm || 135) / 1000;
        compW = sw;
        compH = sd;
        compD = sl;
        const sg = new THREE.Group();
        const bowl = new THREE.Mesh(
          new THREE.BoxGeometry(sw, sd, sl),
          new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.75, roughness: 0.3 })
        );
        sg.add(bowl);
        mesh = sg;
      } else if (item.id === 'stove') {
        const existingStove = targetParent.getObjectByName(`StoveAppliance_${box.id}`);
        if (existingStove) {
          mountedCenters.set(item.instanceId || item.id, existingStove.position.clone());
          return;
        }
        compW = 0.34;
        compH = 0.095;
        compD = 0.28;
        const stg = new THREE.Group();
        const body = new THREE.Mesh(
          new THREE.BoxGeometry(compW, compH, compD),
          new THREE.MeshStandardMaterial({ color: 0x5c3a21, metalness: 0.35, roughness: 0.4 })
        );
        stg.add(body);
        mesh = stg;
      } else {
        return;
      }

      const isFloorNative =
        item.id === 'battery' ||
        item.id === 'fridge' ||
        item.id === 'water_jug' ||
        item.id === 'sink' ||
        item.id === 'stove' ||
        item.id === 'usina' ||
        item.id === 'inverter' ||
        item.id === 'seaflo_pump';
      if ((item.mountFace || 'bottom') === 'bottom' && !isFloorNative) {
        // Componentes com base de parafusamento em -Z deitam no piso (-90° em X) para encostar a base na chapa
        mesh.rotation.x = -Math.PI / 2;
      }

      // Vincula metadados elétricos completos para hover/tooltip em 1. Módulos e 2. Doblò
      const alreadyHasElectricalMeta = Boolean(mesh.userData?.isElectricalRoot);
      const fbPresetMeta =
        item.id === 'fuse_box'
          ? getFuseBoxPreset(item.presetId || item.fuseWayCount)
          : undefined;
      const bbPresetMeta =
        item.id === 'busbar_pos' || item.id === 'busbar_neg'
          ? getBusbarPreset({
              presetId: item.presetId,
              termCount: item.busbarTermCount,
              studSize: item.busbarStudSize,
            })
          : undefined;
      const encPresetMeta =
        item.id === 'breaker_enclosure'
          ? getBreakerEnclosurePreset(item.enclosureWays)
          : undefined;
      const customSuffix = bbPresetMeta
        ? ` (${bbPresetMeta.shortName} · ${bbPresetMeta.dimensionsMm.width}×${bbPresetMeta.dimensionsMm.height}mm)`
        : fbPresetMeta
          ? ` (${fbPresetMeta.wayCount} Vias · ${fbPresetMeta.dimensionsMm.width}×${fbPresetMeta.dimensionsMm.height}mm)`
          : encPresetMeta
            ? ` (${encPresetMeta.ways} Módulos DIN · ${encPresetMeta.dimensionsMm.width}×${encPresetMeta.dimensionsMm.height}mm)`
            : '';
      const displayTitle = `${item.label || fbPresetMeta?.name || bbPresetMeta?.name || catalogMeta.name}${customSuffix}`;
      const baseHoverMeta = alreadyHasElectricalMeta
        ? mesh.userData
        : {
            isElectrical: true,
            isElectricalRoot: true,
            electricalType: item.id,
            name: displayTitle,
            category: `${catalogMeta.icon} ${catalogMeta.category}`,
            voltage: fbPresetMeta
              ? `Até ${fbPresetMeta.maxVoltage}V DC`
              : bbPresetMeta
                ? `12–${bbPresetMeta.maxVoltage}V DC`
                : catalogMeta.voltage,
            current: fbPresetMeta
              ? fbPresetMeta.hasNegativeBus
                ? '100A Bloco · 30A por Via'
                : '30A por Via · 40A Grupo'
              : bbPresetMeta
                ? `${bbPresetMeta.maxAmps}A Contínuos`
                : encPresetMeta
                  ? `${encPresetMeta.ways} Módulos DIN (${encPresetMeta.dimensionsMm.width}×${encPresetMeta.dimensionsMm.height}×${encPresetMeta.dimensionsMm.depth}mm)`
                  : catalogMeta.current,
            power: catalogMeta.power,
            capacity: catalogMeta.capacity,
            description: `${fbPresetMeta?.description || bbPresetMeta?.description || catalogMeta.description} (Módulo: ${box.name} · Lado: ${item.mountSide === 'outer' ? 'Por fora' : 'Por dentro'})`,
            features: fbPresetMeta?.features || bbPresetMeta?.features || catalogMeta.features,
            weightKg: fbPresetMeta?.weightKg ?? bbPresetMeta?.weightKg ?? catalogMeta.weightKg,
          };

      const compConnections = getComponentConnections(item.instanceId || item.id);
      const hoverMetaWithConnections = compConnections.length > 0
        ? { ...baseHoverMeta, connections: compConnections }
        : baseHoverMeta;

      mesh.userData = {
        ...hoverMetaWithConnections,
        boxId: box.id,
        boxName: box.name,
      };
      mesh.traverse((child: any) => {
        if (child.isMesh) {
          child.userData = {
            ...hoverMetaWithConnections,
            isElectricalRoot: false,
            electricalRoot: mesh,
            boxId: box.id,
            boxName: box.name,
          };
        }
      });

      // Wrapper para controle independente de translação, rotação e parafusamento
      const compWrapper = new THREE.Group();
      compWrapper.name = `Installed_${item.id}_${box.id}`;

      // Centraliza a malha no seu próprio bounding box real (incluindo aletas/dissipador de alumínio,
      // bornes, alças e tampa) e usa as dimensões reais para que nenhuma parte atravesse as paredes.
      mesh.updateMatrixWorld(true);
      const localBounds = new THREE.Box3().setFromObject(mesh);
      let realCenterZ = 0;
      if (!localBounds.isEmpty()) {
        const realSize = new THREE.Vector3();
        const realCenter = new THREE.Vector3();
        localBounds.getSize(realSize);
        localBounds.getCenter(realCenter);
        mesh.position.sub(realCenter);
        realCenterZ = realCenter.z;
        compW = realSize.x;
        compH = realSize.y;
        compD = realSize.z;
      }

      // Grupo interno de rotação para girar o componente em torno de seu próprio centro
      const contentGroup = new THREE.Group();
      contentGroup.name = 'Content';
      contentGroup.add(mesh);
      compWrapper.add(contentGroup);

      const face = item.mountFace || 'bottom';
      const isOuter =
        item.mountSide === 'outer' &&
        face !== 'bottom' &&
        item.id !== 'battery' &&
        item.id !== 'fridge' &&
        item.id !== 'water_jug' &&
        item.id !== 'sink' &&
        item.id !== 'stove';
      const isRecessedOuter =
        isOuter &&
        (item.id === 'switch_12v' ||
          item.id === 'outlet_usb' ||
          item.id === 'outlet_12v' ||
          item.id === 'wire_exit' ||
          item.id === 'battery_switch');
      const getRecessInset = (tWall: number) =>
        item.id === 'switch_12v' && isRecessedOuter
          ? compD / 2 + (-0.002 - realCenterZ)
          : isRecessedOuter
            ? Math.min(compD * 0.65, tWall)
            : 0;
      const pos = item.position || 'center';
      const rotDeg = Number(item.rotationDeg || 0);
      const isRotated90 = (rotDeg === 90 || rotDeg === 270);
      const rotRad = (rotDeg * Math.PI) / 180;
      const hasWallUV = item.wallUMm !== undefined && item.wallVMm !== undefined;
      const uM = (item.wallUMm || 0) / 1000;
      const vM = (item.wallVMm || 0) / 1000;

      // Micro-deslocamentos customizados pelo usuário em milímetros
      const customOffX = (item.customOffsetXmm || 0) / 1000;
      const customOffY = (item.customOffsetYmm || 0) / 1000;
      const customOffZ = (item.customOffsetZmm || 0) / 1000;

      // ─────────────────────────────────────────────────────────────
      // FIXAÇÃO 1: APOIADO NA BASE / FUNDO (FACE: 'bottom')
      // ─────────────────────────────────────────────────────────────
      if (face === 'bottom') {
        const effW = isRotated90 ? compD : compW;
        const effL = isRotated90 ? compW : compD;

        // Fundo do módulo: apoiado diretamente sobre a chapa de piso ou sobre a tampa de baixo (se existir)
        const posY = (drawerSlide && drawerSlide.userData?.trayTopY !== undefined)
          ? (drawerSlide.userData.trayTopY + compH / 2 + customOffY)
          : (-h / 2 + bottomThickness + compH / 2 + customOffY);

        // Limites internos X/Z considerando espessuras reais de cada parede
        const xMin = -w / 2 + tRight + effW / 2;
        const xMax = w / 2 - tLeft - effW / 2;
        const zMin = -l / 2 + tRear + effL / 2;
        const zMax = l / 2 - tFront - effL / 2;

        let posX = (xMin + xMax) / 2;
        let posZ = (zMin + zMax) / 2;

        if (hasWallUV) {
          posX = Math.max(xMin, Math.min(xMax, (w / 2 - tLeft) - uM));
          posZ = Math.max(zMin, Math.min(zMax, (-l / 2 + tRear) + vM));
        } else {
          if (xMax >= xMin) {
            if (pos.includes('left')) posX = xMax;
            else if (pos.includes('right')) posX = xMin;
          }

          if (zMax >= zMin) {
            if (pos.includes('front')) posZ = zMax;
            else if (pos.includes('rear')) posZ = zMin;
          }
        }

        compWrapper.position.set(posX + customOffX, posY, posZ + customOffZ);
        compWrapper.rotation.set(0, 0, 0);
        contentGroup.rotation.y = rotRad;

        if (item.id === 'battery') {
          const enableWoodFrame = item.batteryWoodFrame !== false;
          const enableRatchetStrap = item.batteryRatchetStrap !== false;
          if (enableWoodFrame || enableRatchetStrap) {
            const floorY = (drawerSlide && drawerSlide.userData?.trayTopY !== undefined)
              ? drawerSlide.userData.trayTopY
              : (-h / 2 + bottomThickness);
            const woodMat = createBoxMaterial(box, isSelected);
            const woodEdgeMat = new THREE.LineBasicMaterial({ color: 0x1e293b, transparent: true, opacity: 0.35 });
            const retentionGroup = BatteryBuilder.createBatteryRetentionAssembly({
              batCenterX: compWrapper.position.x,
              batCenterZ: compWrapper.position.z,
              floorY,
              compW,
              compH,
              compD,
              rotDeg,
              innerBounds: {
                xMin: -w / 2 + tRight,
                xMax: w / 2 - tLeft,
                zMin: -l / 2 + tRear,
                zMax: l / 2 - tFront,
              },
              woodMat,
              woodEdgeMat,
              woodMaterialName: getWoodMaterialName(box.material),
              boxId: box.id,
              boxName: box.name,
              boxRoot: container,
              enableWoodFrame,
              enableRatchetStrap,
            });
            targetParent.add(retentionGroup);
          }
        }

        if (item.id !== 'battery' && item.id !== 'fridge' && item.id !== 'water_jug' && item.id !== 'sink' && item.id !== 'stove' && item.id !== 'wire_exit' && item.id !== 'fuse_box' && item.id !== 'busbar_pos' && item.id !== 'busbar_neg' && item.id !== 'usina' && item.id !== 'mppt' && item.id !== 'dcdc_converter' && item.id !== 'inverter') {
          [
            [-compW / 2 - 0.006, -compH / 2 + 0.002, -compD / 2 + 0.012],
            [compW / 2 + 0.006, -compH / 2 + 0.002, -compD / 2 + 0.012],
            [-compW / 2 - 0.006, -compH / 2 + 0.002, compD / 2 - 0.012],
            [compW / 2 + 0.006, -compH / 2 + 0.002, compD / 2 - 0.012],
          ].forEach(([sx, sy, sz]) => {
            const screw = new THREE.Mesh(screwHeadGeo, screwMat);
            screw.rotation.x = -Math.PI / 2;
            screw.userData.isScrew = true;
            screw.position.set(sx, sy, sz);
            contentGroup.add(screw);
          });
        }
      }
      // ─────────────────────────────────────────────────────────────
      // FIXAÇÃO 2: PARAFUSADO NA PAREDE TRASEIRA (FACE: 'rear_wall')
      // ─────────────────────────────────────────────────────────────
      else if (face === 'rear_wall') {
        const inset = getRecessInset(tRear);
        const posZ = isOuter
          ? -l / 2 - compD / 2 + inset + customOffZ
          : -l / 2 + tRear + compD / 2 + customOffZ;

        const effW = isRotated90 ? compH : compW;
        const effH = isRotated90 ? compW : compH;

        const xMin = -w / 2 + tRight + effW / 2;
        const xMax = w / 2 - tLeft - effW / 2;
        const yMin = (drawerSlide && drawerSlide.userData?.trayTopY !== undefined)
          ? (drawerSlide.userData.trayTopY + effH / 2)
          : (-h / 2 + bottomThickness + effH / 2);
        const yMax = h / 2 - topThickness - effH / 2;

        let posX = (xMin + xMax) / 2;
        let posY = yMin;

        if (hasWallUV) {
          posX = Math.max(xMin, Math.min(xMax, (w / 2 - tLeft) - uM));
          posY = Math.max(yMin, Math.min(yMax, (h / 2 - topThickness) - vM));
        } else {
          if (xMax >= xMin) {
            if (pos.includes('left')) posX = xMax;
            else if (pos.includes('right')) posX = xMin;
          }
          if (pos.startsWith('top')) posY = yMax;
          else if (pos.startsWith('mid')) posY = (yMin + yMax) / 2;
          else if (pos.startsWith('bottom')) posY = yMin;
        }

        compWrapper.position.set(posX + customOffX, posY + customOffY, posZ);
        compWrapper.rotation.set(0, isOuter ? Math.PI : 0, 0);
        contentGroup.rotation.z = isOuter ? rotRad : -rotRad;

        if (item.id !== 'wire_exit' && item.id !== 'fuse_box' && item.id !== 'busbar_pos' && item.id !== 'busbar_neg' && item.id !== 'usina' && item.id !== 'mppt' && item.id !== 'dcdc_converter' && item.id !== 'inverter') {
          this.addWallMountingScrews(contentGroup, compW, compH, -compD / 2, screwHeadGeo, screwMat);
        }
      }
      // ─────────────────────────────────────────────────────────────
      // FIXAÇÃO 3: PARAFUSADO NA PAREDE DIANTEIRA (FACE: 'front_wall')
      // ─────────────────────────────────────────────────────────────
      else if (face === 'front_wall') {
        const inset = getRecessInset(tFront);
        const posZ = isOuter
          ? l / 2 + compD / 2 - inset + customOffZ
          : l / 2 - tFront - compD / 2 + customOffZ;

        const effW = isRotated90 ? compH : compW;
        const effH = isRotated90 ? compW : compH;

        const xMin = -w / 2 + tRight + effW / 2;
        const xMax = w / 2 - tLeft - effW / 2;
        const yMin = (drawerSlide && drawerSlide.userData?.trayTopY !== undefined)
          ? (drawerSlide.userData.trayTopY + effH / 2)
          : (-h / 2 + bottomThickness + effH / 2);
        const yMax = h / 2 - topThickness - effH / 2;

        let posX = (xMin + xMax) / 2;
        let posY = yMin;

        if (hasWallUV) {
          posX = Math.max(xMin, Math.min(xMax, (w / 2 - tLeft) - uM));
          posY = Math.max(yMin, Math.min(yMax, (h / 2 - topThickness) - vM));
        } else {
          if (xMax >= xMin) {
            if (pos.includes('left')) posX = xMax;
            else if (pos.includes('right')) posX = xMin;
          }
          if (pos.startsWith('top')) posY = yMax;
          else if (pos.startsWith('mid')) posY = (yMin + yMax) / 2;
          else if (pos.startsWith('bottom')) posY = yMin;
        }

        compWrapper.position.set(posX + customOffX, posY + customOffY, posZ);
        compWrapper.rotation.set(0, isOuter ? 0 : Math.PI, 0);
        contentGroup.rotation.z = isOuter ? -rotRad : rotRad;

        if (item.id !== 'wire_exit' && item.id !== 'fuse_box' && item.id !== 'busbar_pos' && item.id !== 'busbar_neg' && item.id !== 'usina' && item.id !== 'mppt' && item.id !== 'dcdc_converter' && item.id !== 'inverter') {
          this.addWallMountingScrews(contentGroup, compW, compH, -compD / 2, screwHeadGeo, screwMat);
        }
      }
      // ─────────────────────────────────────────────────────────────
      // FIXAÇÃO 4: PARAFUSADO NA PAREDE LATERAL ESQUERDA (FACE: 'left_wall')
      // ─────────────────────────────────────────────────────────────
      else if (face === 'left_wall') {
        const inset = getRecessInset(tLeft);
        const posX = isOuter
          ? w / 2 + compD / 2 - inset + customOffX
          : w / 2 - tLeft - compD / 2 + customOffX;

        const effZ = isRotated90 ? compH : compW;
        const effH = isRotated90 ? compW : compH;

        const zMin = -l / 2 + tRear + effZ / 2;
        const zMax = l / 2 - tFront - effZ / 2;
        const yMin = (drawerSlide && drawerSlide.userData?.trayTopY !== undefined)
          ? (drawerSlide.userData.trayTopY + effH / 2)
          : (-h / 2 + bottomThickness + effH / 2);
        const yMax = h / 2 - topThickness - effH / 2;

        let posZ = (zMin + zMax) / 2;
        let posY = yMin;

        if (hasWallUV) {
          posZ = Math.max(zMin, Math.min(zMax, (-l / 2 + tRear) + uM));
          posY = Math.max(yMin, Math.min(yMax, (h / 2 - topThickness) - vM));
        } else {
          if (zMax >= zMin) {
            if (pos.includes('left')) posZ = zMin;
            else if (pos.includes('right')) posZ = zMax;
          }
          if (pos.startsWith('top')) posY = yMax;
          else if (pos.startsWith('mid')) posY = (yMin + yMax) / 2;
          else if (pos.startsWith('bottom')) posY = yMin;
        }

        compWrapper.position.set(posX, posY + customOffY, posZ + customOffZ);
        compWrapper.rotation.set(0, isOuter ? Math.PI / 2 : -Math.PI / 2, 0);
        contentGroup.rotation.z = isOuter ? rotRad : -rotRad;

        if (item.id !== 'wire_exit' && item.id !== 'fuse_box' && item.id !== 'busbar_pos' && item.id !== 'busbar_neg' && item.id !== 'usina' && item.id !== 'mppt' && item.id !== 'dcdc_converter' && item.id !== 'inverter') {
          this.addWallMountingScrews(contentGroup, compW, compH, -compD / 2, screwHeadGeo, screwMat);
        }
      }
      // ─────────────────────────────────────────────────────────────
      // FIXAÇÃO 5: PARAFUSADO NA PAREDE LATERAL DIREITA (FACE: 'right_wall')
      // ─────────────────────────────────────────────────────────────
      else if (face === 'right_wall') {
        const inset = getRecessInset(tRight);
        const posX = isOuter
          ? -w / 2 - compD / 2 + inset + customOffX
          : -w / 2 + tRight + compD / 2 + customOffX;

        const effZ = isRotated90 ? compH : compW;
        const effH = isRotated90 ? compW : compH;

        const zMin = -l / 2 + tRear + effZ / 2;
        const zMax = l / 2 - tFront - effZ / 2;
        const yMin = (drawerSlide && drawerSlide.userData?.trayTopY !== undefined)
          ? (drawerSlide.userData.trayTopY + effH / 2)
          : (-h / 2 + bottomThickness + effH / 2);
        const yMax = h / 2 - topThickness - effH / 2;

        let posZ = (zMin + zMax) / 2;
        let posY = yMin;

        if (hasWallUV) {
          posZ = Math.max(zMin, Math.min(zMax, (-l / 2 + tRear) + uM));
          posY = Math.max(yMin, Math.min(yMax, (h / 2 - topThickness) - vM));
        } else {
          if (zMax >= zMin) {
            if (pos.includes('left')) posZ = zMax;
            else if (pos.includes('right')) posZ = zMin;
          }
          if (pos.startsWith('top')) posY = yMax;
          else if (pos.startsWith('mid')) posY = (yMin + yMax) / 2;
          else if (pos.startsWith('bottom')) posY = yMin;
        }

        compWrapper.position.set(posX, posY + customOffY, posZ + customOffZ);
        compWrapper.rotation.set(0, isOuter ? -Math.PI / 2 : Math.PI / 2, 0);
        contentGroup.rotation.z = isOuter ? -rotRad : rotRad;

        if (item.id !== 'wire_exit' && item.id !== 'fuse_box' && item.id !== 'busbar_pos' && item.id !== 'busbar_neg' && item.id !== 'usina' && item.id !== 'mppt' && item.id !== 'dcdc_converter' && item.id !== 'inverter') {
          this.addWallMountingScrews(contentGroup, compW, compH, -compD / 2, screwHeadGeo, screwMat);
        }
      }

      const compKey = item.instanceId || item.id;
      compWrapper.userData.compKey = compKey;
      if (item.parentEnclosureKey) {
        compWrapper.userData.parentEnclosureKey = item.parentEnclosureKey;
        // Avança o disjuntor para apoiar no trilho DIN interno da Caixa de Disjuntor
        const encOffset = 0.010;
        if (face === 'rear_wall') compWrapper.position.z += isOuter ? -encOffset : encOffset;
        else if (face === 'front_wall') compWrapper.position.z += isOuter ? encOffset : -encOffset;
        else if (face === 'left_wall') compWrapper.position.x += isOuter ? encOffset : -encOffset;
        else if (face === 'right_wall') compWrapper.position.x += isOuter ? -encOffset : encOffset;
        else if (face === 'bottom') compWrapper.position.y += encOffset;
      }
      mountedCenters.set(compKey, compWrapper.position.clone());
      targetParent.add(compWrapper);
    });

    // Caso a geladeira esteja ativa via flag box.hasFridge (sem estar em box.electronics), registra sua posição para os fios 3D
    if (box.hasFridge && !mountedCenters.has('fridge')) {
      const fridgeObj = targetParent.getObjectByName(`FridgeAppliance_${box.id}`);
      if (fridgeObj) {
        mountedCenters.set('fridge', fridgeObj.position.clone());
      } else {
        mountedCenters.set('fridge', new THREE.Vector3(0, -h / 2 + bottomThickness + 0.19, 0));
      }
    }

    // ─── RENDERIZAÇÃO DE FIOS INTERNOS 3D ENTRE COMPONENTES, BARRAMENTOS E SAÍDAS ───
    if (box.wireRoutes && box.wireRoutes.length > 0) {
      const wireColors: Record<string, number> = {
        pos: 0xef4444,
        neg: 0x334155,
        signal: 0xeab308,
        ac: 0xf97316
      };

      box.wireRoutes.forEach((route) => {
        const pFrom = mountedCenters.get(route.fromKey) || (route.crossLevel && route.waypoints3d?.[0]
          ? new THREE.Vector3(route.waypoints3d[0].xMm / 1000, route.waypoints3d[0].yMm / 1000, route.waypoints3d[0].zMm / 1000)
          : undefined);
        const lastWp = route.waypoints3d?.[route.waypoints3d.length - 1];
        const pTo = mountedCenters.get(route.toKey) || (route.crossLevel && lastWp
          ? new THREE.Vector3(lastWp.xMm / 1000, lastWp.yMm / 1000, lastWp.zMm / 1000)
          : undefined);
        if (!pFrom || !pTo) return;

        const gauge = route.gaugeMm2 || 10;
        const radius = getRealWireRadiusMm(gauge) / 1000;
        let curve: THREE.Curve<THREE.Vector3>;

        if (route.waypoints3d && route.waypoints3d.length >= 2) {
          const rawPts = route.waypoints3d.map(
            (wp) => new THREE.Vector3(wp.xMm / 1000, wp.yMm / 1000, wp.zMm / 1000)
          );
          // Remove pontos duplicados e funde micro-segmentos de transição entre paredes (< 3× raio)
          // para que o raio da curva nunca fique menor que a própria bitola do cabo grosso.
          const minSegLen = Math.max(radius * 3.2, 0.024);
          const pts: THREE.Vector3[] = [];
          for (let i = 0; i < rawPts.length; i++) {
            const pt = rawPts[i];
            if (pts.length === 0) {
              pts.push(pt);
              continue;
            }
            const isLast = i === rawPts.length - 1;
            const prev = pts[pts.length - 1];
            const dist = prev.distanceTo(pt);
            if (dist < 0.001) continue;
            if (!isLast && pts.length > 1 && dist < minSegLen) {
              // Funde o micro-trecho no ponto médio para formar uma única curva ampla na quina
              prev.lerp(pt, 0.5);
              continue;
            }
            pts.push(pt);
          }

          if (pts.length < 2) {
            curve = new THREE.LineCurve3(pFrom.clone(), pTo.clone());
          } else if (route.relaxed) {
            curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.5);
          } else {
            // Suaviza todas as quinas com arcos Bézier quadráticos proporcionais à bitola do cabo
            const path = new THREE.CurvePath<THREE.Vector3>();
            const targetFillet = Math.max(radius * 3.5, 0.026);
            let cursor = pts[0].clone();

            for (let i = 1; i < pts.length - 1; i++) {
              const prev = pts[i - 1];
              const corner = pts[i];
              const next = pts[i + 1];
              const lenIn = cursor.distanceTo(corner);
              const lenOut = corner.distanceTo(next);
              const d1 = corner.clone().sub(prev).normalize();
              const d2 = next.clone().sub(corner).normalize();
              const isCollinear = d1.dot(d2) > 0.995;

              if (isCollinear || lenIn < 0.002 || lenOut < 0.002) {
                continue;
              }

              const fillet = Math.min(targetFillet, lenIn * 0.45, lenOut * 0.45);
              const entry = corner.clone().lerp(cursor, fillet / lenIn);
              const exit = corner.clone().lerp(next, fillet / lenOut);

              if (cursor.distanceTo(entry) > 0.0005) {
                path.add(new THREE.LineCurve3(cursor, entry));
              }
              path.add(new THREE.QuadraticBezierCurve3(entry, corner, exit));
              cursor = exit;
            }

            const lastPt = pts[pts.length - 1];
            if (cursor.distanceTo(lastPt) > 0.0005) {
              path.add(new THREE.LineCurve3(cursor, lastPt));
            }

            curve = path.curves.length > 0 ? path : new THREE.LineCurve3(pts[0], lastPt);
          }
        } else {
          // Fallback: ponto intermediário suavemente recuado em direção ao centro interno
          const mid = pFrom.clone().lerp(pTo, 0.5);
          mid.multiplyScalar(0.88);
          curve = new THREE.CatmullRomCurve3([pFrom.clone(), mid, pTo.clone()]);
        }

        const segs = route.waypoints3d ? Math.max(96, route.waypoints3d.length * 24) : 32;
        const tubeGeo = new THREE.TubeGeometry(curve, segs, radius, 16, false);
        const tubeMat = new THREE.MeshStandardMaterial({
          color: wireColors[route.polarity] ?? 0xef4444,
          roughness: 0.45,
          metalness: 0.1
        });
        const wireMesh = new THREE.Mesh(tubeGeo, tubeMat);
        wireMesh.castShadow = true;
        wireMesh.userData = {
          isElectrical: true,
          isElectricalRoot: true,
          isWireRoute: true,
          routeId: route.id,
          boxId: box.id,
          boxName: box.name,
          name: route.label || `Cabo ${gauge}mm² (${route.polarity === 'pos' ? '+ Positivo' : route.polarity === 'neg' ? '- Negativo' : route.polarity === 'ac' ? 'AC' : 'Sinal'})`,
          category: route.relaxed ? '🔌 Fiação Direta (Bateria/Inversor/Usina)' : '🔌 Fiação Automática na Parede',
          description: route.lengthMm
            ? `Ligação automática no módulo "${box.name}" com cabo de ${gauge} mm² (~${(route.lengthMm / 1000).toFixed(2)} m).`
            : `Ligação interna no módulo "${box.name}" com cabo de ${gauge} mm².`,
        };
        targetParent.add(wireMesh);
      });
    }
  }

  /**
   * Adiciona 4 parafusos de fixação metálicos realistas nos cantos das flanges/abas do componente
   */
  private addWallMountingScrews(
    parent: THREE.Group,
    w: number,
    h: number,
    backZ: number,
    geo: THREE.BufferGeometry,
    mat: THREE.Material
  ) {
    const xOff = w / 2 + 0.008;
    const yOff = h / 2 - 0.015;
    const zPos = backZ + 0.0015;

    [
      [-xOff, yOff],
      [xOff, yOff],
      [-xOff, -yOff],
      [xOff, -yOff]
    ].forEach(([sx, sy]) => {
      const screw = new THREE.Mesh(geo, mat);
      screw.userData.isScrew = true;
      screw.position.set(sx, sy, zPos);
      parent.add(screw);
    });
  }

  /**
   * Constrói o teto / forro do compartimento do campervan (Fiat Doblò)
   * Suporta forro Ripado em madeira nobre/pinus/compensado ou Chapa contínua (MDF ou Compensado)
   * com curvatura transversal acompanhando o arco do teto da Doblò e iluminação LED integrada.
   */
}
