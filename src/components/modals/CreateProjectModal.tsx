import React, { useState } from 'react';
import { useProject } from '../../context/ProjectContext';
import { PROJECT_TEMPLATES } from '../../data/projectTemplates';
import { INTERNAL_BOXES_PRESETS } from '../../data/internalBoxesPresets';
import { PlusIcon, XIcon, CheckIcon } from '../layout/IdeIcons';

interface CreateProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onProjectCreated?: (projectId: string) => void;
}

type Step = 'info' | 'layout';

// Ícones simples para cada preset de layout
const LAYOUT_ICONS: Record<string, string> = {
  classic_camper: '🛏️',
  doblo_standard: '🏕️',
  retractable_total: '📐',
  kitchen_lateral: '🍳',
  empty_grid: '⬜',
};

export const CreateProjectModal: React.FC<CreateProjectModalProps> = ({
  isOpen,
  onClose,
  onProjectCreated,
}) => {
  const { createProject, isProjectLoading } = useProject();
  const [step, setStep] = useState<Step>('info');
  const [projectName, setProjectName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedTemplate, setSelectedTemplate] = useState('full_camper');
  const [selectedLayout, setSelectedLayout] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleNextStep = () => {
    if (!projectName.trim()) {
      setError('Por favor, informe um nome para o projeto.');
      return;
    }
    setError(null);
    setStep('layout');
  };

  const handleBack = () => {
    setStep('info');
    setError(null);
  };

  const handleClose = () => {
    setStep('info');
    setProjectName('');
    setDescription('');
    setSelectedTemplate('full_camper');
    setSelectedLayout(null);
    setError(null);
    onClose();
  };

  const handleSubmit = async () => {
    if (!projectName.trim()) {
      setError('Por favor, informe um nome para o projeto.');
      return;
    }
    setError(null);
    try {
      const newId = await createProject(
        projectName.trim(),
        selectedTemplate,
        description.trim(),
        selectedLayout ?? undefined
      );
      setStep('info');
      setProjectName('');
      setDescription('');
      setSelectedTemplate('full_camper');
      setSelectedLayout(null);
      onClose();
      if (onProjectCreated) {
        onProjectCreated(newId);
      }
    } catch (err: any) {
      setError(err?.message || 'Erro ao criar projeto');
    }
  };

  return (
    <div className="modal-overlay open" onClick={handleClose}>
      <div
        className="modal-window"
        style={{ maxWidth: step === 'layout' ? 620 : 520, width: '94%' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <PlusIcon size={18} />
            <h2 className="modal-title">
              {step === 'info' ? 'Novo Projeto Doblò' : 'Layout Interno do Assoalho'}
            </h2>
            {/* Stepper pill */}
            <span
              style={{
                marginLeft: 8,
                fontSize: 11,
                fontWeight: 700,
                color: '#94a3b8',
                background: 'rgba(148,163,184,0.12)',
                borderRadius: 20,
                padding: '2px 10px',
              }}
            >
              {step === 'info' ? '1 / 2' : '2 / 2'}
            </span>
          </div>
          <button className="modal-close-btn" onClick={handleClose} title="Fechar">
            <XIcon size={16} />
          </button>
        </div>

        <div className="project-modal-body">
          {error && (
            <div
              style={{
                padding: '8px 12px',
                background: 'rgba(239, 68, 68, 0.15)',
                border: '1px solid rgba(239, 68, 68, 0.3)',
                color: '#f87171',
                borderRadius: 6,
                fontSize: 12.5,
              }}
            >
              {error}
            </div>
          )}

          {/* ── PASSO 1: Nome, descrição e template de equipamentos ── */}
          {step === 'info' && (
            <>
              <div className="project-form-group">
                <label className="project-form-label">Nome do Projeto *</label>
                <input
                  type="text"
                  className="project-form-input"
                  placeholder="Ex: Doblò Adventure 2026, Expedição Sul..."
                  value={projectName}
                  onChange={(e) => {
                    setProjectName(e.target.value);
                    if (error) setError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleNextStep();
                  }}
                  autoFocus
                  maxLength={60}
                />
              </div>

              <div className="project-form-group">
                <label className="project-form-label">Descrição (opcional)</label>
                <input
                  type="text"
                  className="project-form-input"
                  placeholder="Ex: Layout para viagem de 2 pessoas com placas retráteis"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  maxLength={120}
                />
              </div>

              <div className="project-form-group">
                <label className="project-form-label">Template de Equipamentos</label>
                <div className="project-templates-grid">
                  {PROJECT_TEMPLATES.map((tmpl) => {
                    const isActive = selectedTemplate === tmpl.id;
                    return (
                      <div
                        key={tmpl.id}
                        className={`project-template-card ${isActive ? 'active' : ''}`}
                        onClick={() => setSelectedTemplate(tmpl.id)}
                      >
                        <div className="project-template-header">
                          <span className="project-template-name">{tmpl.name}</span>
                          <span className="project-template-badge">{tmpl.badge}</span>
                        </div>
                        <p className="project-template-desc">{tmpl.description}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {/* ── PASSO 2: Preset de Layout Interno ── */}
          {step === 'layout' && (
            <div className="project-form-group">
              <p
                style={{
                  margin: '0 0 14px',
                  fontSize: 13,
                  color: 'var(--text-secondary, #94a3b8)',
                  lineHeight: 1.5,
                }}
              >
                Escolha um layout inicial para o <strong>assoalho interno</strong> da Doblò.
                Você poderá ajustar livremente depois no Planner.
              </p>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 10,
                }}
              >
                {INTERNAL_BOXES_PRESETS.map((p) => {
                  const isActive = selectedLayout === p.id;
                  const icon = LAYOUT_ICONS[p.id] ?? '📦';
                  return (
                    <div
                      key={p.id}
                      className={`project-template-card ${isActive ? 'active' : ''}`}
                      onClick={() => setSelectedLayout(isActive ? null : p.id)}
                      style={{ cursor: 'pointer', position: 'relative' }}
                    >
                      {isActive && (
                        <span
                          style={{
                            position: 'absolute',
                            top: 8,
                            right: 8,
                            width: 18,
                            height: 18,
                            borderRadius: '50%',
                            background: '#0284c7',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <CheckIcon size={10} />
                        </span>
                      )}
                      <div className="project-template-header" style={{ marginBottom: 4 }}>
                        <span style={{ fontSize: 20, lineHeight: 1 }}>{icon}</span>
                        <span className="project-template-name" style={{ fontSize: 12 }}>
                          {p.name.split(':')[0]}
                        </span>
                      </div>
                      <p className="project-template-desc" style={{ fontSize: 11, lineHeight: 1.4 }}>
                        {p.description}
                      </p>
                    </div>
                  );
                })}
              </div>

              <p
                style={{
                  margin: '12px 0 0',
                  fontSize: 11,
                  color: 'var(--text-muted, #64748b)',
                  textAlign: 'center',
                }}
              >
                💡 Clique em um layout para selecioná-lo — ou prossiga sem escolher nenhum para começar com assoalho vazio.
              </p>
            </div>
          )}

          {/* Footer */}
          <div className="project-modal-footer">
            {step === 'info' ? (
              <>
                <button
                  type="button"
                  className="welcome-btn welcome-btn-ghost"
                  onClick={handleClose}
                  disabled={isProjectLoading}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  className="welcome-btn welcome-btn-primary"
                  onClick={handleNextStep}
                  disabled={!projectName.trim()}
                  style={{ minWidth: 160 }}
                >
                  Próximo: Layout →
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="welcome-btn welcome-btn-ghost"
                  onClick={handleBack}
                  disabled={isProjectLoading}
                >
                  ← Voltar
                </button>
                <button
                  type="button"
                  className="welcome-btn welcome-btn-primary"
                  onClick={handleSubmit}
                  disabled={isProjectLoading}
                  style={{ minWidth: 160 }}
                >
                  {isProjectLoading ? 'Criando...' : 'Criar e Abrir'}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
