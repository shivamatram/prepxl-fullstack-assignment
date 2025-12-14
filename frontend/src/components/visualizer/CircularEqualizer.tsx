'use client';

import {
  useRef,
  useEffect,
  useCallback,
  useState,
  CSSProperties,
} from 'react';
import { useAudioAnalyzer } from '@/hooks/useAudioAnalyzer';
import { useAnimationFrame } from '@/hooks/useAnimationFrame';
import { createVisualizerEngine, VisualizerEngine } from '@/lib/visualizer-engine';
import type { CircularEqualizerProps } from '@/types/visualizer.types';

const containerStyles: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: '100%',
  aspectRatio: '1',
  maxWidth: '400px',
  margin: '0 auto',
};

const canvasStyles: CSSProperties = {
  width: '100%',
  height: '100%',
  borderRadius: 'var(--border-radius-full)',
};

export const CircularEqualizer = ({
  stream,
  isActive,
  size = 400,
  config,
}: CircularEqualizerProps): JSX.Element => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<VisualizerEngine | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);

  const { connect, disconnect, getFrequencyData, isAnalyzing } = useAudioAnalyzer();

  const initializeCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.scale(dpr, dpr);
    }

    if (!engineRef.current) {
      engineRef.current = createVisualizerEngine(canvas, config);
    } else {
      engineRef.current.updateDimensions(rect.width * dpr, rect.height * dpr);
    }

    setIsInitialized(true);
  }, [config]);

  useEffect(() => {
    initializeCanvas();

    const handleResize = () => {
      initializeCanvas();
    };

    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, [initializeCanvas]);

  useEffect(() => {
    if (stream && isActive) {
      connect(stream);
    } else {
      disconnect();
    }

    return () => {
      disconnect();
    };
  }, [stream, isActive, connect, disconnect]);

  useEffect(() => {
    if (config && engineRef.current) {
      engineRef.current.updateConfig(config);
    }
  }, [config]);

  const animate = useCallback(() => {
    if (!engineRef.current || !isInitialized) return;

    if (isAnalyzing && isActive) {
      const frequencyData = getFrequencyData();
      engineRef.current.render(frequencyData);
    } else {
      engineRef.current.drawIdleState();
    }
  }, [isAnalyzing, isActive, isInitialized, getFrequencyData]);

  useAnimationFrame(animate, { enabled: isInitialized, fps: 60 });

  useEffect(() => {
    return () => {
      if (engineRef.current) {
        engineRef.current.destroy();
        engineRef.current = null;
      }
    };
  }, []);

  return (
    <div style={{ ...containerStyles, maxWidth: size }}>
      <canvas
        ref={canvasRef}
        style={canvasStyles}
        aria-label="Circular audio equalizer visualization"
      />
    </div>
  );
};
