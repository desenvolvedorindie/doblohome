<?php

namespace app\components;

use TCPDF;

trait CuttingPlanPdfPvcAwningGuideTrait
{
    private function renderPvcPage(TCPDF $pdf, array $data, int $pageNum, int $totalPages): void
    {
        $pdf->AddPage('L', [842, 595]);
        $this->drawHeaderFooter($pdf, $pageNum, $totalPages, "INSTALAÇÃO HIDRÁULICA — RESERVATÓRIO EM 'U' NO TETO", 'Tubos e Conexões Soldáveis PVC Ø100mm (Capacidade: ~35 Litros)');

        $pvc = $data['pvc'] ?? [];
        $pvcY = 56;
        $cw = (770 - 30) / 4;

        $this->drawCard($pdf, 36, $pvcY, $cw, 56, 'CAPACIDADE DO RESERVATÓRIO', ($pvc['totalCapacityL'] ?? 35) . ' Litros', "Geometria em U sobre o teto", [14, 165, 233], [240, 249, 255]);
        $this->drawCard($pdf, 36 + $cw + 10, $pvcY, $cw, 56, 'TUBULAÇÃO PRINCIPAL', "PVC Ø " . ($pvc['diameterMm'] ?? 100) . " mm", ($pvc['totalPieces'] ?? 0) . " Tubos • " . number_format($pvc['totalLinearMeters'] ?? 0, 2, ',', '.') . "m", $this->cPrimary, [224, 242, 254]);
        $this->drawCard($pdf, 36 + 2 * $cw + 20, $pvcY, $cw, 56, 'BARRA RECOMENDADA', "1 Barra de " . ($pvc['recommendedBarOption'] ?? '6m'), "Aproveitamento ótimo > 90%", $this->cEmerald, $this->cEmeraldLight);
        $this->drawCard($pdf, 36 + 3 * $cw + 30, $pvcY, $cw, 56, 'CONEXÕES & VÁLVULAS', '2 Joelhos 90° + 2 CAPs', 'Dreno, respiro e torneira', $this->cAmber, $this->cAmberLight);

        $pvcCadY = 126;
        $pdf->SetDrawColor(...$this->cSlateBorder);
        $pdf->SetFillColor(248, 250, 252);
        $pdf->SetLineWidth(1);
        $pdf->Rect(36, $pvcCadY, 770, 110, 'DF');

        $pdf->SetFont('dejavusans', 'B', 8.5);
        $pdf->SetTextColor(...$this->cPrimaryDark);
        $pdf->Text(46, $pvcCadY + 12, 'DESENHO DE CORTE LINEAR DA BARRA DE PVC (6.000 mm)');

        $pvcRx = 46.0;
        $pvcRw = 740.0;
        $pvcRh = 22.0;
        $pvcScale = $pvcRw / 6000.0;

        $pdf->SetDrawColor(...$this->cSlateBorder);
        $pdf->SetFillColor(...$this->cWaste);
        $pdf->SetLineWidth(0.8);
        $pdf->Rect($pvcRx, $pvcCadY + 28, $pvcRw, $pvcRh, 'DF');

        $curPx = $pvcRx;
        foreach ($pvc['cutItems'] ?? [] as $cIdx => $item) {
            for ($i = 0; $i < ($item['qty'] ?? 1); $i++) {
                $sw = $item['lengthMm'] * $pvcScale;
                $pal = $this->piecePalettes[$cIdx % count($this->piecePalettes)];

                $pdf->SetDrawColor(...$pal['stroke']);
                $pdf->SetFillColor(...$pal['fill']);
                $pdf->SetLineWidth(1);
                $pdf->Rect($curPx, $pvcCadY + 28, $sw, $pvcRh, 'DF');

                $pdf->SetDrawColor(239, 68, 68);
                $pdf->SetLineWidth(1.5);
                $pdf->Line($curPx + $sw, $pvcCadY + 28, $curPx + $sw, $pvcCadY + 28 + $pvcRh);

                $pdf->SetFont('dejavusans', 'B', 7);
                $pdf->SetTextColor(...$this->cTextMain);
                $pdf->Text($curPx + 4, $pvcCadY + 32, $item['label'] ?? '');

                $pdf->SetFont('dejavusans', '', 6.5);
                $pdf->SetTextColor(...$pal['text']);
                $pdf->Text($curPx + 4, $pvcCadY + 41, "{$item['lengthMm']} mm");

                $curPx += $sw + 3 * $pvcScale;
            }
        }

        $linMeters = number_format($pvc['totalLinearMeters'] ?? 0, 2, ',', '.');
        $wasteMeters = number_format(max(0, 6.0 - ($pvc['totalLinearMeters'] ?? 0)), 2, ',', '.');
        $pdf->SetFont('dejavusans', 'B', 7.5);
        $pdf->SetTextColor(...$this->cTextMuted);
        $pdf->Text($pvcRx, $pvcCadY + 68, "• Tubos Cortados: {$linMeters} m  |  Sobra da Barra: {$wasteMeters} m (Retalho aproveitável)");

        $pTblY = 250;
        $pdf->SetFillColor(...$this->cPrimaryDark);
        $pdf->Rect(36, $pTblY, 770, 20, 'F');

        $headersPvc = [
            ['#', 42],
            ['Item / Conexão', 65],
            ['Especificação Técnica', 260],
            ['Comprimento / Bitola', 450],
            ['Quantidade', 590],
            ['Notas de Instalação', 670]
        ];
        $pdf->SetFont('dejavusans', 'B', 7.5);
        $pdf->SetTextColor(255, 255, 255);
        foreach ($headersPvc as [$th, $tx]) {
            $pdf->Text($tx, $pTblY + 5.5, $th);
        }

        $rPy = $pTblY + 22;
        foreach ($pvc['cutItems'] ?? [] as $idx => $item) {
            $bg = ($idx % 2 === 0) ? $this->cBgPage : $this->cSlateBg;
            $pdf->SetDrawColor(...$this->cSlateBorder);
            $pdf->SetFillColor(...$bg);
            $pdf->SetLineWidth(0.4);
            $pdf->Rect(36, $rPy, 770, 18, 'DF');

            $pdf->SetFont('dejavusans', '', 7);
            $pdf->SetTextColor(...$this->cTextMuted);
            $pdf->Text(42, $rPy + 5, "T" . ($idx + 1));

            $pdf->SetFont('dejavusans', 'B', 7);
            $pdf->SetTextColor(...$this->cTextMain);
            $pdf->Text(65, $rPy + 5, $item['label'] ?? '');

            $pdf->SetFont('dejavusans', '', 7);
            $pdf->SetTextColor(...$this->cTextMuted);
            $pdf->Text(260, $rPy + 5, $item['spec'] ?? '');

            $pdf->SetFont('dejavusans', 'B', 7);
            $pdf->SetTextColor(...$this->cPrimaryDark);
            $pdf->Text(450, $rPy + 5, ($item['lengthMm'] ?? 0) . ' mm');

            $pdf->SetTextColor(...$this->cAmber);
            $pdf->Text(590, $rPy + 5, ($item['qty'] ?? 1) . ' un');

            $pdf->SetFont('dejavusans', '', 6.8);
            $pdf->SetTextColor(...$this->cTextMain);
            $pdf->Text(670, $rPy + 5, $item['notes'] ?? '');

            $rPy += 18;
        }

        foreach ($pvc['fittings'] ?? [] as $idx => $fitItem) {
            $bg = ($idx % 2 === 0) ? $this->cBgPage : $this->cSlateBg;
            $pdf->SetDrawColor(...$this->cSlateBorder);
            $pdf->SetFillColor(...$bg);
            $pdf->SetLineWidth(0.4);
            $pdf->Rect(36, $rPy, 770, 18, 'DF');

            $pdf->SetFont('dejavusans', '', 7);
            $pdf->SetTextColor(...$this->cTextMuted);
            $pdf->Text(42, $rPy + 5, "C" . ($idx + 1));

            $pdf->SetFont('dejavusans', 'B', 7);
            $pdf->SetTextColor(...$this->cTextMain);
            $pdf->Text(65, $rPy + 5, $fitItem['label'] ?? '');

            $pdf->SetFont('dejavusans', '', 7);
            $pdf->SetTextColor(...$this->cTextMuted);
            $pdf->Text(260, $rPy + 5, $fitItem['spec'] ?? '');

            $pdf->SetFont('dejavusans', '', 7);
            $pdf->SetTextColor(...$this->cTextMain);
            $pdf->Text(450, $rPy + 5, "Ø " . ($pvc['diameterMm'] ?? 100) . " mm");

            $pdf->SetFont('dejavusans', 'B', 7);
            $pdf->SetTextColor(...$this->cAmber);
            $pdf->Text(590, $rPy + 5, "{$fitItem['qty']} {$fitItem['unit']}");

            $pdf->SetFont('dejavusans', '', 6.8);
            $pdf->SetTextColor(...$this->cTextMain);
            $pdf->Text(670, $rPy + 5, $fitItem['notes'] ?? '');

            $rPy += 18;
        }

        $pdf->SetFont('dejavusans', 'B', 7.5);
        $pdf->SetTextColor(...$this->cPrimaryDark);
        $pdf->Text(36, 545, 'RECOMENDAÇÃO DE MONTAGEM: Lixar as pontas dos tubos e limpar com Solução Limpadora antes de aplicar o Adesivo Plástico PVC.');
        $pdf->SetFont('dejavusans', '', 7);
        $pdf->SetTextColor(...$this->cTextMuted);
        $pdf->Text(36, 557, 'Instalar respiro superior c/ tela anti-inseto e válvula de retenção na saída inferior para garantir vazão uniforme sem vácuo.');
    }

