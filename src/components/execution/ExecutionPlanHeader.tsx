import React from 'react';
import {
  CheckCircle2,
  ClipboardList,
  Clock,
  Copy,
  Kanban,
  List,
  Printer,
  RotateCcw,
  Wrench,
} from 'lucide-react';

interface ExecutionPlanHeaderProps {
  projectName: string;
  layoutMode: 'kanban' | 'list';
  onChangeLayoutMode: (mode: 'kanban' | 'list') => void;
  onCopyMarkdown: () => void;
  onResetProgress: () => void;
  metrics: {
    total: number;
    done: number;
    inProgress: number;
    todo: number;
    percent: number;
    remainingHours: number;
    estimatedDays: number;
  };
}

export const ExecutionPlanHeader: React.FC<ExecutionPlanHeaderProps> = ({
  projectName,
  layoutMode,
  onChangeLayoutMode,
  onCopyMarkdown,
  onResetProgress,
  metrics,
}) => (
  <div
    style={{
      padding: '16px 22px 14px',
      borderBottom: '1px solid var(--border-color)',
      background: 'var(--bg-surface)',
      display: 'flex',
      flexDirection: 'column',
      gap: '12px',
      flexShrink: 0,
    }}
  >
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '12px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <div
          style={{
            width: '40px',
            height: '40px',
            borderRadius: '10px',
            background: 'rgba(16, 185, 129, 0.14)',
            border: '1px solid rgba(16, 185, 129, 0.35)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#10b981',
          }}
        >
          <ClipboardList size={22} />
        </div>
        <div>
          <h1 style={{ fontSize: '17px', fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>
            8. Plano de Execução — Construção do Motorhome
          </h1>
          <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: '2px 0 0' }}>
            Roteiro prático fase a fase sincronizado com o seu projeto ({projectName}).
          </p>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
        <div
          style={{
            display: 'inline-flex',
            padding: '2px',
            borderRadius: '8px',
            border: '1px solid var(--border-color)',
            background: 'var(--bg-primary)',
          }}
        >
          <button
            type="button"
            onClick={() => onChangeLayoutMode('kanban')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              height: '28px',
              padding: '0 10px',
              borderRadius: '6px',
              border: 'none',
              background: layoutMode === 'kanban' ? 'var(--primary)' : 'transparent',
              color: layoutMode === 'kanban' ? '#0f172a' : 'var(--text-muted)',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            <Kanban size={14} />
            <span>Kanban</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeLayoutMode('list')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              height: '28px',
              padding: '0 10px',
              borderRadius: '6px',
              border: 'none',
              background: layoutMode === 'list' ? 'var(--primary)' : 'transparent',
              color: layoutMode === 'list' ? '#0f172a' : 'var(--text-muted)',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            <List size={14} />
            <span>Lista</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onCopyMarkdown}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            height: '32px',
            padding: '0 12px',
            borderRadius: '7px',
            border: '1px solid var(--border-color)',
            background: 'var(--bg-surface-hover)',
            color: 'var(--text-main)',
            fontSize: '12px',
            fontWeight: 600,
            cursor: 'pointer',
          }}
          title="Copiar checklist completo em formato Markdown"
        >
          <Copy size={14} />
          <span>Copiar Checklist</span>
        </button>
        <button
          type="button"
          onClick={() => window.print()}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            height: '32px',
            padding: '0 12px',
            borderRadius: '7px',
            border: '1px solid var(--border-color)',
            background: 'var(--bg-surface-hover)',
            color: 'var(--text-main)',
            fontSize: '12px',
            fontWeight: 600,
            cursor: 'pointer',
          }}
          title="Imprimir plano de execução"
        >
          <Printer size={14} />
          <span>Imprimir</span>
        </button>
        <button
          type="button"
          onClick={onResetProgress}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            height: '32px',
            padding: '0 10px',
            borderRadius: '7px',
            border: '1px solid rgba(239, 68, 68, 0.35)',
            background: 'rgba(239, 68, 68, 0.1)',
            color: '#ef4444',
            fontSize: '12px',
            fontWeight: 600,
            cursor: 'pointer',
          }}
          title="Zerar status de todas as etapas"
        >
          <RotateCcw size={13} />
          <span>Zerar</span>
        </button>
      </div>
    </div>

    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
        gap: '10px',
      }}
    >
      <div
        style={{
          padding: '10px 12px',
          borderRadius: '9px',
          border: '1px solid var(--border-color)',
          background: 'var(--bg-primary)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-muted)' }}>
          <span>Progresso Geral</span>
          <strong style={{ color: '#10b981', fontSize: '13px' }}>{metrics.percent}%</strong>
        </div>
        <div
          style={{
            marginTop: '6px',
            height: '7px',
            borderRadius: '999px',
            background: 'rgba(148, 163, 184, 0.2)',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              width: `${metrics.percent}%`,
              height: '100%',
              background: 'linear-gradient(90deg, #0ea5e9, #10b981)',
              transition: 'width 0.25s ease',
            }}
          />
        </div>
      </div>

      <div
        style={{
          padding: '10px 12px',
          borderRadius: '9px',
          border: '1px solid var(--border-color)',
          background: 'var(--bg-primary)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <div>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Etapas Concluídas</div>
          <div style={{ fontSize: '16px', fontWeight: 700, color: '#10b981' }}>
            {metrics.done}{' '}
            <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 500 }}>
              / {metrics.total}
            </span>
          </div>
        </div>
        <CheckCircle2 size={20} color="#10b981" />
      </div>

      <div
        style={{
          padding: '10px 12px',
          borderRadius: '9px',
          border: '1px solid var(--border-color)',
          background: 'var(--bg-primary)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <div>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Em Andamento</div>
          <div style={{ fontSize: '16px', fontWeight: 700, color: '#f59e0b' }}>
            {metrics.inProgress}{' '}
            <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 500 }}>
              ({metrics.todo} a fazer)
            </span>
          </div>
        </div>
        <Clock size={20} color="#f59e0b" />
      </div>

      <div
        style={{
          padding: '10px 12px',
          borderRadius: '9px',
          border: '1px solid var(--border-color)',
          background: 'var(--bg-primary)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <div>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Esforço Restante</div>
          <div style={{ fontSize: '16px', fontWeight: 700, color: 'var(--primary)' }}>
            ~{metrics.remainingHours}h{' '}
            <span style={{ fontSize: '11.5px', color: 'var(--text-muted)', fontWeight: 500 }}>
              (~{metrics.estimatedDays}d)
            </span>
          </div>
        </div>
        <Wrench size={19} color="#38bdf8" />
      </div>
    </div>
  </div>
);
