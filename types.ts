
export interface ReelAnalysis {
  id: string;
  timestamp: number;
  fileName: string;
  sourceUrl?: string; // New field for shared links
  summary: string;
  todos: string[];
  resources: string[];
  takeaways: string[];
  category: string;
  groundingSources?: Array<{ title: string; uri: string }>;
}

export interface GeminiResponse {
  summary: string;
  todos: string[];
  resources: string[];
  takeaways: string[];
  category: string;
  groundingSources?: Array<{ title: string; uri: string }>;
}

export type AnalysisStatus = 'idle' | 'uploading' | 'analyzing' | 'success' | 'error';
