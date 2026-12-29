<?php

namespace app\components;

use TCPDF;

trait CuttingPlanPdfUpholsteryMetalTrait
{
    private function renderUpholsteryPage(TCPDF $pdf, array $data, int $pageNum, int $totalPages): void
    {
        $pdf->AddPage('L', [842, 595]);
        $this->drawHeaderFooter($pdf, $pageNum, $totalPages, 'ESTOFARIA & TAPEÇARIA — PLANO DE CORTE DO COLCHÃO', 'Bloco Comercial de Espuma D33 (1.900 × 1.400 × 60/80 mm)');

        $uph = $data['upholstery'] ?? [];
        $uY = 56;
        $cw = (770 - 30) / 4;

        $this->drawCard($pdf, 36, $uY, $cw, 56, 'TOTAL DE ALMOFADAS', ($uph['totalPieces'] ?? 2) . ' Peças', 'Colchão Tripartido Dobrável', $this->cPrimary, [240, 249, 255]);
        $this->drawCard($pdf, 36 + $cw + 10, $uY, $cw, 56, 'ÁREA & VOLUME TOTAL', number_format($uph['totalAreaM2'] ?? 0, 2, ',', '.') . ' m²', round($uph['totalVolumeLiters'] ?? 0) . ' L Espuma D33', $this->cEmerald, $this->cEmeraldLight);
        $this->drawCard($pdf, 36 + 2 * $cw + 20, $uY, $cw, 56, 'BLOCOS DE ESPUMA', ($uph['estimatedSheets1900'] ?? 1) . ' Bloco Padrão', '1900 × 1400 mm (D33 Selada)', $this->cAmber, $this->cAmberLight);
        $this->drawCard($pdf, 36 + 3 * $cw + 30, $uY, $cw, 56, 'REVESTIMENTO & CAPA', 'Tecido Impermeável', 'Zíper destacável reforçado', $this->cSlateBorder, $this->cSlateBg);

        $fCadY = 126;
        $pdf->SetDrawColor(...$this->cSlateBorder);
        $pdf->SetFillColor(248, 250, 252);
        $pdf->SetLineWidth(1);
        $pdf->Rect(36, $fCadY, 770, 240, 'DF');

        $foamScale = min(720 / 1900.0, 210 / 1400.0);
        $fbW = 1900 * $foamScale;
        $fbH = 1400 * $foamScale;
        $fbX = 36 + (770 - $fbW) / 2.0;
        $fbY = $fCadY + (240 - $fbH) / 2.0;

        $pdf->SetDrawColor(...$this->cPrimary);
        $pdf->SetFillColor(224, 242, 254);
        $pdf->SetLineWidth(1.5);
        $pdf->Rect($fbX, $fbY, $fbW, $fbH, 'DF');

        $c1W = 1200 * $foamScale;
        $c1H = 600 * $foamScale;
        $pdf->SetDrawColor(...$this->cPrimaryDark);
        $pdf->SetFillColor(186, 230, 253);
        $pdf->SetLineWidth(1.2);
        $pdf->Rect($fbX + 10, $fbY + 10, $c1W, $c1H, 'DF');

        $c2W = 1200 * $foamScale;
        $c2H = 600 * $foamScale;
        $c2X = $fbX + 10;
        $c2Y = $fbY + 10 + $c1H + 8;
        $pdf->SetDrawColor(...$this->cAmber);
        $pdf->SetFillColor(254, 243, 199);
        $pdf->Rect($c2X, $c2Y, $c2W, $c2H, 'DF');

        $cutoutW = 250 * $foamScale;
        $cutoutH = 450 * $foamScale;
        $pdf->SetDrawColor(239, 68, 68);
        $pdf->SetFillColor(254, 202, 202);
        $pdf->Rect($c2X, $c2Y, $cutoutW, $cutoutH, 'DF');

        $pdf->SetFont('dejavusans', 'B', 8.5);
        $pdf->SetTextColor(...$this->cPrimaryDark);
        $pdf->Text($fbX + 20, $fbY + 22, 'Almofada #1 — Assento / Cama Traseira (1.200 × 600 × 60mm)');

        $pdf->SetFont('dejavusans', '', 7.5);
        $pdf->SetTextColor(...$this->cTextMain);
        $pdf->Text($fbX + 20, $fbY + 36, 'Corte Reto 90° • Espuma D33 Pura • Sem recorte');

        $pdf->SetFont('dejavusans', 'B', 8.5);
        $pdf->SetTextColor(...$this->cAmber);
        $pdf->Text($c2X + $cutoutW + 16, $c2Y + 22, 'Almofada #2 — Encosto / Cama Dianteira');

        $pdf->SetFont('dejavusans', 'B', 7.5);
        $pdf->SetTextColor(180, 83, 9);
        $pdf->Text($c2X + $cutoutW + 16, $c2Y + 36, '1.200 × 600 × 60mm • C/ RECORTE ESPECIAL P/ ARMÁRIO AÉREO');

        $pdf->SetFont('dejavusans', 'B', 6.5);
        $pdf->SetTextColor(185, 28, 28);
        $pdf->Text($c2X + 4, $c2Y + 12, 'RECORTE');
        $pdf->SetFont('dejavusans', '', 5.5);
        $pdf->Text($c2X + 4, $c2Y + 22, 'Armário');

        $tuY = 384;
        $pdf->SetFillColor(...$this->cPrimaryDark);
        $pdf->Rect(36, $tuY, 770, 20, 'F');

        $headersTu = [
            ['#', 42],
            ['Identificação da Almofada', 65],
            ['Função no Campervan', 280],
            ['Compr. (mm)', 450],
            ['Larg. (mm)', 530],
            ['Esp. (mm)', 610],
            ['Densidade', 680],
            ['Recorte Especial', 740]
        ];
        $pdf->SetFont('dejavusans', 'B', 7.5);
        $pdf->SetTextColor(255, 255, 255);
        foreach ($headersTu as [$th, $tx]) {
            $pdf->Text($tx, $tuY + 5.5, $th);
        }

        $ruY = $tuY + 22;
        foreach ($uph['cushions'] ?? [] as $idx => $c) {
            $bg = ($idx % 2 === 0) ? $this->cBgPage : $this->cSlateBg;
            $pdf->SetDrawColor(...$this->cSlateBorder);
            $pdf->SetFillColor(...$bg);
            $pdf->SetLineWidth(0.4);
            $pdf->Rect(36, $ruY, 770, 18, 'DF');

            $pdf->SetFont('dejavusans', '', 7);
            $pdf->SetTextColor(...$this->cTextMuted);
            $pdf->Text(42, $ruY + 5, sprintf('#%d', $idx + 1));

            $pdf->SetFont('dejavusans', 'B', 7);
            $pdf->SetTextColor(...$this->cTextMain);
            $pdf->Text(65, $ruY + 5, $c['label'] ?? '');

            $pdf->SetFont('dejavusans', '', 7);
            $pdf->SetTextColor(...$this->cTextMuted);
            $pdf->Text(280, $ruY + 5, $c['moduleName'] ?? 'Cama Retrátil');

            $pdf->SetFont('dejavusans', 'B', 7);
            $pdf->SetTextColor(...$this->cTextMain);
            $pdf->Text(450, $ruY + 5, ($c['lengthMm'] ?? 0) . ' mm');
            $pdf->Text(530, $ruY + 5, ($c['widthMm'] ?? 0) . ' mm');
            $pdf->Text(610, $ruY + 5, ($c['thicknessMm'] ?? 0) . ' mm');

            $pdf->SetFont('dejavusans', '', 7);
            $pdf->SetTextColor(...$this->cPrimaryDark);
            $pdf->Text(680, $ruY + 5, 'D33 Selada');

            $cutoutTxt = !empty($c['hasCabinetCutout']) ? 'Sim (Recorte Aéreo)' : 'Não (Corte Reto)';
            $col = !empty($c['hasCabinetCutout']) ? $this->cAmber : $this->cTextMuted;
            $pdf->SetFont('dejavusans', 'B', 7);
            $pdf->SetTextColor(...$col);
            $pdf->Text(740, $ruY + 5, $cutoutTxt);

            $ruY += 18;
        }

        $pdf->SetFont('dejavusans', 'B', 7.5);
        $pdf->SetTextColor(...$this->cPrimaryDark);
        $pdf->Text(36, 545, 'RECOMENDAÇÃO DE CORTE: Cortar com faca elétrica de estofador de duplo gume ou fio quente calibrado a 120°C.');
        $pdf->SetFont('dejavusans', '', 7);
        $pdf->SetTextColor(...$this->cTextMuted);
        $pdf->Text(36, 557, 'Utilizar régua de alumínio presa com grampos para guiar a lâmina e obter faces de corte 100% perpendiculares.');
    }

