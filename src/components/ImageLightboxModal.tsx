import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

interface ImageLightboxModalProps {
  isOpen: boolean;
  title: string;
  subtitle?: string;
  images: string[];
  initialIndex?: number;
  description?: string;
  footer?: React.ReactNode;
  onClose: () => void;
}

export const ImageLightboxModal: React.FC<ImageLightboxModalProps> = ({
  isOpen,
  title,
  subtitle,
  images,
  initialIndex = 0,
  description,
  footer,
  onClose,
}) => {
  const [activeIndex, setActiveIndex] = useState(initialIndex);

  useEffect(() => {
    if (isOpen) {
      setActiveIndex(initialIndex);
    }
  }, [isOpen, initialIndex]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' && images.length > 1) {
        setActiveIndex((prev) => (prev + 1) % images.length);
      }
      if (e.key === 'ArrowLeft' && images.length > 1) {
        setActiveIndex((prev) => (prev - 1 + images.length) % images.length);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, images.length, onClose]);

  if (!isOpen || images.length === 0) return null;

  const safeIndex = activeIndex % images.length;
  const activeSrc = images[safeIndex];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl max-w-4xl w-full max-h-[92vh] overflow-hidden flex flex-col shadow-2xl border border-[#e1e8ed]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#003854] px-4 sm:px-5 py-3 flex items-center justify-between gap-3 text-white border-b-2 border-[#e8b328]">
          <div className="min-w-0">
            <h3 className="font-heading text-sm sm:text-base font-bold truncate">{title}</h3>
            {subtitle && (
              <p className="text-[11px] text-gray-300 truncate">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition shrink-0"
            aria-label="Close enlarged image"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Main Stage */}
        <div className="relative bg-[#f8fafc] flex-1 min-h-[280px] flex items-center justify-center p-4 overflow-hidden">
          <img
            src={activeSrc}
            alt={`${title} - Photo ${safeIndex + 1}`}
            className="max-h-[64vh] max-w-full object-contain rounded shadow-xs"
          />

          {images.length > 1 && (
            <>
              <button
                type="button"
                onClick={() =>
                  setActiveIndex((prev) => (prev - 1 + images.length) % images.length)
                }
                className="absolute left-3 top-1/2 -translate-y-1/2 h-9 w-9 rounded-full bg-[#003854]/80 hover:bg-[#003854] text-white flex items-center justify-center shadow transition"
                aria-label="Previous image"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => setActiveIndex((prev) => (prev + 1) % images.length)}
                className="absolute right-3 top-1/2 -translate-y-1/2 h-9 w-9 rounded-full bg-[#003854]/80 hover:bg-[#003854] text-white flex items-center justify-center shadow transition"
                aria-label="Next image"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
              <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded bg-black/65 text-white text-[11px] font-mono">
                {safeIndex + 1} / {images.length}
              </span>
            </>
          )}
        </div>

        {/* Thumbnails when multiple images */}
        {images.length > 1 && (
          <div className="px-4 py-2.5 bg-white border-t border-[#eef2f5] flex gap-2 overflow-x-auto justify-center">
            {images.map((img, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`h-12 w-16 rounded border-2 overflow-hidden bg-white shrink-0 transition ${
                  safeIndex === idx
                    ? 'border-[#004669] ring-2 ring-[#004669]/20'
                    : 'border-[#e1e8ed] opacity-70 hover:opacity-100'
                }`}
              >
                <img src={img} alt={`Thumb ${idx + 1}`} className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        )}

        {/* Description or Custom Footer */}
        {(description || footer) && (
          <div className="px-4 sm:px-5 py-3 bg-[#F5FAFE] border-t border-[#eef2f5] space-y-2">
            {description && (
              <p className="text-xs text-[#435363] leading-relaxed line-clamp-2">
                {description}
              </p>
            )}
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
