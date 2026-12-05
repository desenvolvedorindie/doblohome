export interface InverterPreset {
  id: string;
  name: string;
  brand: string;
  model: string;
  dcVoltage: number; // Tensão nominal DC (ex: 12.8V)
  acVoltage: number; // Tensão de saída AC (ex: 220V ou 127V)
  continuousWatts: number; // Potência contínua (ex: 2000W)
  peakWatts: number; // Potência de pico (ex: 4000W)
  maxInputAmps: number; // Corrente máxima de entrada DC (ex: 237A)
  nominalOutputAmps: number; // Corrente nominal de saída AC (ex: 9.1A)
  peakOutputAmps: number; // Corrente de pico de saída AC (ex: 18.2A)
  efficiencyPct: number; // Eficiência (%) ex: 92
  recommendedWireMm2: number; // Bitola recomendada entrada DC (ex: 70mm²)
  recommendedFuseAmps: number; // Fusível/disjuntor recomendado entrada DC (ex: 250A)
  waveform: 'Senoidal Pura' | 'Onda Modificada';
  dimensionsMm: {
    width: number;  // L (mm) - X
    height: number; // A (mm) - Y
    depth: number;  // P (mm) - Z
  };
  weightKg: number;
  features?: string[];
  description?: string;
  isDefault?: boolean;
}
