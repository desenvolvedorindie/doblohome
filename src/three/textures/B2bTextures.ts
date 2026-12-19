import * as THREE from 'three';

/** Texturas procedurais do carregador OLYS DC-DC B2B (30A / 60A). */
export class B2bTextures {
  private static makeCanvas(w: number, h: number): HTMLCanvasElement | null {
    if (typeof document === 'undefined') return null;
    try {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      return c;
    } catch {
      return null;
    }
  }

  private static finish(canvas: HTMLCanvasElement | null): THREE.Texture {
    if (!canvas) return new THREE.Texture();
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }

  /**
   * Faixa lisa central do topo: "OLYS" + "DC-DC BATTERY CHARGER" + "B2B: 12V-12V,xxA".
   * Textura 390 × 1940 px (≈ 39 × 194 mm). O texto corre ao longo do eixo Y (comprimento).
   */
  static createOlysB2bTopTexture(amps: 30 | 60): THREE.Texture {
    const canvas = this.makeCanvas(390, 2000);
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return this.finish(canvas);
    try {
      ctx.fillStyle = '#15171b';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#f1f5f9';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // OLYS (grande) perto da extremidade dos bornes (parte baixa da textura = -Y)
      ctx.save();
      ctx.translate(250, 1700);
      ctx.rotate(-Math.PI / 2);
      ctx.font = '900 120px Arial, sans-serif';
      ctx.fillText('OLYS', 0, 0);
      ctx.restore();

      ctx.save();
      ctx.translate(215, 800);
      ctx.rotate(-Math.PI / 2);
      ctx.font = '700 70px Arial, sans-serif';
      ctx.fillText('DC-DC BATTERY CHARGER', 0, 0);
      ctx.restore();

      ctx.save();
      ctx.translate(290, 800);
      ctx.rotate(-Math.PI / 2);
      ctx.font = '500 46px Arial, sans-serif';
      ctx.fillText(`B2B: 12V-12V,${amps}A`, 0, 0);
      ctx.restore();
    } catch { /* canvas parcial (ambiente de teste) */ }
    return this.finish(canvas);
  }

  /**
   * Serigrafia da face frontal de bornes (170 × 70 mm, 10 px/mm), fundo transparente.
   * Coordenadas: x px = (x_mm + 85) * 10 ; y px = (70 - zBack_mm) * 10.
   */
  static createOlysB2bFrontPanelTexture(): THREE.Texture {
    const canvas = this.makeCanvas(1700, 700);
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return this.finish(canvas);
    try {
      const px = (xMm: number) => (xMm + 85) * 10;
      const py = (zMm: number) => (70 - zMm) * 10;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#f1f5f9';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      ctx.font = '600 24px Arial, sans-serif';
      ctx.fillText('12V', px(-30), py(66));
      ctx.fillText('Start II', px(-30), py(62.5));
      ctx.fillText('Com.', px(-10), py(65));
      ctx.fillText('12V', px(10), py(66));
      ctx.fillText('Bord I', px(10), py(62.5));
      ctx.font = '700 34px Arial, sans-serif';
      ctx.fillText('+', px(-30), py(58));
      ctx.fillText('−', px(-10), py(58));
      ctx.fillText('+', px(10), py(58));

      ctx.font = '500 16px Arial, sans-serif';
      ['Start II', 'Charge', 'Battery full', 'Bord I'].forEach((t, i) => {
        ctx.fillText(t, px(28 + i * 8), py(49.5));
      });
      ctx.font = '600 18px Arial, sans-serif';
      ctx.fillText('Battery type', px(58), py(41));
      ctx.fillText('TR/OK', px(46), py(27.5));
      ctx.fillText('Bluetooth', px(70), py(43));
      ctx.fillText('Display', px(70), py(22));
      ctx.font = '500 15px Arial, sans-serif';
      ['T', 'T', 'Ss-', 'Ss+', 'OK/TR', 'D+'].forEach((t, i) => {
        ctx.fillText(t, px(34 + i * 4.2), py(24));
      });
    } catch { /* canvas parcial (ambiente de teste) */ }
    return this.finish(canvas);
  }
}
