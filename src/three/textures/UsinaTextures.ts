import * as THREE from 'three';

export class UsinaTextures {
  /**
   * Gera textura fiel do painel superior da Fonte Spark Usina Smart Connect 150A - 12V
   * Fiel às fotos de referência: fundo preto fosco com raios elétricos prateados,
   * emblema central amarelo "USINA" + círculo estilo radiação + "SMART CONNECT",
   * display digital 7 segmentos "14.4", LEDs de status, logo vermelho "(S) Spark"
   * no canto inferior esquerdo e selo "150A / 12 VOLTS" no canto inferior direito.
   */
  static createUsina150ATopTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 568;
    const ctx = canvas.getContext('2d');
    if (!ctx) return new THREE.CanvasTexture(canvas);

    // 1. Fundo preto fosco com leve efeito escovado horizontal
    const bgGrad = ctx.createLinearGradient(0, 0, 1024, 568);
    bgGrad.addColorStop(0, '#0f1115');
    bgGrad.addColorStop(0.5, '#181b20');
    bgGrad.addColorStop(1, '#0e1014');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 1024, 568);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.022)';
    ctx.lineWidth = 1;
    for (let y = 0; y < 568; y += 3) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(1024, y);
      ctx.stroke();
    }

    // 2. Raios elétricos brancos/prateados irradiando do emblema central
    const cx = 512;
    const cy = 326;
    ctx.save();
    const bolts: [number, number][][] = [
      [[cx - 175, 210], [cx - 210, 196], [cx - 236, 214], [cx - 275, 195], [cx - 310, 210]],
      [[cx - 180, 290], [cx - 220, 275], [cx - 252, 298], [cx - 295, 282], [cx - 335, 304]],
      [[cx - 165, 380], [cx - 205, 400], [cx - 242, 392], [cx - 285, 422]],
      [[cx - 110, 468], [cx - 140, 495], [cx - 168, 515]],
      [[cx + 175, 212], [cx + 215, 198], [cx + 245, 218], [cx + 288, 200], [cx + 322, 216]],
      [[cx + 182, 288], [cx + 224, 272], [cx + 260, 296], [cx + 305, 280], [cx + 340, 300]],
      [[cx + 166, 378], [cx + 208, 402], [cx + 246, 390], [cx + 292, 418]],
      [[cx + 108, 468], [cx + 138, 498], [cx + 172, 520]],
      [[cx - 26, 488], [cx - 12, 514], [cx - 30, 540]],
      [[cx + 42, 488], [cx + 58, 516], [cx + 46, 542]],
    ];
    bolts.forEach((pts) => {
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.lineWidth = 6;
      ctx.stroke();
    });
    ctx.restore();

    // 3. Contorno externo prateado unificado do emblema (banner USINA + círculo central)
    const radR = 172;
    ctx.save();
    ctx.fillStyle = 'rgba(203, 213, 225, 0.85)';
    ctx.beginPath();
    ctx.arc(cx, cy, radR + 12, 0, Math.PI * 2);
    ctx.fill();

    // Moldura do banner superior USINA
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(cx - 252, 52, 504, 134, 22);
    } else {
      ctx.rect(cx - 252, 52, 504, 134);
    }
    ctx.fill();

    // Fundo escuro interno unificado
    ctx.fillStyle = '#0c0e12';
    ctx.beginPath();
    ctx.arc(cx, cy, radR + 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(cx - 243, 61, 486, 116, 16);
    } else {
      ctx.rect(cx - 243, 61, 486, 116);
    }
    ctx.fill();
    ctx.restore();

    // 4. Banner superior amarelo "USINA"
    ctx.save();
    ctx.fillStyle = '#facc15';
    ctx.font = '900 106px "Arial Black", "Impact", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('USINA', cx, 121);
    ctx.restore();

    // 5. Círculo central amarelo estilo símbolo de radiação
    ctx.save();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(cx, cy, radR - 2, 0, Math.PI * 2);
    ctx.fill();

    // 3 setores pretos radiais (em torno do centro)
    ctx.fillStyle = '#121417';
    const sectorAngles = [
      [-Math.PI * 0.88, -Math.PI * 0.12], // topo
      [Math.PI * 0.02, Math.PI * 0.36],   // direita
      [Math.PI * 0.64, Math.PI * 0.98],   // esquerda
    ];
    sectorAngles.forEach(([a0, a1]) => {
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radR - 14, a0, a1);
      ctx.closePath();
      ctx.fill();
    });

    // Área amarela inferior preservada para o display e controles
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(cx, cy, radR - 16, Math.PI * 0.16, Math.PI * 0.84);
    ctx.lineTo(cx, cy + 16);
    ctx.closePath();
    ctx.fill();

    // Anel central escuro
    ctx.fillStyle = '#121417';
    ctx.beginPath();
    ctx.arc(cx, cy, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, 34, 0, Math.PI * 2);
    ctx.stroke();

    // Texto vermelho "SMART" + pílula branca "CONNECT"
    ctx.fillStyle = '#ef4444';
    ctx.font = 'italic 900 44px "Arial Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SMART', cx, 224);

    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(cx - 72, 248, 144, 24, 6);
    } else {
      ctx.rect(cx - 72, 248, 144, 24);
    }
    ctx.fill();
    ctx.fillStyle = '#111827';
    ctx.font = '800 17px "Arial", sans-serif';
    ctx.fillText('CONNECT', cx, 261);

    // LEDs de status coloridos acima do display
    const leds = [
      { dx: -116, c: '#22c55e' },
      { dx: -92, c: '#22c55e' },
      { dx: -68, c: '#facc15' },
      { dx: 68, c: '#38bdf8' },
      { dx: 92, c: '#22c55e' },
      { dx: 116, c: '#ef4444' },
    ];
    leds.forEach(({ dx, c }) => {
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(cx + dx, 340, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(cx + dx, 340, 5.5, 0, Math.PI * 2);
      ctx.fill();
    });

    // Display digital 7 segmentos "14.4"
    const dispW = 148;
    const dispH = 58;
    ctx.fillStyle = '#0b111b';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 4;
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(cx - dispW / 2, 366, dispW, dispH, 6);
    } else {
      ctx.rect(cx - dispW / 2, 366, dispW, dispH);
    }
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#e0f2fe';
    ctx.shadowColor = 'rgba(186, 230, 253, 0.75)';
    ctx.shadowBlur = 10;
    ctx.font = 'italic 900 44px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('14.4', cx, 396);
    ctx.shadowBlur = 0;

    // Pequenos rótulos de botões / modo abaixo do display
    ctx.fillStyle = '#111827';
    ctx.font = '800 13px "Arial", sans-serif';
    ctx.fillText('MODE    SMART    V / A', cx, 444);

    // Mini indicadores laterais de função
    [-112, 112].forEach((dx, i) => {
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(cx + dx, 396, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = i === 0 ? '#facc15' : '#e2e8f0';
      ctx.beginPath();
      ctx.arc(cx + dx, 396, 4.5, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();

    // 6. Logo vermelho "(S) Spark" no canto inferior esquerdo
    ctx.save();
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(78, 502, 18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ef4444';
    ctx.font = 'italic 900 22px "Arial Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('S', 78, 503);

    ctx.textAlign = 'left';
    ctx.font = 'italic 900 38px "Arial Black", sans-serif';
    ctx.fillText('Spark', 106, 503);
    ctx.restore();

    // 7. Selo "150A / 12 VOLTS" no canto inferior direito
    ctx.save();
    ctx.fillStyle = '#facc15';
    ctx.font = 'italic 900 62px "Arial Black", "Impact", sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText('150A', 964, 466);

    // Tarja vermelha "12 VOLTS"
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(816, 494, 148, 30, 5);
    } else {
      ctx.rect(816, 494, 148, 30);
    }
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'italic 900 20px "Arial Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('12 VOLTS', 890, 510);

    // Micro barra Bivolt
    ctx.fillStyle = '#facc15';
    ctx.font = '700 12px "Arial", sans-serif';
    ctx.fillText('BIVOLT 127V / 220V', 890, 538);
    ctx.restore();

    const texture = new THREE.CanvasTexture(canvas);
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    return texture;
  }
}
