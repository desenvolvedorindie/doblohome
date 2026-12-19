import * as THREE from 'three';

export interface InverterLabelSpecs {
  dcVoltage?: number;
  acVoltage?: number;
  continuousWatts?: number;
  peakWatts?: number;
}

/**
 * Texturas procedurais fiéis ao Inversor Spark Usina Connect (Onda Senoidal Pura).
 */
export class InverterTextures {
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

  private static drawRoundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ) {
    if (typeof ctx.roundRect === 'function') {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
      return;
    }
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  /**
   * Tampa superior preta fosca com a faixa central verde/amarela USINA Inverter Connect.
   * Proporção 275 (X) × 320 (Z) → canvas 1100 × 1280 px.
   * Topo da textura = face SAÍDA (-Z) · Base da textura = face ENTRADA (+Z).
   */
  static createUsinaInverterTopTexture(specs: InverterLabelSpecs = {}): THREE.Texture {
    const dcV = Math.round(specs.dcVoltage || 12);
    const acV = Math.round(specs.acVoltage || 220);
    const watts = Math.round(specs.continuousWatts || 2000);
    const peak = Math.round(specs.peakWatts || 4000);

    const canvas = this.makeCanvas(1100, 1280);
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return this.finish(canvas);

    try {
      const W = canvas.width;
      const H = canvas.height;
      const cy = H / 2;
      const bandH = 216;
      const bandTop = cy - bandH / 2;

      // 1. Fundo preto fosco microtexturizado
      ctx.fillStyle = '#181a1e';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(255,255,255,0.015)';
      for (let i = 0; i < 650; i++) {
        const rx = (i * 197) % W;
        const ry = (i * 353) % H;
        ctx.fillRect(rx, ry, 2, 2);
      }

      // 2. Faixa horizontal verde nas bordas
      ctx.fillStyle = '#16a34a';
      ctx.fillRect(0, bandTop, W, 16);
      ctx.fillRect(0, bandTop + bandH - 16, W, 16);

      // Hachuras diagonais verdes/pretas nas pontas (como na foto real)
      ctx.save();
      ctx.strokeStyle = '#14532d';
      ctx.lineWidth = 6;
      for (let x = -20; x < W + 20; x += 22) {
        if (x > 220 && x < W - 220) continue;
        ctx.beginPath();
        ctx.moveTo(x, bandTop + 16);
        ctx.lineTo(x + 12, bandTop);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x, bandTop + bandH - 16);
        ctx.lineTo(x + 12, bandTop + bandH);
        ctx.stroke();
      }
      ctx.restore();

      // Miolo escuro da faixa
      ctx.fillStyle = '#1b1d21';
      ctx.fillRect(0, bandTop + 16, W, bandH - 32);

      // 3. Bloco central verde contornando o logo USINA e o símbolo trifólio
      ctx.fillStyle = '#16a34a';
      this.drawRoundRect(ctx, W / 2 - 118, bandTop - 56, 236, 90, 14);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(W / 2, cy + 16, 126, 0, Math.PI * 2);
      ctx.fill();

      // Fundo preto interno do círculo
      ctx.fillStyle = '#181a1e';
      ctx.beginPath();
      ctx.arc(W / 2, cy + 16, 108, 0, Math.PI * 2);
      ctx.fill();

      // Pás amarelas do símbolo de radiação/energia USINA
      ctx.fillStyle = '#facc15';
      const bladeAngles = [-Math.PI / 2, Math.PI / 6, (5 * Math.PI) / 6];
      bladeAngles.forEach((ang) => {
        ctx.beginPath();
        ctx.moveTo(W / 2, cy + 16);
        ctx.arc(W / 2, cy + 16, 98, ang - 0.50, ang + 0.50);
        ctx.closePath();
        ctx.fill();
      });
      // Anel interno escuro + centro amarelo
      ctx.fillStyle = '#181a1e';
      ctx.beginPath();
      ctx.arc(W / 2, cy + 16, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(W / 2, cy + 16, 16, 0, Math.PI * 2);
      ctx.fill();

      // Texto "USINA" em amarelo com contorno escuro
      ctx.save();
      ctx.font = '900 78px Arial Black, Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 10;
      ctx.strokeStyle = '#111317';
      ctx.strokeText('USINA', W / 2, bandTop - 10);
      ctx.fillStyle = '#facc15';
      ctx.fillText('USINA', W / 2, bandTop - 10);
      ctx.restore();

      // Selo "INVERTER CONNECT"
      ctx.fillStyle = '#16a34a';
      this.drawRoundRect(ctx, W / 2 + 24, cy - 30, 128, 32, 6);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'italic 900 20px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('INVERTER', W / 2 + 88, cy - 14);
      ctx.fillStyle = '#111317';
      ctx.fillRect(W / 2 + 34, cy + 4, 108, 16);
      ctx.fillStyle = '#e5e7eb';
      ctx.font = '700 11px Arial, sans-serif';
      ctx.fillText('CONNECT', W / 2 + 88, cy + 12);

      // 4. Lado esquerdo: badge tensão, bandeira BR + Spark, anel ON/OFF e tabela STATUS
      ctx.fillStyle = '#16a34a';
      this.drawRoundRect(ctx, 26, cy - 42, 146, 40, 6);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.font = '900 26px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${dcV}V/${acV}V`, 99, cy - 22);

      // Bandeira do Brasil simplificada
      ctx.fillStyle = '#16a34a';
      ctx.fillRect(28, cy + 14, 34, 24);
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(45, cy + 16);
      ctx.lineTo(60, cy + 26);
      ctx.lineTo(45, cy + 36);
      ctx.lineTo(30, cy + 26);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#1d4ed8';
      ctx.beginPath();
      ctx.arc(45, cy + 26, 6, 0, Math.PI * 2);
      ctx.fill();

      // Marca Spark
      ctx.fillStyle = '#ec4899';
      ctx.font = 'italic 900 24px Arial, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Spark', 70, cy + 28);

      // Anel amarelo ON/OFF
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(224, cy - 6, 22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.font = '800 15px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('ON/OFF', 224, cy + 34);

      // Anel LED + quadro STATUS
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(298, cy - 6, 16, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(314, cy - 6);
      ctx.lineTo(330, cy - 6);
      ctx.stroke();

      const statusRows: Array<{ txt: string; color: string }> = [
        { txt: 'OK/LIGADO', color: '#22c55e' },
        { txt: 'TENSÃO BAIXA', color: '#f8fafc' },
        { txt: 'TENSÃO ALTA', color: '#38bdf8' },
        { txt: 'TEMP. ALTA', color: '#facc15' },
        { txt: 'SOBRECARGA', color: '#ef4444' }
      ];
      ctx.fillStyle = 'rgba(15,23,42,0.85)';
      this.drawRoundRect(ctx, 330, cy - 58, 128, 108, 6);
      ctx.fill();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.stroke();
      statusRows.forEach((row, i) => {
        const ry = cy - 44 + i * 20;
        ctx.fillStyle = row.color;
        ctx.beginPath();
        ctx.arc(342, ry, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f8fafc';
        ctx.font = '700 10.5px Arial, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(row.txt, 352, ry + 1);
      });

      // 5. Lado direito: Onda Senoidal Pura + Potência Nominal / Peak
      ctx.save();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 5;
      ctx.beginPath();
      for (let i = 0; i <= 40; i++) {
        const t = i / 40;
        const sx = 720 + t * 110;
        const sy = cy - Math.sin(t * Math.PI * 2) * 34;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.font = '800 16px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('ONDA', 775, cy - 26);
      ctx.fillText('SENOIDAL', 775, cy - 2);
      ctx.fillText('PURA', 775, cy + 20);
      ctx.restore();

      // Potência Nominal / Pico
      ctx.fillStyle = '#facc15';
      ctx.font = '900 58px Arial Black, Arial, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(`${watts}`, W - 78, cy - 12);
      ctx.fillStyle = '#22c55e';
      ctx.font = '900 42px Arial Black, Arial, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('W', W - 76, cy - 18);
      ctx.fillStyle = '#16a34a';
      ctx.fillRect(W - 108, cy + 6, 76, 16);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '800 10.5px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('NOMINAL', W - 70, cy + 14);

      ctx.fillStyle = '#f8fafc';
      ctx.font = '800 32px Arial, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(`${peak}W`, W - 112, cy + 44);
      ctx.fillStyle = '#22c55e';
      ctx.font = '800 22px Arial, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('PEAK', W - 106, cy + 44);
    } catch {
      /* canvas parcial em ambiente de teste */
    }

    return this.finish(canvas);
  }

  /** Etiqueta amarela/preta da face de ENTRADA DC (+ / ENTRADA ACIONAMENTO REMOTO / -) */
  static createEntryLabelTexture(): THREE.Texture {
    const canvas = this.makeCanvas(512, 128);
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return this.finish(canvas);
    try {
      ctx.fillStyle = '#14161a';
      ctx.fillRect(0, 0, 512, 128);
      // + vermelho em círculo amarelo
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(64, 64, 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#dc2626';
      ctx.font = '900 72px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('+', 64, 68);
      // - preto em círculo amarelo
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(448, 64, 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#111827';
      ctx.font = '900 84px Arial, sans-serif';
      ctx.fillText('−', 448, 64);
      // Texto central
      ctx.fillStyle = '#facc15';
      ctx.font = '900 44px Arial, sans-serif';
      ctx.fillText('ENTRADA', 256, 46);
      ctx.strokeStyle = '#9ca3af';
      ctx.lineWidth = 2;
      ctx.strokeRect(128, 74, 256, 36);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 19px Arial, sans-serif';
      ctx.fillText('ACIONAMENTO REMOTO', 256, 93);
    } catch { /* canvas parcial */ }
    return this.finish(canvas);
  }

  /** Etiqueta amarela/preta da face de SAÍDA AC (Terra / F / F) */
  static createExitLabelTexture(): THREE.Texture {
    const canvas = this.makeCanvas(512, 160);
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return this.finish(canvas);
    try {
      ctx.fillStyle = '#14161a';
      ctx.fillRect(0, 0, 512, 160);
      ctx.fillStyle = '#facc15';
      ctx.font = '900 50px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('SAÍDA AC', 256, 48);

      const cols = [100, 256, 412];
      cols.forEach((cx, i) => {
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(cx, 108, 24, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#f8fafc';
        if (i === 0) {
          // Símbolo de Terra
          ctx.beginPath();
          ctx.moveTo(cx, 92);
          ctx.lineTo(cx, 109);
          ctx.moveTo(cx - 13, 109);
          ctx.lineTo(cx + 13, 109);
          ctx.moveTo(cx - 9, 116);
          ctx.lineTo(cx + 9, 116);
          ctx.moveTo(cx - 5, 123);
          ctx.lineTo(cx + 5, 123);
          ctx.stroke();
        } else {
          ctx.font = '900 28px Arial, sans-serif';
          ctx.fillText('F', cx, 110);
        }
        // Seta amarela apontando para o borne
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.moveTo(cx - 10, 140);
        ctx.lineTo(cx + 10, 140);
        ctx.lineTo(cx, 155);
        ctx.closePath();
        ctx.fill();
      });
    } catch { /* canvas parcial */ }
    return this.finish(canvas);
  }
}
