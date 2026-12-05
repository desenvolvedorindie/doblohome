import * as THREE from 'three';

/**
 * Películas de vidro (insulfilm) por transmissão de luz visível (VLT %).
 * 100 = sem película.
 */
export const WINDOW_TINT_PRESETS: { vlt: number; label: string; hint: string }[] = [
  { vlt: 100, label: 'Sem', hint: 'Vidro original (100% de luz)' },
  { vlt: 70, label: '70%', hint: 'Película leve (70% de luz passa)' },
  { vlt: 50, label: '50%', hint: 'Película média (50% de luz passa)' },
  { vlt: 35, label: '35%', hint: 'Película escura (35% de luz passa)' },
  { vlt: 20, label: '20%', hint: 'Película bem escura (20% de luz passa)' },
  { vlt: 5, label: '5%', hint: 'Película limousine (5% de luz passa)' },
];

export const DEFAULT_WINDOW_TINT_VLT = 100;

const CLEAR_COLOR = new THREE.Color(0x9cc3d9);
const FILM_COLOR = new THREE.Color(0x05090d);
const CLEAR_OPACITY = 0.25;
const FILM_MAX_OPACITY = 0.96;

/**
 * Aplica a película em um material de vidro (cor + opacidade).
 * Também atualiza `userData.origOpacity` para que o controle de opacidade do veículo respeite a película.
 */
export function applyWindowTintToMaterial(mat: THREE.Material & { color?: THREE.Color }, vltPercent: number) {
  const vlt = Math.max(0, Math.min(100, vltPercent));
  const darkness = 1 - vlt / 100; // 0 = sem película, 1 = bloqueio total
  const opacity = CLEAR_OPACITY + (FILM_MAX_OPACITY - CLEAR_OPACITY) * darkness;

  if (mat.color) {
    mat.color.copy(CLEAR_COLOR).lerp(FILM_COLOR, Math.min(1, darkness * 1.15));
  }
  mat.transparent = true;
  mat.opacity = opacity;
  mat.userData = { ...mat.userData, origOpacity: opacity };
  mat.needsUpdate = true;
}
