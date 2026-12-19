import * as THREE from 'three';

export class BatteryTextures {
  /**
   * Gera textura frontal adesiva brilhante oficial da Bateria Kingbo Power LiFePO4 (MB-12560)
   * Fiel às fotos de referência: fundo preto brilhante à esquerda com transição verde-limão à direita,
   * logotipo "KINGB" + emblema circular raio, "Power Technology", grande raio amarelo-dourado
   * e rodapé branco "100% New | Long Cycle | Lifepo4 Battery".
   */
  static createKingboBatteryFrontTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 576;
    const ctx = canvas.getContext('2d');
    if (!ctx) return new THREE.CanvasTexture(canvas);

    // 1. Fundo preto profundo brilhante com transição verde-limão / esmeralda no terço direito
    ctx.fillStyle = '#070907';
    ctx.fillRect(0, 0, 1024, 576);

    // Brilho diagonal sutil do verniz laminado
    const baseGrad = ctx.createLinearGradient(0, 0, 1024, 0);
    baseGrad.addColorStop(0.0, '#070807');
    baseGrad.addColorStop(0.56, '#0a0d09');
    baseGrad.addColorStop(0.70, '#1e3a12');
    baseGrad.addColorStop(0.86, '#48b522');
    baseGrad.addColorStop(1.0, '#3fa31c');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, 1024, 576);

    // Glow vertical-diagonal mais vivo no lado direito atrás do raio
    const greenGlow = ctx.createRadialGradient(845, 290, 40, 845, 290, 320);
    greenGlow.addColorStop(0.0, 'rgba(132, 230, 52, 0.55)');
    greenGlow.addColorStop(0.55, 'rgba(94, 198, 38, 0.28)');
    greenGlow.addColorStop(1.0, 'rgba(30, 58, 18, 0)');
    ctx.fillStyle = greenGlow;
    ctx.fillRect(520, 0, 504, 576);

    // Reflexo sutil no canto superior esquerdo (efeito adesivo glossy)
    const glossGrad = ctx.createLinearGradient(0, 0, 420, 320);
    glossGrad.addColorStop(0, 'rgba(255, 255, 255, 0.08)');
    glossGrad.addColorStop(0.45, 'rgba(255, 255, 255, 0.02)');
    glossGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = glossGrad;
    ctx.fillRect(0, 0, 1024, 576);

    // 2. Moldura fina interna arredondada dourado-oliva (inset 18px)
    const inset = 18;
    ctx.strokeStyle = 'rgba(182, 165, 88, 0.72)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(inset, inset, 1024 - inset * 2, 576 - inset * 2, 18);
    } else {
      ctx.rect(inset, inset, 1024 - inset * 2, 576 - inset * 2);
    }
    ctx.stroke();

    // 3. Logotipo "KINGB" + emblema circular verde formando o "O"
    const logoY = 278;
    ctx.save();
    ctx.fillStyle = '#58c92c';
    ctx.font = '900 106px "Arial Black", "Impact", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('KINGB', 74, logoY);

    // Emblema circular do "O" com raio recortado
    const oCx = 500;
    const oCy = logoY - 38;
    const oR = 40;
    ctx.strokeStyle = '#58c92c';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(oCx, oCy, oR, 0, Math.PI * 2);
    ctx.stroke();

    // Raio estilizado dentro do círculo
    ctx.fillStyle = '#58c92c';
    ctx.beginPath();
    ctx.moveTo(oCx + 6, oCy - 30);
    ctx.lineTo(oCx - 17, oCy + 4);
    ctx.lineTo(oCx + 1, oCy + 4);
    ctx.lineTo(oCx - 8, oCy + 31);
    ctx.lineTo(oCx + 18, oCy - 6);
    ctx.lineTo(oCx + 0, oCy - 6);
    ctx.closePath();
    ctx.fill();

    // Subtítulo "Power Technology"
    ctx.fillStyle = '#6bd13e';
    ctx.font = '600 32px "Arial", "Helvetica", sans-serif';
    ctx.fillText('Power Technology', 80, logoY + 46);
    ctx.restore();

    // 4. Grande raio amarelo-dourado atravessando quase toda a altura no lado direito
    ctx.save();
    const boltGrad = ctx.createLinearGradient(680, 10, 910, 560);
    boltGrad.addColorStop(0.0, '#fef08a');
    boltGrad.addColorStop(0.28, '#fde047');
    boltGrad.addColorStop(0.75, '#facc15');
    boltGrad.addColorStop(1.0, '#f59e0b');

    ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetX = 4;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = boltGrad;
    ctx.beginPath();
    ctx.moveTo(735, 8);     // topo esquerdo (ultrapassa levemente a borda)
    ctx.lineTo(918, 8);     // topo direito
    ctx.lineTo(806, 240);   // dobra interna superior
    ctx.lineTo(920, 240);   // ponta direita média
    ctx.lineTo(662, 568);   // ponta inferior aguda (ultrapassa levemente a borda)
    ctx.lineTo(748, 302);   // dobra interna inferior
    ctx.lineTo(632, 302);   // ponta esquerda média
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 5. Micro-texto branco no rodapé
    ctx.fillStyle = 'rgba(248, 250, 252, 0.92)';
    ctx.font = '600 20px "Arial", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('100% New  |  Long Cycle  |  Lifepo4 Battery', 430, 526);

    const texture = new THREE.CanvasTexture(canvas);
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    return texture;
  }

  /**
   * Gera textura traseira branca + painel amarelo-âmbar de advertência em português
   * Fiel à face traseira (-X) das fotos de referência:
   * - Coluna esquerda: ícone Bluetooth + QR Code + tabela Technical Parameters
   * - Painel direito: "Manual de instruções bateria Lifepo4", triângulo DANGER, ATENÇÃO! e instruções
   * - Rodapé branco: marcas UN38.3, MSDS, CE, RoHS
   */
  static createKingboBatteryBackTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 600;
    const ctx = canvas.getContext('2d');
    if (!ctx) return new THREE.CanvasTexture(canvas);

    // Fundo branco limpo
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 1024, 600);

    // Borda externa sutil cinza-claro
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 1016, 592);

    // ── COLUNA ESQUERDA (x: 20..330) ──
    // Ícone Bluetooth ciano com arcos de sinal
    const btX = 88;
    const btY = 98;
    ctx.save();
    ctx.strokeStyle = '#0ea5e9';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(btX - 18, btY - 22);
    ctx.lineTo(btX + 18, btY + 18);
    ctx.lineTo(btX, btY + 38);
    ctx.lineTo(btX, btY - 38);
    ctx.lineTo(btX + 18, btY - 18);
    ctx.lineTo(btX - 18, btY + 22);
    ctx.stroke();

    // Arcos de sinal wireless
    ctx.lineWidth = 3.5;
    [32, 46].forEach((r) => {
      ctx.beginPath();
      ctx.arc(btX + 2, btY, r, -0.58, 0.58);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(btX - 2, btY, r, Math.PI - 0.58, Math.PI + 0.58);
      ctx.stroke();
    });
    ctx.restore();

    // QR Code estilizado nítido
    const qrX = 186;
    const qrY = 38;
    const qrSize = 118;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(qrX - 4, qrY - 4, qrSize + 8, qrSize + 8);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(qrX - 4, qrY - 4, qrSize + 8, qrSize + 8);

    const cells = 17;
    const cs = qrSize / cells;
    ctx.fillStyle = '#0f172a';
    const drawFinder = (gx: number, gy: number) => {
      ctx.fillRect(qrX + gx * cs, qrY + gy * cs, 5 * cs, 5 * cs);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(qrX + (gx + 1) * cs, qrY + (gy + 1) * cs, 3 * cs, 3 * cs);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(qrX + (gx + 1.5) * cs, qrY + (gy + 1.5) * cs, 2 * cs, 2 * cs);
    };
    drawFinder(0, 0);
    drawFinder(cells - 5, 0);
    drawFinder(0, cells - 5);
    for (let r = 0; r < cells; r++) {
      for (let c = 0; c < cells; c++) {
        const inTL = r < 6 && c < 6;
        const inTR = r < 6 && c >= cells - 6;
        const inBL = r >= cells - 6 && c < 6;
        if (inTL || inTR || inBL) continue;
        // Padrão determinístico tipo QR
        if (((r * 7 + c * 13 + r * c) % 5) < 2) {
          ctx.fillRect(qrX + c * cs, qrY + r * cs, cs - 0.3, cs - 0.3);
        }
      }
    }
    // Pequeno ponto verde central do logo no QR
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(qrX + 7.2 * cs, qrY + 7.2 * cs, 2.6 * cs, 2.6 * cs);

    // Tabela "Technical Parameters"
    const tblX = 24;
    const tblY = 186;
    const tblW = 304;
    ctx.fillStyle = '#1e293b';
    ctx.font = '700 20px "Arial", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Technical Parameters', tblX, tblY);

    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(tblX, tblY + 10);
    ctx.lineTo(tblX + tblW, tblY + 10);
    ctx.stroke();

    const params: [string, string][] = [
      ['Model', 'MB-12560'],
      ['Battery Type', 'LiFePO4'],
      ['Nominal Voltage', '12.8V'],
      ['Capacity', '560Ah / 7.168kWh'],
      ['Max Continuous', '200A'],
      ['Charge Voltage', '14.2V – 14.6V'],
      ['Bluetooth', 'Built-in'],
      ['Dimensions', '398*272*335mm'],
      ['Weight', '~46.5kg'],
      ['S/N', '']
    ];

    let rowY = tblY + 34;
    const rowH = 31;
    params.forEach(([k, v], i) => {
      if (i % 2 === 0) {
        ctx.fillStyle = '#f1f5f9';
        ctx.fillRect(tblX, rowY - 18, tblW, rowH);
      }
      ctx.fillStyle = '#334155';
      ctx.font = '600 13px "Arial", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(k + ':', tblX + 8, rowY + 2);

      ctx.fillStyle = '#0f172a';
      ctx.font = '700 13px "Arial", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(v, tblX + tblW - 8, rowY + 2);

      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(tblX, rowY + 13);
      ctx.lineTo(tblX + tblW, rowY + 13);
      ctx.stroke();

      rowY += rowH;
    });

    // ── PAINEL DIREITO AMARELO-ÂMBAR (x: 345..995) ──
    const panX = 345;
    const panY = 26;
    const panW = 650;
    const panH = 502;
    const panGrad = ctx.createLinearGradient(panX, panY, panX, panY + panH);
    panGrad.addColorStop(0, '#fbbf24');
    panGrad.addColorStop(1, '#f59e0b');
    ctx.fillStyle = panGrad;
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(panX, panY, panW, panH, 16);
    } else {
      ctx.rect(panX, panY, panW, panH);
    }
    ctx.fill();

    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Título do painel
    ctx.fillStyle = '#18181b';
    ctx.font = '800 22px "Arial", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Manual de instruções bateria Lifepo4', panX + 148, panY + 46);

    // Triângulo DANGER à esquerda
    const triX = panX + 74;
    const triY = panY + 160;
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 9;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(triX, triY - 56);
    ctx.lineTo(triX + 54, triY + 38);
    ctx.lineTo(triX - 54, triY + 38);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Ponto de exclamação
    ctx.fillStyle = '#111827';
    ctx.fillRect(triX - 5, triY - 28, 10, 36);
    ctx.beginPath();
    ctx.arc(triX, triY + 21, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#b91c1c';
    ctx.font = '900 18px "Arial Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('DANGER', triX, triY + 64);
    ctx.restore();

    // Primeiros avisos de perigo acima de ATENÇÃO!
    const topBullets = [
      '• Perigo! Tensão DC interna elevada.',
      '• Perigo! Risco de arco elétrico e choque.',
      '• Não exponha a bateria ao fogo; pode haver risco de explosão.',
      '• Não abra ou perfure a bateria; eletrólitos podem causar lesões.',
      '• Evite curto-circuito de alta corrente e superaquecimento.'
    ];
    ctx.fillStyle = '#18181b';
    ctx.font = '600 13.5px "Arial", sans-serif';
    ctx.textAlign = 'left';
    let by = panY + 78;
    topBullets.forEach((line) => {
      ctx.fillText(line, panX + 148, by);
      by += 22;
    });

    // Sub-cabeçalho ATENÇÃO! + ícones de segurança simples
    const attY = panY + 208;
    ctx.fillStyle = '#111827';
    ctx.font = '900 20px "Arial Black", sans-serif';
    ctx.fillText('ATENÇÃO!', panX + 148, attY);

    // 4 mini ícones de advertência circulares
    const iconLabels = ['!', '⚡', '🔥', '💧'];
    iconLabels.forEach((sym, idx) => {
      const ix = panX + 300 + idx * 42;
      const iy = attY - 7;
      ctx.fillStyle = '#18181b';
      ctx.beginPath();
      ctx.arc(ix, iy, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fbbf24';
      ctx.font = '700 13px "Arial", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(sym, ix, iy + 0.5);
    });
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';

    // Lista de instruções em português
    const bullets = [
      '• Leia atentamente o manual de instruções antes do uso.',
      '• Certifique-se de que a corrente de carregamento esteja correta.',
      '• Utilize cabos dimensionados e proteção por disjuntor/fusível.',
      '• Coloque a bateria fora do alcance de crianças e animais.',
      '• Não mergulhe a bateria em água ou líquidos corrosivos.',
      '• Não coloque objetos metálicos ou pesados sobre os bornes.',
      '• Mantenha os terminais apertados (parafusos M8) e limpos.',
      '• Em caso de fumaça ou superaquecimento, desligue o disjuntor.',
      '• Utilize apenas carregadores compatíveis com química LiFePO4.',
      '• Armazene em local seco, ventilado e longe de calor excessivo.'
    ];
    ctx.fillStyle = '#1f2937';
    ctx.font = '600 13.5px "Arial", sans-serif';
    by = attY + 28;
    bullets.forEach((line) => {
      ctx.fillText(line, panX + 148, by);
      by += 25;
    });

    // ── RODAPÉ BRANCO DE CERTIFICAÇÕES ──
    const footY = 562;
    const certs = ['UN38.3', 'MSDS', 'CE', 'RoHS'];
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2;
    certs.forEach((label, idx) => {
      const cx = 420 + idx * 140;
      if (label === 'CE') {
        ctx.font = '800 28px "Arial Black", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('CE', cx, footY + 8);
      } else if (label === 'RoHS') {
        ctx.font = '800 22px "Arial", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('RoHS', cx, footY + 6);
      } else {
        ctx.strokeRect(cx - 46, footY - 15, 92, 30);
        ctx.font = '700 16px "Arial", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(label, cx, footY + 6);
      }
    });

    const texture = new THREE.CanvasTexture(canvas);
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    return texture;
  }

  /**
   * Gera textura fiel à tela JK Smart BMS 4.3" azul real das fotos de referência:
   * - Barra superior limpa
   * - Linha "Vol: 13.21V" / "Cur: 0.0A"
   * - Ícone horizontal grande de bateria com barras vermelhas/ciano + porcentagem em destaque
   * - Duas linhas de status compactas (Delta Vol, MOS, Temp, Alarm / Ave Vol, Balance, Charge, Discharge)
   * - 3 abas inferiores: STATUS | CELLS VOLTAGE | ALARM
   */
  static createKingboBmsScreenTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 320;
    const ctx = canvas.getContext('2d');
    if (!ctx) return new THREE.CanvasTexture(canvas);

    // 1. Fundo azul escuro LCD característico da tela JK 4.3"
    const bgGrad = ctx.createLinearGradient(0, 0, 0, 320);
    bgGrad.addColorStop(0, '#0f204c');
    bgGrad.addColorStop(0.5, '#132659');
    bgGrad.addColorStop(1, '#0b1635');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 512, 320);

    // Scanlines LCD muito sutis
    ctx.strokeStyle = 'rgba(147, 197, 253, 0.04)';
    ctx.lineWidth = 1;
    for (let y = 0; y < 320; y += 6) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }

    // Moldura interna sutil
    ctx.strokeStyle = 'rgba(96, 165, 250, 0.45)';
    ctx.lineWidth = 2;
    ctx.strokeRect(4, 4, 504, 312);

    // 2. Barra superior fina de cabeçalho
    ctx.fillStyle = 'rgba(59, 130, 246, 0.18)';
    ctx.fillRect(6, 6, 500, 34);
    ctx.fillStyle = '#bfdbfe';
    ctx.font = '700 16px "Arial", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('JK BMS  •  STATUS', 256, 29);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#60a5fa';
    ctx.font = '700 13px "Arial", sans-serif';
    ctx.fillText('BT ON', 494, 28);

    // 3. Linha principal de telemetria: Vol e Cur
    ctx.textAlign = 'left';
    ctx.font = '700 28px "Courier New", monospace';
    ctx.fillStyle = '#e0f2fe';
    ctx.fillText('Vol: ', 28, 82);
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('13.21V', 106, 82);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#e0f2fe';
    ctx.fillText('Cur: ', 396, 82);
    ctx.fillStyle = '#f8fafc';
    ctx.fillText('0.0A', 484, 82);

    // 4. Grande ícone horizontal de bateria + porcentagem grande
    const batX = 34;
    const batY = 104;
    const batW = 282;
    const batH = 84;
    ctx.strokeStyle = '#93c5fd';
    ctx.lineWidth = 4;
    ctx.strokeRect(batX, batY, batW, batH);
    // Pino terminal direito da bateria
    ctx.fillStyle = '#93c5fd';
    ctx.fillRect(batX + batW, batY + 24, 12, 36);

    // Barras segmentadas de carga (85% -> primeiras barras ciano/vermelha estilo JK)
    const totalBars = 10;
    const filledBars = 8;
    const barGap = 6;
    const barW = (batW - 20 - (totalBars - 1) * barGap) / totalBars;
    for (let i = 0; i < filledBars; i++) {
      const bx = batX + 10 + i * (barW + barGap);
      ctx.fillStyle = i < 2 ? '#ef4444' : '#38bdf8';
      ctx.fillRect(bx, batY + 11, barW, batH - 22);
    }

    // Porcentagem SOC grande em destaque à direita
    ctx.textAlign = 'right';
    ctx.font = '900 58px "Arial Black", sans-serif';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('85%', 488, 166);

    // 5. Duas linhas compactas de status
    ctx.strokeStyle = 'rgba(147, 197, 253, 0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(16, 206);
    ctx.lineTo(496, 206);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.font = '600 15px "Courier New", monospace';
    ctx.fillStyle = '#dbeafe';
    ctx.fillText('Delta Vol: 0.002V  MOS: 31C  Temp: 28C  Alarm: None', 18, 232);

    ctx.fillStyle = '#bfdbfe';
    ctx.fillText('Ave Vol: 3.335V  Balance: ', 18, 258);
    ctx.fillStyle = '#4ade80';
    ctx.fillText('ON', 252, 258);
    ctx.fillStyle = '#bfdbfe';
    ctx.fillText(' Charge: ', 274, 258);
    ctx.fillStyle = '#4ade80';
    ctx.fillText('ON', 354, 258);
    ctx.fillStyle = '#bfdbfe';
    ctx.fillText(' Dis: ', 376, 258);
    ctx.fillStyle = '#4ade80';
    ctx.fillText('ON', 430, 258);

    // 6. 3 abas inferiores: STATUS (ativa) | CELLS VOLTAGE | ALARM
    const tabs = ['STATUS', 'CELLS VOLTAGE', 'ALARM'];
    const tabW = 156;
    const tabY = 274;
    const tabH = 34;
    tabs.forEach((label, idx) => {
      const tx = 14 + idx * 164;
      const isActive = idx === 0;
      ctx.fillStyle = isActive ? '#38bdf8' : 'rgba(30, 58, 138, 0.72)';
      ctx.strokeStyle = isActive ? '#bae6fd' : '#3b82f6';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(tx, tabY, tabW, tabH, 6);
      } else {
        ctx.rect(tx, tabY, tabW, tabH);
      }
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isActive ? '#082f49' : '#e0f2fe';
      ctx.font = '800 14px "Arial", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, tx + tabW / 2, tabY + 22);
    });

    const texture = new THREE.CanvasTexture(canvas);
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    return texture;
  }

  /**
   * Textura sutil de aço carbono preto fosco pintado eletrostaticamente para a tampa superior.
   * Mantida exportada para compatibilidade; sem gráficos falsos de bornes/tela pintados.
   */
  static createKingboBatteryTopTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    if (!ctx) return new THREE.CanvasTexture(canvas);

    ctx.fillStyle = '#1b1d20';
    ctx.fillRect(0, 0, 512, 512);

    // Granulação muito sutil de pintura eletrostática fosca
    ctx.fillStyle = 'rgba(255, 255, 255, 0.015)';
    for (let y = 0; y < 512; y += 8) {
      for (let x = (y % 16 === 0 ? 0 : 4); x < 512; x += 8) {
        ctx.fillRect(x, y, 2, 2);
      }
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    return texture;
  }
}
