import type {
  VisualizerConfig,
  VisualizerDimensions,
  BarGeometry,
  GradientStop,
} from '@/types/visualizer.types';
import { DEFAULT_VISUALIZER_CONFIG } from '@/config/visualizer.config';

export class VisualizerEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private config: VisualizerConfig;
  private dimensions: VisualizerDimensions;
  private smoothedData: number[];
  private gradient: CanvasGradient | null = null;
  private rotationAngle: number = 0;

  constructor(
    canvas: HTMLCanvasElement,
    config: Partial<VisualizerConfig> = {}
  ) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Failed to get 2D context');
    }
    this.ctx = context;
    this.config = { ...DEFAULT_VISUALIZER_CONFIG, ...config };
    this.dimensions = this.calculateDimensions();
    this.smoothedData = new Array(this.config.barCount).fill(0);
    this.createGradient();
  }

  private calculateDimensions(): VisualizerDimensions {
    const { width, height } = this.canvas;
    const centerX = width / 2;
    const centerY = height / 2;
    const radius = Math.min(width, height) / 2;

    return { width, height, centerX, centerY, radius };
  }

  private createGradient(): void {
    const { centerX, centerY, radius } = this.dimensions;
    const { colors } = this.config;

    this.gradient = this.ctx.createRadialGradient(
      centerX,
      centerY,
      radius * this.config.innerRadius,
      centerX,
      centerY,
      radius * this.config.outerRadius
    );

    colors.gradient.forEach((stop: GradientStop) => {
      this.gradient?.addColorStop(stop.offset, stop.color);
    });
  }

  public updateDimensions(width: number, height: number): void {
    this.canvas.width = width;
    this.canvas.height = height;
    this.dimensions = this.calculateDimensions();
    this.createGradient();
  }

  public updateConfig(config: Partial<VisualizerConfig>): void {
    this.config = { ...this.config, ...config };
    if (config.colors) {
      this.createGradient();
    }
    if (config.barCount && config.barCount !== this.smoothedData.length) {
      this.smoothedData = new Array(config.barCount).fill(0);
    }
  }

  private smoothData(rawData: Uint8Array): number[] {
    const { barCount, smoothingFactor } = this.config;
    const binSize = Math.floor(rawData.length / barCount);

    for (let i = 0; i < barCount; i++) {
      let sum = 0;
      const startIndex = i * binSize;
      const endIndex = Math.min(startIndex + binSize, rawData.length);

      for (let j = startIndex; j < endIndex; j++) {
        sum += rawData[j];
      }

      const average = sum / (endIndex - startIndex);
      const normalized = average / 255;

      this.smoothedData[i] =
        this.smoothedData[i] * smoothingFactor +
        normalized * (1 - smoothingFactor);
    }

    return this.smoothedData;
  }

  private calculateBarGeometry(
    index: number,
    value: number,
    totalBars: number
  ): BarGeometry {
    const { centerX, centerY, radius } = this.dimensions;
    const { innerRadius, outerRadius, minBarHeight, maxBarHeight, rotation } = this.config;

    const angleStep = (Math.PI * 2) / totalBars;
    const angle = angleStep * index + (rotation * Math.PI) / 180 + this.rotationAngle;

    const innerR = radius * innerRadius;
    const barHeight = minBarHeight + value * (maxBarHeight - minBarHeight);
    const outerR = Math.min(innerR + barHeight, radius * outerRadius);

    const startX = centerX + Math.cos(angle) * innerR;
    const startY = centerY + Math.sin(angle) * innerR;
    const endX = centerX + Math.cos(angle) * outerR;
    const endY = centerY + Math.sin(angle) * outerR;

    const colorPosition = value;
    const color = this.interpolateGradientColor(colorPosition);

    return { startX, startY, endX, endY, angle, height: barHeight, color };
  }

  private interpolateGradientColor(position: number): string {
    const { gradient } = this.config.colors;
    
    if (gradient.length === 0) return this.config.colors.primary;
    if (gradient.length === 1) return gradient[0].color;

    let lowerStop = gradient[0];
    let upperStop = gradient[gradient.length - 1];

    for (let i = 0; i < gradient.length - 1; i++) {
      if (position >= gradient[i].offset && position <= gradient[i + 1].offset) {
        lowerStop = gradient[i];
        upperStop = gradient[i + 1];
        break;
      }
    }

    const range = upperStop.offset - lowerStop.offset;
    const factor = range === 0 ? 0 : (position - lowerStop.offset) / range;

    return this.lerpColor(lowerStop.color, upperStop.color, factor);
  }

  private lerpColor(color1: string, color2: string, factor: number): string {
    const c1 = this.hexToRgb(color1);
    const c2 = this.hexToRgb(color2);

    if (!c1 || !c2) return color1;

    const r = Math.round(c1.r + (c2.r - c1.r) * factor);
    const g = Math.round(c1.g + (c2.g - c1.g) * factor);
    const b = Math.round(c1.b + (c2.b - c1.b) * factor);

    return `rgb(${r}, ${g}, ${b})`;
  }

  private hexToRgb(hex: string): { r: number; g: number; b: number } | null {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result
      ? {
          r: parseInt(result[1], 16),
          g: parseInt(result[2], 16),
          b: parseInt(result[3], 16),
        }
      : null;
  }

  public clear(): void {
    this.ctx.clearRect(0, 0, this.dimensions.width, this.dimensions.height);
  }

  public drawIdleState(): void {
    this.clear();
    const { centerX, centerY, radius } = this.dimensions;
    const { innerRadius, barCount, barWidth } = this.config;

    this.ctx.save();

    const innerR = radius * innerRadius;
    this.ctx.beginPath();
    this.ctx.arc(centerX, centerY, innerR - 10, 0, Math.PI * 2);
    this.ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
    this.ctx.lineWidth = 2;
    this.ctx.stroke();

    const angleStep = (Math.PI * 2) / barCount;
    
    for (let i = 0; i < barCount; i++) {
      const angle = angleStep * i - Math.PI / 2;
      const startX = centerX + Math.cos(angle) * innerR;
      const startY = centerY + Math.sin(angle) * innerR;
      const endX = centerX + Math.cos(angle) * (innerR + 5);
      const endY = centerY + Math.sin(angle) * (innerR + 5);

      this.ctx.beginPath();
      this.ctx.moveTo(startX, startY);
      this.ctx.lineTo(endX, endY);
      this.ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
      this.ctx.lineWidth = barWidth;
      this.ctx.lineCap = 'round';
      this.ctx.stroke();
    }

    this.ctx.restore();
  }

  public render(frequencyData: Uint8Array): void {
    this.clear();
    
    const smoothedData = this.smoothData(frequencyData);
    const { barCount, barWidth, animationSpeed } = this.config;
    const { centerX, centerY, radius } = this.dimensions;

    this.ctx.save();

    const innerR = radius * this.config.innerRadius;
    this.ctx.beginPath();
    this.ctx.arc(centerX, centerY, innerR - 10, 0, Math.PI * 2);
    this.ctx.strokeStyle = 'rgba(99, 102, 241, 0.3)';
    this.ctx.lineWidth = 2;
    this.ctx.stroke();

    for (let i = 0; i < barCount; i++) {
      const value = smoothedData[i];
      const bar = this.calculateBarGeometry(i, value, barCount);

      this.ctx.beginPath();
      this.ctx.moveTo(bar.startX, bar.startY);
      this.ctx.lineTo(bar.endX, bar.endY);
      this.ctx.strokeStyle = bar.color;
      this.ctx.lineWidth = barWidth;
      this.ctx.lineCap = 'round';
      this.ctx.stroke();

      if (value > 0.5) {
        this.ctx.shadowColor = bar.color;
        this.ctx.shadowBlur = 10 * value;
      } else {
        this.ctx.shadowBlur = 0;
      }
    }

    this.rotationAngle += 0.001 * animationSpeed;

    this.ctx.restore();
  }

  public destroy(): void {
    this.smoothedData = [];
    this.gradient = null;
  }
}

export const createVisualizerEngine = (
  canvas: HTMLCanvasElement,
  config?: Partial<VisualizerConfig>
): VisualizerEngine => {
  return new VisualizerEngine(canvas, config);
};
