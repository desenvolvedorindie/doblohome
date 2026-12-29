import React from 'react';

export const formatBRL = (value: number): string =>
  new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(Number.isFinite(value) ? value : 0);

export const isUrl = (text?: string): boolean =>
  Boolean(text && /^https?:\/\//i.test(text.trim()));

export const summaryThStyle: React.CSSProperties = {
  padding: '9px 14px',
  fontSize: 12,
  fontWeight: 700,
  letterSpacing: '0.03em',
  borderRight: '1px solid rgba(148, 163, 184, 0.14)',
};

export const summaryTdStyle: React.CSSProperties = {
  padding: '10px 14px',
  borderRight: '1px solid rgba(148, 163, 184, 0.14)',
};

export const secondaryBtnStyle: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  padding: '7px 12px',
  borderRadius: 8,
  border: '1px solid rgba(148, 163, 184, 0.25)',
  background: 'rgba(15, 23, 42, 0.65)',
  color: 'var(--text-main)',
  fontSize: 12.5,
  fontWeight: 600,
  cursor: 'pointer',
};

export const formLabelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: 11,
  fontWeight: 600,
  color: 'var(--text-muted)',
  marginBottom: 4,
};

export const cellInputStyle: React.CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  padding: '6px 9px',
  borderRadius: 6,
  border: '1px solid rgba(148, 163, 184, 0.25)',
  background: 'rgba(15, 23, 42, 0.72)',
  color: 'var(--text-main)',
  fontSize: 12.5,
  outline: 'none',
};

export const inlineInputStyle: React.CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  padding: '4px 6px',
  borderRadius: 5,
  border: '1px solid transparent',
  background: 'rgba(15, 23, 42, 0.45)',
  color: 'var(--text-main)',
  fontSize: 12.5,
  outline: 'none',
};

export const thStyle: React.CSSProperties = {
  padding: '8px 10px',
  fontSize: 11,
  fontWeight: 700,
  textTransform: 'uppercase',
  letterSpacing: '0.04em',
};

export const tdStyle: React.CSSProperties = {
  padding: '6px 8px',
  verticalAlign: 'middle',
};

export const stepperBtnStyle = (disabled: boolean): React.CSSProperties => ({
  background: 'transparent',
  border: 'none',
  color: disabled ? 'rgba(148, 163, 184, 0.3)' : 'var(--text-main)',
  fontSize: 12,
  fontWeight: 800,
  width: 16,
  height: 18,
  lineHeight: 1,
  padding: 0,
  cursor: disabled ? 'not-allowed' : 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
});