    private function renderAwningPage(TCPDF $pdf, array $data, int $pageNum, int $totalPages): void
    {
        $awn = $data['awning'] ?? [];
        $pdf->AddPage('L', [842, 595]);
        $typeLabel = mb_strtoupper($awn['typeLabel'] ?? 'TOLDO RETRÁTIL');
        $sideLabel = $awn['sideLabel'] ?? 'Lado Passageiro';
        $this->drawHeaderFooter($pdf, $pageNum, $totalPages, "TOLDO RETRÁTIL OVERLAND — {$typeLabel}", "Ferragens e Plano de Corte Linear dos Perfis de Alumínio  •  {$sideLabel}");

        $awnY = 56;
        $cw = (770 - 30) / 4;

        $modTitle = str_contains($awn['typeLabel'] ?? '', '270') ? 'Asa de Morcego 270°' : 'Toldo Traseiro';
        $this->drawCard($pdf, 36, $awnY, $cw, 56, 'MODELO & FIXAÇÃO', $modTitle, $sideLabel, $this->cAmber, $this->cAmberLight);
        $this->drawCard($pdf, 36 + $cw + 10, $awnY, $cw, 56, 'PERFIS DE ALUMÍNIO', ($awn['totalProfilePieces'] ?? 0) . ' Cortes', number_format($awn['totalLinearMeters'] ?? 0, 2, ',', '.') . " m  •  {$awn['profilesWeightKg']} kg", $this->cPrimary, [224, 242, 254]);
        $this->drawCard($pdf, 36 + 2 * $cw + 20, $awnY, $cw, 56, 'BARRAS COMERCIAIS', count($awn['plan6m'] ?? []) . ' Barras de 6m', "Recomendado: Barras " . ($awn['recommendedBarOption'] ?? '6m'), $this->cEmerald, $this->cEmeraldLight);
        $this->drawCard($pdf, 36 + 3 * $cw + 30, $awnY, $cw, 56, 'PESO TOTAL CONJUNTO', ($awn['totalAwningWeightKg'] ?? 0) . ' kg Total', "Perfis: {$awn['profilesWeightKg']}kg | Ferragens: {$awn['fittingsWeightKg']}kg", [168, 85, 247], [250, 245, 255]);

        $awnCadY = 124;
        $pdf->SetDrawColor(...$this->cSlateBorder);
        $pdf->SetFillColor(248, 250, 252);
        $pdf->SetLineWidth(1);
        $pdf->Rect(36, $awnCadY, 770, 114, 'DF');

        $pdf->SetFont('dejavusans', 'B', 8.5);
        $pdf->SetTextColor(...$this->cPrimaryDark);
        $pdf->Text(46, $awnCadY + 10, 'DESENHO DE CORTE LINEAR DAS BARRAS DE ALUMÍNIO (BARRAS COMERCIAIS DE 6.000 mm)');

        $barYOffset = $awnCadY + 24;
        $scaleAwn = 740 / 6000.0;

        foreach ($awn['plan6m'] ?? [] as $bIdx => $bar) {
            $rx0 = 46.0;
            $rw = 740.0;
            $rh = 14.0;

            $pdf->SetDrawColor(...$this->cSlateBorder);
            $pdf->SetFillColor(...$this->cWaste);
            $pdf->SetLineWidth(0.8);
            $pdf->Rect($rx0, $barYOffset, $rw, $rh, 'DF');

            $cx = $rx0;
            foreach ($bar['segments'] ?? [] as $cIdx => $seg) {
                if (!empty($seg['isWaste'])) {
                    continue;
                }
                $segW = $seg['lengthMm'] * $scaleAwn;
                $pal = $this->piecePalettes[$cIdx % count($this->piecePalettes)];

                $pdf->SetDrawColor(...$pal['stroke']);
                $pdf->SetFillColor(...$pal['fill']);
                $pdf->SetLineWidth(0.8);
                $pdf->Rect($cx, $barYOffset, $segW, $rh, 'DF');

                $pdf->SetDrawColor(239, 68, 68);
                $pdf->SetLineWidth(1.2);
                $pdf->Line($cx + $segW, $barYOffset, $cx + $segW, $barYOffset + $rh);

                if ($segW > 26) {
                    $lbl = $seg['label'] ?? '';
                    if (mb_strlen($lbl) > 16) {
                        $lbl = mb_substr($lbl, 0, 14) . '..';
                    }
                    $pdf->SetFont('dejavusans', '', 5.2);
                    $pdf->SetTextColor(...$this->cTextMain);
                    $pdf->Text($cx + 2, $barYOffset + 2, $lbl);

                    $pdf->SetFont('dejavusans', 'B', 5.2);
                    $pdf->SetTextColor(...$pal['text']);
                    $pdf->Text($cx + 2, $barYOffset + 7.5, "{$seg['lengthMm']}mm");
                }

                $cx += $segW + 3 * $scaleAwn;
            }

            $pdf->SetFont('dejavusans', 'B', 6.5);
            $pdf->SetTextColor(...$this->cPrimaryDark);
            $pdf->Text($rx0 + $rw - 60, $barYOffset + 3, sprintf("B#%d: %.0f%%", $bIdx + 1, $bar['efficiencyPct'] ?? 0));

            $barYOffset += 20;
        }

        $tblY = $awnCadY + 122;

        $pdf->SetFillColor(...$this->cPrimaryDark);
        $pdf->Rect(36, $tblY, 410, 20, 'F');
        $pdf->SetFont('dejavusans', 'B', 7.2);
        $pdf->SetTextColor(255, 255, 255);
        $pdf->Text(42, $tblY + 5.5, 'Peça / Perfil de Alumínio');
        $pdf->Text(230, $tblY + 5.5, 'Perfil Comercial');
        $pdf->Text(330, $tblY + 5.5, 'Compr.');
        $pdf->Text(380, $tblY + 5.5, 'Qtd');

        $ry1 = $tblY + 20;
        foreach ($awn['profileItems'] ?? [] as $idx => $pItem) {
            $bg = ($idx % 2 === 0) ? $this->cBgPage : $this->cSlateBg;
            $pdf->SetDrawColor(...$this->cSlateBorder);
            $pdf->SetFillColor(...$bg);
            $pdf->SetLineWidth(0.4);
            $pdf->Rect(36, $ry1, 410, 17, 'DF');

            $pdf->SetFont('dejavusans', 'B', 6.5);
            $pdf->SetTextColor(...$this->cTextMain);
            $pdf->Text(42, $ry1 + 4.5, mb_substr($pItem['label'] ?? '', 0, 26));

            $pdf->SetFont('dejavusans', '', 6.2);
            $pdf->SetTextColor(...$this->cTextMuted);
            $pdf->Text(230, $ry1 + 4.5, mb_substr($pItem['spec'] ?? '', 0, 20));

            $pdf->SetFont('dejavusans', 'B', 6.5);
            $pdf->SetTextColor(...$this->cPrimaryDark);
            $pdf->Text(330, $ry1 + 4.5, ($pItem['lengthMm'] ?? 0) . 'mm');

            $pdf->SetTextColor(...$this->cAmber);
            $pdf->Text(385, $ry1 + 4.5, ($pItem['qty'] ?? 1) . ' un');

            $ry1 += 17;
        }

        $pdf->SetFillColor(109, 40, 217);
        $pdf->Rect(454, $tblY, 352, 20, 'F');
        $pdf->SetFont('dejavusans', 'B', 7.2);
        $pdf->SetTextColor(255, 255, 255);
        $pdf->Text(460, $tblY + 5.5, 'Ferragens, Mancais & Parafusos');
        $pdf->Text(660, $tblY + 5.5, 'Material');
        $pdf->Text(750, $tblY + 5.5, 'Qtd');

        $ry2 = $tblY + 20;
        foreach ($awn['fittings'] ?? [] as $idx => $fitItem) {
            $bg = ($idx % 2 === 0) ? $this->cBgPage : $this->cSlateBg;
            $pdf->SetDrawColor(...$this->cSlateBorder);
            $pdf->SetFillColor(...$bg);
            $pdf->SetLineWidth(0.4);
            $pdf->Rect(454, $ry2, 352, 17, 'DF');

            $pdf->SetFont('dejavusans', 'B', 6.5);
            $pdf->SetTextColor(...$this->cTextMain);
            $pdf->Text(460, $ry2 + 4.5, mb_substr($fitItem['label'] ?? '', 0, 30));

            $pdf->SetFont('dejavusans', '', 6.2);
            $pdf->SetTextColor(...$this->cTextMuted);
            $pdf->Text(660, $ry2 + 4.5, mb_substr($fitItem['material'] ?? '', 0, 16));

            $pdf->SetFont('dejavusans', 'B', 6.5);
            $pdf->SetTextColor(...$this->cAmber);
            $pdf->Text(755, $ry2 + 4.5, "{$fitItem['qty']} {$fitItem['unit']}");

            $ry2 += 17;
        }

        $pdf->SetFont('dejavusans', 'B', 7.2);
        $pdf->SetTextColor(...$this->cPrimaryDark);
        $pdf->Text(36, 550, 'RECOMENDAÇÃO OVERLAND: Lubrificante de Teflon (PTFE) nas buchas do pivô central 270°. Em ventos > 35 km/h, ancorar com estacas.');
    }

