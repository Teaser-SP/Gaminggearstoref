import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface ProductImageGalleryProps {
  images: string[];
  productName: string;
  className?: string;
  thumbnailsPosition?: 'bottom' | 'side';
}

export function ProductImageGallery({
  images,
  productName,
  className = '',
  thumbnailsPosition = 'bottom'
}: ProductImageGalleryProps) {
  const [currentIndex, setCurrentIndex] = useState(0);

  if (!images || images.length === 0) {
    return (
      <div className={`bg-gray-800 rounded-lg flex items-center justify-center ${className}`}>
        <p className="text-gray-500">No image available</p>
      </div>
    );
  }

  const goToPrevious = () => {
    setCurrentIndex((prevIndex) =>
      prevIndex === 0 ? images.length - 1 : prevIndex - 1
    );
  };

  const goToNext = () => {
    setCurrentIndex((prevIndex) =>
      prevIndex === images.length - 1 ? 0 : prevIndex + 1
    );
  };

  const goToImage = (index: number) => {
    setCurrentIndex(index);
  };

  // Single image - no navigation needed
  if (images.length === 1) {
    return (
      <div className={`relative ${className}`}>
        <img
          src={images[0]}
          alt={productName}
          className="w-full h-full object-cover rounded-lg"
          onError={(e) => {
            (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1538481199705-c710c4e965fc?w=400';
          }}
        />
      </div>
    );
  }

  return (
    <div className={`flex ${thumbnailsPosition === 'side' ? 'flex-row gap-4' : 'flex-col gap-4'} ${className}`}>
      {/* Main Image with Navigation */}
      <div className={`relative group ${thumbnailsPosition === 'side' ? 'flex-1' : 'w-full'} bg-black/40 rounded-lg overflow-hidden`}>
        <img
          src={images[currentIndex]}
          alt={`${productName} - Image ${currentIndex + 1}`}
          className="w-full h-full object-contain rounded-lg transition-opacity duration-300"
          onError={(e) => {
            (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1538481199705-c710c4e965fc?w=400';
          }}
        />

        {/* Navigation Arrows */}
        {images.length > 1 && (
          <>
            <button
              onClick={goToPrevious}
              className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/70 text-white p-2 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300 hover:bg-black/90"
              aria-label="Previous image"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
            <button
              onClick={goToNext}
              className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/70 text-white p-2 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300 hover:bg-black/90"
              aria-label="Next image"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </>
        )}

        {/* Image Counter */}
        <div className="absolute bottom-4 right-4 bg-black/70 text-white px-3 py-1 rounded-full text-sm font-rajdhani">
          {currentIndex + 1} / {images.length}
        </div>
      </div>

      {/* Thumbnails */}
      {images.length > 1 && (
        <div className={`flex gap-2 ${thumbnailsPosition === 'side' ? 'flex-col w-20 md:w-24' : 'flex-row overflow-x-auto pb-2 scrollbar-hide'}`}>
          {images.map((img, index) => (
            <button
              key={index}
              onClick={() => goToImage(index)}
              className={`flex-shrink-0 rounded-lg overflow-hidden border-2 transition-all duration-300 hover:scale-105 bg-black/40 ${
                index === currentIndex
                  ? 'border-cyan-400 shadow-[0_0_10px_rgba(0,255,255,0.5)]'
                  : 'border-gray-600 hover:border-gray-400'
              }`}
              aria-label={`View image ${index + 1}`}
            >
              <img
                src={img}
                alt={`${productName} thumbnail ${index + 1}`}
                className={`${thumbnailsPosition === 'side' ? 'w-20 h-20 md:w-24 md:h-24' : 'w-16 h-16 md:w-20 md:h-20'} object-contain p-1`}
                onError={(e) => {
                  (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1538481199705-c710c4e965fc?w=400';
                }}
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
