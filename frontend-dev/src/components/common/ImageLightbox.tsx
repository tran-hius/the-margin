import React, { useEffect } from 'react';
import { X, ZoomIn } from 'lucide-react';

export interface LightboxImage {
  src: string;
  alt?: string;
  caption?: string;
}

interface ImageLightboxProps {
  image: LightboxImage | null;
  onClose: () => void;
}

export const ImageLightbox: React.FC<ImageLightboxProps> = ({
  image,
  onClose,
}) => {
  useEffect(() => {
    if (!image) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [image, onClose]);

  if (!image) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0E1014]/92 backdrop-blur-xs flex items-center justify-center p-4 sm:p-8 animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-label={image.alt || 'Image preview'}
      onClick={onClose}
    >
      <button
        type="button"
        onClick={onClose}
        className="fixed top-4 right-4 p-2.5 bg-[#111215]/90 text-[#FBFBF9] border border-[#27282D] hover:bg-[#C93B2B] transition-colors cursor-pointer"
        aria-label="Close lightbox"
      >
        <X className="w-5 h-5" />
      </button>

      <figure
        className="max-w-5xl max-h-[90vh] flex flex-col items-center"
        onClick={(e) => e.stopPropagation()}
      >
        <img
          src={image.src}
          alt={image.alt || ''}
          className="max-h-[80vh] max-w-full object-contain border border-[#27282D] bg-[#111215] shadow-2xl"
        />
        {(image.caption || image.alt) && (
          <figcaption className="mt-3 px-4 py-2 text-xs sm:text-sm font-editorial-mono text-[#E4E4DC] text-center max-w-2xl">
            {image.caption || image.alt}
          </figcaption>
        )}
      </figure>
    </div>
  );
};

export const LightboxHintBadge: React.FC = () => (
  <span className="pointer-events-none absolute bottom-3 right-3 inline-flex items-center gap-1 px-2 py-1 bg-[#111215]/80 text-[#FBFBF9] text-[10px] font-editorial-mono uppercase tracking-wider opacity-0 group-hover/img:opacity-100 transition-opacity">
    <ZoomIn className="w-3 h-3" />
    <span>Zoom</span>
  </span>
);
