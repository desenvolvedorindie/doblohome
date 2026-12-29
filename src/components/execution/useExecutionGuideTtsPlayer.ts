import { useEffect, useRef, useState } from 'react';
import type { ExecutionPhaseDefinition } from '../../data/executionPlanData';
import { fetchNeuralTtsBlobUrl, LiveSlide, pickPtBrVoice } from './executionGuideTts';

export function useExecutionGuideTtsPlayer(
  activePhase: ExecutionPhaseDefinition | undefined,
  slides: LiveSlide[]
) {
  const [slideIdx, setSlideIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [speechRate, setSpeechRate] = useState(1.0);
  const [preloadState, setPreloadState] = useState<{ ready: boolean; loaded: number; total: number; progress: number }>({
    ready: true,
    loaded: 1,
    total: 1,
    progress: 100,
  });

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const fallbackTimerRef = useRef<number | null>(null);
  const audioCacheRef = useRef<Map<string, Promise<string | null>>>(new Map());
  const resolvedNarrationsRef = useRef<Set<string>>(new Set());
  const pendingSlideIdxRef = useRef<number>(0);
  const loadedNarrationRef = useRef<string | null>(null);

  const isPlayingRef = useRef(isPlaying);
  const isMutedRef = useRef(isMuted);
  const speechRateRef = useRef(speechRate);
  const slidesLengthRef = useRef(slides.length);
  const usingFallbackRef = useRef(false);
  const fallbackActiveRef = useRef(false);
  const startFallbackRef = useRef<(() => void) | null>(null);
  const startCurrentSlideRef = useRef<(() => void) | null>(null);
  const slideLoadStartedRef = useRef(false);

  isPlayingRef.current = isPlaying;
  isMutedRef.current = isMuted;
  speechRateRef.current = speechRate;
  slidesLengthRef.current = slides.length;

  useEffect(() => {
    const cache = audioCacheRef.current;
    return () => {
      cache.forEach((p) => {
        p.then((url) => {
          if (url) URL.revokeObjectURL(url);
        });
      });
      cache.clear();
    };
  }, []);

  const getCachedTtsUrl = (narration: string): Promise<string | null> => {
    const existing = audioCacheRef.current.get(narration);
    if (existing) return existing;
    const p = fetchNeuralTtsBlobUrl(narration).then((url) => {
      resolvedNarrationsRef.current.add(narration);
      if (!url) {
        audioCacheRef.current.delete(narration);
      }
      return url;
    });
    audioCacheRef.current.set(narration, p);
    return p;
  };

  useEffect(() => {
    if (!activePhase || slides.length === 0) return;
    const rawPending = pendingSlideIdxRef.current;
    const targetIdx = Math.min(slides.length - 1, Math.max(0, rawPending));
    pendingSlideIdxRef.current = 0;
    setSlideIdx(targetIdx);
    // Só inicia reprodução automática se o usuário clicou em um passo específico da árvore
    if (rawPending > 0) {
      setIsPlaying(true);
    }
    setPreloadState({ ready: true, loaded: 1, total: 1, progress: 100 });
  }, [activePhase, slides]);

  useEffect(() => {
    let disposed = false;

    const clearTimer = () => {
      if (fallbackTimerRef.current !== null) {
        window.clearTimeout(fallbackTimerRef.current);
        fallbackTimerRef.current = null;
      }
    };

    const stopAudio = () => {
      usingFallbackRef.current = false;
      fallbackActiveRef.current = false;
      startFallbackRef.current = null;
      startCurrentSlideRef.current = null;
      slideLoadStartedRef.current = false;
      loadedNarrationRef.current = null;
      if (audioRef.current) {
        audioRef.current.onended = null;
        audioRef.current.onerror = null;
        audioRef.current.pause();
        audioRef.current.removeAttribute('src');
        audioRef.current = null;
      }
      if (utteranceRef.current) {
        utteranceRef.current.onend = null;
        utteranceRef.current.onerror = null;
        utteranceRef.current = null;
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };

    clearTimer();
    stopAudio();
    setPreloadState({ ready: true, loaded: 1, total: 1, progress: 100 });

    if (!activePhase || slides.length === 0) return;
    const current = slides[slideIdx];
    if (!current) return;

    let progressTimer: number | null = null;
    const clearProgressTimer = () => {
      if (progressTimer !== null) {
        window.clearInterval(progressTimer);
        progressTimer = null;
      }
    };

    const advance = () => {
      if (disposed || !isPlayingRef.current) return;
      setSlideIdx((prev) => {
        if (prev + 1 < slides.length) return prev + 1;
        setIsPlaying(false);
        return prev;
      });
    };

    const startCurrentSlide = () => {
      if (disposed || slideLoadStartedRef.current) return;
      slideLoadStartedRef.current = true;
      if (!resolvedNarrationsRef.current.has(current.narration)) {
        const startTime = Date.now();
        const estimatedMs = Math.max(1800, Math.min(7000, current.narration.length * 22));
        setPreloadState({ ready: false, loaded: 0, total: 1, progress: 10 });
        clearProgressTimer();
        progressTimer = window.setInterval(() => {
          if (disposed) return;
          const elapsed = Date.now() - startTime;
          const ratio = 1 - Math.exp((-2.2 * elapsed) / estimatedMs);
          const pct = Math.min(92, Math.max(10, Math.round(10 + ratio * 82)));
          setPreloadState({ ready: false, loaded: 0, total: 1, progress: pct });
        }, 120);
      }
      void getCachedTtsUrl(current.narration).then((blobUrl) => {
        clearProgressTimer();
        if (disposed) return;
        setPreloadState({ ready: true, loaded: 1, total: 1, progress: 100 });

      const startFallback = () => {
        clearTimer();
        if (utteranceRef.current) {
          utteranceRef.current.onend = null;
          utteranceRef.current.onerror = null;
          utteranceRef.current = null;
        }
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          window.speechSynthesis.cancel();
        }
        if (disposed || !isPlayingRef.current) {
          fallbackActiveRef.current = false;
          return;
        }

        if (isMutedRef.current || typeof window === 'undefined' || !('speechSynthesis' in window)) {
          fallbackActiveRef.current = true;
          fallbackTimerRef.current = window.setTimeout(advance, 5500);
          return;
        }
        const utt = new SpeechSynthesisUtterance(current.narration);
        utt.lang = 'pt-BR';
        utt.rate = speechRateRef.current;
        const voice = pickPtBrVoice();
        if (voice) utt.voice = voice;
        utteranceRef.current = utt;
        fallbackActiveRef.current = true;
        utt.onend = () => {
          if (utteranceRef.current !== utt) return;
          fallbackActiveRef.current = false;
          if (!disposed && isPlayingRef.current) {
            fallbackTimerRef.current = window.setTimeout(advance, 650);
          }
        };
        utt.onerror = () => {
          if (utteranceRef.current !== utt) return;
          fallbackActiveRef.current = false;
          if (!disposed && isPlayingRef.current) {
            fallbackTimerRef.current = window.setTimeout(advance, 5000);
          }
        };
        window.speechSynthesis.speak(utt);
      };

      if (blobUrl) {
        usingFallbackRef.current = false;
        fallbackActiveRef.current = false;
        startFallbackRef.current = null;
        const audio = new Audio(blobUrl);
        audio.muted = isMutedRef.current;
        audio.playbackRate = speechRateRef.current;
        audioRef.current = audio;

        audio.onended = () => {
          if (disposed || !isPlayingRef.current || !audio.ended) return;
          fallbackTimerRef.current = window.setTimeout(advance, 600);
        };
        audio.onerror = () => {
          if (disposed || !isPlayingRef.current) return;
          audioRef.current = null;
          usingFallbackRef.current = true;
          startFallbackRef.current = startFallback;
          startFallback();
        };

        if (isPlayingRef.current) {
          audio.play().catch(() => {});
        }
        return;
      }

      usingFallbackRef.current = true;
      startFallbackRef.current = startFallback;
      startFallback();
      });
    };

    startCurrentSlideRef.current = startCurrentSlide;
    if (isPlayingRef.current) {
      startCurrentSlide();
    }

    return () => {
      disposed = true;
      clearProgressTimer();
      clearTimer();
      stopAudio();
    };
  }, [activePhase, slides, slideIdx]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.code === 'Space') {
        e.preventDefault();
        if (tag === 'BUTTON') {
          target?.blur();
        }
        setIsPlaying((p) => !p);
        return;
      }

      if (e.code === 'ArrowLeft') {
        e.preventDefault();
        setSlideIdx((prev) => Math.max(0, prev - 1));
        return;
      }

      if (e.code === 'ArrowRight') {
        e.preventDefault();
        setSlideIdx((prev) => Math.min(Math.max(0, slidesLengthRef.current - 1), prev + 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (!isPlaying && fallbackTimerRef.current !== null) {
      window.clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }

    const audio = audioRef.current;
    if (audio) {
      audio.muted = isMuted;
      audio.playbackRate = speechRate;
      if (isPlaying) {
        if (audio.paused) audio.play().catch(() => {});
      } else if (!audio.paused) {
        audio.pause();
      }
      return;
    }

    if (usingFallbackRef.current) {
      if (!isPlaying) {
        fallbackActiveRef.current = false;
        if (utteranceRef.current) {
          utteranceRef.current.onend = null;
          utteranceRef.current.onerror = null;
          utteranceRef.current = null;
        }
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          window.speechSynthesis.cancel();
        }
      } else if (!fallbackActiveRef.current) {
        startFallbackRef.current?.();
      }
      return;
    }

    if (isPlaying && !slideLoadStartedRef.current) {
      startCurrentSlideRef.current?.();
    }
  }, [isPlaying, isMuted, speechRate]);

  return {
    slideIdx,
    setSlideIdx,
    isPlaying,
    setIsPlaying,
    isMuted,
    setIsMuted,
    speechRate,
    setSpeechRate,
    preloadState,
    pendingSlideIdxRef,
  };
}