    private function renderWorkshopGuidePage(TCPDF $pdf, array $data, int $pageNum, int $totalPages): void
    {
        $pdf->AddPage('L', [842, 595]);
        $this->drawHeaderFooter($pdf, $pageNum, $totalPages, 'GUIA DE OFICINA — SEQUÊNCIA DE CORTE, REFILO & MONTAGEM', 'Recomendações Práticas para Marceneiros, Serralheiros e Construtores');

        $steps = [
            [
                'PASSO 1: ESQUADREJAMENTO & REFILO DAS CHAPAS',
                "Antes de efetuar qualquer corte interno, execute o refilo de 10 mm em todo o perímetro da chapa de compensado naval de 2440 × 1220 mm. Isso elimina avarias de transporte, amassados e imperfeições de borda, garantindo que os ângulos de 90° estejam perfeitamente calibrados."
            ],
            [
                'PASSO 2: EXECUÇÃO DOS CORTES GUILHOTINA PRIMÁRIOS',
                "Seguindo o diagrama de corte de cada folha, execute primeiro os cortes longitudinais de ponta a ponta (cortes guilhotina primários). Eles dividem a chapa em faixas principais. Jamais tente cortar peças isoladas no meio da chapa sem respeitar a linha de passagem da serra."
            ],
            [
                'PASSO 3: CORTES SECUNDÁRIOS & SEPARAÇÃO INDIVIDUAL',
                "Com as faixas primárias cortadas, use o batente paralelo da esquadrejadeira regulado na cota exata da peça para fazer os cortes secundários. Sempre corte as peças maiores primeiro e guarde as sobras/retalhos devidamente identificados para peças menores posteriores."
            ],
            [
                'PASSO 4: FURAÇÕES PASSANTES CNC & ALÍVIO DE PESO',
                "Para os tampos do estrado da cama que possuem furação passante de alívio e ventilação: utilize uma Broca Forstner Ø 40 mm em furadeira de bancada ou centro de usinagem CNC com espaçamento de 85 mm. Isso previne o acúmulo de umidade sob o colchão de espuma D33."
            ],
            [
                'PASSO 5: RECORTE ESPECIAL DO ARMÁRIO AÉREO NA ESPUMA',
                "O corte em degrau do bloco de espuma D33 deve ser realizado após cortar o bloco nas medidas retangulares totais (1200 × 600 mm). Trace o encaixe com caneta marcadora e use a faca elétrica bem apoiada sobre guia de alumínio com ângulo rigorosamente vertical (90°)."
            ],
            [
                'PASSO 6: TRATAMENTO DAS BORDAS & IMPERMEABILIZAÇÃO',
                "Aplique fita de borda PVC 1,0 mm nas faces expostas dos módulos com cola PUR à prova d'água. Em seguida, aplique 1 demão de selador náutico e 2 demãos de verniz PU marítimo fosco/acetinado em todas as faces de compensado para imunização contra umidade e condensação veicular."
            ]
        ];

        $gy = 60;
        foreach ($steps as [$sTitle, $sDesc]) {
            $pdf->SetDrawColor(...$this->cSlateBorder);
            $pdf->SetFillColor(...$this->cSlateBg);
            $pdf->SetLineWidth(0.8);
            $pdf->Rect(36, $gy, 770, 70, 'DF');

            $pdf->SetFillColor(...$this->cPrimary);
            $pdf->Rect(36, $gy, 6, 70, 'F');

            $pdf->SetFont('dejavusans', 'B', 8.5);
            $pdf->SetTextColor(...$this->cPrimaryDark);
            $pdf->Text(50, $gy + 8, $sTitle);

            $pdf->SetFont('dejavusans', '', 7.3);
            $pdf->SetTextColor(...$this->cTextMain);
            $pdf->SetXY(50, $gy + 22);
            $pdf->MultiCell(748, 12, $sDesc, 0, 'L', false);

            $gy += 76;
        }
    }
}
