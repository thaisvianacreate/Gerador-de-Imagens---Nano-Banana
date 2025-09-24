import React, { useReducer, useRef } from 'react';
import type { ImageData, HistoryItem, GenerationParams, CreateFunction, EditFunction } from './types';
import { Mode } from './types';
import { generateImage, editImage } from './services/geminiService';
import { appReducer, initialState } from './state';
import { LeftPanel } from './components/LeftPanel';
import { RightPanel } from './components/RightPanel';
import { MobileModal } from './components/MobileModal';

const dataUrlToImageData = (dataUrl: string, name: string): ImageData => {
    const [header, base64] = dataUrl.split(',');
    if (!header || !base64) throw new Error("Invalid Data URL");
    const mimeTypeMatch = header.match(/:(.*?);/);
    if (!mimeTypeMatch || !mimeTypeMatch[1]) throw new Error("Could not extract MIME type from Data URL");
    
    return { base64, mimeType: mimeTypeMatch[1], name };
};

export default function App() {
  const [state, dispatch] = useReducer(appReducer, initialState);
  const {
      appMode, mode, activeCreateFunction, activeEditFunction, prompt, script, negativePrompt,
      numberOfImages, selectedStyle, aspectRatios, image1, image2, ingredientImages, composeOpacity,
      maskImage, generatedImages, history, isLoading, upscalingIndex, error, isModalOpen, modalImageIndex
  } = state;

  const inpaintCanvasRef = useRef<{ clear: () => void }>(null);

  const getModifiedPrompt = () => {
    let basePrompt;

    if (appMode === 'thumbnail') {
      basePrompt = `Create a compelling, clickable 16:9 YouTube thumbnail for a video with the following script. The thumbnail should be visually striking, capture the essence of the video, and focus on a single, powerful image. Avoid text unless absolutely necessary. Script: "${script}"`;
    } else { // studio mode
      if (mode === Mode.Create) {
        switch (activeCreateFunction) {
          case 'sticker': basePrompt = `Die-cut sticker, vector, cartoon, white background of: ${prompt}`; break;
          case 'text': basePrompt = `Clean, modern, typography-focused logo design with the text "${prompt}". Minimalist, vector, on a plain white background.`; break;
          case 'comic': basePrompt = `Comic book style art, vibrant colors, bold lines, dynamic action of: ${prompt}`; break;
          default: basePrompt = prompt;
        }
        if (ingredientImages.length > 0) {
          basePrompt = `Using the provided image(s) as a direct reference for style, subject, and character design, create a new image depicting: ${basePrompt}`;
        }
      } else { // Edit mode
          const editFunction = LeftPanel.editFunctions.find(fn => fn.id === activeEditFunction);
          if (editFunction) {
            const options = activeEditFunction === 'compose' ? { opacity: composeOpacity } : undefined;
            basePrompt = editFunction.getPrompt(prompt, options);
          } else {
            basePrompt = prompt; // Fallback for safety
          }
      }
    }
    
    let finalPrompt = basePrompt;
    if (selectedStyle) {
      finalPrompt = finalPrompt ? `${finalPrompt}, ${selectedStyle}` : selectedStyle;
    }
    if (negativePrompt.trim()) {
        finalPrompt += `. Avoid: ${negativePrompt.trim()}`;
    }
    return finalPrompt;
  };

  const generateAction = async () => {
    dispatch({ type: 'START_GENERATION' });
    const finalPrompt = getModifiedPrompt();
    
    const currentEditFunctionDetails = LeftPanel.editFunctions.find(fn => fn.id === activeEditFunction);

    if (appMode === 'thumbnail' && !script.trim()) {
      dispatch({ type: 'SET_ERROR', payload: "Por favor, cole o roteiro do seu vídeo." });
      return;
    }
    if (appMode === 'studio') {
      const isPromptlessAction = mode === Mode.Edit && currentEditFunctionDetails?.disablePrompt;
      if (!prompt.trim() && !isPromptlessAction) {
        dispatch({ type: 'SET_ERROR', payload: "Por favor, descreva sua ideia." });
        return;
      }
    }
    
    try {
      let resultImages: ImageData[];

      if ((appMode === 'thumbnail' || mode === Mode.Create) && ingredientImages.length === 0) {
        if (aspectRatios.length === 0) {
          dispatch({ type: 'SET_ERROR', payload: "Por favor, selecione pelo menos uma proporção." });
          return;
        }
        const generationPromises = aspectRatios.map(ratio =>
          generateImage(finalPrompt, ratio, numberOfImages)
        );
        const resultsByRatio = await Promise.all(generationPromises);
        resultImages = resultsByRatio.flat();
      } else if (mode === Mode.Create && ingredientImages.length > 0) {
        const { imageUrl } = await editImage(finalPrompt, ingredientImages);
        resultImages = [dataUrlToImageData(imageUrl, `generated_${Date.now()}_0.png`)];
      } else { // Edit mode
        if (!image1) {
            dispatch({ type: 'SET_ERROR', payload: "Por favor, envie uma imagem para editar." });
            return;
        }
        if (activeEditFunction === 'compose' && !image2) {
            dispatch({ type: 'SET_ERROR', payload: "A função 'Unir' requer duas imagens." });
            return;
        }
        const needsMask = activeEditFunction === 'inpaint' || activeEditFunction === 'remove-object';
        if (needsMask && !maskImage) {
            dispatch({ type: 'SET_ERROR', payload: "Por favor, marque a área da imagem que deseja alterar." });
            return;
        }
        
        const imagesToEdit = [image1];
        if (activeEditFunction === 'compose' && image2) {
            imagesToEdit.push(image2);
        }

        const { imageUrl } = await editImage(finalPrompt, imagesToEdit, needsMask ? maskImage : null);
        resultImages = [dataUrlToImageData(imageUrl, `generated_${Date.now()}_0.png`)];
      }
      
      const currentParams: GenerationParams = {
        appMode, mode, activeCreateFunction, activeEditFunction, prompt, script, negativePrompt,
        numberOfImages, selectedStyle, aspectRatios, image1, image2, ingredientImages, composeOpacity
      };
      
      dispatch({ type: 'FINISH_GENERATION', payload: { images: resultImages, params: currentParams } });
      
      if (window.innerWidth < 768) {
          dispatch({ type: 'OPEN_MODAL', payload: 0 });
      }
    } catch (err) {
      dispatch({ type: 'SET_ERROR', payload: err instanceof Error ? err.message : "Ocorreu um erro desconhecido." });
    }
  };
  
  const downloadImage = (imageData: ImageData) => {
    const link = document.createElement('a');
    link.href = `data:${imageData.mimeType};base64,${imageData.base64}`;
    link.download = imageData.name || `ai_studio_${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };
  
  const editCurrentImage = (imageData: ImageData) => {
    dispatch({ type: 'SET_EDIT_IMAGE', payload: imageData });
  };

  const upscaleImage = async (imageData: ImageData, index: number) => {
    dispatch({ type: 'START_UPSCALING', payload: index });
    try {
      const upscalePrompt = "Upscale this image to 4k resolution. Enhance details, increase sharpness, and improve overall quality. Do not add or change any elements in the image content.";
      const { imageUrl: upscaledImageUrl } = await editImage(upscalePrompt, [imageData]);
      
      const upscaledImageData = dataUrlToImageData(upscaledImageUrl, `upscaled_${imageData.name}`);

      dispatch({ type: 'FINISH_UPSCALING', payload: { index, originalImage: imageData, upscaledImage: upscaledImageData } });

    } catch(err) {
      dispatch({ type: 'SET_ERROR', payload: err instanceof Error ? err.message : "Falha ao aprimorar a imagem." });
    }
  };

  const handleHistoryClick = (item: HistoryItem) => {
    dispatch({ type: 'RESTORE_FROM_HISTORY', payload: item });
    if (window.innerWidth < 768) {
      dispatch({ type: 'OPEN_MODAL', payload: 0 });
    }
  };

  const handleResetProject = () => {
    if(window.confirm("Tem certeza que deseja iniciar um novo projeto? Todo o seu trabalho e histórico da sessão serão perdidos.")) {
        dispatch({ type: 'RESET_STATE' });
        if (inpaintCanvasRef.current) {
          inpaintCanvasRef.current.clear();
        }
    }
  };

  return (
    <div className="container flex h-screen w-screen font-sans">
      <LeftPanel
        state={state}
        dispatch={dispatch}
        inpaintCanvasRef={inpaintCanvasRef}
        onGenerate={generateAction}
        onResetProject={handleResetProject}
        onHistoryClick={handleHistoryClick}
      />
      <RightPanel
        isLoading={isLoading}
        generatedImages={generatedImages}
        upscalingIndex={upscalingIndex}
        onUpscale={upscaleImage}
        onEdit={editCurrentImage}
        onDownload={downloadImage}
      />
      <MobileModal
        isOpen={isModalOpen}
        images={generatedImages}
        currentIndex={modalImageIndex}
        upscalingIndex={upscalingIndex}
        dispatch={dispatch}
        onUpscale={upscaleImage}
        onEdit={editCurrentImage}
        onDownload={downloadImage}
      />
    </div>
  );
}