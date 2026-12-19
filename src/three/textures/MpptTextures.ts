import * as THREE from 'three';

function roundRectSafe(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, r);
  } else {
    ctx.rect(x, y, w, h);
  }
}

export class MpptTextures {
  /**
   * 1. Kingbo MPK8-6048 (60A · 250Vdc) — Foto 4
   * Corpo prata claro escovado, faixa inferior preta, grande painel frontal preto brilhante
   * com borda branca, display colorido LCD, 3 botões (<, M, >), logo KINGBO e /// SOLAR CHARGE CONTROLLER.
   */
  static createKingboMpk8FrontTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 544;
    const ctx = canvas.getContext('2d');
    if (!ctx) return new THREE.CanvasTexture(canvas);

    // Fundo prata escovado
    const bgGrad = ctx.createLinearGradient(0, 0, 512, 0);
    bgGrad.addColorStop(0, '#c8cdd4');
    bgGrad.addColorStop(0.5, '#e5e7eb');
    bgGrad.addColorStop(1, '#c4c9d0');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 512, 544);

    // Faixa preta inferior (saia)
    ctx.fillStyle = '#111317';
    ctx.fillRect(0, 462, 512, 82);

    // Painel frontal preto brilhante arredondado com moldura branca
    ctx.fillStyle = '#0c0f14';
    ctx.strokeStyle = '#f1f5f9';
    ctx.lineWidth = 4;
    roundRectSafe(ctx, 76, 46, 360, 298, 22);
    ctx.fill();
    ctx.stroke();

    // Título MPPT no topo do painel preto
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'italic 900 28px "Arial Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('MPPT', 256, 78);

    // Display LCD colorido central
    ctx.fillStyle = '#040914';
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2;
    roundRectSafe(ctx, 114, 102, 284, 106, 6);
    ctx.fill();
    ctx.stroke();

    // Ícones coloridos superiores no LCD (Painel / Bateria / Carga)
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(130, 114, 34, 24);
    ctx.strokeStyle = '#93c5fd';
    ctx.lineWidth = 1;
    ctx.strokeRect(130, 114, 34, 24);

    ctx.fillStyle = '#22c55e';
    ctx.fillRect(228, 116, 56, 22);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(284, 122, 5, 10);

    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(360, 126, 11, 0, Math.PI * 2);
    ctx.fill();

    // Leituras digitais em 3 colunas (88.8 | 8888 | 88.8)
    ctx.font = '900 28px "Courier New", monospace';
    ctx.fillStyle = '#22d3ee';
    ctx.fillText('42.6', 158, 174);
    ctx.fillStyle = '#fb923c';
    ctx.fillText('13.8V', 256, 174);
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('38.2', 352, 174);

    ctx.font = '700 10px "Arial", sans-serif';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('PV VOLT', 158, 196);
    ctx.fillText('BATT 85%', 256, 196);
    ctx.fillText('OUTPUT A', 352, 196);

    // 3 botões brancos redondos (<, M, >)
    ['<', 'M', '>'].forEach((lbl, idx) => {
      const bx = 152 + idx * 104;
      const by = 262;
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(bx, by, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#111827';
      ctx.font = '900 18px "Arial", sans-serif';
      ctx.fillText(lbl, bx, by + 1);
    });

    // Pequenos pontos indicadores acima dos botões
    [152, 256, 360].forEach((bx) => {
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.arc(bx, 232, 3.5, 0, Math.PI * 2);
      ctx.fill();
    });

    // Logo KINGBO dentro da parte inferior do painel preto
    ctx.fillStyle = '#f8fafc';
    ctx.font = '900 28px "Arial Black", sans-serif';
    ctx.fillText('KINGB', 240, 308);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(308, 306, 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 11px "Arial", sans-serif';
    ctx.fillText('Power Technology', 256, 329);

    // Texto inferior "// SOLAR CHARGE CONTROLLER"
    ctx.fillStyle = '#111827';
    ctx.textAlign = 'left';
    ctx.font = 'italic 900 34px "Arial Black", sans-serif';
    ctx.fillText('/// SOLAR', 96, 396);
    ctx.font = '800 24px "Arial", sans-serif';
    ctx.fillText('CHARGE CONTROLLER', 96, 430);

    const texture = new THREE.CanvasTexture(canvas);
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    return texture;
  }

  /**
   * 2. MPPT-60A 150V Compacto Branco — Fotos 1 e 2
   * Corpo branco fosco, saia inferior preta, visor preto horizontal com botão azul "Set",
   * badge azul vertical 12V/24V/48V, e texto "MPPT / SOLAR CONTROLLER / MAX PV VOLTAGE: 150VDC".
   */
  static createCompactWhite150VFrontTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 544;
    const ctx = canvas.getContext('2d');
    if (!ctx) return new THREE.CanvasTexture(canvas);

    // Corpo branco fosco com leve sombreado lateral
    const bgGrad = ctx.createLinearGradient(0, 0, 512, 0);
    bgGrad.addColorStop(0, '#dfe3e8');
    bgGrad.addColorStop(0.5, '#f8fafc');
    bgGrad.addColorStop(1, '#dce0e6');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 512, 544);

    // Faixa preta inferior
    ctx.fillStyle = '#111317';
    ctx.fillRect(0, 456, 512, 88);

    // Visor preto horizontal arredondado
    ctx.fillStyle = '#090c10';
    roundRectSafe(ctx, 84, 72, 344, 152, 16);
    ctx.fill();

    // Título MPPT no canto superior esquerdo do visor
    ctx.fillStyle = '#475569';
    ctx.font = 'italic 900 18px "Arial Black", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('MPPT', 102, 92);

    // Valores digitais LCD coloridos
    ctx.font = '800 24px "Courier New", monospace';
    ctx.fillStyle = '#e0f2fe';
    ctx.fillText('20.7V', 104, 126);
    ctx.fillText('09.3A', 188, 126);
    ctx.fillText('14.5V', 274, 126);

    ctx.fillStyle = '#38bdf8';
    ctx.font = '800 26px "Courier New", monospace';
    ctx.fillText('002.0', 166, 162);

    ctx.fillStyle = '#facc15';
    ctx.font = '800 20px "Courier New", monospace';
    ctx.fillText('33°C', 106, 194);

    // Mini ícone de bateria verde/amarelo/vermelho no LCD
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.strokeRect(272, 146, 36, 46);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(276, 152, 28, 11);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(276, 166, 28, 10);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(276, 179, 28, 9);

    // Badge azul vertical 12V / 24V / 48V
    ctx.fillStyle = '#0284c7';
    roundRectSafe(ctx, 356, 98, 22, 46, 4);
    ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 10px "Arial", sans-serif';
    ctx.fillText('12V', 384, 108);
    ctx.fillText('24V', 384, 121);
    ctx.fillText('48V', 384, 134);

    // Botão redondo azul "Set"
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(386, 190, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 13px "Arial", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Set', 386, 191);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'italic 600 12px "Arial", sans-serif';
    ctx.fillText('solar charge controller', 220, 212);

    // Texto principal grande escuro
    ctx.fillStyle = '#111827';
    ctx.font = '800 84px "Arial", sans-serif';
    ctx.fillText('MPPT', 256, 326);

    ctx.font = '700 28px "Arial", sans-serif';
    ctx.fillText('SOLAR CONTROLLER', 256, 384);

    ctx.fillStyle = '#1f2937';
    ctx.font = '600 21px "Arial", sans-serif';
    ctx.fillText('MAX PV VOLTAGE:150VDC', 256, 418);

    const texture = new THREE.CanvasTexture(canvas);
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    return texture;
  }

  /**
   * 3. FGLMVZ MPPT 60A 180V (Prata Escovada) — Foto 3
   * Carcaça prata metálica com moldura preta em formato de escudo, tela LCD "MPPT-PV",
   * faixa "12V 24V 48V", texto "MPPT SOLAR / CHARGE CONTROLLER" e tarja inferior "FGLMVZ".
   */
  static createFglmvz180VFrontTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 544;
    const ctx = canvas.getContext('2d');
    if (!ctx) return new THREE.CanvasTexture(canvas);

    // Fundo prata escovado suave
    const bgGrad = ctx.createLinearGradient(0, 0, 512, 0);
    bgGrad.addColorStop(0, '#b9c0c8');
    bgGrad.addColorStop(0.5, '#d5dbe2');
    bgGrad.addColorStop(1, '#b6bec6');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 512, 544);

    // Moldura preta em formato de escudo
    ctx.fillStyle = '#0c0f14';
    ctx.beginPath();
    ctx.moveTo(106, 78);
    ctx.quadraticCurveTo(256, 34, 406, 78);
    ctx.lineTo(392, 232);
    ctx.quadraticCurveTo(380, 294, 256, 336);
    ctx.quadraticCurveTo(132, 294, 120, 232);
    ctx.closePath();
    ctx.fill();

    // Título MPPT acima do LCD
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '800 26px "Arial Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('MPPT', 256, 92);

    // Tela LCD azulada central ("MPPT-PV")
    ctx.fillStyle = '#0a1428';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 3;
    ctx.fillRect(156, 118, 200, 126);
    ctx.strokeRect(156, 118, 200, 126);

    ctx.fillStyle = '#93c5fd';
    ctx.font = '700 13px "Arial", sans-serif';
    ctx.fillText('MPPT-PV', 256, 134);

    // Fluxo solar -> MPPT -> bateria
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(172, 152, 34, 26);
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(236, 156, 40, 20);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(306, 154, 34, 24);

    ctx.fillStyle = '#e0f2fe';
    ctx.font = '700 14px "Courier New", monospace';
    ctx.fillText('028.4V  STBY  00.0V', 256, 198);
    ctx.fillText('0000 W        000.0A', 256, 218);

    // Botões inferiores State / PgDn
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(166, 226, 62, 14);
    ctx.fillRect(284, 226, 62, 14);
    ctx.fillStyle = '#082f49';
    ctx.font = '800 10px "Arial", sans-serif';
    ctx.fillText('State', 197, 233);
    ctx.fillText('PgDn', 315, 233);

    // Badge "12V 24V 48V"
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    roundRectSafe(ctx, 184, 260, 144, 32, 6);
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 18px "Arial", sans-serif';
    ctx.fillText('12V 24V 48V', 256, 276);

    // Texto principal abaixo do escudo
    ctx.fillStyle = '#111827';
    ctx.font = '900 44px "Arial Black", sans-serif';
    ctx.fillText('MPPT SOLAR', 256, 396);
    ctx.font = '800 24px "Arial", sans-serif';
    ctx.fillText('CHARGE CONTROLLER', 256, 434);

    // Faixa preta inferior trapezoidal com "FGLMVZ"
    ctx.fillStyle = '#111317';
    ctx.beginPath();
    ctx.moveTo(46, 544);
    ctx.lineTo(96, 474);
    ctx.lineTo(416, 474);
    ctx.lineTo(466, 544);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.font = '900 38px "Arial Black", sans-serif';
    ctx.fillText('FGLMVZ', 256, 514);

    const texture = new THREE.CanvasTexture(canvas);
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    return texture;
  }
}
