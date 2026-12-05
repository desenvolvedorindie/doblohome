export interface WaterPumpPreset {
  id: string;
  name: string;
  brand: string;
  model: string;
  voltage: number;
  flowLpm: number;
  pressurePsi: number;
  nominalAmps: number;
  maxAmps: number;
  watts: number;
  dimensionsMm: {
    width: number;
    height: number;
    depth: number;
  };
  weightKg: number;
  features?: string[];
  description?: string;
  isDefault?: boolean;
}
