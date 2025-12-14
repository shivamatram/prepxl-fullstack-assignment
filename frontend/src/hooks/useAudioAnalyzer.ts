'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import type { UseAudioAnalyzerOptions, UseAudioAnalyzerReturn } from '@/types/visualizer.types';
import { ANALYZER_CONFIG } from '@/config/visualizer.config';

export const useAudioAnalyzer = (
  options: UseAudioAnalyzerOptions = {}
): UseAudioAnalyzerReturn => {
  const {
    fftSize = ANALYZER_CONFIG.fftSize,
    smoothingTimeConstant = ANALYZER_CONFIG.smoothingTimeConstant,
    minDecibels = ANALYZER_CONFIG.minDecibels,
    maxDecibels = ANALYZER_CONFIG.maxDecibels,
  } = options;

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzerNode, setAnalyzerNode] = useState<AnalyserNode | null>(null);

  const audioContextRef = useRef<AudioContext | null>(null);
  const analyzerRef = useRef<AnalyserNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const frequencyDataRef = useRef<Uint8Array>(new Uint8Array(fftSize / 2));
  const timeDomainDataRef = useRef<Uint8Array>(new Uint8Array(fftSize / 2));

  const connect = useCallback(
    (stream: MediaStream) => {
      if (typeof window === 'undefined') return;

      try {
        if (audioContextRef.current) {
          audioContextRef.current.close();
        }

        const audioContext = new (window.AudioContext || 
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
        audioContextRef.current = audioContext;

        const analyzer = audioContext.createAnalyser();
        analyzer.fftSize = fftSize;
        analyzer.smoothingTimeConstant = smoothingTimeConstant;
        analyzer.minDecibels = minDecibels;
        analyzer.maxDecibels = maxDecibels;
        analyzerRef.current = analyzer;
        setAnalyzerNode(analyzer);

        frequencyDataRef.current = new Uint8Array(analyzer.frequencyBinCount);
        timeDomainDataRef.current = new Uint8Array(analyzer.frequencyBinCount);

        const source = audioContext.createMediaStreamSource(stream);
        source.connect(analyzer);
        sourceRef.current = source;

        setIsAnalyzing(true);
      } catch {
        setIsAnalyzing(false);
      }
    },
    [fftSize, smoothingTimeConstant, minDecibels, maxDecibels]
  );

  const disconnect = useCallback(() => {
    if (sourceRef.current) {
      sourceRef.current.disconnect();
      sourceRef.current = null;
    }

    if (analyzerRef.current) {
      analyzerRef.current.disconnect();
      analyzerRef.current = null;
      setAnalyzerNode(null);
    }

    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }

    frequencyDataRef.current = new Uint8Array(fftSize / 2);
    timeDomainDataRef.current = new Uint8Array(fftSize / 2);
    setIsAnalyzing(false);
  }, [fftSize]);

  const getFrequencyData = useCallback((): Uint8Array => {
    if (analyzerRef.current) {
      analyzerRef.current.getByteFrequencyData(frequencyDataRef.current as Uint8Array<ArrayBuffer>);
    }
    return frequencyDataRef.current;
  }, []);

  const getTimeDomainData = useCallback((): Uint8Array => {
    if (analyzerRef.current) {
      analyzerRef.current.getByteTimeDomainData(timeDomainDataRef.current as Uint8Array<ArrayBuffer>);
    }
    return timeDomainDataRef.current;
  }, []);

  const getAverageFrequency = useCallback((): number => {
    const data = getFrequencyData();
    if (data.length === 0) return 0;

    let sum = 0;
    for (let i = 0; i < data.length; i++) {
      sum += data[i];
    }
    return sum / data.length;
  }, [getFrequencyData]);

  useEffect(() => {
    return () => {
      disconnect();
    };
  }, [disconnect]);

  return {
    analyzerNode,
    frequencyData: frequencyDataRef.current,
    timeDomainData: timeDomainDataRef.current,
    isAnalyzing,
    connect,
    disconnect,
    getFrequencyData,
    getTimeDomainData,
    getAverageFrequency,
  };
};
