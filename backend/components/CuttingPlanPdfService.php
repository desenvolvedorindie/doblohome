<?php

namespace app\components;

use TCPDF;

/**
 * Serviço de Geração Profissional do Plano de Corte e Desenhos Técnicos em PDF.
 * Desenvolvido em PHP com TCPDF para o projeto Fiat Doblò Campervan & Sistema Solar 3D.
 */
class CuttingPlanPdfService
{
    use CuttingPlanPdfWoodPagesTrait;
    use CuttingPlanPdfUpholsteryMetalTrait;
    use CuttingPlanPdfPvcAwningGuideTrait;

    // Cores Principais (RGB 0-255)
    private array $cBgPage = [255, 255, 255];
    private array $cTextMain = [15, 23, 42];     // Slate 900
    private array $cTextMuted = [100, 116, 139]; // Slate 500
    private array $cPrimary = [2, 132, 199];     // Sky 600
    private array $cPrimaryDark = [3, 105, 161]; // Sky 700
    private array $cAmber = [217, 119, 6];       // Amber 600
    private array $cAmberLight = [254, 243, 199];// Amber 100
    private array $cEmerald = [5, 150, 105];     // Emerald 600
    private array $cEmeraldLight = [209, 250, 229];// Emerald 100
    private array $cSlateBorder = [203, 213, 225];// Slate 300
    private array $cSlateBg = [248, 250, 252];   // Slate 50
    private array $cSheetBg = [241, 245, 249];   // Slate 100
    private array $cSheetBorder = [51, 65, 85];  // Slate 700
    private array $cRefilo = [234, 88, 12];      // Orange 600
    private array $cWaste = [226, 232, 240];     // Slate 200

    private array $piecePalettes = [
        ['fill' => [224, 242, 254], 'stroke' => [2, 132, 199],  'text' => [3, 105, 161]],
        ['fill' => [209, 250, 229], 'stroke' => [5, 150, 105],  'text' => [4, 120, 87]],
        ['fill' => [254, 243, 199], 'stroke' => [217, 119, 6],  'text' => [180, 83, 9]],
        ['fill' => [237, 233, 254], 'stroke' => [124, 58, 237], 'text' => [109, 40, 217]],
        ['fill' => [254, 226, 226], 'stroke' => [225, 29, 72],  'text' => [190, 18, 60]],
        ['fill' => [207, 250, 254], 'stroke' => [8, 145, 178],  'text' => [14, 116, 144]],
        ['fill' => [254, 249, 195], 'stroke' => [202, 138, 4],  'text' => [161, 98, 7]],
        ['fill' => [241, 245, 249], 'stroke' => [71, 85, 105],  'text' => [51, 65, 85]],
    ];

    /**
     * Gera o documento técnico completo em PDF a partir dos dados estruturados.
     */
    public function generate(array $data, ?string $outputPath = null): string
    {
        $pdf = new TCPDF('L', 'pt', [842, 595], true, 'UTF-8', false);
        $pdf->SetCreator('Fiat Doblò Campervan CAD/CAM');
        $pdf->SetAuthor('Sistema Doblo Solar');
        $pdf->SetTitle('Plano de Corte Executivo & Desenho Técnico dos Cortes');
        $pdf->setPrintHeader(false);
        $pdf->setPrintFooter(false);
        $pdf->SetMargins(0, 0, 0);
        $pdf->SetAutoPageBreak(false, 0);

        $woodSheetsCount = 0;
        if (!empty($data['wood']['cuttingPlans'])) {
            foreach ($data['wood']['cuttingPlans'] as $cp) {
                $woodSheetsCount += count($cp['sheets'] ?? []);
            }
        }
        $hasAwning = !empty($data['awning']['enabled']);
        $totalPages = 2 + $woodSheetsCount + 1 + 2 + 1 + ($hasAwning ? 1 : 0) + 1;

        $pageNum = 1;

        $this->renderCoverPage($pdf, $data, $pageNum, $totalPages, $woodSheetsCount);
        $pageNum++;

        $this->renderWoodBomPage($pdf, $data, $pageNum, $totalPages);
        $pageNum++;

        $this->renderWoodSheetPages($pdf, $data, $pageNum, $totalPages, $woodSheetsCount);

        $this->renderUpholsteryPage($pdf, $data, $pageNum, $totalPages);
        $pageNum++;

        $this->renderMetalPages($pdf, $data, $pageNum, $totalPages);

        $this->renderPvcPage($pdf, $data, $pageNum, $totalPages);
        $pageNum++;

        if ($hasAwning) {
            $this->renderAwningPage($pdf, $data, $pageNum, $totalPages);
            $pageNum++;
        }

        $this->renderWorkshopGuidePage($pdf, $data, $pageNum, $totalPages);

        if ($outputPath) {
            $pdf->Output($outputPath, 'F');
            return file_get_contents($outputPath);
        }

        return $pdf->Output('', 'S');
    }

