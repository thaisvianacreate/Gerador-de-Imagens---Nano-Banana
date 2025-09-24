import React from 'react';
import type { ImageData } from '../types';

interface RightPanelProps {
    isLoading: boolean;
    generatedImages: ImageData[] | null;
    upscalingIndex: number | null;
    onUpscale: (image: ImageData, index: number) => void;
    onEdit: (image: ImageData) => void;
    onDownload: (image: ImageData) => void;
}

export const RightPanel: React.FC<RightPanelProps> = ({
    isLoading,
    generatedImages,
    upscalingIndex,
    onUpscale,
    onEdit,
    onDownload
}) => {
    return (
        <div className="right-panel hidden md:flex flex-1 flex-col items-center justify-center bg-slate-900/70 p-8">
            {isLoading ? (
                <div id="loadingContainer" className="loading-container text-center">
                    <div className="loading-spinner w-16 h-16 border-4 rounded-full animate-spin mx-auto"></div>
                    <div className="loading-text text-slate-400 mt-4">Gerando sua imagem...</div>
                </div>
            ) : generatedImages ? (
                <div id="imageContainer" className={`w-full h-full p-4 grid gap-6 ${generatedImages.length > 1 ? 'grid-cols-2' : 'grid-cols-1 place-items-center'}`}>
                    {generatedImages.map((img, index) => (
                        <div key={`${index}-${img.name}`} className="relative group flex items-center justify-center w-full h-full">
                            <img src={`data:${img.mimeType};base64,${img.base64}`} alt={`Arte gerada ${index + 1}`} className="max-w-full max-h-full object-contain rounded-lg shadow-2xl" />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-lg"></div>
                            <div className="absolute bottom-4 flex space-x-2 opacity-0 group-hover:opacity-100 transition-all duration-300 transform group-hover:translate-y-0 translate-y-4">
                                <button onClick={() => onUpscale(img, index)} title="Aprimorar" className="action-btn w-11 h-11 bg-black/50 backdrop-blur-sm rounded-full flex items-center justify-center hover:bg-indigo-600 text-xl transition-all duration-200 hover:scale-110">🪄</button>
                                <button onClick={() => onEdit(img)} title="Editar" className="action-btn w-11 h-11 bg-black/50 backdrop-blur-sm rounded-full flex items-center justify-center hover:bg-indigo-600 text-xl transition-all duration-200 hover:scale-110">✏️</button>
                                <button onClick={() => onDownload(img)} title="Download" className="action-btn w-11 h-11 bg-black/50 backdrop-blur-sm rounded-full flex items-center justify-center hover:bg-indigo-600 text-xl transition-all duration-200 hover:scale-110">💾</button>
                            </div>
                            {upscalingIndex === index && (
                                <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center rounded-lg">
                                    <div className="spinner w-8 h-8 border-2 rounded-full animate-spin"></div>
                                    <span className="mt-2 text-sm">Aprimorando...</span>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            ) : (
                <div id="resultPlaceholder" className="result-placeholder text-center text-slate-600 flex flex-col items-center">
                    <div className="result-placeholder-icon text-8xl bg-clip-text text-transparent bg-gradient-to-br from-indigo-500 to-purple-500 animate-pulse">🎨</div>
                    <div className="mt-4 text-xl font-medium text-slate-400">Sua obra de arte aparecerá aqui</div>
                    <p className="mt-2 text-slate-500 max-w-sm">Use o painel à esquerda para descrever sua ideia, editar uma imagem ou criar uma capa para seu vídeo.</p>
                </div>
            )}
        </div>
    );
};