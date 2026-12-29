import type { ExecutionPhaseDefinition } from '../../data/executionPlanData';
import { API_URL } from '../../sync/config';
import { BEGINNER_STEP_DETAILS } from './guideBeginnerDetails';

export interface LiveSlide {
  id: string;
  badge: string;
  title: string;
  detail: string;
  tools: string[];
  safetyTip?: string;
  estimatedHours?: number;
  narration: string;
}

export function formatTextForSpeech(raw: string): string {
  return raw
    .replace(/(\d+)\s*[×x]\s*(\d+)\s*[×x]\s*(\d+)\s*mm/gi, '$1 por $2 por $3 milímetros')
    .replace(/(\d+)\s*[×x]\s*(\d+)\s*mm/gi, '$1 por $2 milímetros')
    .replace(/(\d+)\s*mm²/gi, '$1 milímetros quadrados')
    .replace(/(\d+)\s*mm/gi, '$1 milímetros')
    .replace(/Ø/g, 'diâmetro ')
    .replace(/×/g, ' por ')
    .replace(/•/g, ', ')
    .replace(/&/g, ' e ');
}

export function buildLiveSlides(phase: ExecutionPhaseDefinition): LiveSlide[] {
  const applicableSteps = phase.steps.filter((s) => s.isApplicable);
  const stepsToUse = applicableSteps.length > 0 ? applicableSteps : phase.steps;

  const intro: LiveSlide = {
    id: `${phase.id}-intro`,
    badge: `F${phase.order} • VISÃO GERAL`,
    title: phase.title,
    detail: phase.subtitle,
    tools: Array.from(new Set(stepsToUse.flatMap((s) => s.tools))).slice(0, 4),
    narration: formatTextForSpeech(`Etapa ${phase.order}: ${phase.title}. ${phase.subtitle}.`),
  };

  const stepSlides: LiveSlide[] = stepsToUse.map((s, idx) => {
    const beginnerExtra = BEGINNER_STEP_DETAILS[s.id];
    const fullDetail = beginnerExtra
      ? `${s.description}\n\n💡 Guia para iniciante: ${beginnerExtra}`
      : s.description;
    return {
      id: s.id,
      badge: `PASSO ${idx + 1} DE ${stepsToUse.length}`,
      title: s.title,
      detail: fullDetail,
      tools: s.tools,
      safetyTip: s.safetyTip,
      estimatedHours: s.estimatedHours,
      narration: formatTextForSpeech(
        `Passo ${idx + 1}: ${s.title}. ${s.description}${beginnerExtra ? ` Dica prática: ${beginnerExtra}` : ''}`
      ),
    };
  });

  return [intro, ...stepSlides];
}

export function pickPtBrVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  const ptVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('pt'));
  return (
    ptVoices.find((v) => /antonio|francisca|daniel|maria|brazil|brasil/i.test(v.name)) ??
    ptVoices[0] ??
    null
  );
}

export async function fetchNeuralTtsBlobUrl(text: string): Promise<string | null> {
  const payload = JSON.stringify({ text, voice: 'pt-BR-AntonioNeural' });
  const isDev = Boolean((import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV);
  const endpoints = isDev ? ['/api/tts', `${API_URL}/tts`] : [`${API_URL}/tts`, '/api/tts'];

  for (const url of endpoints) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const resp = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: payload,
        });
        if (!resp.ok) {
          if (attempt === 0 && resp.status >= 500) continue;
          break;
        }
        const contentType = (resp.headers.get('content-type') || '').toLowerCase();
        if (contentType && !contentType.includes('audio') && !contentType.includes('octet-stream')) {
          break;
        }
        const blob = await resp.blob();
        if (blob && blob.size > 0) {
          return URL.createObjectURL(blob);
        }
      } catch {
        // tenta novamente ou próximo endpoint
      }
    }
  }
  return null;
}