    private function drawHeaderFooter(TCPDF $pdf, int $pageNum, int $totalPages, string $title, ?string $subtitle = null): void
    {
        $w = 842.0;
        $h = 595.0;

        $pdf->SetFillColor(...$this->cPrimary);
        $pdf->Rect(0, 0, $w, 4, 'F');

        $pdf->SetDrawColor(...$this->cSlateBorder);
        $pdf->SetLineWidth(0.8);
        $pdf->Line(36, 46, $w - 36, 46);
        $pdf->Line(36, $h - 30, $w - 36, $h - 30);

        $pdf->SetFont('dejavusans', 'B', 8);
        $pdf->SetTextColor(...$this->cPrimaryDark);
        $pdf->Text(36, 16, 'FIAT DOBLÒ CAMPERVAN • SISTEMA SOLAR 3D');

        $pdf->SetFont('dejavusans', 'B', 11);
        $pdf->SetTextColor(...$this->cTextMain);
        $pdf->Text(36, 28, $title);

        if ($subtitle) {
            $pdf->SetFont('dejavusans', '', 8.5);
            $pdf->SetTextColor(...$this->cTextMuted);
            $pdf->Text(280, 29, '|  ' . $subtitle);
        }

        $footerLeft = 'Projeto Executivo de Marcenaria, Serralheria & Hidráulica • Tolerância: ±1mm (Madeira/Metal), ±5mm (Espuma) • Kerf: 3mm';
        $pdf->SetFont('dejavusans', '', 7.5);
        $pdf->SetTextColor(...$this->cTextMuted);
        $pdf->Text(36, $h - 22, $footerLeft);

        $pdf->SetFont('dejavusans', 'B', 8);
        $pdf->SetTextColor(...$this->cTextMain);
        $pdf->Text($w - 110, $h - 22, "Página {$pageNum} de {$totalPages}");
    }

    private function drawCard(
        TCPDF $pdf,
        float $x,
        float $y,
        float $w,
        float $h,
        string $title,
        string $value,
        ?string $subtext = null,
        array $borderCol = [203, 213, 225],
        array $bgCol = [248, 250, 252]
    ): void {
        $pdf->SetDrawColor(...$borderCol);
        $pdf->SetFillColor(...$bgCol);
        $pdf->SetLineWidth(1);
        $pdf->Rect($x, $y, $w, $h, 'DF');

        $pdf->SetFont('dejavusans', 'B', 8);
        $pdf->SetTextColor(...$this->cTextMuted);
        $pdf->Text($x + 10, $y + 8, $title);

        $pdf->SetFont('dejavusans', 'B', 14);
        $pdf->SetTextColor(...$this->cTextMain);
        $pdf->Text($x + 10, $y + 22, $value);

        if ($subtext) {
            $pdf->SetFont('dejavusans', '', 7.2);
            $pdf->SetTextColor(...$this->cTextMuted);
            $pdf->Text($x + 10, $y + 40, $subtext);
        }
    }

