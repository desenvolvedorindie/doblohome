import * as THREE from 'three';

export function getIsolatedBoxId(sceneManager: any): string | null {
  return (
    sceneManager.internalBoxesBuilder?.isolatedBoxId ||
    sceneManager.internalBoxesBuilder?.selectedBoxId ||
    null
  );
}

export function getStrictIsolatedBoxId(sceneManager: any): string | null {
  return sceneManager.internalBoxesBuilder?.strictIsolatedBoxId ?? null;
}

export function isDescendantOf(obj: THREE.Object3D, ancestor?: THREE.Object3D | null): boolean {
  if (!ancestor) return false;
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    if (cur === ancestor) return true;
    cur = cur.parent;
  }
  return false;
}

export function isCeilingObject(obj: THREE.Object3D, sceneManager: any): boolean {
  return (
    obj.name === 'CeilingAcousticBacking' ||
    isDescendantOf(obj, sceneManager.internalBoxesBuilder?.ceilingGroup)
  );
}

export function isAncestorVisible(node: THREE.Object3D): boolean {
  let cur: THREE.Object3D | null = node;
  while (cur) {
    if (!cur.visible) return false;
    cur = cur.parent;
  }
  return true;
}

export function findCoverTarget(obj: THREE.Object3D, sceneRoot?: THREE.Object3D): THREE.Object3D | null {
  if (
    obj.userData?.isCover ||
    obj.userData?.isMetalonCap ||
    obj.name === 'MetalonCapMesh' ||
    obj.name?.startsWith('MetalonCapMesh') ||
    obj.name?.startsWith('CeilingLedCap_')
  ) {
    return obj.userData?.coverRoot || obj;
  }
  let p: THREE.Object3D | null = obj.parent;
  for (let depth = 0; depth < 5 && p && p !== sceneRoot; depth++, p = p.parent) {
    if (
      p.userData?.isCover ||
      p.userData?.isMetalonCap ||
      p.name === 'MetalonCapMesh' ||
      p.name?.startsWith('MetalonCapMesh') ||
      p.name?.startsWith('CeilingLedCap_')
    ) {
      return p.userData?.coverRoot || p;
    }
  }
  return null;
}

export function findIsolatedBoxWoodHoverTarget(
  sceneManager: any,
  activeContainer: THREE.Object3D
): THREE.Object3D | null {
  const intersects = sceneManager.raycaster.intersectObjects([activeContainer], true);
  const ghostWalls = Boolean(sceneManager.internalBoxesBuilder?.ghostWalls);

  for (const hit of intersects) {
    const obj = hit.object;
    if (!isAncestorVisible(obj)) continue;
    if ((obj as any).isSprite || (obj as any).isLine || (obj as any).isLineSegments) continue;
    if (obj.userData?.isNominalUpholstery) continue;
    if (
      obj.name === '__box_hitbox' ||
      obj.name === '__hitbox' ||
      obj.userData?.isInternalBoxHitbox ||
      obj.userData?.isRoofCollider
    ) {
      continue;
    }

    let cur: THREE.Object3D | null = obj;
    while (cur && cur !== activeContainer) {
      const ud = cur.userData || {};
      if (ud.isCover || ud.isMetalonCap || cur.name === 'MetalonCapMesh' || cur.name?.startsWith('MetalonCapMesh')) {
        return ud.coverRoot || cur;
      }
      if (ud.isElectrical) {
        return ud.electricalRoot || cur;
      }
      if (ud.isAppliance) {
        return ud.applianceRoot || cur;
      }
      if (!ghostWalls && (ud.isUpholstery || ud.isHardware)) {
        if ((cur as any).isMesh) return cur;
        break;
      }
      if (!ghostWalls && ud.isWoodPart === true && (cur as any).isMesh) {
        return cur as THREE.Mesh;
      }
      cur = cur.parent;
    }
  }

  return null;
}

