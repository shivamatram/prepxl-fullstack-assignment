import type { VisualizerConfig, VisualizerColors } from '@/types/visualizer.types';

export const DEFAULT_COLORS: VisualizerColors = {
  primary: '#3b82f6',
  secondary: '#8b5cf6',
  background: 'transparent',
  gradient: [
    { offset: 0, color: '#3b82f6' },
    { offset: 0.5, color: '#6366f1' },
    { offset: 1, color: '#8b5cf6' },
  ],
};

export const DEFAULT_VISUALIZER_CONFIG: VisualizerConfig = {
  barCount: 64,
  innerRadius: 0.3,
  outerRadius: 0.9,
  barWidth: 3,
  barGap: 1,
  smoothingFactor: 0.8,
  minBarHeight: 2,
  maxBarHeight: 80,
  colors: DEFAULT_COLORS,
  rotation: -90,
  animationSpeed: 1,
};

export const ANALYZER_CONFIG = {
  fftSize: 256,
  smoothingTimeConstant: 0.8,
  minDecibels: -90,
  maxDecibels: -10,
};

export const ANIMATION_CONFIG = {
  targetFPS: 60,
  frameInterval: 1000 / 60,
};
