import React, { useRef, useCallback, forwardRef, useImperativeHandle, useState, useEffect } from 'react';
import type { AppState, AppAction } from '../state';
import type { CreateFunction, EditFunction, ImageData, HistoryItem } from '../types';
import { Mode } from '../types';

interface EditFunctionConfig {
  id: EditFunction;
  icon: string;
  name: string;
  requiresTwo?: boolean;
  placeholder: string;
  disablePrompt?: boolean;
  getPrompt: (prompt: string, options?: { opacity?: number }) => string;
}

const createFunctions: { id: CreateFunction; icon: string; name: string }[] = [
  { id: 'free', icon: '✨', name: 'Prompt' },
  { id: 'sticker', icon: '🏷️', name: 'Adesivos' },
  { id: 'text', icon: '📝', name: 'Logo' },
  { id: 'comic', icon: '💭', name: 'HQ' },
];

const editFunctions: EditFunctionConfig[] = [
  {
    id: 'add-remove',
    icon: '➕',
    name: 'Adicionar',
    placeholder: 'Ex: "adicionar um chapéu na pessoa", "remover o carro"',
    getPrompt: (prompt) => prompt,
  },
  {
    id: 'inpaint',
    icon: '🖌️',
    name: 'Apagar Mágico',
    placeholder: 'Descreva o que gerar na área marcada...',
    getPrompt: (prompt) => `Fill the masked area with: ${prompt}. Match the surrounding style and lighting.`,
  },
   {
    id: 'remove-object',
    icon: '🚫',
    name: 'Remover Objeto',
    placeholder: "Use o pincel para marcar a área que deseja remover.",
    disablePrompt: true,
    getPrompt: () => 'Seamlessly remove the masked object and intelligently reconstruct the background with a high degree of realism, matching the original lighting, textures, and style. The edit should be imperceptible.',
  },
  {
    id: 'retouch',
    icon: '🎯',
    name: 'Retoque',
    placeholder: 'Ex: "remover arranhões", "melhorar as cores"',
    getPrompt: (prompt) => `Perform a professional photo retouch on the image. ${prompt}`,
  },
  {
    id: 'style',
    icon: '🎨',
    name: 'Estilo',
    placeholder: 'Ex: "transformar em pintura a óleo", "aplicar estilo anime"',
    getPrompt: (prompt) => `Apply this style to the image: ${prompt}`,
  },
  {
    id: 'compose',
    icon: '🖼️',
    name: 'Unir',
    requiresTwo: true,
    placeholder: 'Ex: "colocar a pessoa no fundo da paisagem"',
    getPrompt: (prompt, options) => `Seamlessly combine the two images. The second image should be blended over the first with an opacity of about ${Math.round((options?.opacity ?? 1) * 100)}%. ${prompt}`,
  },
  {
    id: 'blur-background',
    icon: '💧',
    name: 'Desfocar Fundo',
    placeholder: 'Esta função não necessita de descrição.',
    disablePrompt: true,
    getPrompt: () => 'Apply a professional DSLR-like background blur (bokeh effect) to this image. The main subject should remain in sharp focus while the background is smoothly and aesthetically blurred.',
  },
  {
    id: 'remove-background',
    icon: '✂️',
    name: 'Remover Fundo',
    placeholder: 'Esta função não necessita de descrição.',
    disablePrompt: true,
    getPrompt: () => 'Carefully remove the background from this image, leaving only the main subject. The output should have a transparent background.',
  },
  {
    id: 'remove-watermark',
    icon: '🧼',
    name: "Remover Marca D'água",
    placeholder: 'Esta função não necessita de descrição.',
    disablePrompt: true,
    getPrompt: () => "Carefully and seamlessly remove any watermarks, logos, or text overlays from this image. The goal is to restore the underlying image content as accurately as possible, filling in the area where the watermark was. Do not alter any other part of the image.",
  },
];

