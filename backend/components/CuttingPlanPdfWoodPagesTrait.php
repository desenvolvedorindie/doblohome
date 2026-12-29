<?php

namespace app\components;

use TCPDF;

trait CuttingPlanPdfWoodPagesTrait
{
    private function renderWoodBomPage(TCPDF $pdf, array $data, int $pageNum, int $totalPages): void
    {
        $pdf->AddPage('L', [842, 595]);
        $wPieces = $data['wood']['totalPieces'] ?? 0;
        $this->drawHeaderFooter($pdf, $pageNum, $totalPages, 'LISTA DE PEÇAS DE MARCENARIA (BILL OF MATERIALS)', "Total: {$wPieces} peças de corte");

        $thY = 56;
        $pdf->SetFillColor(...$this->cPrimaryDark);
        $pdf->Rect(36, $thY, 770, 22, 'F');

        $headers = [
            ['#', 42],
            ['Nome da Peça / Identificação', 65],
            ['Módulo', 270],
            ['Material', 410],
            ['Esp.', 525],
            ['Compr.', 565],
            ['Larg.', 615],
            ['Qtd', 665],
            ['Área (m²)', 700],
            ['Usinagem CNC', 750]
        ];

        $pdf->SetFont('dejavusans', 'B', 7.5);
        $pdf->SetTextColor(255, 255, 255);
        foreach ($headers as [$hTitle, $hX]) {
            $pdf->Text($hX, $thY + 6, $hTitle);
        }

        $allWoodPieces = [];
        if (!empty($data['wood']['categories'])) {
            foreach ($data['wood']['categories'] as $cat) {
                foreach ($cat['pieces'] ?? [] as $p) {
                    if (empty($p['isUpholstery'])) {
                        $allWoodPieces[] = $p;
                    }
                }
            }
        }

        $rowY = $thY + 24;
        $rowH = 16.5;
        $displayLimit = 28;

        foreach (array_slice($allWoodPieces, 0, $displayLimit) as $idx => $p) {
            $bg = ($idx % 2 === 0) ? $this->cBgPage : $this->cSlateBg;
            $pdf->SetDrawColor(...$this->cSlateBorder);
            $pdf->SetFillColor(...$bg);
            $pdf->SetLineWidth(0.4);
            $pdf->Rect(36, $rowY, 770, $rowH, 'DF');

            $pdf->SetFont('dejavusans', '', 7);
            $pdf->SetTextColor(...$this->cTextMuted);
            $pdf->Text(42, $rowY + 4, sprintf('%02d', $idx + 1));

            $lbl = $p['label'] ?? '';
            if (str_contains($lbl, '•')) {
                $parts = explode('•', $lbl);
                $lbl = trim(end($parts));
            }
            if (mb_strlen($lbl) > 42) {
                $lbl = mb_substr($lbl, 0, 40) . '..';
            }
            $pdf->SetFont('dejavusans', 'B', 7);
            $pdf->SetTextColor(...$this->cTextMain);
            $pdf->Text(65, $rowY + 4, $lbl);

            $mod = $p['moduleName'] ?? 'Estrutura';
            if (mb_strlen($mod) > 22) {
                $mod = mb_substr($mod, 0, 20) . '..';
            }
            $pdf->SetFont('dejavusans', '', 6.8);
            $pdf->SetTextColor(...$this->cTextMuted);
            $pdf->Text(270, $rowY + 4, $mod);

            $mat = $p['woodMaterial'] ?? 'Compensado';
            $pdf->SetTextColor(...$this->cPrimaryDark);
            $pdf->Text(410, $rowY + 4, $mat);

            $pdf->SetFont('dejavusans', '', 7);
            $pdf->SetTextColor(...$this->cTextMain);
            $pdf->Text(525, $rowY + 4, ($p['thicknessMm'] ?? 15) . 'mm');

            $pdf->SetFont('dejavusans', 'B', 7);
            $pdf->Text(565, $rowY + 4, ($p['lengthMm'] ?? 0) . ' mm');
            $pdf->Text(615, $rowY + 4, ($p['widthMm'] ?? 0) . ' mm');

            $pdf->SetTextColor(...$this->cAmber);
            $pdf->Text(665, $rowY + 4, ($p['qty'] ?? 1) . 'x');

            $pdf->SetFont('dejavusans', '', 7);
            $pdf->SetTextColor(...$this->cTextMain);
            $area = number_format($p['totalAreaM2'] ?? 0, 2, ',', '.');
            $pdf->Text(705, $rowY + 4, $area);

            $cncNotes = [];
            if (!empty($p['isPerforated'])) {
                $cncNotes[] = 'Furos CNC Ø40';
            }
            if (!empty($p['hasCabinetCutout'])) {
                $cncNotes[] = 'Recorte Armário';
            }
            if (!empty($p['hasCabinetExclusion'])) {
                $cncNotes[] = 'Apoio Maciço';
            }
            $cncStr = !empty($cncNotes) ? implode(' + ', $cncNotes) : 'Corte Reto';

            $cncColor = !empty($p['isPerforated']) ? $this->cEmerald : (!empty($p['hasCabinetCutout']) ? $this->cAmber : $this->cTextMuted);
            $pdf->SetFont('dejavusans', '', 6.5);
            $pdf->SetTextColor(...$cncColor);
            $pdf->Text(750, $rowY + 4, $cncStr);

            $rowY += $rowH;
        }

        $pdf->SetDrawColor(...$this->cSlateBorder);
        $pdf->SetFillColor(...$this->cSlateBg);
        $pdf->SetLineWidth(0.8);
        $pdf->Rect(36, 524, 770, 34, 'DF');

        $pdf->SetFont('dejavusans', 'B', 7.5);
        $pdf->SetTextColor(...$this->cTextMain);
        $pdf->Text(46, 532, 'NOTA DE CORTE: Todas as dimensões indicadas incluem os descontos necessários para refilo e assentamento.');

        $pdf->SetFont('dejavusans', '', 7);
        $pdf->SetTextColor(...$this->cTextMuted);
        $pdf->Text(46, 544, 'Para peças com furação passante CNC (ex: tampos do estrado da cama), executar as furações antes do corte final de esquadrejamento.');
    }

