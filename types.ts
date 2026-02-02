
export interface AudioFeatures {
  pauseEntropy: number;
  pitchJitter: number;
  shimmer: number;
  silenceNoiseVariance: number;
  prosodyDrift: number;
  language: string;
}

export enum Classification {
  AUTHENTIC = 'Authentic / Human',
  SYNTHETIC = 'Synthetic / Generated',
  ALTERED = 'Altered / Edited'
}

export type DetectionLanguage = 'Tamil' | 'English' | 'Hindi' | 'Malayalam' | 'Telugu';

export interface ExplanationResult {
  text: string;
  loading: boolean;
  error?: string;
}

export interface TesterState {
  url: string;
  apiKey: string;
  description: string;
  audioUrl: string;
  audioFile: File | null;
  mode: 'url' | 'file';
  language: DetectionLanguage;
  loading: boolean;
  progress: string;
  response: any | null;
  error: string | null;
}
