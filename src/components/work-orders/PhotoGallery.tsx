import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ChevronLeft, ChevronRight, ImageIcon } from 'lucide-react';
import { cn } from '../../lib/utils';

interface PhotoGalleryProps {
  photos: string[];
  initialIndex?: number;
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
}

export function PhotoGallery({ photos, initialIndex = 0, isOpen, onClose, title, subtitle }: PhotoGalleryProps) {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);

  useEffect(() => {
    if (isOpen) {
      setCurrentIndex(initialIndex);
    }
  }, [isOpen, initialIndex]);

  if (!isOpen || !photos || photos.length === 0) return null;

  const next = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setCurrentIndex((prev) => (prev + 1) % photos.length);
  };
  
  const prev = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setCurrentIndex((prev) => (prev - 1 + photos.length) % photos.length);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 md:p-8">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-brand-bg/98 backdrop-blur-2xl"
          />
          
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="relative z-10 w-full max-w-6xl h-full flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Bar */}
            <div className="flex items-center justify-between py-4 px-2">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-brand-primary/10 flex items-center justify-center text-brand-primary border border-brand-primary/20 shadow-lg shadow-brand-primary/5">
                  <ImageIcon size={24} />
                </div>
                <div>
                  <h3 className="text-brand-text font-black text-lg md:text-xl uppercase tracking-tighter leading-none mb-1">
                    {title || 'Galeria de Diagnóstico'}
                  </h3>
                  <p className="text-brand-muted text-[10px] font-bold uppercase tracking-widest opacity-60">
                    {subtitle || 'Visualizando evidências fotográficas'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="hidden md:flex bg-slate-900/50 px-4 py-2 rounded-xl border border-brand-border/50 items-center gap-3">
                  <div className="flex gap-1.5">
                    {photos.map((_, i) => (
                      <div 
                        key={i} 
                        className={cn(
                          "w-1.5 h-1.5 rounded-full transition-all duration-300",
                          currentIndex === i ? "bg-brand-primary w-4" : "bg-brand-muted/30"
                        )} 
                      />
                    ))}
                  </div>
                  <span className="text-[10px] font-black text-brand-text/50 uppercase tracking-widest min-w-[60px] text-right">
                    {currentIndex + 1} / {photos.length}
                  </span>
                </div>

                <button
                  onClick={onClose}
                  className="w-12 h-12 bg-white/5 text-brand-muted rounded-2xl flex items-center justify-center hover:bg-rose-500 hover:text-white transition-all shadow-xl cursor-pointer border border-white/5"
                >
                  <X size={24} />
                </button>
              </div>
            </div>

            {/* Main Visualizer */}
            <div className="flex-1 relative min-h-0 flex items-center justify-center bg-slate-900/40 rounded-[32px] border border-brand-border/30 overflow-hidden group">
              <AnimatePresence mode="wait">
                <motion.img
                  key={currentIndex}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 1.05 }}
                  transition={{ duration: 0.3 }}
                  src={photos[currentIndex]}
                  className="w-full h-full object-contain"
                />
              </AnimatePresence>

              {/* Navigation Overlays */}
              {photos.length > 1 && (
                <>
                  <button
                    onClick={prev}
                    className="absolute left-6 p-5 bg-brand-bg/40 backdrop-blur-md border border-white/10 hover:bg-brand-primary hover:text-brand-bg rounded-full text-white transition-all active:scale-90 z-20 shadow-2xl opacity-0 group-hover:opacity-100"
                  >
                    <ChevronLeft size={32} />
                  </button>
                  <button
                    onClick={next}
                    className="absolute right-6 p-5 bg-brand-bg/40 backdrop-blur-md border border-white/10 hover:bg-brand-primary hover:text-brand-bg rounded-full text-white transition-all active:scale-90 z-20 shadow-2xl opacity-0 group-hover:opacity-100"
                  >
                    <ChevronRight size={32} />
                  </button>
                </>
              )}

              {/* Status Info Overlay */}
              <div className="absolute bottom-6 left-1/2 -translate-x-1/2 px-6 py-3 bg-brand-bg/60 backdrop-blur-xl border border-brand-border/50 rounded-2xl flex flex-col items-center gap-1 shadow-2xl">
                 <p className="text-[10px] font-black text-brand-primary uppercase tracking-[0.2em]">Registro Técnico #{currentIndex + 1}</p>
                 <div className="flex gap-1">
                   {photos.map((_, i) => (
                     <button 
                       key={i} 
                       onClick={() => setCurrentIndex(i)}
                       className={cn("h-1 rounded-full transition-all", currentIndex === i ? "w-6 bg-brand-primary" : "w-2 bg-white/20")} 
                     />
                   ))}
                 </div>
              </div>
            </div>

            {/* Thumbnail Strip */}
            <div className="py-6 flex justify-center">
              <div className="flex gap-4 p-3 bg-slate-900/40 rounded-3xl border border-brand-border/30 max-w-full overflow-x-auto scrollbar-hide">
                {photos.map((photo, idx) => (
                  <button
                    key={idx}
                    onClick={() => setCurrentIndex(idx)}
                    className={cn(
                      "w-20 h-20 md:w-24 md:h-24 rounded-2xl overflow-hidden border-2 transition-all shrink-0 cursor-pointer relative group",
                      currentIndex === idx ? "border-brand-primary scale-105 shadow-xl shadow-brand-primary/20" : "border-transparent grayscale opacity-40 hover:opacity-100 hover:grayscale-0"
                    )}
                  >
                    <img src={photo} className="w-full h-full object-cover transition-transform group-hover:scale-110" />
                    {currentIndex === idx && (
                      <div className="absolute inset-0 border-4 border-brand-primary/30 rounded-2xl pointer-events-none" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
