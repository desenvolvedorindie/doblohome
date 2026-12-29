export function getWeightsTheme(isLight: boolean) {
  return isLight
    ? {
        cardBg: '#ffffff',
        stripBg: '#ffffff',
        border: '#cbd5e1',
        borderSubtle: '#e2e8f0',
        text: '#0f172a',
        textSecondary: '#334155',
        textMuted: '#475569',
        accent: '#0284c7',
        green: '#059669',
        red: '#dc2626',
        amber: '#b45309',
        orange: '#c2410c',
        chipBg: '#f1f5f9',
        chipBorder: '#cbd5e1',
        trackBg: '#e2e8f0',
        rowStripe: 'rgba(15, 23, 42, 0.025)',
        alertText: '#334155',
        alertStrong: '#991b1b',
        shadow: '0 2px 10px rgba(15, 23, 42, 0.06)',
      }
    : {
        cardBg: 'rgba(15, 23, 42, 0.75)',
        stripBg: '#090e17',
        border: '#1e293b',
        borderSubtle: 'rgba(255, 255, 255, 0.05)',
        text: '#f8fafc',
        textSecondary: '#cbd5e1',
        textMuted: '#94a3b8',
        accent: '#38bdf8',
        green: '#34d399',
        red: '#f87171',
        amber: '#f59e0b',
        orange: '#fb923c',
        chipBg: '#1e293b',
        chipBorder: '#334155',
        trackBg: '#1e293b',
        rowStripe: 'rgba(255, 255, 255, 0.015)',
        alertText: '#cbd5e1',
        alertStrong: '#fca5a5',
        shadow: '0 4px 14px rgba(0, 0, 0, 0.25)',
      };
}

export type WeightsTheme = ReturnType<typeof getWeightsTheme>;

export const getWeightStatusColor = (pct: number): string => {
  if (pct >= 100) return '#ef4444';
  if (pct >= 80) return '#f59e0b';
  return '#10b981';
};