    private function renderMetalPages(TCPDF $pdf, array $data, int &$pageNum, int $totalPages): void
    {
        $metal = $data['metal'] ?? [];
        $nestedMetal = $this->optimize1dBars($metal['cutGroups'] ?? [], 6000, 3);

        $pdf->AddPage('L', [842, 595]);
        $this->drawHeaderFooter($pdf, $pageNum, $totalPages, 'SERRALHERIA ESTRUTURAL — DESENHO DE CORTE LINEAR (1D NESTING)', 'Perfis T-Slot 40x40 e 30x30  •  Barras Comerciais de 6.000 mm');

        $pdf->SetDrawColor(...$this->cEmerald);
        $pdf->SetFillColor(...$this->cEmeraldLight);
        $pdf->SetLineWidth(0.8);
        $pdf->Rect(36, 54, 770, 26, 'DF');

        $pdf->SetFont('dejavusans', 'B', 8);
        $pdf->SetTextColor(...$this->cEmerald);
        $pdf->Text(46, 60, 'DESENHO TÉCNICO DE CORTE DAS BARRAS DE 6 METROS (1D BEST-FIT DECREASING)');

        $pdf->SetFont('dejavusans', '', 7.2);
        $pdf->SetTextColor(...$this->cTextMain);
        $pdf->Text(46, 70, 'Cada régua representa uma barra comercial inteira de 6.000 mm. Cortes delimitados com indicação da perda de serra (kerf 3mm) e sobra final.');

        $targetSpecs = ['Perfil T-Slot 40x40', 'Perfil T-Slot 30x30'];
        $barCadY = 88;

        foreach ($targetSpecs as $specName) {
            $bars = $nestedMetal[$specName] ?? [];
            if (empty($bars)) {
                continue;
            }

            $countBars = count($bars);
            $pdf->SetFont('dejavusans', 'B', 8.5);
            $pdf->SetTextColor(...$this->cPrimaryDark);
            $pdf->Text(36, $barCadY, "🔩 " . mb_strtoupper($specName) . " — {$countBars} BARRAS DE 6 METROS NECESSÁRIAS");
            $barCadY += 16;

            $ruleX0 = 42.0;
            $ruleW = 750.0;
            $ruleH = 16.0;
            $scale1d = $ruleW / 6000.0;

            foreach ($bars as $bIdx => $bar) {
                $pdf->SetDrawColor(...$this->cSlateBorder);
                $pdf->SetFillColor(...$this->cWaste);
                $pdf->SetLineWidth(0.8);
                $pdf->Rect($ruleX0, $barCadY, $ruleW, $ruleH, 'DF');

                $curX = $ruleX0;
                foreach ($bar['cuts'] as $cIdx => $cut) {
                    $segW = $cut['lengthMm'] * $scale1d;
                    $palette = $this->piecePalettes[$cIdx % count($this->piecePalettes)];

                    $pdf->SetDrawColor(...$palette['stroke']);
                    $pdf->SetFillColor(...$palette['fill']);
                    $pdf->SetLineWidth(0.9);
                    $pdf->Rect($curX, $barCadY, $segW, $ruleH, 'DF');

                    $pdf->SetDrawColor(239, 68, 68);
                    $pdf->SetLineWidth(1.2);
                    $pdf->Line($curX + $segW, $barCadY, $curX + $segW, $barCadY + $ruleH);

                    if ($segW > 28) {
                        $lbl = $cut['label'] ?? '';
                        if (mb_strlen($lbl) > 16) {
                            $lbl = mb_substr($lbl, 0, 14) . '..';
                        }
                        $pdf->SetFont('dejavusans', '', 5.5);
                        $pdf->SetTextColor(...$this->cTextMain);
                        $pdf->Text($curX + 2, $barCadY + 2, $lbl);

                        $pdf->SetFont('dejavusans', 'B', 5.5);
                        $pdf->SetTextColor(...$palette['text']);
                        $pdf->Text($curX + 2, $barCadY + 9, "{$cut['lengthMm']}mm");
                    }

                    $curX += $segW + 3 * $scale1d;
                }

                $effPct = number_format($bar['efficiency_pct'], 1, ',', '.');
                $statsStr = sprintf("Barra #%d: %s%% útil (%d mm) | Sobra: %d mm", $bIdx + 1, $effPct, $bar['used_mm'], $bar['waste_mm']);
                $pdf->SetFont('dejavusans', 'B', 6.5);
                $pdf->SetTextColor(...$this->cTextMuted);
                $pdf->Text($ruleX0, $barCadY + $ruleH + 3, $statsStr);

                $barCadY += $ruleH + 15;
            }

            $barCadY += 8;
        }

        $pageNum++;

        $pdf->AddPage('L', [842, 595]);
        $this->drawHeaderFooter($pdf, $pageNum, $totalPages, 'SERRALHERIA ESTRUTURAL — TRILHOS, SAPATAS & SOLDAGEM', 'Trilhos Heavy Duty, Sapatas de Ancoragem e Nós Estruturais Soldados');

        $m2Y = 56;
        $pdf->SetFillColor(...$this->cPrimaryDark);
        $pdf->Rect(36, $m2Y, 770, 20, 'F');

        $headersM2 = [
            ['#', 42],
            ['Especificação do Perfil / Ferragem', 65],
            ['Peças', 260],
            ['Metragem Total', 340],
            ['Barras 6m', 440],
            ['Barras 3m', 520],
            ['Aplicação Estrutural', 620]
        ];
        $pdf->SetFont('dejavusans', 'B', 7.5);
        $pdf->SetTextColor(255, 255, 255);
        foreach ($headersM2 as [$th, $tx]) {
            $pdf->Text($tx, $m2Y + 5.5, $th);
        }

        $rowMy = $m2Y + 22;
        foreach ($metal['profileSummaries'] ?? [] as $idx => $psum) {
            $bg = ($idx % 2 === 0) ? $this->cBgPage : $this->cSlateBg;
            $pdf->SetDrawColor(...$this->cSlateBorder);
            $pdf->SetFillColor(...$bg);
            $pdf->SetLineWidth(0.4);
            $pdf->Rect(36, $rowMy, 770, 18, 'DF');

            $pdf->SetFont('dejavusans', '', 7);
            $pdf->SetTextColor(...$this->cTextMuted);
            $pdf->Text(42, $rowMy + 5, sprintf('#%d', $idx + 1));

            $pdf->SetFont('dejavusans', 'B', 7);
            $pdf->SetTextColor(...$this->cTextMain);
            $pdf->Text(65, $rowMy + 5, $psum['profileSpec'] ?? '');

            $pdf->SetTextColor(...$this->cAmber);
            $pdf->Text(260, $rowMy + 5, ($psum['pieces'] ?? 0) . ' un');

            $pdf->SetFont('dejavusans', '', 7);
            $pdf->SetTextColor(...$this->cTextMain);
            $pdf->Text(340, $rowMy + 5, number_format($psum['totalMeters'] ?? 0, 2, ',', '.') . ' m');

            $pdf->SetFont('dejavusans', 'B', 7);
            $pdf->SetTextColor(...$this->cPrimaryDark);
            $pdf->Text(440, $rowMy + 5, ($psum['bars6m'] ?? 0) . ' barras');

            $pdf->SetFont('dejavusans', '', 7);
            $pdf->SetTextColor(...$this->cTextMuted);
            $pdf->Text(520, $rowMy + 5, ($psum['bars3m'] ?? 0) . ' barras');

            $appTxt = str_contains($psum['profileSpec'] ?? '', '40x40')
                ? 'Subchassi & Rack Base'
                : (str_contains($psum['profileSpec'] ?? '', '30x30') ? 'Bandejas Solares Retráteis' : 'Gavetões & Extensão');
            $pdf->SetTextColor(...$this->cTextMain);
            $pdf->Text(620, $rowMy + 5, $appTxt);

            $rowMy += 18;
        }

        $wjY = $rowMy + 16;
        $pdf->SetDrawColor(...$this->cSlateBorder);
        $pdf->SetFillColor(...$this->cSlateBg);
        $pdf->SetLineWidth(1);
        $pdf->Rect(36, $wjY, 770, 160, 'DF');

        $pdf->SetFillColor(241, 245, 249);
        $pdf->Rect(36, $wjY, 770, 26, 'DF');

        $pdf->SetFont('dejavusans', 'B', 8.5);
        $pdf->SetTextColor(...$this->cTextMain);
        $pdf->Text(46, $wjY + 7, 'RELATÓRIO DE JUNTAS ESTRUTURAIS & CORDÕES DE SOLDA');

        $wjData = $metal['weldedJoints'] ?? [];
        $totalJoints = $wjData['totalJoints'] ?? 58;
        $miter45 = $wjData['miterCorners45'] ?? 16;
        $tee = $wjData['teeJoints'] ?? 24;
        $brackets = $wjData['mountBracketsJoints'] ?? 18;
        $cons = $wjData['consumables'] ?? [];

        $pdf->SetFont('dejavusans', 'B', 8);
        $pdf->SetTextColor(...$this->cPrimaryDark);
        $pdf->Text(46, $wjY + 36, "• Total de Nós Estruturais Soldados (Quinas): {$totalJoints} junções estruturais");

        $pdf->SetFont('dejavusans', '', 8);
        $pdf->SetTextColor(...$this->cTextMain);
        $pdf->Text(46, $wjY + 54, "• Quinas em Meia-Esquadria (45°): {$miter45}  |  Junções em 'T' (90°): {$tee}  |  Suportes: {$brackets}");

        $cDiscs = $cons['cuttingDiscs4Half'] ?? 4;
        $fDiscs = $cons['flapDiscsGrinding'] ?? 3;
        $migKg = number_format($cons['migWireKg'] ?? 1.5, 1, ',', '.');
        $pdf->Text(46, $wjY + 72, "• Consumíveis Estimados: {$cDiscs} Discos de Corte 4.5\"  •  {$fDiscs} Discos Flap Desbaste  •  {$migKg} kg Arame MIG");

        $pdf->SetFont('dejavusans', '', 7.5);
        $pdf->SetTextColor(...$this->cTextMuted);
        $pdf->Text(46, $wjY + 92, "• Processo de Solda Recomendado: MIG/MAG com arame sólido 0.8mm ou TIG com vareta de alumínio 4043");
        $pdf->Text(46, $wjY + 108, "• Tratamento Anticorrosivo: Fosfatização e pintura eletrostática a pó epóxi preto fosco (espessura 80 µm)");
        $pdf->Text(46, $wjY + 124, "• Travamento Mecânico na Doblò: Parafusos sextavados M8 em Aço Inox 304 com porcas auto-travantes (Nyloc)");

        $pageNum++;
    }