export function resolveSceneHoverTarget(
  sceneManager: any,
  activeBoxId: string | null
): THREE.Object3D | null {
  const activeRoots: THREE.Object3D[] = [];
  if (sceneManager.viewMode === 'bars_lineup') {
    activeRoots.push(sceneManager.barsLineupGroup);
  } else if (sceneManager.viewMode === 'internal_boxes') {
    activeRoots.push(sceneManager.internalBoxesBuilder.group);
    if (sceneManager.cabinCargoVisualizer?.group) {
      activeRoots.push(sceneManager.cabinCargoVisualizer.group);
    }
    if (sceneManager.tvMonitorSystem?.group) {
      activeRoots.push(sceneManager.tvMonitorSystem.group);
    }
    if (sceneManager.cabinFansSystem?.group) {
      activeRoots.push(sceneManager.cabinFansSystem.group);
    }
  } else {
    activeRoots.push(sceneManager.solarSystem.group, sceneManager.vehicle.group, sceneManager.internalBoxesBuilder.group);
    if (sceneManager.airConditionerSystem?.group) {
      activeRoots.push(sceneManager.airConditionerSystem.group);
    }
    if (sceneManager.underbodyWaterTankSystem?.group) {
      activeRoots.push(sceneManager.underbodyWaterTankSystem.group);
    }
    if (sceneManager.cabinCargoVisualizer?.group) {
      activeRoots.push(sceneManager.cabinCargoVisualizer.group);
    }
    if (sceneManager.tvMonitorSystem?.group) {
      activeRoots.push(sceneManager.tvMonitorSystem.group);
    }
    if (sceneManager.cabinFansSystem?.group) {
      activeRoots.push(sceneManager.cabinFansSystem.group);
    }
  }
  const intersects = activeRoots.length > 0 ? sceneManager.raycaster.intersectObjects(activeRoots, true) : [];

  let target: THREE.Object3D | null = null;

  // Prioridade 1: cursor diretamente sobre componente elétrico
  for (const hit of intersects) {
    const obj = hit.object;
    if (!isAncestorVisible(obj)) continue;
    if ((obj as any).isSprite || (obj as any).isLine || (obj as any).isLineSegments) continue;
    if (findCoverTarget(obj, sceneManager.scene)) continue;
    if (sceneManager.viewMode === 'internal_boxes' && isCeilingObject(obj, sceneManager)) continue;
    if (obj.name === '__box_hitbox' || obj.name === '__hitbox' || obj.userData?.isInternalBoxHitbox) continue;

    let electricalNode: THREE.Object3D | null = null;
    if (obj.userData && obj.userData.isElectrical) {
      electricalNode = obj;
    } else {
      let p: THREE.Object3D | null = obj.parent;
      for (let depth = 0; depth < 6 && p && p !== sceneManager.scene; depth++, p = p.parent) {
        if (p.userData && p.userData.isElectrical) {
          electricalNode = p;
          break;
        }
      }
    }

    if (electricalNode) {
      let root: THREE.Object3D = electricalNode.userData?.electricalRoot || electricalNode;
      let curr: THREE.Object3D | null = electricalNode;
      while (curr && curr !== sceneManager.scene) {
        if (curr.userData && curr.userData.isElectricalRoot) {
          root = curr;
          break;
        }
        if (curr.userData && curr.userData.isElectrical) {
          root = curr;
        }
        curr = curr.parent;
      }
      target = root;
      break;
    }
  }

  // Prioridade 1.5: cursor diretamente sobre equipamento embarcado visível (Fogareiro, Geladeira, Porta Potti)
  if (!target) {
    for (const hit of intersects) {
      const obj = hit.object;
      if (!isAncestorVisible(obj)) continue;
      if ((obj as any).isSprite || (obj as any).isLine || (obj as any).isLineSegments) continue;
      if (findCoverTarget(obj, sceneManager.scene)) continue;
      if (sceneManager.viewMode === 'internal_boxes' && isCeilingObject(obj, sceneManager)) continue;
      if (obj.name === '__box_hitbox' || obj.name === '__hitbox' || obj.userData?.isInternalBoxHitbox) continue;
      if (obj.userData?.isBar) continue;

      let applianceNode: THREE.Object3D | null = null;
      if (obj.userData && obj.userData.isAppliance) {
        applianceNode = obj;
      } else {
        let p: THREE.Object3D | null = obj.parent;
        for (let depth = 0; depth < 6 && p && p !== sceneManager.scene; depth++, p = p.parent) {
          if (p.userData && p.userData.isAppliance) {
            applianceNode = p;
            break;
          }
        }
      }

      if (applianceNode) {
        target = applianceNode.userData?.applianceRoot || applianceNode.parent || applianceNode;
        break;
      }
    }
  }

  // Se "Ocultar paredes (ver só componentes)" está ativo na tela de Módulos,
  // não faz hover em paredes, caixas externas, assoalho ou teto — apenas nos componentes!
  if (!target && sceneManager.viewMode === 'internal_boxes' && sceneManager.internalBoxesBuilder?.ghostWalls) {
    return null;
  }

  if (!target) {
    for (const hit of intersects) {
      const obj = hit.object;
      if (!isAncestorVisible(obj)) continue;

      if ((obj as any).isSprite || (obj as any).isLine || (obj as any).isLineSegments) continue;
      if (obj.userData?.isNominalUpholstery) continue;

      const coverHit = findCoverTarget(obj, sceneManager.scene);
      if (coverHit) {
        target = coverHit;
        break;
      }

      if (isCeilingObject(obj, sceneManager)) {
        // Se houver uma caixa ou equipamento interno sob o raio e a câmera estiver acima olhando para baixo, prioriza o módulo interno
        const hasBoxUnderRay = intersects.some((h) => {
          const o = h.object;
          return o.name === '__box_hitbox' || o.userData?.isInternalBoxHitbox || o.userData?.isInternalBox;
        });
        const isCameraAbove = (sceneManager.camera?.position?.y ?? 0) >= 1.70;
        if (hasBoxUnderRay && isCameraAbove) {
          continue;
        }
      }
      if (obj.name === '__roof_collider' || obj.userData?.isRoofCollider || obj.name === 'DobloRoofRail' || obj.userData?.ignoreHover || obj.userData?.isVehiclePart) continue;

      if (obj.name === '__box_hitbox' || obj.userData?.isInternalBoxHitbox) {
        if (activeBoxId) continue;
        target = obj.userData?.boxRoot || obj.parent;
        break;
      }

      if (obj.name === '__hitbox') {
        const coverInHitbox = findCoverTarget(obj, sceneManager.scene);
        if (coverInHitbox) {
          target = coverInHitbox;
          break;
        }
        if (obj.parent && obj.parent.userData && (obj.parent.userData.isBar || obj.parent.userData.isElectrical)) {
          target = obj.parent.userData.electricalRoot || obj.parent;
          break;
        }
        continue;
      }

      let electricalNode: THREE.Object3D | null = null;
      if (obj.userData && obj.userData.isElectrical) {
        electricalNode = obj;
      } else {
        let p: THREE.Object3D | null = obj.parent;
        for (let depth = 0; depth < 6 && p && p !== sceneManager.scene; depth++, p = p.parent) {
          if (p.userData && p.userData.isElectrical) {
            electricalNode = p;
            break;
          }
        }
      }

      if (electricalNode) {
        let root: THREE.Object3D = electricalNode.userData?.electricalRoot || electricalNode;
        let curr: THREE.Object3D | null = electricalNode;
        while (curr && curr !== sceneManager.scene) {
          if (curr.userData && curr.userData.isElectricalRoot) {
            root = curr;
            break;
          }
          if (curr.userData && curr.userData.isElectrical) {
            root = curr;
          }
          curr = curr.parent;
        }
        target = root;
        break;
      }

      if (obj.userData && (obj.userData.isCargoBox || obj.userData.isCargoBoxVolume)) {
        target = obj.userData?.cargoBoxRoot || obj;
        break;
      }

      if (obj.userData && obj.userData.isUnderbodyWaterTank) {
        target = obj.userData?.underbodyTankRoot || obj;
        break;
      }

      if (obj.userData && obj.userData.isCorkGasket) {
        target = obj;
        break;
      }

      if (obj.userData && (obj.userData.isWeldBead || obj.userData.isBar || obj.userData.isLineupPart)) {
        target = obj.userData?.weldRoot || obj;
        break;
      }

      if (activeBoxId) {
        if (
          obj.userData &&
          (obj.userData.isWoodPart || obj.userData.isUpholstery || obj.userData.isHardware)
        ) {
          target = obj;
          break;
        }
        let pPart: THREE.Object3D | null = obj.parent;
        for (let depth = 0; depth < 4 && pPart && pPart !== sceneManager.scene; depth++, pPart = pPart.parent) {
          if (pPart.userData?.boxRoot && pPart === pPart.userData.boxRoot) break;
          if (
            pPart.userData &&
            (pPart.userData.isWoodPart || pPart.userData.isUpholstery || pPart.userData.isHardware)
          ) {
            target = pPart;
            break;
          }
        }
        if (target) break;
      } else {
        if (obj.userData && obj.userData.isInternalBox) {
          target = obj.userData?.boxRoot || obj;
          break;
        }
        let pBox: THREE.Object3D | null = obj.parent;
        for (let depth = 0; depth < 5 && pBox && pBox !== sceneManager.scene; depth++, pBox = pBox.parent) {
          if (pBox.userData && pBox.userData.isInternalBox) {
            target = pBox.userData?.boxRoot || pBox;
            break;
          }
        }
        if (target && target.userData?.isInternalBox) break;
      }

      if (obj.userData && (obj.userData.isInternalFloorPlywood || obj.userData.isBasePlywood || obj.userData.partType === 'floor')) {
        target = obj;
        break;
      }

      if (isCeilingObject(obj, sceneManager)) {
        target = obj;
        break;
      }

      let p: THREE.Object3D | null = obj.parent;
      let found = false;
      for (let depth = 0; depth < 5 && p && p !== sceneManager.scene; depth++, p = p.parent) {
        if (p.userData && (p.userData.isCargoBox || p.userData.isCargoBoxVolume || p.name === 'MotobulBox' || p.name === 'CargoBoxSystem')) {
          target = p.userData?.cargoBoxRoot || p;
          found = true;
          break;
        }
        if (p.userData && (p.userData.isWeldBead || p.userData.isBar || p.userData.isLineupPart)) {
          target = p.userData?.weldRoot || p;
          found = true;
          break;
        }
      }
      if (found) break;

      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh && mesh.material) {
        const mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
        const matAny = mat as any;
        if (matAny.opacity === 0) continue;
        const transparent = matAny.transparent === true;
        const opacity = typeof matAny.opacity === 'number' ? matAny.opacity : 1;
        if (!transparent || opacity > 0.7) {
          break;
        }
      }
    }
  }

  return target;
}
