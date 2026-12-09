export interface ShowerTentConfig {
  enabled: boolean;          // Banheiro dobrável instalado no lado oposto ao toldo
  widthMm: number;           // Largura da bolsa / cabine no rack (800mm a 1200mm)
  extensionMm: number;       // Comprimento dos 2 braços dobráveis (800mm a 1200mm)
  isOpen: boolean;           // Aberto / fechado na bolsa
  openProgress?: number;     // Progresso de abertura de 0.0 (na bolsa) a 1.0 (braços abertos a 90°)
  fabricColor: string;       // Cor da lona opaca impermeável
  hideCover?: boolean;       // Oculta a capa/bolsa para inspecionar pivôs e braços dobrados
  side?: 'auto' | 'passenger' | 'driver'; // Lado de montagem no rack ('auto' = oposto ao toldo)
  offsetZMm?: number;        // Deslocamento longitudinal no rack em mm (+ dianteira / - traseira)
}
