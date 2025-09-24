import { Mode } from './types';
import type { GenerationParams, HistoryItem, ImageData, CreateFunction, EditFunction } from './types';

export interface AppState {
  appMode: 'studio' | 'thumbnail';
  mode: Mode;
  activeCreateFunction: CreateFunction;
  activeEditFunction: EditFunction;
  prompt: string;
  script: string;
  negativePrompt: string;
  numberOfImages: number;
  selectedStyle: string;
  aspectRatios: string[];
  image1: ImageData | null;
  image2: ImageData | null;
  ingredientImages: ImageData[];
  maskImage: ImageData | null;
  composeOpacity: number;
  brushSize: number;
  generatedImages: ImageData[] | null;
  history: HistoryItem[];
  isLoading: boolean;
  upscalingIndex: number | null;
  error: string | null;
  isModalOpen: boolean;
  modalImageIndex: number;
}

export type AppAction =
  | { type: 'SET_APP_MODE'; payload: 'studio' | 'thumbnail' }
  | { type: 'SET_MODE'; payload: Mode }
  | { type: 'SET_ACTIVE_CREATE_FUNCTION'; payload: CreateFunction }
  | { type: 'SET_ACTIVE_EDIT_FUNCTION'; payload: EditFunction }
  | { type: 'SET_PROMPT'; payload: string }
  | { type: 'SET_SCRIPT'; payload: string }
  | { type: 'SET_NEGATIVE_PROMPT'; payload: string }
  | { type: 'SET_NUMBER_OF_IMAGES'; payload: number }
  | { type: 'SET_SELECTED_STYLE'; payload: string }
  | { type: 'TOGGLE_ASPECT_RATIO'; payload: string }
  | { type: 'SET_IMAGE'; payload: { slot: 1 | 2; image: ImageData | null } }
  | { type: 'ADD_INGREDIENT_IMAGE'; payload: ImageData }
  | { type: 'REMOVE_INGREDIENT_IMAGE'; payload: number }
  | { type: 'SET_MASK_IMAGE'; payload: ImageData | null }
  | { type: 'SET_COMPOSE_OPACITY'; payload: number }
  | { type: 'SET_BRUSH_SIZE'; payload: number }
  | { type: 'START_GENERATION' }
  | { type: 'FINISH_GENERATION'; payload: { images: ImageData[]; params: GenerationParams } }
  | { type: 'START_UPSCALING'; payload: number }
  | { type: 'FINISH_UPSCALING'; payload: { index: number; originalImage: ImageData, upscaledImage: ImageData } }
  | { type: 'SET_ERROR'; payload: string | null }
  | { type: 'OPEN_MODAL'; payload: number }
  | { type: 'CLOSE_MODAL' }
  | { type: 'SET_MODAL_INDEX'; payload: number }
  | { type: 'RESET_STATE' }
  | { type: 'UNDO_LAST_ACTION' }
  | { type: 'RESTORE_FROM_HISTORY'; payload: HistoryItem }
  | { type: 'SET_EDIT_IMAGE'; payload: ImageData };


export const initialState: AppState = {
  appMode: 'studio',
  mode: Mode.Create,
  activeCreateFunction: 'free',
  activeEditFunction: 'add-remove',
  prompt: '',
  script: '',
  negativePrompt: '',
  numberOfImages: 1,
  selectedStyle: 'cinematic, dramatic lighting, high detail, masterpiece', // Default to Cinematic
  aspectRatios: ['16:9'],
  image1: null,
  image2: null,
  ingredientImages: [],
  maskImage: null,
  composeOpacity: 1,
  brushSize: 40,
  generatedImages: null,
  history: [],
  isLoading: false,
  upscalingIndex: null,
  error: null,
  isModalOpen: false,
  modalImageIndex: 0,
};

