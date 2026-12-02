import * as THREE from 'three';
import {
  getIsolatedBoxId,
  getStrictIsolatedBoxId,
  isAncestorVisible,
  isCeilingObject
} from './RaycasterTargetResolver';

export function handleRaycasterCanvasClick(sceneManager: any, screenX: number, screenY: number) {
  const activeBoxId = getIsolatedBoxId(sceneManager);
  const strictIsolatedBoxId = getStrictIsolatedBoxId(sceneManager);
  
  let targetCam = sceneManager.camera;
  let clickMouse: THREE.Vector2;
  if (sceneManager.getPointerCameraAndNdc) {
    const res = sceneManager.getPointerCameraAndNdc(screenX, screenY);
    targetCam = res.camera;
    clickMouse = res.ndc;
  } else {
    const rect = sceneManager.renderer.domElement.getBoundingClientRect();
    clickMouse = new THREE.Vector2(
      ((screenX - rect.left) / rect.width) * 2 - 1,
      -((screenY - rect.top) / rect.height) * 2 + 1
    );
  }

  const clickRaycaster = new THREE.Raycaster();
  clickRaycaster.setFromCamera(clickMouse, targetCam);

  // Caso 1: Modo de Módulos Internos (marcenaria)
  if (sceneManager.viewMode === 'internal_boxes' && sceneManager.internalBoxesBuilder?.group) {
    const intersects = clickRaycaster.intersectObjects([sceneManager.internalBoxesBuilder.group], true);
    for (const hit of intersects) {
      const obj = hit.object;

      if (!isAncestorVisible(obj)) continue;
      if ((obj as any).isLine || (obj as any).isLineSegments || (obj as any).isSprite) continue;
      if (obj.userData?.isNominalUpholstery) continue;
      if (isCeilingObject(obj, sceneManager)) continue;

      if (obj.name === '__box_hitbox' || obj.userData?.isInternalBoxHitbox) {
        const boxId = obj.userData?.boxId || obj.parent?.userData?.boxId;
        if (boxId) {
          if (strictIsolatedBoxId && boxId !== strictIsolatedBoxId) continue;
          if (activeBoxId && boxId === activeBoxId) {
            return;
          }
          if (sceneManager.onBoxSelect) {
            sceneManager.onBoxSelect(boxId);
            sceneManager.audio?.playLockClick();
          }
          return;
        }
      }

      let cur: THREE.Object3D | null = obj;
      let foundBoxId: string | null = null;
      while (cur && cur !== sceneManager.internalBoxesBuilder.group) {
        if (cur.userData && cur.userData.boxId) {
          foundBoxId = cur.userData.boxId;
          break;
        }
        cur = cur.parent;
      }

      if (foundBoxId) {
        if (strictIsolatedBoxId && foundBoxId !== strictIsolatedBoxId) continue;
        if (activeBoxId && foundBoxId === activeBoxId) {
          return;
        }
        if (sceneManager.onBoxSelect) {
          sceneManager.onBoxSelect(foundBoxId);
          sceneManager.audio?.playLockClick();
        }
        return;
      }

      if (
        obj.userData?.isInternalFloorPlywood ||
        obj.userData?.isBasePlywood ||
        obj.name === 'BaseNavalPlywoodFloor' ||
        obj.parent === sceneManager.internalBoxesBuilder.floorGroup
      ) {
        if (strictIsolatedBoxId) return;
        if (sceneManager.onBoxSelect) {
          sceneManager.onBoxSelect(null);
        }
        return;
      }
    }

    if (strictIsolatedBoxId) return;
    if (sceneManager.onBoxSelect) {
      sceneManager.onBoxSelect(null);
    }
    return;
  }

  // Caso 2: Visualização do Rack / Solar ou Peças de Corte
  // Clique em cada barra do rack sola o objeto e deixa os outros meio transparentes
  const clickRoots: THREE.Object3D[] = [];
  if (sceneManager.viewMode === 'bars_lineup') {
    if (sceneManager.barsLineupGroup) clickRoots.push(sceneManager.barsLineupGroup);
  } else {
    if (sceneManager.solarSystem?.group) clickRoots.push(sceneManager.solarSystem.group);
  }

  if (clickRoots.length > 0) {
    const intersects = clickRaycaster.intersectObjects(clickRoots, true);
    for (const hit of intersects) {
      const obj = hit.object;
      if (!isAncestorVisible(obj)) continue;
      if ((obj as any).isSprite || (obj as any).isLine || (obj as any).isLineSegments) continue;
      if (obj.name === '__box_hitbox' || obj.name === '__roof_collider' || obj.name === '__pvc_hitbox' || obj.name === 'DobloRoofRail' || obj.userData?.ignoreHover || obj.userData?.isVehiclePart) continue;

      let targetBar: THREE.Object3D | null = null;
      if (obj.userData && (obj.userData.isBar || obj.userData.isFrame || obj.userData.isLineupPart)) {
        targetBar = obj;
      } else if (obj.name === '__hitbox') {
        if (obj.parent && (obj.parent.userData?.isBar || obj.parent.userData?.isFrame || obj.parent.userData?.isLineupPart)) {
          targetBar = obj.parent;
        }
      } else {
        let cur: THREE.Object3D | null = obj.parent;
        for (
          let depth = 0;
          depth < 5 && cur && cur !== sceneManager.solarSystem?.group && cur !== sceneManager.barsLineupGroup;
          depth++, cur = cur.parent
        ) {
          if (cur.userData && (cur.userData.isBar || cur.userData.isFrame || cur.userData.isLineupPart)) {
            targetBar = cur;
            break;
          }
        }
      }

      if (targetBar && sceneManager.toggleSoloBar) {
        sceneManager.toggleSoloBar(targetBar);
        sceneManager.audio?.playLockClick();
        return;
      }
    }

    // Se clicou no fundo / espaço vazio sem atingir barra e havia uma barra solada, restaura a visualização
    if (sceneManager.soloedBar && sceneManager.clearSoloBar) {
      sceneManager.clearSoloBar();
      sceneManager.audio?.playLockClick();
      return;
    }
  }
}

