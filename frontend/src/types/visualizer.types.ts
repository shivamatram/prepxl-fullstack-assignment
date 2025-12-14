export interface VisualizerConfig {
  barCount: number;
  innerRadius: number;
  outerRadius: number;
  barWidth: number;
  barGap: number;
  smoothingFactor: number;
  minBarHeight: number;
  maxBarHeight: number;
  colors: VisualizerColors;
  rotation: number;
  animationSpeed: number;
}

export interface VisualizerColors {
  primary: string;
  secondary: string;
  background: string;
  gradient: GradientStop[];
}

export interface GradientStop {
  offset: number;
  color: string;
}

export interface VisualizerDimensions {
  width: number;
  height: number;
  centerX: number;
  centerY: number;
  radius: number;
}

export interface FrequencyData {
  raw: Uint8Array;
  normalized: number[];
  average: number;
  peak: number;
}

export interface BarGeometry {
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  angle: number;
  height: number;
  color: string;
}

export interface UseAudioAnalyzerOptions {
  fftSize?: number;
  smoothingTimeConstant?: number;
  minDecibels?: number;
  maxDecibels?: number;
}

export interface UseAudioAnalyzerReturn {
  analyzerNode: AnalyserNode | null;
  frequencyData: Uint8Array;
  timeDomainData: Uint8Array;
  isAnalyzing: boolean;
  connect: (stream: MediaStream) => void;
  disconnect: () => void;
  getFrequencyData: () => Uint8Array;
  getTimeDomainData: () => Uint8Array;
  getAverageFrequency: () => number;
}

export interface CircularEqualizerProps {
  stream: MediaStream | null;
  isActive: boolean;
  size?: number;
  config?: Partial<VisualizerConfig>;
}

export interface VisualizerEngineConfig {
  canvas: HTMLCanvasElement;
  config: VisualizerConfig;
  dimensions: VisualizerDimensions;
}
