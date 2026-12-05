export type AwningType = 'rear' | 'batwing_270';
export type AwningSide = 'passenger' | 'driver' | 'rear';
export type AwningFabricPattern = 'continuous' | 'batwing_sectors';

export interface AwningConfig {
  enabled: boolean;          // Toldo instalado no rack de teto
  type: AwningType;          // Toldo Reto ('rear') vs Asa de Morcego 270° ('batwing_270')
  side: AwningSide;          // Posição de montagem no rack ('passenger', 'driver' ou 'rear')
  lengthMm: number;          // Comprimento/Largura da bolsa no rack (1400mm a 2400mm)
  extensionMm: number;       // Profundidade/Extensão da lona aberta (1200mm a 2500mm)
  isOpen: boolean;           // Aberto / estendido cobrindo acampamento
  openProgress?: number;     // Progresso de abertura de 0.0 a 1.0 (abertura progressiva via slider)
  fabricColor: string;       // Cor da lona impermeável (ex: '#c2b280', '#374151', '#4b5320', '#18181b')
  fabricPattern?: AwningFabricPattern; // Padrão de corte do tecido: 'continuous' (Corte Inteiro Monobloco) ou 'batwing_sectors' (5 Gomos)
  hideCover?: boolean;       // Oculta a capa/estojo do toldo no 3D para inspecionar pivô, rolimãs e suportes
}
