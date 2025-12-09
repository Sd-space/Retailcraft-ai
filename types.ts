
export interface CanvasElement {
  id: string;
  type: 'image' | 'text' | 'shape';
  src?: string; // For images
  text?: string; // For text
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  zIndex: number;
  opacity: number; // 0 to 1
  style?: Record<string, any>;
}

export interface UploadedAsset {
  id: string;
  url: string;
  name: string;
  analysis?: AssetAnalysis;
}

export interface AssetAnalysis {
  dominantColors: string[];
  productType: string;
  mood: string;
  suggestions: string[];
}

export interface ComplianceRule {
  id: string;
  text: string;
}

export interface ComplianceResult {
  status: 'PASS' | 'FAIL' | 'WARNING';
  score: number; // 0-100
  violations: string[];
  suggestions: string[];
}

export interface LayoutElement {
  type: 'image' | 'text' | 'shape';
  assetId?: string; // if image from assets
  text?: string;
  x: number;
  y: number;
  width: number;
  height: number;
  color?: string;
  fontSize?: number;
  fontWeight?: string;
  zIndex?: number;
}

export interface LayoutDraft {
  id: string;
  name: string;
  elements: LayoutElement[];
}

export interface CanvasSize {
  name: string;
  width: number;
  height: number;
  icon?: string;
}
