import { useState, useRef, useEffect } from "react";

interface ImageCarouselWithIndicatorsProps {
  imageUrls: string[];
  title: string;
}

const ImageCarouselWithIndicators = ({ imageUrls, title }: ImageCarouselWithIndicatorsProps) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Update current index based on scroll position
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const handleScroll = () => {
      const scrollLeft = container.scrollLeft;
      const itemWidth = container.offsetWidth;
      const newIndex = Math.round(scrollLeft / itemWidth);
      setCurrentIndex(newIndex);
    };

    container.addEventListener("scroll", handleScroll);
    return () => container.removeEventListener("scroll", handleScroll);
  }, []);

  const scrollToIndex = (index: number) => {
    const container = scrollContainerRef.current;
    if (!container) return;
    
    const itemWidth = container.offsetWidth;
    container.scrollTo({
      left: index * itemWidth,
      behavior: "smooth"
    });
  };

  return (
    <div className="max-w-lg mx-auto relative">
      {/* Horizontal scroll with snap */}
      <div 
        ref={scrollContainerRef}
        className="flex overflow-x-auto snap-x snap-mandatory scrollbar-hide"
        style={{ scrollSnapType: 'x mandatory' }}
      >
        {imageUrls.map((url, idx) => (
          <div 
            key={idx} 
            className="shrink-0 w-full snap-center"
            style={{ scrollSnapAlign: 'center' }}
          >
            <div className="overflow-hidden bg-app-gray-100">
              <img
                src={url}
                alt={`${title} - ${idx + 1}`}
                className="block w-full h-auto"
              />
            </div>
          </div>
        ))}
      </div>
      
      {/* Carousel Indicators */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-1.5">
        {imageUrls.map((_, idx) => (
          <button
            key={idx}
            onClick={() => scrollToIndex(idx)}
            className={`h-1.5 rounded-full transition-all duration-200 ${
              idx === currentIndex 
                ? "w-4 bg-white" 
                : "w-1.5 bg-white/50"
            }`}
            aria-label={`${idx + 1}번째 이미지로 이동`}
          />
        ))}
      </div>

      {/* Image Counter */}
      <div className="absolute right-4 top-4 rounded-full bg-black/50 px-2 py-0.5 text-body-sm font-medium text-white">
        {currentIndex + 1} / {imageUrls.length}
      </div>
    </div>
  );
};

export default ImageCarouselWithIndicators;