    private function renderWoodSheetPages(TCPDF $pdf, array $data, int &$pageNum, int $totalPages, int $woodSheetsCount): void
    {
        $sheetGlobalIdx = 1;

        if (empty($data['wood']['cuttingPlans'])) {
            return;
        }

        foreach ($data['wood']['cuttingPlans'] as $cp) {
            foreach ($cp['sheets'] ?? [] as $sheet) {
                $pdf->AddPage('L', [842, 595]);

                $sheetTitle = sprintf("DESENHO TÉCNICO DE CORTE — CHAPA %02d DE %02d", $sheetGlobalIdx, $woodSheetsCount);
                $sheetSub = "{$sheet['material']} {$sheet['thicknessMm']}mm  •  Dimensão Nominal: {$sheet['sheetWidthMm']} × {$sheet['sheetHeightMm']} mm";
                $this->drawHeaderFooter($pdf, $pageNum, $totalPages, $sheetTitle, $sheetSub);

                $sbY = 54;
                $pdf->SetDrawColor(...$this->cEmerald);
                $pdf->SetFillColor(240, 253, 244);
                $pdf->SetLineWidth(0.8);
                $pdf->Rect(36, $sbY, 770, 26, 'DF');

                $eff = number_format($sheet['efficiencyPct'] ?? 0, 1, ',', '.');
                $used = number_format($sheet['usedAreaM2'] ?? 0, 2, ',', '.');
                $totalA = number_format($sheet['totalAreaM2'] ?? 0, 2, ',', '.');
                $waste = number_format($sheet['wastePct'] ?? 0, 1, ',', '.');
                $piecesCount = count($sheet['placedPieces'] ?? []);

                $pdf->SetFont('dejavusans', 'B', 8.5);
                $pdf->SetTextColor(...$this->cEmerald);
                $pdf->Text(46, $sbY + 8, "⚡ APROVEITAMENTO: {$eff}%");

                $pdf->SetFont('dejavusans', '', 8);
                $pdf->SetTextColor(...$this->cTextMain);
                $pdf->Text(210, $sbY + 8, "Área Útil: {$used} m² de {$totalA} m²");

                $pdf->SetTextColor(...$this->cTextMuted);
                $pdf->Text(400, $sbY + 8, "Sobras: {$waste}%");

                $pdf->SetFont('dejavusans', 'B', 8);
                $pdf->SetTextColor(...$this->cAmber);
                $pdf->Text(530, $sbY + 8, "Refilo: {$sheet['marginMm']} mm  •  Kerf: {$sheet['kerfMm']} mm");

                $pdf->SetTextColor(...$this->cPrimaryDark);
                $pdf->Text(720, $sbY + 8, "Peças: {$piecesCount}");

                $canvasX0 = 46.0;
                $canvasY0 = 92.0;
                $canvasMaxW = 750.0;
                $canvasMaxH = 360.0;

                $sheetWMm = (float)($sheet['sheetWidthMm'] ?? 2440);
                $sheetHMm = (float)($sheet['sheetHeightMm'] ?? 1220);

                $scale = min($canvasMaxW / $sheetWMm, $canvasMaxH / $sheetHMm);
                $drawW = $sheetWMm * $scale;
                $drawH = $sheetHMm * $scale;

                $offsetX = $canvasX0 + ($canvasMaxW - $drawW) / 2.0;
                $offsetY = $canvasY0 + ($canvasMaxH - $drawH) / 2.0;

                $pdf->SetDrawColor(...$this->cSheetBorder);
                $pdf->SetFillColor(...$this->cSheetBg);
                $pdf->SetLineWidth(1.5);
                $pdf->Rect($offsetX, $offsetY, $drawW, $drawH, 'DF');

                $marginMm = (float)($sheet['marginMm'] ?? 10);
                if ($marginMm > 0) {
                    $refX0 = $offsetX + $marginMm * $scale;
                    $refY0 = $offsetY + $marginMm * $scale;
                    $refW = ($sheetWMm - 2 * $marginMm) * $scale;
                    $refH = ($sheetHMm - 2 * $marginMm) * $scale;

                    $pdf->SetLineStyle(['width' => 1, 'cap' => 'butt', 'join' => 'miter', 'dash' => '4,3', 'color' => $this->cRefilo]);
                    $pdf->Rect($refX0, $refY0, $refW, $refH, 'D');
                    $pdf->SetLineStyle(['width' => 1, 'cap' => 'butt', 'join' => 'miter', 'dash' => 0, 'color' => $this->cSlateBorder]);
                }

                foreach ($sheet['placedPieces'] ?? [] as $pIdx => $piece) {
                    $palette = $this->piecePalettes[$pIdx % count($this->piecePalettes)];

                    $px = $offsetX + $piece['x'] * $scale;
                    $py = $offsetY + $piece['y'] * $scale;
                    $pw = $piece['w'] * $scale;
                    $ph = $piece['h'] * $scale;

                    $pdf->SetDrawColor(...$palette['stroke']);
                    $pdf->SetFillColor(...$palette['fill']);
                    $pdf->SetLineWidth(1.1);
                    $pdf->Rect($px, $py, $pw, $ph, 'DF');

                    if (!empty($piece['holes'])) {
                        $pdf->SetDrawColor(...$palette['stroke']);
                        $pdf->SetFillColor(255, 255, 255);
                        $pdf->SetLineWidth(0.8);
                        foreach ($piece['holes'] as $hole) {
                            $hx = $px + $hole['x'] * $scale;
                            $hy = $py + $hole['y'] * $scale;
                            $hr = max(1.5, $hole['r'] * $scale);
                            $pdf->Circle($hx, $hy, $hr, 0, 360, 'DF');
                        }
                    }

                    if ($pw > 35 && $ph > 18) {
                        $lbl = $piece['label'] ?? '';
                        if (str_contains($lbl, '•')) {
                            $parts = explode('•', $lbl);
                            $partName = trim(end($parts));
                            $partName = preg_replace('/\s*\(\d+.*?\)$/', '', $partName);
                            if (str_contains($partName, 'Dobradiça') && str_contains($partName, 'Pé')) {
                                $lbl = 'Pé Articulado';
                            } elseif (mb_strlen($partName) <= 24) {
                                $lbl = $partName;
                            } else {
                                $lbl = mb_substr($partName, 0, 22) . '..';
                            }
                        } else {
                            $maxChars = max(5, (int)($pw / 5.2));
                            if (mb_strlen($lbl) > $maxChars) {
                                $lbl = mb_substr($lbl, 0, $maxChars - 2) . '..';
                            }
                        }
                        $fSize = min(8.5, max(6.0, $pw / 15.0));

                        $pdf->SetFont('dejavusans', 'B', $fSize);
                        $pdf->SetTextColor(...$this->cTextMain);
                        $pdf->Text($px + 3, $py + $ph / 2 - 7, $lbl);

                        $dimStr = "{$piece['w']} × {$piece['h']}";
                        if (!empty($piece['rotated'])) {
                            $dimStr .= " ↻";
                        }
                        $pdf->SetFont('dejavusans', 'B', max(5.5, $fSize - 1.0));
                        $pdf->SetTextColor(...$palette['text']);
                        $pdf->Text($px + 3, $py + $ph / 2 + 2, $dimStr);

                        if (!empty($piece['isPerforated']) && $ph > 35) {
                            $pdf->SetFont('dejavusans', '', 5.5);
                            $pdf->SetTextColor(...$this->cEmerald);
                            $pdf->Text($px + 3, $py + $ph / 2 + 11, 'Vazado CNC');
                        }
                    } elseif ($pw >= 20 && $ph >= 8) {
                        $lbl = $piece['label'] ?? '';
                        if (str_contains($lbl, '•')) {
                            $parts = explode('•', $lbl);
                            $lbl = trim(end($parts));
                            $lbl = preg_replace('/\s*\(\d+.*?\)$/', '', $lbl);
                        }
                        if (str_contains($lbl, 'Dobradiça') || str_contains($lbl, 'Articulado')) {
                            $lbl = 'Pé Articulado';
                        } elseif (str_contains($lbl, 'Ripa')) {
                            $lbl = 'Ripa ' . (str_contains($lbl, 'Fixa') ? 'Fixa' : 'Móvel');
                        } elseif (mb_strlen($lbl) > 18) {
                            $lbl = mb_substr($lbl, 0, 16) . '..';
                        }
                        $dimStr = "{$piece['w']}×{$piece['h']}";
                        $fSize = min(6.0, max(4.5, $ph * 0.45));
                        $pdf->SetFont('dejavusans', 'B', $fSize);
                        $pdf->SetTextColor(...$this->cTextMain);
                        $pdf->Text($px + 2, $py + $ph / 2 - 3, "{$lbl} ({$dimStr})");
                    } elseif ($pw >= 8 && $ph >= 25) {
                        $dimStr = "{$piece['w']}×{$piece['h']}";
                        $fSize = min(5.5, max(4.2, $pw * 0.44));
                        $shortLbl = $piece['label'] ?? '';
                        if (str_contains($shortLbl, '•')) {
                            $parts = explode('•', $shortLbl);
                            $shortLbl = trim(end($parts));
                            $shortLbl = preg_replace('/\s*\(\d+.*?\)$/', '', $shortLbl);
                        }
                        if (str_contains($shortLbl, 'Dobradiça') || str_contains($shortLbl, 'Articulado')) {
                            $shortLbl = 'Pé Articulado';
                        } elseif (str_contains($shortLbl, 'Ripa')) {
                            $shortLbl = 'Ripa ' . (str_contains($shortLbl, 'Fixa') ? 'Fixa' : 'Móvel');
                        } elseif (str_contains($shortLbl, 'Pé') || str_contains($shortLbl, 'Pe')) {
                            $shortLbl = 'Pé Apoio';
                        } elseif (mb_strlen($shortLbl) > 10) {
                            $shortLbl = mb_substr($shortLbl, 0, 8) . '..';
                        }
                        $pdf->SetFont('dejavusans', 'B', $fSize);
                        $pdf->SetTextColor(...$this->cTextMain);
                        $pdf->Text($px + 1.2, $py + $ph / 2 - 5, $shortLbl);
                        $pdf->SetFont('dejavusans', '', max(4.0, $fSize - 0.5));
                        $pdf->SetTextColor(...$palette['text']);
                        $pdf->Text($px + 1.2, $py + $ph / 2 + 2, $dimStr);
                    }
                }

                $pdf->SetFont('dejavusans', 'B', 8);
                $pdf->SetTextColor(...$this->cTextMain);
                $pdf->Text($offsetX + $drawW / 2 - 60, $offsetY - 12, "↔ Comprimento Total: {$sheetWMm} mm");
                $pdf->Text($offsetX - 32, $offsetY + $drawH / 2 - 5, "↕ {$sheetHMm} mm");

                $mtY = 466;
                $pdf->SetDrawColor(...$this->cSlateBorder);
                $pdf->SetFillColor(...$this->cSlateBg);
                $pdf->SetLineWidth(0.8);
                $pdf->Rect(36, $mtY, 770, 18, 'DF');

                $headersMt = [
                    ['ID', 42],
                    ['Peça na Folha', 65],
                    ['Posição X / Y', 260],
                    ['Dimensões Cortadas', 370],
                    ['Área Total', 500],
                    ['Rotação', 590],
                    ['Furação / Recorte CNC', 670]
                ];
                $pdf->SetFont('dejavusans', 'B', 6.8);
                $pdf->SetTextColor(...$this->cTextMuted);
                foreach ($headersMt as [$th, $tx]) {
                    $pdf->Text($tx, $mtY + 5, $th);
                }

                $sheetGroups = [];
                $groupedSeen = [];
                foreach ($sheet['placedPieces'] ?? [] as $p) {
                    $gKey = "{$p['label']}__{$p['w']}x{$p['h']}";
                    if (isset($groupedSeen[$gKey])) {
                        $sheetGroups[$groupedSeen[$gKey]]['qty']++;
                    } else {
                        $item = $p;
                        $item['qty'] = 1;
                        $groupedSeen[$gKey] = count($sheetGroups);
                        $sheetGroups[] = $item;
                    }
                }

                $rY = $mtY + 20;
                foreach (array_slice($sheetGroups, 0, 7) as $idx => $p) {
                    $bg = ($idx % 2 === 0) ? $this->cBgPage : $this->cSlateBg;
                    $pdf->SetDrawColor(...$this->cSlateBorder);
                    $pdf->SetFillColor(...$bg);
                    $pdf->SetLineWidth(0.4);
                    $pdf->Rect(36, $rY, 770, 14, 'DF');

                    $qtyStr = $p['qty'] > 1 ? "{$p['qty']} un" : sprintf('#%d', $idx + 1);
                    $pdf->SetFont('dejavusans', 'B', 6.5);
                    $pdf->SetTextColor(...($p['qty'] > 1 ? $this->cAmber : $this->cTextMuted));
                    $pdf->Text(42, $rY + 3.5, $qtyStr);

                    $lbl = $p['label'] ?? '';
                    if (str_contains($lbl, '•')) {
                        $parts = explode('•', $lbl);
                        $lbl = trim(end($parts));
                    }
                    if (mb_strlen($lbl) > 42) {
                        $lbl = mb_substr($lbl, 0, 40) . '..';
                    }
                    $pdf->SetTextColor(...$this->cTextMain);
                    $pdf->Text(65, $rY + 3.5, $lbl);

                    $posStr = $p['qty'] === 1 ? "X={$p['x']} mm, Y={$p['y']} mm" : "Diversas ({$p['qty']} posições)";
                    $pdf->SetFont('dejavusans', '', 6.5);
                    $pdf->SetTextColor(...$this->cTextMuted);
                    $pdf->Text(260, $rY + 3.5, $posStr);

                    $dimStr = "{$p['w']} × {$p['h']} mm";
                    $pdf->SetFont('dejavusans', 'B', 6.5);
                    $pdf->SetTextColor(...$this->cPrimaryDark);
                    $pdf->Text(370, $rY + 3.5, $dimStr);

                    $calcArea = number_format(($p['w'] * $p['h'] * $p['qty']) / 1_000_000, 3, ',', '.');
                    $pdf->SetFont('dejavusans', '', 6.5);
                    $pdf->SetTextColor(...$this->cTextMain);
                    $pdf->Text(500, $rY + 3.5, "{$calcArea} m²");

                    $rotStr = !empty($p['rotated']) ? "90° (Rotacionada)" : "0° (Padrão)";
                    $pdf->SetTextColor(...(!empty($p['rotated']) ? $this->cAmber : $this->cTextMuted));
                    $pdf->Text(590, $rY + 3.5, $rotStr);

                    $cncTxt = !empty($p['isPerforated']) ? 'Furos CNC Ø40' : (!empty($p['hasCabinetCutout']) ? 'Recorte Especial' : 'Corte Reto');
                    $pdf->SetTextColor(...(!empty($p['isPerforated']) ? $this->cEmerald : $this->cTextMuted));
                    $pdf->Text(670, $rY + 3.5, $cncTxt);

                    $rY += 14;
                }

                $sheetGlobalIdx++;
                $pageNum++;
            }
        }
    }
}
