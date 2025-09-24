import React from 'react';
import type { ImageData } from '../types';
import type { AppAction } from '../state';

interface MobileModalProps {
    isOpen: boolean;
    images: ImageData[] | null;
    currentIndex: number;
    upscalingIndex: number | null;
    dispatch: React.Dispatch<AppAction>;
    onUpscale: (image: ImageData, index: number) => void;
    onEdit: (image: ImageData) => void;
    onDownload: (image: ImageData) => void;
}

export const MobileModal: React.FC<MobileModalProps> = ({
    isOpen,
    images,
    currentIndex,
    upscalingIndex,
    dispatch,
    onUpscale,
    onEdit,
    onDownload
}) => {
    if (!isOpen || !images) return null;

    const currentImage = images[currentIndex];
    
    const resetForNewImage = () => {
        dispatch({ type: 'CLOSE_MODAL' });
    }

    return (
        <div id="mobileModal" className="mobile-modal fixed inset-0 bg-black/90 backdrop-blur-sm flex flex-col p-4 z-50 md:hidden">
            <div className="modal-content relative flex-1 flex items-center justify-center">
                <img id="modalImage" src={`data:${currentImage.mimeType};base64,${currentImage.base64}`} alt="Arte gerada por IA" className="modal-image max-w-full max-h-full rounded-lg" />

                {upscalingIndex === currentIndex && (
                    <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center rounded-lg">
                        <div className="spinner w-8 h-8 border-2 rounded-full animate-spin"></div>
                        <span className="mt-2 text-sm">Aprimorando...</span>
                    </div>
                )}

                {images.length > 1 && (
                    <>
                        <button
                            onClick={() => dispatch({ type: 'SET_MODAL_INDEX', payload: (currentIndex - 1 + images.length) % images.length })}
                            className="absolute left-0 top-1/2 -translate-y-1/2 p-2 bg-black/50 rounded-full mx-2 disabled:opacity-50"
                            disabled={upscalingIndex !== null}
                        >◀️</button>
                        <button
                            onClick={() => dispatch({ type: 'SET_MODAL_INDEX', payload: (currentIndex + 1) % images.length })}
                            className="absolute right-0 top-1/2 -translate-y-1/2 p-2 bg-black/50 rounded-full mx-2 disabled:opacity-50"
                            disabled={upscalingIndex !== null}
                        >▶️</button>
                    </>
                )}
            </div>
            <div className="flex-shrink-0 mt-4">
                <div className="modal-actions grid grid-cols-2 grid-rows-2 gap-3">
                    <button onClick={() => onUpscale(currentImage, currentIndex)} disabled={upscalingIndex !== null} className="modal-btn flex items-center justify-center space-x-2 p-3 bg-slate-700 rounded-lg text-center text-sm font-semibold disabled:bg-slate-800 disabled:cursor-not-allowed transition"><span>🪄</span> <span>Aprimorar</span></button>
                    <button onClick={() => onEdit(currentImage)} disabled={upscalingIndex !== null} className="modal-btn flex items-center justify-center space-x-2 p-3 bg-slate-700 rounded-lg text-center text-sm font-semibold disabled:bg-slate-800 disabled:cursor-not-allowed transition"><span>✏️</span> <span>Editar</span></button>
                    <button onClick={() => onDownload(currentImage)} disabled={upscalingIndex !== null} className="modal-btn flex items-center justify-center space-x-2 p-3 bg-indigo-600 rounded-lg text-center text-sm font-semibold disabled:bg-indigo-800 disabled:cursor-not-allowed transition"><span>💾</span> <span>Salvar</span></button>
                    <button onClick={resetForNewImage} disabled={upscalingIndex !== null} className="modal-btn flex items-center justify-center space-x-2 p-3 bg-slate-700 rounded-lg text-center text-sm font-semibold disabled:bg-slate-800 disabled:cursor-not-allowed transition"><span>✨</span> <span>Nova</span></button>
                </div>
            </div>
        </div>
    );
};