    private function optimize1dBars(array $cutGroups, int $barLengthMm = 6000, int $kerfMm = 3): array
    {
        $byProfile = [];
        foreach ($cutGroups as $g) {
            $spec = $g['profileSpec'] ?? 'Perfil Alumínio';
            for ($i = 0; $i < ($g['qty'] ?? 1); $i++) {
                $byProfile[$spec][] = [
                    'label' => $g['label'] ?? 'Peça',
                    'lengthMm' => (int)($g['lengthMm'] ?? 0),
                    'profileSpec' => $spec
                ];
            }
        }

        $results = [];
        foreach ($byProfile as $spec => $items) {
            usort($items, fn($a, $b) => $b['lengthMm'] <=> $a['lengthMm']);

            $bars = [];
            foreach ($items as $item) {
                $placed = false;
                foreach ($bars as &$bar) {
                    $addedKerf = !empty($bar['cuts']) ? $kerfMm : 0;
                    if ($bar['used_mm'] + $item['lengthMm'] + $addedKerf <= $barLengthMm) {
                        $bar['cuts'][] = $item;
                        $bar['used_mm'] += $item['lengthMm'] + $addedKerf;
                        $placed = true;
                        break;
                    }
                }
                unset($bar);

                if (!$placed) {
                    $bars[] = [
                        'cuts' => [$item],
                        'used_mm' => $item['lengthMm'],
                        'bar_length_mm' => $barLengthMm
                    ];
                }
            }

            foreach ($bars as &$bar) {
                $bar['waste_mm'] = $barLengthMm - $bar['used_mm'];
                $bar['efficiency_pct'] = ($bar['used_mm'] / (float)$barLengthMm) * 100.0;
            }
            unset($bar);

            $results[$spec] = $bars;
        }

        return $results;
    }
}