const artisticStyles = [
  { name: 'Nenhum', prompt: '' },
  { name: 'Cinematográfico', prompt: 'cinematic, dramatic lighting, high detail, masterpiece' },
  { name: 'Fotografia', prompt: 'photorealistic, sharp focus, professional photography' },
  { name: 'Hiper Realista', prompt: 'hyperrealistic, ultra detailed, photorealistic, professional photography, sharp focus' },
  { name: 'Anime', prompt: 'anime style, vibrant colors, detailed illustration' },
  { name: 'Fantasia', prompt: 'fantasy art, epic, magical, detailed illustration' },
  { name: 'Aquarela', prompt: 'watercolor painting, soft, blended colors, paper texture' },
  { name: 'Cyberpunk', prompt: 'cyberpunk style, neon lights, futuristic city, dystopian, high tech' },
  { name: 'Pintura Impressionista', prompt: 'impressionistic painting, impasto, swirling brushstrokes, vibrant colors' },
  { name: 'Pixel Art', prompt: 'pixel art, 16-bit, retro gaming style, nostalgic' },
  { name: 'Renderização 3D', prompt: '3d render, photorealistic render, beautifully lit, detailed, vfx' },
  { name: 'Esboço a Carvão', prompt: 'charcoal sketch, black and white, textured paper, highly detailed' },
  { name: 'Arte Steampunk', prompt: 'steampunk, gears, brass, victorian era, intricate details' },
  { name: 'Minimalista', prompt: 'minimalist, clean lines, simple, elegant, muted colors' },
  { name: 'Retrô-ondas', prompt: 'retrowave, synthwave, 80s aesthetic, neon grid, vibrant pink and blue' },
];

const aspectRatios = [
  { name: 'Quadrado', value: '1:1' },
  { name: 'Paisagem', value: '16:9' },
  { name: 'Retrato', value: '9:16' },
  { name: 'Largo', value: '4:3' },
  { name: 'Alto', value: '3:4' },
];

const imageFileToImageData = (file: File): Promise<ImageData> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const base64String = (event.target?.result as string).split(',')[1];
        if (base64String) {
          resolve({ base64: base64String, mimeType: file.type, name: file.name });
        } else {
          reject(new Error("Failed to read file as base64."));
        }
      };
      reader.onerror = (error) => reject(error);
      reader.readAsDataURL(file);
    });
};

const FunctionCard: React.FC<{
  id: string;
  icon: string;
  name: string;
  isActive: boolean;
  onClick: (id: any) => void;
}> = ({ id, icon, name, isActive, onClick }) => (
  <button
    data-function={id}
    onClick={() => onClick(id)}
    className={`function-card relative flex flex-col items-center justify-center p-4 rounded-lg border-2 transition-all duration-300 transform hover:-translate-y-1 ${
      isActive
        ? 'bg-indigo-600 border-indigo-500 shadow-lg shadow-indigo-600/50'
        : 'bg-slate-700 border-slate-600 hover:bg-slate-600 hover:border-slate-500'
    }`}
  >
    <div className="text-3xl mb-2">{icon}</div>
    <div className="text-sm font-semibold text-center">{name}</div>
  </button>
);

const UploadArea: React.FC<{
  id: string;
  title: string;
  onImageUpload: (file: File) => void;
  previewSrc?: string;
  previewOpacity?: number;
  className?: string;
}> = ({ id, title, onImageUpload, previewSrc, previewOpacity, className }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      onImageUpload(e.target.files[0]);
    }
  };

  return (
    <div
      className={`upload-area-dual group relative flex flex-col items-center justify-center p-4 text-center border-2 border-dashed border-slate-600 rounded-lg cursor-pointer hover:bg-slate-700/50 hover:border-indigo-500 transition-colors ${className}`}
      onClick={() => inputRef.current?.click()}
    >
      <input
        type="file"
        id={id}
        ref={inputRef}
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />
      {previewSrc ? (
        <img id={`${id}Preview`} src={previewSrc} alt="Preview" className="image-preview absolute inset-0 w-full h-full object-cover rounded-lg" style={{ opacity: previewOpacity ?? 1 }} />
      ) : (
        <>
          <div className="text-3xl text-slate-500 group-hover:text-indigo-400 transition-colors">🖼️</div>
          <div className="font-semibold mt-1">{title}</div>
          <div className="mt-2 px-4 py-2 bg-indigo-600 group-hover:bg-indigo-500 rounded-lg text-white font-semibold text-sm pointer-events-none transition-colors">
            Selecionar Imagem
          </div>
        </>
      )}
    </div>
  );
};

const InpaintCanvas = forwardRef<
  { clear: () => void },
  {
    image: ImageData;
    onMaskChange: (mask: ImageData | null) => void;
    brushSize: number;
  }
