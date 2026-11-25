import * as THREE from 'three';
import {
  buildTargetHoverPayload,
  buildWoodHoverPayload
} from './raycaster/RaycasterHoverPayloads';
import {
  clearRaycasterHover,
  highlightRaycasterObject
} from './raycaster/RaycasterVisualHighlight';
import {
  findIsolatedBoxWoodHoverTarget,
  getIsolatedBoxId,
  isAncestorVisible,
  resolveSceneHoverTarget
} from './raycaster/RaycasterTargetResolver';
import {
  handleRaycasterCanvasClick,
  handleRaycasterCanvasDoubleClick
} from './raycaster/RaycasterClickHandlers';

export class SceneRaycaster {
  static handleCanvasClick(sceneManager: any, screenX: number, screenY: number) {
    handleRaycasterCanvasClick(sceneManager, screenX, screenY);
  }

  static handleCanvasDoubleClick(sceneManager: any, screenX: number, screenY: number) {
    handleRaycasterCanvasDoubleClick(sceneManager, screenX, screenY);
  }

  static updateBarHover(sceneManager: any, screenX: number, screenY: number) {
    if (sceneManager.getPointerCameraAndNdc) {
      const { camera, ndc } = sceneManager.getPointerCameraAndNdc(screenX, screenY);
      sceneManager.mouse.copy(ndc);
      sceneManager.raycaster.setFromCamera(ndc, camera);
    } else {
      const rect = sceneManager.renderer.domElement.getBoundingClientRect();
      sceneManager.mouse.x = ((screenX - rect.left) / rect.width) * 2 - 1;
      sceneManager.mouse.y = -((screenY - rect.top) / rect.height) * 2 + 1;
      sceneManager.raycaster.setFromCamera(sceneManager.mouse, sceneManager.camera);
    }

    const activeBoxId = sceneManager.viewMode !== 'bars_lineup' ? getIsolatedBoxId(sceneManager) : null;

    // Caso 0: Quando há uma barra solada, preserva o solo e a transparência dos outros objetos
    if (sceneManager.soloedBar) {
      const activeRoots: THREE.Object3D[] = [];
      if (sceneManager.viewMode === 'bars_lineup') {
        if (sceneManager.barsLineupGroup) activeRoots.push(sceneManager.barsLineupGroup);
      } else {
        if (sceneManager.solarSystem?.group) activeRoots.push(sceneManager.solarSystem.group);
      }
      const intersects = activeRoots.length > 0 ? sceneManager.raycaster.intersectObjects(activeRoots, true) : [];
      const hasBar = intersects.some((h: any) => h.object.userData?.isBar || h.object.parent?.userData?.isBar);
      if (sceneManager.renderer?.domElement && !sceneManager.internalBoxesRuler?.isActive) {
        sceneManager.renderer.domElement.style.cursor = hasBar ? 'pointer' : 'grab';
      }
      return;
    }

    // Caso 1: Quando estamos dentro de um módulo, nenhum outro elemento pode sofrer hover;
    // apenas as peças individuais de madeira (`isWoodPart`) pertencentes ao módulo ativo recebem hover.
    if (activeBoxId) {
      const activeContainer = sceneManager.internalBoxesBuilder?.boxesGroup?.children?.find(
        (c: THREE.Object3D) => c.userData?.boxId === activeBoxId
      );

      if (
        !activeContainer ||
        !sceneManager.internalBoxesBuilder?.group?.visible ||
        !isAncestorVisible(activeContainer)
      ) {
        SceneRaycaster.clearBarHover(sceneManager);
        if (sceneManager.renderer?.domElement && !sceneManager.internalBoxesRuler?.isActive) {
          sceneManager.renderer.domElement.style.cursor = 'grab';
        }
        return;
      }

      const foundTarget = findIsolatedBoxWoodHoverTarget(sceneManager, activeContainer);

      if (foundTarget) {
        if (sceneManager.hoveredObject !== foundTarget) {
          SceneRaycaster.clearBarHover(sceneManager);
          SceneRaycaster.highlightObject(sceneManager, foundTarget);
        }
        if (sceneManager.onBarHoverChange) {
          const ud = foundTarget.userData || {};
          const payload = ud.isWoodPart
            ? buildWoodHoverPayload(ud, activeContainer.userData?.boxName)
            : buildTargetHoverPayload(foundTarget);
          sceneManager.onBarHoverChange(payload, screenX, screenY);
        }
        if (sceneManager.renderer?.domElement && !sceneManager.internalBoxesRuler?.isActive) {
          sceneManager.renderer.domElement.style.cursor = 'pointer';
        }
      } else {
        SceneRaycaster.clearBarHover(sceneManager);
        if (sceneManager.renderer?.domElement && !sceneManager.internalBoxesRuler?.isActive) {
          sceneManager.renderer.domElement.style.cursor = 'grab';
        }
      }
      return;
    }

    const target = resolveSceneHoverTarget(sceneManager, activeBoxId);

    if (target) {
      if (sceneManager.hoveredObject !== target) {
        SceneRaycaster.clearBarHover(sceneManager);
        SceneRaycaster.highlightObject(sceneManager, target);
      }
      if (sceneManager.onBarHoverChange) {
        sceneManager.onBarHoverChange(buildTargetHoverPayload(target), screenX, screenY);
      }
    } else {
      SceneRaycaster.clearBarHover(sceneManager);
    }
  }

  static highlightObject(sceneManager: any, target: THREE.Object3D) {
    highlightRaycasterObject(sceneManager, target);
  }

  static clearBarHover(sceneManager: any) {
    clearRaycasterHover(sceneManager);
  }
}
