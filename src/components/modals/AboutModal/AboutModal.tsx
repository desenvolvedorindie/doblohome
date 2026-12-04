import React, { useState, useEffect } from 'react';
import { XIcon } from '../../layout/IdeIcons';
import type { AboutModalProps } from './types';

export const AboutModal: React.FC<AboutModalProps> = ({ onClose, isOpen = true }) => {
  const [clickCount, setClickCount] = useState(0);
  const [showDevMessage, setShowDevMessage] = useState(false);
  const [devMode, setDevMode] = useState(() => {
    try {
      return localStorage.getItem('doblo_developer_mode') === 'true';
    } catch {
      return false;
    }
  });

  // Fecha no ESC
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (showDevMessage) {
      const timer = setTimeout(() => setShowDevMessage(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [showDevMessage]);

  if (!isOpen) return null;

  const handleVersionClick = () => {
    if (devMode) return;

    const newCount = clickCount + 1;
    setClickCount(newCount);

    if (newCount >= 5) {
      setDevMode(true);
      setShowDevMessage(true);
      setClickCount(0);
      try {
        localStorage.setItem('doblo_developer_mode', 'true');
      } catch {
        // ignore
      }
    }
  };

  return (
    <div
      className="modal-overlay open"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(0, 0, 0, 0.65)',
        backdropFilter: 'blur(6px)',
        WebkitBackdropFilter: 'blur(6px)',
      }}
    >
      <div
        className="modal-window glass-panel"
        onClick={(e) => e.stopPropagation()}
        style={{
          background: '#1e293b',
          border: '1px solid #334155',
          borderRadius: '16px',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.7), 0 0 0 1px rgba(255, 255, 255, 0.05)',
          width: '100%',
          maxWidth: '460px',
          overflow: 'hidden',
          padding: 0,
          color: '#e2e8f0',
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '14px 18px',
            borderBottom: '1px solid #334155',
            background: 'rgba(15, 23, 42, 0.6)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', fontSize: '14px', color: '#e2e8f0', fontWeight: 700 }}>
            <span>Sobre</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            title="Fechar"
            style={{
              background: 'transparent',
              border: 'none',
              color: '#94a3b8',
              cursor: 'pointer',
              padding: '6px',
              borderRadius: '8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.15s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.color = '#ffffff';
              e.currentTarget.style.background = '#334155';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.color = '#94a3b8';
              e.currentTarget.style.background = 'transparent';
            }}
          >
            <XIcon size={18} />
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px', fontSize: '13.5px', color: '#cbd5e1', lineHeight: 1.55 }}>
          {/* Logo + Title */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            {/* Logo com ícone SVG estilizado van solar com glow */}
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                background: 'linear-gradient(135deg, rgba(14, 165, 233, 0.2), rgba(139, 92, 246, 0.25))',
                border: '1px solid rgba(139, 92, 246, 0.4)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                filter: 'drop-shadow(0 0 10px rgba(139, 92, 246, 0.35))',
                flexShrink: 0,
              }}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: '#38bdf8' }}>
                <rect x="1" y="3" width="15" height="13" rx="2" />
                <polygon points="16 8 20 8 23 11 23 16 16 16 16 8" />
                <circle cx="5.5" cy="18.5" r="2.5" />
                <circle cx="18.5" cy="18.5" r="2.5" />
              </svg>
            </div>
            <span
              style={{
                fontFamily: '"Inter", sans-serif',
                fontWeight: 800,
                fontSize: '24px',
                letterSpacing: '-0.02em',
                background: 'linear-gradient(to right, #0ea5e9 0%, #8b5cf6 50%, #FFA800 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
                color: 'transparent',
              }}
            >
              DoblóHome Studio
            </span>
          </div>

          {/* Descrição */}
          <p style={{ margin: 0, color: '#94a3b8', fontSize: '13px' }}>
            Projete e otimize montagens de campervan e sistemas solares off-grid para a Fiat Doblò. Layout 3D interativo, precisão milimétrica, simulação de geração solar, balanço elétrico e planos de corte automáticos.
          </p>

          {/* Versão + modo desenvolvedor */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', paddingTop: '2px' }}>
            <p
              onClick={handleVersionClick}
              style={{
                margin: 0,
                color: '#94a3b8',
                fontSize: '12px',
                cursor: 'pointer',
                userSelect: 'none',
                fontFamily: '"JetBrains Mono", monospace',
              }}
              title="Clique 5 vezes para modo desenvolvedor"
            >
              Versão 1.0.0
            </p>
            {showDevMessage && (
              <span
                style={{
                  fontSize: '12px',
                  color: '#10b981',
                  fontWeight: 700,
                  animation: 'pulse 1.5s infinite',
                }}
              >
                Modo Desenvolvedor Ativado!
              </span>
            )}
            {devMode && !showDevMessage && (
              <span style={{ fontSize: '10px', color: '#10b981', fontWeight: 600, background: 'rgba(16, 185, 129, 0.12)', padding: '1px 6px', borderRadius: '4px' }}>
                MODO DEV
              </span>
            )}
          </div>

          {/* Rodapé */}
          <div
            style={{
              paddingTop: '12px',
              borderTop: '1px solid #334155',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: '12px',
            }}
          >
            <span style={{ color: '#64748b' }}>
              Criado por <span style={{ fontWeight: 600, color: '#cbd5e1' }}>Welsiton Ferreira</span>
            </span>
            <a
              href="https://github.com/desenvolvedorindie"
              target="_blank"
              rel="noopener noreferrer"
              style={{
                color: '#10b981',
                textDecoration: 'none',
                fontFamily: '"JetBrains Mono", monospace',
                fontSize: '12px',
                fontWeight: 600,
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.textDecoration = 'underline';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.textDecoration = 'none';
              }}
            >
              @desenvolvedorindie
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
