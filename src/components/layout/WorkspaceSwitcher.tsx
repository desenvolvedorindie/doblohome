import React, { useRef, useEffect } from 'react';
import { useSolar } from '../../context/SolarContext';
import { ViewMode } from '../../types';

const WORKSPACES: Array<{ id: ViewMode; label: string; title: string }> = [
  {
    id: 'project_config',
    label: '1. Configuração',
    title: 'Configurações do Projeto: Proprietários, Valor do Veículo e Ano',
  },
  {
    id: 'internal_boxes',
    label: '2. Módulos',
    title: 'Planejamento do Grid Interno, Módulos Camper e Teto/Forro',
  },
  {
    id: 'assembled',
    label: '3. Doblò',
    title: 'Visualização 3D Completa da Fiat Doblò e Rack Solar Retrátil',
  },
  {
    id: 'bars_lineup',
    label: '4. Peças & Corte',
    title: 'Bancada 3D de Peças e Otimizador de Plano de Corte 2D',
  },
  {
    id: 'technical_drawing',
    label: '5. Prancha Técnica',
    title: 'Prancha de Desenho Técnico Mecânico 2D (Folha ABNT com Vistas CAD, Cotas e Detalhes)',
  },
  {
    id: 'electrical_planar',
    label: '6. Elétrica',
    title: 'Esquemático Elétrico Planar (DC/AC, Fusíveis, Cabos)',
  },
  {
    id: 'module_wiring',
    label: '7. Montagem',
    title: 'Editor de Instalação nas Paredes dos Módulos e Armários Aéreos, Barramentos e Saídas de Fio',
  },
  {
    id: 'consumption',
    label: '8. Consumo',
    title: 'Calculadora de Consumo Diário & Balanço Energético',
  },
  {
    id: 'hydraulic_planar',
    label: '9. Hidráulica',
    title: 'Esquemático Hidráulico Planar (Água Fria, Quente, Cinza)',
  },
  {
    id: 'weights',
    label: '10. Pesos & Cargas',
    title: 'Balanço de Peso Total e Distribuição de Carga da Fiat Doblò',
  },
  {
    id: 'purchases',
    label: '11. Compras',
    title: 'Lista de Compras, Orçamento e Controle de Itens do Projeto',
  },
  {
    id: 'execution_plan',
    label: '12. Plano de Execução',
    title: 'Passo a Passo Completo de Construção do Motorhome (Checklist de Obra)',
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
          return (
            <button
              key={ws.id}
              type="button"
              onClick={() => setViewMode(ws.id)}
              title={ws.title}
              className={`ide-workspace-pill-btn ${isActive ? 'active' : ''}`}
            >
              {ws.label}
            </button>
          );
        })}
      </div>
    </div>
  );
};
