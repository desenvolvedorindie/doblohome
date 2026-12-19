import * as THREE from 'three';
import { InternalBoxItem } from '../../types';
import { FLOOR_Y, PLYWOOD_THICKNESS, getBoxThickness } from './BoxGeometryHelpers';
import { ELECTRONIC_COMPONENTS_CATALOG } from '../../types/electronics';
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

export class BoxElectronicsBuilder {
  private createBreakerMesh(): THREE.Group {
    const g = new THREE.Group();
    const housingMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45, metalness: 0.1 });
    const toggleMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.35, metalness: 0.15 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.85, roughness: 0.3 });

    const dinRail = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.035, 0.007), railMat);
    dinRail.position.z = -0.030;
    g.add(dinRail);

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.082, 0.056), housingMat);
    body.castShadow = true;
    g.add(body);

    const toggle = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.014, 0.016), toggleMat);
    toggle.position.set(0, 0.004, 0.032);
    g.add(toggle);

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
    const bezelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 });
    const rockerMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 });
    const ledMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

    const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.048, 0.012), bezelMat);
    bezel.castShadow = true;
    g.add(bezel);

    const rocker = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.036, 0.010), rockerMat);
    rocker.rotation.x = 0.14;
    rocker.position.z = 0.008;
    g.add(rocker);

    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.004, 0.003), ledMat);
    strip.position.set(0, 0.011, 0.014);
    g.add(strip);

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
    isSelected: boolean
  ) {
    if ((!box.electronics || box.electronics.length === 0) && (!box.wireRoutes || box.wireRoutes.length === 0)) return;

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
        mesh = this.createBreakerMesh();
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
      } else {
        return;
      }

      const isFloorNative =
        item.id === 'battery' ||
        item.id === 'fridge' ||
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
      const customSuffix = bbPresetMeta
        ? ` (${bbPresetMeta.shortName} · ${bbPresetMeta.dimensionsMm.width}×${bbPresetMeta.dimensionsMm.height}mm)`
        : fbPresetMeta
          ? ` (${fbPresetMeta.wayCount} Vias · ${fbPresetMeta.dimensionsMm.width}×${fbPresetMeta.dimensionsMm.height}mm)`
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
                : catalogMeta.current,
            power: catalogMeta.power,
            capacity: catalogMeta.capacity,
            description: `${fbPresetMeta?.description || bbPresetMeta?.description || catalogMeta.description} (Módulo: ${box.name} · Lado: ${item.mountSide === 'outer' ? 'Por fora' : 'Por dentro'})`,
            features: fbPresetMeta?.features || bbPresetMeta?.features || catalogMeta.features,
            weightKg: fbPresetMeta?.weightKg ?? bbPresetMeta?.weightKg ?? catalogMeta.weightKg,
          };

      mesh.userData = {
        ...baseHoverMeta,
        boxId: box.id,
        boxName: box.name,
      };
      mesh.traverse((child: any) => {
        if (child.isMesh) {
          child.userData = {
            ...baseHoverMeta,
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
      if (!localBounds.isEmpty()) {
        const realSize = new THREE.Vector3();
        const realCenter = new THREE.Vector3();
        localBounds.getSize(realSize);
        localBounds.getCenter(realCenter);
        mesh.position.sub(realCenter);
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
        item.id !== 'fridge';
      const isRecessedOuter =
        isOuter &&
        (item.id === 'switch_12v' ||
          item.id === 'outlet_usb' ||
          item.id === 'outlet_12v' ||
          item.id === 'wire_exit' ||
          item.id === 'battery_switch');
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

        if (item.id !== 'battery' && item.id !== 'fridge' && item.id !== 'wire_exit' && item.id !== 'fuse_box' && item.id !== 'busbar_pos' && item.id !== 'busbar_neg' && item.id !== 'usina' && item.id !== 'mppt' && item.id !== 'dcdc_converter' && item.id !== 'inverter') {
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
        const inset = isRecessedOuter ? Math.min(compD * 0.65, tRear) : 0;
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
        const inset = isRecessedOuter ? Math.min(compD * 0.65, tFront) : 0;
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
        const inset = isRecessedOuter ? Math.min(compD * 0.65, tLeft) : 0;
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
        const inset = isRecessedOuter ? Math.min(compD * 0.65, tRight) : 0;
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
        const pFrom = mountedCenters.get(route.fromKey);
        const pTo = mountedCenters.get(route.toKey);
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
