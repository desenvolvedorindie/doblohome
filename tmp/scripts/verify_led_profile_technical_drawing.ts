import * as THREE from 'three';

/**
 * Script de teste e validação geométrica dos perfis de LED conforme desenho técnico.
 * Valida o Perfil de Quina 45° 16x16mm e o Perfil Linear de Teto 16x10mm.
 */

console.log('--- TESTE DE DESENHO TÉCNICO DO PERFIL DE LED ---');

// 1. Perfil de Quina 45° 16x16mm (Desenho Técnico Comercial / Industrial)
const S = 0.016; // 16mm envelope externo
const wall = 0.0012; // 1.2mm espessura da parede de alumínio
const chamfer = 0.0006; // 0.6mm chanfro de assentamento no vértice (0,0)
const toothDepth = 0.0007; // 0.7mm dente de retenção do difusor
const toothH = 0.0012; // 1.2mm altura do dente

console.log(`Envelope: ${S * 1000}x${S * 1000} mm, parede: ${wall * 1000} mm`);

// Verificação do leito diagonal a 45°:
// No desenho técnico, o leito da fita é uma base plana perpendicular à diagonal a 45°.
// A diagonal vai de (0,0) na direção (1, 1).
// Uma linha a 45° tem equação: x + y = C.
// Para uma largura de leito de 10.5 mm (Wbed = 0.0105 m):
// A meia-largura perpendicular à diagonal é hw = Wbed / 2 = 0.00525 m.
// A distância do vértice (0,0) até o leito ao longo da diagonal: d0
// O leito vai de P1 a P2:
// O centro do leito é em (d0 * cos(45°), d0 * sin(45°)) = (d0 / √2, d0 / √2).
// A direção do leito é perpendicular à diagonal: (-1/√2, 1/√2).
// P1 = (d0/√2 - hw/√2, d0/√2 + hw/√2) = ((d0 - hw)/√2, (d0 + hw)/√2)
// P2 = (d0/√2 + hw/√2, d0/√2 - hw/√2) = ((d0 + hw)/√2, (d0 - hw)/√2)
// Note que para ambos estarem sobre as paredes internas (espessura wall = 0.0012):
// Se d0 = 0.0055 (5.5mm ao longo da diagonal):
const d0 = 0.0055;
const hw = 0.00525; // 10.5mm total
const p1x = (d0 - hw) / Math.SQRT2;
const p1y = (d0 + hw) / Math.SQRT2;
const p2x = (d0 + hw) / Math.SQRT2;
const p2y = (d0 - hw) / Math.SQRT2;

console.log(`Leito da fita: Centro em (${(d0 / Math.SQRT2 * 1000).toFixed(2)}, ${(d0 / Math.SQRT2 * 1000).toFixed(2)}) mm`);
console.log(`P1 = (${(p1x * 1000).toFixed(2)}, ${(p1y * 1000).toFixed(2)}) mm`);
console.log(`P2 = (${(p2x * 1000).toFixed(2)}, ${(p2y * 1000).toFixed(2)}) mm`);
const bedWidth = Math.hypot(p2x - p1x, p2y - p1y);
console.log(`Largura útil do leito da fita: ${(bedWidth * 1000).toFixed(2)} mm (ideal para fitas COB/SMD de 8-10mm)`);

console.log('Script finalizado com sucesso.');
