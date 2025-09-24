export enum Mode {
  Create = 'create',
  Edit = 'edit',
}

export type CreateFunction = 'free' | 'sticker' | 'text' | 'comic';
export type EditFunction =
  | 'add-remove'
  | 'retouch'
  | 'style'
  | 'compose'
  | 'inpaint'
  | 'blur-background'
  | 'remove-background'
  | 'remove-watermark'
  | 'remove-object';

export interface ImageData {
  base64: string;
  mimeType: string;
  name: string;
}

export interface GenerationParams {
  appMode: 'studio' | 'thumbnail';
  mode: Mode;
  prompt: string;
  script: string;
  negativePrompt: string;
  selectedStyle: string;
  aspectRatios: string[];
  numberOfImages: number;
  activeCreateFunction: CreateFunction;
  activeEditFunction: EditFunction;
  image1: ImageData | null;
  image2: ImageData | null;
  ingredientImages: ImageData[];
  composeOpacity?: number;
}

export interface HistoryItem {
  id: number;
  images: ImageData[];
  params: GenerationParams;
}