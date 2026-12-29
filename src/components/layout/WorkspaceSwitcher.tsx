import React, { useRef, useEffect } from 'react';
import {
  Settings,
  LayoutGrid,
  Car,
  Blocks,
  Scissors,
  Ruler,
  Zap,
  BatteryCharging,
  Droplets,
  Wrench,
  Scale,
  ShoppingCart,
  ClipboardList,
  Hammer,
  PlayCircle,
  type LucideIcon,
} from 'lucide-react';
import { useSolar } from '../../context/SolarContext';
import { ViewMode } from '../../types';

const WORKSPACES: Array<{ id: ViewMode; label: string; title: string; Icon: LucideIcon }> = [
  {
    id: 'project_config',
    label: '1. Configuração',
    title: 'Configurações do Projeto: Proprietários, Valor do Veículo e Ano',
    Icon: Settings,
  },
  {
    id: 'internal_boxes',
    label: '2. Módulos',
    title: 'Planejamento do Grid Interno, Módulos Camper e Teto/Forro',
    Icon: LayoutGrid,
  },
  {
    id: 'assembled',
    label: '3. Doblò',
    title: 'Visualização 3D Completa da Fiat Doblò e Rack Solar Retrátil',
    Icon: Car,
  },
  {
    id: 'bars_lineup',
    label: '4. Peças 3D',
    title: 'Bancada 3D de Peças em Tela Cheia (Madeira, Metalon, Espumas, PVC e Cortiça)',
    Icon: Blocks,
  },
  {
    id: 'cutting_plan',
    label: '5. Plano de Corte',
    title: 'Otimizador de Plano de Corte 2D em Tela Cheia (Chapas, Barras e Usinagem)',
    Icon: Scissors,
  },
  {
    id: 'technical_drawing',
    label: '6. Prancha Técnica',
    title: 'Prancha de Desenho Técnico Mecânico 2D (Folha ABNT com Vistas CAD, Cotas e Detalhes)',
    Icon: Ruler,
  },
  {
    id: 'electrical_planar',
    label: '7. Elétrica',
    title: 'Esquemático Elétrico Planar (DC/AC, Fusíveis, Cabos)',
    Icon: Zap,
  },
  {
    id: 'consumption',
    label: '8. Consumo',
    title: 'Calculadora de Consumo Diário & Balanço Energético',
    Icon: BatteryCharging,
  },
  {
    id: 'hydraulic_planar',
    label: '9. Hidráulica',
    title: 'Esquemático Hidráulico Planar (Água Fria, Quente, Cinza)',
    Icon: Droplets,
  },
  {
    id: 'module_wiring',
    label: '10. Montagem',
    title: 'Editor de Instalação nas Paredes dos Módulos e Armários Aéreos, Barramentos e Saídas de Fio',
    Icon: Wrench,
  },
  {
    id: 'weights',
    label: '11. Pesos & Cargas',
    title: 'Balanço de Peso Total e Distribuição de Carga da Fiat Doblò',
    Icon: Scale,
  },
  {
    id: 'purchases',
    label: '12. Compras',
    title: 'Lista de Compras, Orçamento e Controle de Itens do Projeto',
    Icon: ShoppingCart,
  },
  {
    id: 'execution_plan',
    label: '13. Plano de Execução',
    title: 'Passo a Passo Completo de Construção do Motorhome (Checklist de Obra)',
    Icon: ClipboardList,
  },
  {
    id: 'tools',
    label: '14. Ferramentas',
    title: 'Lista de Ferramentas Necessárias para Montagem do Motorhome',
    Icon: Hammer,
  },
  {
    id: 'guide_3d',
    label: '15. Guia 3D',
    title: 'Guia 3D Interativo com Narração e Animações das Etapas',
    Icon: PlayCircle,
  },
];

export const WorkspaceSwitcher: React.FC = () => {
  const { viewMode, setViewMode } = useSolar();
  const barRef = useRef<HTMLDivElement>(null);
  const tabsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const updateCenter = () => {
      if (!tabsRef.current || !barRef.current) return;
      const parentRect = barRef.current.getBoundingClientRect();
      const windowCenter = window.innerWidth / 2;
      const parentCenter = parentRect.left + parentRect.width / 2;
      const offset = windowCenter - parentCenter;
      tabsRef.current.style.transform = `translateX(${offset}px)`;
    };

    updateCenter();
    window.addEventListener('resize', updateCenter);
    const observer = new ResizeObserver(updateCenter);
    if (barRef.current) observer.observe(barRef.current);
    observer.observe(document.body);

    return () => {
      window.removeEventListener('resize', updateCenter);
      observer.disconnect();
    };
  }, []);

  return (
    <div
      ref={barRef}
      className="ide-workspace-switcher"
      style={{ overflowX: 'auto', scrollbarWidth: 'none' }}
    >
      <div ref={tabsRef} className="ide-workspace-pill-group">
        {WORKSPACES.map((ws) => {
          const isActive = viewMode === ws.id;
          const Icon = ws.Icon;
          return (
            <button
              key={ws.id}
              type="button"
              onClick={() => setViewMode(ws.id)}
              title={ws.title}
              className={`ide-workspace-pill-btn ${isActive ? 'active' : ''}`}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
            >
              <Icon size={13} strokeWidth={2} style={{ flexShrink: 0, opacity: isActive ? 1 : 0.85 }} />
              <span>{ws.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