>(({ image, onMaskChange, brushSize }, ref) => {
    const canvasContainerRef = useRef<HTMLDivElement>(null);
    const imageCanvasRef = useRef<HTMLCanvasElement>(null);
    const drawingCanvasRef = useRef<HTMLCanvasElement>(null);
    const [isDrawing, setIsDrawing] = useState(false);
    const [lastPos, setLastPos] = useState<{ x: number, y: number } | null>(null);

    const getCanvasAndContext = (ref: React.RefObject<HTMLCanvasElement>) => {
        const canvas = ref.current;
        const ctx = canvas?.getContext('2d');
        return { canvas, ctx };
    };

    useImperativeHandle(ref, () => ({
        clear: () => {
            const { canvas, ctx } = getCanvasAndContext(drawingCanvasRef);
            if(canvas && ctx) {
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                onMaskChange(null);
            }
        }
    }));

    const draw = useCallback((e: React.MouseEvent | React.TouchEvent) => {
        if (!isDrawing) return;
        const { canvas, ctx } = getCanvasAndContext(drawingCanvasRef);
        if (!canvas || !ctx) return;
        
        const rect = canvas.getBoundingClientRect();
        const nativeEvent = 'touches' in e.nativeEvent ? e.nativeEvent.touches[0] : e.nativeEvent;
        const x = (nativeEvent.clientX - rect.left) / rect.width * canvas.width;
        const y = (nativeEvent.clientY - rect.top) / rect.height * canvas.height;

        ctx.strokeStyle = '#000000';
        ctx.fillStyle = '#000000';
        ctx.lineWidth = brushSize;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        if(lastPos) {
            ctx.beginPath();
            ctx.moveTo(lastPos.x, lastPos.y);
            ctx.lineTo(x, y);
            ctx.stroke();
        }
        setLastPos({ x, y });
    }, [isDrawing, lastPos, brushSize]);
    
    const startDrawing = useCallback((e: React.MouseEvent | React.TouchEvent) => {
        const { canvas } = getCanvasAndContext(drawingCanvasRef);
        if (!canvas) return;
        const rect = canvas.getBoundingClientRect();
        const nativeEvent = 'touches' in e.nativeEvent ? e.nativeEvent.touches[0] : e.nativeEvent;
        const x = (nativeEvent.clientX - rect.left) / rect.width * canvas.width;
        const y = (nativeEvent.clientY - rect.top) / rect.height * canvas.height;
        
        setIsDrawing(true);
        setLastPos({ x, y });
    }, []);

    const stopDrawing = useCallback(() => {
        if (!isDrawing) return;
        setIsDrawing(false);
        setLastPos(null);
        const { canvas } = getCanvasAndContext(drawingCanvasRef);
        if (canvas) {
            const dataUrl = canvas.toDataURL('image/png');
            const { base64, mimeType } = { base64: dataUrl.split(',')[1], mimeType: 'image/png' };
            onMaskChange({ base64, mimeType, name: 'mask.png' });
        }
    }, [isDrawing, onMaskChange]);

    useEffect(() => {
        const { canvas: imgCanvas, ctx: imgCtx } = getCanvasAndContext(imageCanvasRef);
        const { canvas: drawCanvas, ctx: drawCtx } = getCanvasAndContext(drawingCanvasRef);
        if (!imgCanvas || !imgCtx || !drawCanvas || !drawCtx) return;

        const img = new Image();
        img.crossOrigin = "anonymous";
        img.src = `data:${image.mimeType};base64,${image.base64}`;
        img.onload = () => {
            imgCanvas.width = img.naturalWidth;
            imgCanvas.height = img.naturalHeight;
            drawCanvas.width = img.naturalWidth;
            drawCanvas.height = img.naturalHeight;
            
            imgCtx.drawImage(img, 0, 0);
            
            if (canvasContainerRef.current) {
                canvasContainerRef.current.style.aspectRatio = `${img.naturalWidth} / ${img.naturalHeight}`;
            }

            drawCtx.clearRect(0, 0, drawCanvas.width, drawCanvas.height);
            onMaskChange(null);
        };
    }, [image, onMaskChange]);

    return (
        <div ref={canvasContainerRef} className="relative w-full max-w-full mx-auto" >
            <canvas ref={imageCanvasRef} className="absolute inset-0 w-full h-full rounded-lg" />
            <canvas 
                ref={drawingCanvasRef}
                className="absolute inset-0 w-full h-full cursor-crosshair opacity-50"
                onMouseDown={startDrawing}
                onMouseMove={draw}
                onMouseUp={stopDrawing}
                onMouseLeave={stopDrawing}
                onTouchStart={startDrawing}
                onTouchMove={draw}
                onTouchEnd={stopDrawing}
            />
        </div>
    );
});