export function handleRaycasterCanvasDoubleClick(sceneManager: any, screenX: number, screenY: number) {
  const activeBoxId = getIsolatedBoxId(sceneManager);
  
  let targetCam = sceneManager.camera;
  let clickMouse: THREE.Vector2;
  if (sceneManager.getPointerCameraAndNdc) {
    const res = sceneManager.getPointerCameraAndNdc(screenX, screenY);
    targetCam = res.camera;
    clickMouse = res.ndc;
  } else {
    const rect = sceneManager.renderer.domElement.getBoundingClientRect();
    clickMouse = new THREE.Vector2(
      ((screenX - rect.left) / rect.width) * 2 - 1,
      -((screenY - rect.top) / rect.height) * 2 + 1
    );
  }

  const clickRaycaster = new THREE.Raycaster();
  clickRaycaster.setFromCamera(clickMouse, targetCam);

  const intersects = clickRaycaster.intersectObjects([sceneManager.internalBoxesBuilder.group], true);
  for (const hit of intersects) {
    const obj = hit.object;

    if (!isAncestorVisible(obj)) continue;
    if ((obj as any).isLine || (obj as any).isLineSegments || (obj as any).isSprite) continue;
    if (obj.userData?.isNominalUpholstery) continue;
    if (isCeilingObject(obj, sceneManager)) continue;

    if (obj.name === '__box_hitbox' || obj.userData?.isInternalBoxHitbox) {
      const boxId = obj.userData?.boxId || obj.parent?.userData?.boxId;
      if (boxId) {
        if (activeBoxId && boxId !== activeBoxId) continue;
        if (sceneManager.onBoxDoubleClick) {
          sceneManager.onBoxDoubleClick(boxId);
        }
        sceneManager.audio?.playLockClick();
        return;
      }
    }

    let cur: THREE.Object3D | null = obj;
    let foundBoxId: string | null = null;
    while (cur && cur !== sceneManager.internalBoxesBuilder.group) {
      if (cur.userData && cur.userData.boxId) {
        foundBoxId = cur.userData.boxId;
        break;
      }
      cur = cur.parent;
    }

    if (foundBoxId) {
      if (activeBoxId && foundBoxId !== activeBoxId) continue;
      if (sceneManager.onBoxDoubleClick) {
        sceneManager.onBoxDoubleClick(foundBoxId);
      }
      sceneManager.audio?.playLockClick();
      return;
    }

    if (
      obj.userData?.isInternalFloorPlywood ||
      obj.userData?.isBasePlywood ||
      obj.name === 'BaseNavalPlywoodFloor' ||
      obj.parent === sceneManager.internalBoxesBuilder.floorGroup
    ) {
      if (sceneManager.onBoxDoubleClick) {
        sceneManager.onBoxDoubleClick(null);
      }
      return;
    }
  }

  if (sceneManager.onBoxDoubleClick) {
    sceneManager.onBoxDoubleClick(null);
  }
}