    private function renderCoverPage(TCPDF $pdf, array $data, int $pageNum, int $totalPages, int $woodSheetsCount): void
    {
        $pdf->AddPage('L', [842, 595]);
        $this->drawHeaderFooter($pdf, $pageNum, $totalPages, 'RESUMO EXECUTIVO & ESPECIFICAÇÕES TÉCNICAS');

        $pdf->SetDrawColor(...$this->cPrimary);
        $pdf->SetFillColor(240, 249, 255);
        $pdf->SetLineWidth(1.2);
        $pdf->Rect(36, 56, 770, 99, 'DF');

        $pdf->SetFillColor(...$this->cPrimary);
        $pdf->Rect(36, 56, 8, 99, 'F');

        $proj = $data['project'] ?? [];
        $pdf->SetFont('dejavusans', 'B', 9.5);
        $pdf->SetTextColor(...$this->cPrimaryDark);
        $pdf->Text(58, 68, 'PROJETO EXECUTIVO DE CORTE & FABRICAÇÃO');

        $pdf->SetFont('dejavusans', 'B', 18);
        $pdf->SetTextColor(...$this->cTextMain);
        $pdf->Text(58, 84, 'Plano de Corte Otimizado & Desenho dos Cortes');

        $pdf->SetFont('dejavusans', 'B', 10.5);
        $pdf->SetTextColor(...$this->cAmber);
        $pdf->Text(58, 108, 'Layout: ' . ($proj['presetName'] ?? 'Personalizado'));

        $vehicle = $proj['vehicle'] ?? 'Fiat Doblò Campervan';
        $date = $proj['date'] ?? date('d/m/Y');
        $pdf->SetFont('dejavusans', '', 8.5);
        $pdf->SetTextColor(...$this->cTextMuted);
        $pdf->Text(58, 126, "Veículo: {$vehicle}  •  Data: {$date}  •  Versão: 2.0 (CAD/CAM Integrado)");

        $cw = (770 - 30) / 4;
        $cy = 166;

        $wood = $data['wood'] ?? [];
        $uph = $data['upholstery'] ?? [];
        $metal = $data['metal'] ?? [];
        $pvc = $data['pvc'] ?? [];

        $wPieces = $wood['totalPieces'] ?? 0;
        $wArea = number_format($wood['totalAreaM2'] ?? 0, 2, ',', '.');
        $wSheets = $wood['standardSheets'] ?? 0;
        $this->drawCard($pdf, 36, $cy, $cw, 64, 'MARCENARIA (COMPENSADO)', "{$wPieces} Peças", "{$wArea} m²  •  {$wSheets} Chapas 2440×1220", $this->cAmber, $this->cAmberLight);

        $uPieces = $uph['totalPieces'] ?? 0;
        $uArea = number_format($uph['totalAreaM2'] ?? 0, 2, ',', '.');
        $uVol = round($uph['totalVolumeLiters'] ?? 0);
        $this->drawCard($pdf, 36 + $cw + 10, $cy, $cw, 64, 'ESTOFARIA (ESPUMA D33)', "{$uPieces} Almofadas", "{$uArea} m²  •  {$uVol} Litros Espuma", $this->cPrimary, [224, 242, 254]);

        $mPieces = $metal['totalPieces'] ?? 0;
        $mMeters = number_format($metal['totalMeters'] ?? 0, 1, ',', '.');
        $mBars = $metal['totalBars6m'] ?? 0;
        $this->drawCard($pdf, 36 + 2 * $cw + 20, $cy, $cw, 64, 'SERRALHERIA (METAX/T-SLOT)', "{$mPieces} Perfis", "{$mMeters} m lineares  •  {$mBars} Barras 6m", $this->cEmerald, $this->cEmeraldLight);

        $pCap = $pvc['totalCapacityL'] ?? 35;
        $pDiam = $pvc['diameterMm'] ?? 100;
        $pPieces = $pvc['totalPieces'] ?? 0;
        $pMeters = number_format($pvc['totalLinearMeters'] ?? 0, 2, ',', '.');
        $this->drawCard($pdf, 36 + 3 * $cw + 30, $cy, $cw, 64, 'HIDRÁULICA (RESERVATÓRIO)', "{$pCap} Litros (U)", "{$pPieces} Tubos Ø{$pDiam}mm  •  {$pMeters} m", [14, 165, 233], [240, 249, 255]);

        $colW = (770 - 16) / 2;
        $col1X = 36;
        $col2X = 36 + $colW + 16;
        $tblY = 242;

        $pdf->SetDrawColor(...$this->cSlateBorder);
        $pdf->SetFillColor(...$this->cSlateBg);
        $pdf->SetLineWidth(1);
        $pdf->Rect($col1X, $tblY, $colW, 300, 'DF');

        $pdf->SetFillColor(241, 245, 249);
        $pdf->Rect($col1X, $tblY, $colW, 28, 'DF');

        $pdf->SetFont('dejavusans', 'B', 9);
        $pdf->SetTextColor(...$this->cTextMain);
        $pdf->Text($col1X + 12, $tblY + 8, 'PARÂMETROS TÉCNICOS DE CORTE & OFICINA');

        $params = [
            ['Espessura de Corte da Serra (Kerf Madeira):', '3,0 mm (Disco Trapezoidal / Widea)'],
            ['Refilo Periférico Obrigatório (Margem):', '10,0 mm nas 4 bordas da chapa bruta'],
            ['Chapa Padrão de Compensado Naval:', '2.440 mm × 1.220 mm (Área: 2,977 m²)'],
            ['Chapa Padrão de MDF Branco Ultra:', '2.750 mm × 1.830 mm (Área: 5,032 m²)'],
            ['Bloco Comercial de Espuma D33:', '1.900 mm × 1.400 mm (Densidade 33 Real)'],
            ['Comprimento Comercial das Barras:', '6.000 mm (Perfis Alumínio / Metalon / PVC)'],
            ['Kerf de Corte Metálico / Disco Abrasivo:', '3,0 mm (Serra Policorte / Esquadrejadeira)'],
            ['Furações de Alívio e Ventilação CNC:', 'Broca Forstner Ø 40 mm (Passo 85 mm)'],
            ['Acabamento das Bordas de Madeira:', 'Fita de Borda PVC 1,0 mm c/ cola PUR'],
            ['Impermeabilização da Madeira:', 'Seladora + 2 demãos de Verniz PU Náutico'],
            ['Soldagem da Estrutura Metálica:', 'MIG/MAG ou TIG (Cordão contínuo nas quinas)'],
        ];

        $py = $tblY + 38;
        foreach ($params as [$label, $val]) {
            $pdf->SetFont('dejavusans', 'B', 7.5);
            $pdf->SetTextColor(...$this->cTextMain);
            $pdf->Text($col1X + 12, $py, $label);

            $pdf->SetFont('dejavusans', '', 7.5);
            $pdf->SetTextColor(...$this->cPrimaryDark);
            $pdf->Text($col1X + 195, $py, $val);

            $py += 23;
        }

        $pdf->SetDrawColor(...$this->cSlateBorder);
        $pdf->SetFillColor(...$this->cSlateBg);
        $pdf->SetLineWidth(1);
        $pdf->Rect($col2X, $tblY, $colW, 300, 'DF');

        $pdf->SetFillColor(241, 245, 249);
        $pdf->Rect($col2X, $tblY, $colW, 28, 'DF');

        $pdf->SetFont('dejavusans', 'B', 9);
        $pdf->SetTextColor(...$this->cTextMain);
        $pdf->Text($col2X + 12, $tblY + 8, 'ÍNDICE GERAL DO DOCUMENTO');

        $tocItems = [
            ['Página 1', 'Resumo Executivo, Metadados e Parâmetros de Oficina'],
            ['Página 2', 'Lista Geral de Peças de Marcenaria (Bill of Materials)'],
            ["Páginas 3 a " . (2 + $woodSheetsCount), "Desenhos Técnicos das {$woodSheetsCount} Chapas de Madeira (Guilhotina 2D)"],
            ["Página " . (3 + $woodSheetsCount), 'Estofaria & Colchão: Lista de Almofadas & Desenho do Bloco D33'],
            ["Página " . (4 + $woodSheetsCount), 'Serralheria: Perfis T-Slot 40x40 e 30x30 (Corte Linear 1D)'],
            ["Página " . (5 + $woodSheetsCount), 'Serralheria: Trilhos Telescópicos, Sapatas e Juntas Soldadas'],
            ["Página " . (6 + $woodSheetsCount), 'Hidráulica: Tubos PVC Ø100mm, Conexões e Esquema do Reservatório'],
            ["Página " . (7 + $woodSheetsCount), 'Guia de Oficina: Sequência de Corte, Refilo e Montagem'],
        ];

        $py = $tblY + 42;
        foreach ($tocItems as [$pg, $desc]) {
            $pdf->SetFont('dejavusans', 'B', 8);
            $pdf->SetTextColor(...$this->cAmber);
            $pdf->Text($col2X + 14, $py, $pg);

            $pdf->SetFont('dejavusans', '', 7.8);
            $pdf->SetTextColor(...$this->cTextMain);
            $pdf->Text($col2X + 78, $py, $desc);

            $py += 28;
        }
    }
}