interface LeftPanelProps {
    state: AppState;
    dispatch: React.Dispatch<AppAction>;
    inpaintCanvasRef: React.RefObject<{ clear: () => void; }>;
    onGenerate: () => void;
    onResetProject: () => void;
    onHistoryClick: (item: HistoryItem) => void;
}

export const LeftPanel: React.FC<LeftPanelProps> & { editFunctions: EditFunctionConfig[] } = ({
    state,
    dispatch,
    inpaintCanvasRef,
    onGenerate,
    onResetProject,
    onHistoryClick,
}) => {
    const {
        appMode, mode, activeCreateFunction, activeEditFunction, prompt, script,
        negativePrompt, numberOfImages, selectedStyle, aspectRatios: selectedAspectRatios, image1,
        image2, ingredientImages, isLoading, history, error, brushSize, composeOpacity
    } = state;

    const handleImageUpload = useCallback(async (file: File, imageSlot: 1 | 2) => {
        try {
            const imageData = await imageFileToImageData(file);
            dispatch({ type: 'SET_IMAGE', payload: { slot: imageSlot, image: imageData } });
        } catch (err) {
            dispatch({ type: 'SET_ERROR', payload: "Falha ao carregar a imagem." });
            console.error(err);
        }
    }, [dispatch]);

    const handleIngredientUpload = useCallback(async (file: File) => {
        if (ingredientImages.length >= 3) {
            dispatch({ type: 'SET_ERROR', payload: "Você pode adicionar no máximo 3 ingredientes." });
            return;
        }
        try {
            const imageData = await imageFileToImageData(file);
            dispatch({ type: 'ADD_INGREDIENT_IMAGE', payload: imageData });
        } catch (err) {
            dispatch({ type: 'SET_ERROR', payload: "Falha ao carregar o ingrediente." });
            console.error(err);
        }
    }, [dispatch, ingredientImages.length]);
    
    const currentEditFunctionDetails = editFunctions.find(fn => fn.id === activeEditFunction);
    const promptPlaceholder = mode === Mode.Create 
      ? "Descreva a imagem que você deseja criar..."
      : currentEditFunctionDetails?.placeholder || "Descreva a modificação desejada...";
    const isPromptDisabled = appMode === 'studio' && mode === Mode.Edit && currentEditFunctionDetails?.disablePrompt;
    
    const showAspectRatioControl = (appMode === 'studio' && mode === Mode.Create) || appMode === 'thumbnail';
    const isMultiAspectDisabled = mode === Mode.Create && ingredientImages.length > 0;
    
    const showInpaintCanvas = mode === Mode.Edit && (activeEditFunction === 'inpaint' || activeEditFunction === 'remove-object');

    return (
        <div className="left-panel w-full md:w-[450px] bg-slate-800/50 backdrop-blur-sm border-r border-slate-700 p-6 flex flex-col">
          {/* === HEADER (static) === */}
          <div className="flex-shrink-0">
            <div className="header-section flex justify-between items-center">
                <div>
                  <h1 className="panel-title text-2xl font-bold text-white">🎨 AI Image Studio</h1>
                  <p className="panel-subtitle text-slate-400">Gerador profissional de imagens e capas</p>
                </div>
                <button onClick={onResetProject} title="Novo Projeto" className="p-2 rounded-full text-slate-400 hover:bg-slate-700 hover:text-white transition-colors duration-200">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
            </div>
          </div>
    
          {/* === SCROLLABLE AREA (grows) === */}
          <div className="mt-6 flex-grow min-h-0 overflow-y-auto -mr-4 pr-4">
            {/* Controls Content */}
            <div className="flex border-b border-slate-700">
                <button onClick={() => dispatch({ type: 'SET_APP_MODE', payload: 'studio' })} className={`flex-1 p-3 text-sm font-semibold transition-colors duration-200 border-b-2 ${appMode === 'studio' ? 'text-white border-indigo-500' : 'text-slate-400 border-transparent hover:bg-slate-700/50 hover:text-white'}`}>🎨 Studio</button>
                <button onClick={() => dispatch({ type: 'SET_APP_MODE', payload: 'thumbnail' })} className={`flex-1 p-3 text-sm font-semibold transition-colors duration-200 border-b-2 ${appMode === 'thumbnail' ? 'text-white border-indigo-500' : 'text-slate-400 border-transparent hover:bg-slate-700/50 hover:text-white'}`}>🎥 Capa</button>
            </div>

            <div className="py-6 space-y-6">
                {appMode === 'studio' && (
                    <div>
                        <label htmlFor="prompt" className="section-title text-sm font-semibold mb-2 text-slate-300 block">💭 Descreva sua ideia</label>
                        <textarea id="prompt" className={`prompt-input w-full h-28 p-3 bg-slate-900 border border-slate-700 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition resize-none ${isPromptDisabled ? 'disabled:bg-slate-800 disabled:cursor-not-allowed' : ''}`} placeholder={promptPlaceholder} value={prompt} onChange={(e) => dispatch({ type: 'SET_PROMPT', payload: e.target.value })} disabled={isPromptDisabled} />
                    </div>
                )}
                
                {appMode === 'thumbnail' && (
                    <div>
                        <label htmlFor="script" className="section-title text-sm font-semibold mb-2 text-slate-300 block">📝 Cole seu roteiro</label>
                        <textarea
                            id="script"
                            className="prompt-input w-full h-48 p-3 bg-slate-900 border border-slate-700 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition resize-none"
                            placeholder="Cole o roteiro do seu vídeo aqui. A IA irá analisar e criar a melhor capa..."
                            value={script}
                            onChange={(e) => dispatch({ type: 'SET_SCRIPT', payload: e.target.value })}
                        />
                    </div>
                )}
        
                <div>
                    <label htmlFor="negative-prompt" className="section-title text-sm font-semibold mb-2 text-slate-300 block">🚫 O que evitar (Prompt Negativo)</label>
                    <textarea id="negative-prompt" className="prompt-input w-full h-20 p-3 bg-slate-900 border border-slate-700 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition resize-none" placeholder="Ex: texto, mãos mal desenhadas, desfocado..." value={negativePrompt} onChange={(e) => dispatch({ type: 'SET_NEGATIVE_PROMPT', payload: e.target.value })} />
                </div>
        
                <div>
                    <label htmlFor="style-select" className="section-title text-sm font-semibold mb-2 text-slate-300 block">🎨 Estilo Artístico</label>
                    <select id="style-select" value={selectedStyle} onChange={(e) => dispatch({ type: 'SET_SELECTED_STYLE', payload: e.target.value })} className="w-full p-3 bg-slate-900 border border-slate-700 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition">
                        {artisticStyles.map(style => (<option key={style.name} value={style.prompt}>{style.name}</option>))}
                    </select>
                </div>
                
                {showAspectRatioControl && (
                    <div>
                        <label className="section-title text-sm font-semibold mb-2 text-slate-300 block">📐 Proporções de Saída {isMultiAspectDisabled && <span className="text-xs text-slate-400">(Indisponível com Ingredientes)</span>}</label>
                        <div className="grid grid-cols-3 gap-2">
                            {aspectRatios.map(ratio => (
                                <button 
                                    key={ratio.value} 
                                    onClick={() => !isMultiAspectDisabled && dispatch({ type: 'TOGGLE_ASPECT_RATIO', payload: ratio.value })}
                                    disabled={isMultiAspectDisabled}
                                    className={`p-2 rounded-md text-xs sm:text-sm font-semibold transition ${selectedAspectRatios.includes(ratio.value) ? 'bg-indigo-600' : 'bg-slate-700 hover:bg-slate-600'} ${isMultiAspectDisabled ? 'opacity-50 cursor-not-allowed' : ''}`}>
                                    {ratio.name}
                                </button>
                            ))}
                        </div>
                    </div>
                )}
        
                {appMode === 'studio' && 
                <div className="space-y-6">
                    <div className="flex border-b border-slate-700">
                        <button onClick={() => dispatch({ type: 'SET_MODE', payload: Mode.Create })} className={`flex-1 p-3 text-sm font-semibold transition-colors duration-200 border-b-2 ${mode === Mode.Create ? 'text-white border-indigo-500' : 'text-slate-400 border-transparent hover:bg-slate-700/50 hover:text-white'}`}>Criar</button>
                        <button onClick={() => dispatch({ type: 'SET_MODE', payload: Mode.Edit })} className={`flex-1 p-3 text-sm font-semibold transition-colors duration-200 border-b-2 ${mode === Mode.Edit ? 'text-white border-indigo-500' : 'text-slate-400 border-transparent hover:bg-slate-700/50 hover:text-white'}`}>Editar</button>
                    </div>
          
                    {mode === Mode.Create && (
                    <div className="space-y-6">
                        <div>
                            <label className="section-title text-sm font-semibold text-slate-300">
                                🧪 Ingredientes Visuais <span className="text-xs text-slate-400">(Opcional)</span>
                            </label>
                            <p className="text-xs text-slate-400 mt-1 mb-3">Adicione até 3 imagens de referência para guiar o estilo ou personagem.</p>
                            <div className="grid grid-cols-3 gap-2">
                                {ingredientImages.map((img, index) => (
                                    <div key={index} className="relative group aspect-square">
                                        <img src={`data:${img.mimeType};base64,${img.base64}`} alt={`Ingrediente ${index + 1}`} className="w-full h-full object-cover rounded-md"/>
                                        <button 
                                            onClick={() => dispatch({ type: 'REMOVE_INGREDIENT_IMAGE', payload: index })} 
                                            className="absolute top-1 right-1 w-5 h-5 bg-black/60 rounded-full text-white text-xs flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                                        >
                                            X
                                        </button>
                                    </div>
                                ))}
                                {ingredientImages.length < 3 && (
                                    <div
                                        onClick={() => document.getElementById('ingredientUploadInput')?.click()}
                                        className="flex flex-col items-center justify-center text-center border-2 border-dashed border-slate-600 rounded-lg cursor-pointer hover:bg-slate-700/50 hover:border-indigo-500 transition-colors p-4 aspect-square"
                                    >
                                        <div className="text-2xl text-slate-500">+</div>
                                        <div className="text-xs mt-1">Adicionar</div>
                                        <input type="file" id="ingredientUploadInput" accept="image/*" onChange={(e) => e.target.files && e.target.files[0] && handleIngredientUpload(e.target.files[0])} className="hidden"/>
                                    </div>
                                )}
                            </div>
                        </div>
        
                        <div>
                            <label className="section-title text-sm font-semibold mb-2 text-slate-300 block">🖼️ Número de Imagens</label>
                            <div className="grid grid-cols-3 gap-2">
                                {[1, 2, 4].map(num => (
                                    <button key={num} onClick={() => dispatch({ type: 'SET_NUMBER_OF_IMAGES', payload: num })} className={`p-2 rounded-md text-sm font-semibold transition ${numberOfImages === num ? 'bg-indigo-600' : 'bg-slate-700 hover:bg-slate-600'}`}>
                                        {num} {num > 1 ? 'imagens' : 'imagem'}
                                    </button>
                                ))}
                            </div>
                        </div>
                        <div id="createFunctions" className="functions-section">
                            <div className="functions-grid grid grid-cols-2 gap-3">
                                {createFunctions.map(fn => <FunctionCard key={fn.id} {...fn} isActive={activeCreateFunction === fn.id} onClick={(id) => dispatch({ type: 'SET_ACTIVE_CREATE_FUNCTION', payload: id })} />)}
                            </div>
                        </div>
                    </div>
                    )}
                    
                    {mode === Mode.Edit && (
                    <div className="space-y-6">
                        <div id="editFunctions" className="functions-section">
                            <div className="functions-grid grid grid-cols-2 gap-3">
                                {editFunctions.map(fn => <FunctionCard key={fn.id} {...fn} isActive={activeEditFunction === fn.id} onClick={(id) => dispatch({ type: 'SET_ACTIVE_EDIT_FUNCTION', payload: id })} />)}
                            </div>
                        </div>
        
                        {showInpaintCanvas && image1 && (
                            <div className="space-y-3">
                                <div className="flex justify-between items-center">
                                    <div className="section-title text-sm font-semibold text-slate-300">🖌️ Pincel</div>
                                    <button onClick={() => inpaintCanvasRef.current?.clear()} className="text-sm font-medium text-indigo-400 hover:text-indigo-300 transition px-2 py-1 rounded-md hover:bg-slate-700">Limpar Máscara</button>
                                </div>
                                <InpaintCanvas ref={inpaintCanvasRef} image={image1} onMaskChange={(mask) => dispatch({ type: 'SET_MASK_IMAGE', payload: mask })} brushSize={brushSize} />
                                <div className="flex flex-col space-y-2 pt-2">
                                    <label htmlFor="brush-size" className="text-xs text-slate-400">Tamanho do Pincel: {brushSize}</label>
                                    <input type="range" id="brush-size" min="5" max="100" value={brushSize} onChange={(e) => dispatch({ type: 'SET_BRUSH_SIZE', payload: Number(e.target.value) })} className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-500"/>
                                </div>
                            </div>
                        )}
        
                        {!showInpaintCanvas && (
                            activeEditFunction === 'compose' ? (
                                <div id="twoImagesSection" className="functions-section flex flex-col gap-3">
                                    <div className="section-title text-sm font-semibold text-slate-300">📸 Duas Imagens Necessárias</div>
                                    <UploadArea id="imageUpload1" title="Primeira Imagem (Fundo)" onImageUpload={(file) => handleImageUpload(file, 1)} previewSrc={image1 ? `data:${image1.mimeType};base64,${image1.base64}` : undefined} className="h-24"/>
                                    <UploadArea id="imageUpload2" title="Segunda Imagem (Frente)" onImageUpload={(file) => handleImageUpload(file, 2)} previewSrc={image2 ? `data:${image2.mimeType};base64,${image2.base64}` : undefined} className="h-24" previewOpacity={composeOpacity}/>
                                    {image2 && (
                                        <div className="flex flex-col space-y-2 pt-2">
                                            <label htmlFor="compose-opacity" className="text-xs text-slate-400">Opacidade da Segunda Imagem: {Math.round(composeOpacity * 100)}%</label>
                                            <input 
                                                type="range" 
                                                id="compose-opacity" 
                                                min="0" 
                                                max="1" 
                                                step="0.05" 
                                                value={composeOpacity} 
                                                onChange={(e) => dispatch({ type: 'SET_COMPOSE_OPACITY', payload: Number(e.target.value) })} 
                                                className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                                            />
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <div>
                                    <div className="section-title text-sm font-semibold mb-2 text-slate-300">🖼️ Imagem para Editar</div>
                                    <UploadArea id="imageUpload" title="Carregar Imagem" onImageUpload={(file) => handleImageUpload(file, 1)} previewSrc={image1 ? `data:${image1.mimeType};base64,${image1.base64}` : undefined} className="h-32"/>
                                </div>
                            )
                        )}
                    </div>
                    )}
                </div>
                }
            </div>

            {/* History Content */}
            <div className="history-section pt-6 border-t border-slate-700">
                <div className="section-title text-sm font-semibold mb-2 text-slate-300 flex justify-between items-center">
                    <span>📜 Histórico da Sessão</span>
                    <button onClick={() => dispatch({ type: 'UNDO_LAST_ACTION' })} disabled={history.length === 0} title="Desfazer Última Geração" className="p-1 text-xl rounded-full text-slate-400 hover:bg-slate-700 hover:text-white transition disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-transparent">
                    ↩️
                    </button>
                </div>
                {history.length > 0 ? (
                    <div className="grid grid-cols-4 gap-2">
                        {history.map((item) => (
                             <div key={item.id} className="aspect-square rounded-md overflow-hidden group relative cursor-pointer" onClick={() => onHistoryClick(item)}>
                                <img src={`data:${item.images[0].mimeType};base64,${item.images[0].base64}`} alt={`History item`} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300" />
                                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="text-center text-xs text-slate-500 py-4 flex items-center justify-center">Nenhuma imagem gerada ainda.</div>
                )}
            </div>
          </div>
    
          {/* === FOOTER (static) === */}
          <div className="pt-6 flex-shrink-0">
            {error && <div className="text-red-400 text-sm bg-red-900/50 p-3 rounded-lg mb-4">{error}</div>}
            <button id="generateBtn" onClick={onGenerate} disabled={isLoading} className="generate-btn w-full h-14 px-6 bg-indigo-600 rounded-lg text-white font-semibold flex items-center justify-center hover:bg-indigo-500 disabled:bg-slate-600 disabled:cursor-not-allowed transition-all duration-300 shadow-lg shadow-indigo-600/30 hover:shadow-xl hover:shadow-indigo-500/40 transform hover:-translate-y-0.5">
              {isLoading ? <div className="spinner w-6 h-6 border-2 rounded-full animate-spin"></div> : <span className="btn-text text-lg">🚀 Gerar Imagem</span>}
            </button>
          </div>
        </div>
        );
};
LeftPanel.editFunctions = editFunctions;