export function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'SET_APP_MODE':
      return { ...state, appMode: action.payload };
    case 'SET_MODE':
      return { ...state, mode: action.payload };
    case 'SET_ACTIVE_CREATE_FUNCTION':
      return { ...state, activeCreateFunction: action.payload };
    case 'SET_ACTIVE_EDIT_FUNCTION':
      return { ...state, activeEditFunction: action.payload };
    case 'SET_PROMPT':
      return { ...state, prompt: action.payload };
    case 'SET_SCRIPT':
      return { ...state, script: action.payload };
    case 'SET_NEGATIVE_PROMPT':
      return { ...state, negativePrompt: action.payload };
    case 'SET_NUMBER_OF_IMAGES':
      return { ...state, numberOfImages: action.payload };
    case 'SET_SELECTED_STYLE':
      return { ...state, selectedStyle: action.payload };
    case 'TOGGLE_ASPECT_RATIO': {
        const currentRatios = state.aspectRatios;
        const isCurrentlySelected = currentRatios.includes(action.payload);

        if (isCurrentlySelected && currentRatios.length === 1) {
          return state; // Prevent deselecting the last item
        }
      
        const newRatios = isCurrentlySelected
          ? currentRatios.filter(r => r !== action.payload)
          : [...currentRatios, action.payload];
      
        return { ...state, aspectRatios: newRatios };
    }
    case 'SET_IMAGE':
      if (action.payload.slot === 1) {
        return { ...state, image1: action.payload.image, maskImage: null };
      }
      return { ...state, image2: action.payload.image };
    case 'ADD_INGREDIENT_IMAGE':
      if (state.ingredientImages.length < 3) {
        return { ...state, ingredientImages: [...state.ingredientImages, action.payload] };
      }
      return state;
    case 'REMOVE_INGREDIENT_IMAGE':
      return { ...state, ingredientImages: state.ingredientImages.filter((_, i) => i !== action.payload) };
    case 'SET_MASK_IMAGE':
      return { ...state, maskImage: action.payload };
    case 'SET_COMPOSE_OPACITY':
      return { ...state, composeOpacity: action.payload };
    case 'SET_BRUSH_SIZE':
      return { ...state, brushSize: action.payload };
    case 'START_GENERATION':
      return { ...state, isLoading: true, generatedImages: null, error: null };
    case 'FINISH_GENERATION':
      const newHistoryItem: HistoryItem = { id: Date.now(), images: action.payload.images, params: action.payload.params };
      return { ...state, isLoading: false, generatedImages: action.payload.images, history: [newHistoryItem, ...state.history] };
    case 'START_UPSCALING':
      return { ...state, upscalingIndex: action.payload, error: null };
    case 'FINISH_UPSCALING':
      const { index, originalImage, upscaledImage } = action.payload;
      return {
        ...state,
        upscalingIndex: null,
        generatedImages: state.generatedImages?.map((img, i) => (i === index ? upscaledImage : img)) || null,
        history: state.history.map(item => {
            const imageIndexInHistory = item.images.findIndex(img => img.base64 === originalImage.base64);
            if (imageIndexInHistory > -1) {
                const newImages = [...item.images];
                newImages[imageIndexInHistory] = upscaledImage;
                return { ...item, images: newImages };
            }
            return item;
        })
      };
    case 'SET_ERROR':
      return { ...state, isLoading: false, upscalingIndex: null, error: action.payload };
    case 'OPEN_MODAL':
      return { ...state, isModalOpen: true, modalImageIndex: action.payload };
    case 'CLOSE_MODAL':
      return { ...state, isModalOpen: false };
    case 'SET_MODAL_INDEX':
      return { ...state, modalImageIndex: action.payload };
    case 'RESET_STATE':
      return initialState;
    case 'UNDO_LAST_ACTION':
      if (state.history.length > 0) {
        return { ...state, history: state.history.slice(1), generatedImages: null, error: null };
      }
      return state;
    case 'RESTORE_FROM_HISTORY':
      const params = action.payload.params;
      return {
        ...state,
        ...params,
        composeOpacity: params.composeOpacity ?? 1,
        maskImage: null, // Mask is not saved in history state
        generatedImages: action.payload.images,
      };
    case 'SET_EDIT_IMAGE':
      return {
        ...state,
        appMode: 'studio',
        mode: Mode.Edit,
        activeEditFunction: 'add-remove',
        image1: action.payload,
        image2: null,
        maskImage: null,
        generatedImages: null,
        isModalOpen: false,
      };
    default:
      return state;
  }
}