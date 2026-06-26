import { ImageWithFallback } from "./figma/ImageWithFallback";
import { Tag, DollarSign } from "lucide-react";

interface ProductCardProps {
  title: string;
  description: string;
  imageUrl: string;
  price?: number;
  category?: string;
  onShopNow: (product: {
    name: string;
    price?: number;
    img: string;
    category: string;
    description: string;
  }) => void;
}

export function ProductCard({
  title,
  description,
  imageUrl,
  price,
  category = "Gaming",
  onShopNow,
}: ProductCardProps) {
  return (
    <div className="bg-gradient-to-br from-[#1a1a1a] to-[#0a0a0a] text-white border border-red-600 rounded-xl overflow-hidden transition-all duration-300 hover:scale-105 hover:shadow-[0_0_20px_rgba(255,0,0,0.7)] hover:border-cyan-400 group">
      {/* Image Section */}
      <div className="relative overflow-hidden">
        <ImageWithFallback
          src={imageUrl}
          alt={title}
          className="w-full h-48 object-cover group-hover:scale-110 transition-transform duration-500"
        />
        {/* Category Badge */}
        <div className="absolute top-3 left-3 bg-gradient-to-r from-cyan-500 to-blue-600 px-3 py-1 rounded-full flex items-center gap-1.5 shadow-lg">
          <Tag className="w-3.5 h-3.5 text-white" />
          <span className="font-rajdhani font-bold text-xs uppercase tracking-wider text-white">
            {category}
          </span>
        </div>
      </div>

      {/* Content Section */}
      <div className="p-5">
        {/* Title */}
        <h5 className="mb-2 font-rajdhani text-xl font-bold tracking-wide text-white group-hover:text-cyan-400 transition-colors">
          {title}
        </h5>
        
        {/* Description */}
        <p className="mb-4 opacity-80 font-inter text-sm leading-relaxed text-gray-300 line-clamp-2">
          {description}
        </p>

        {/* Price and Button Section */}
        <div className="space-y-3">
          {price !== undefined && (
            <div className="flex items-center justify-between bg-[#222] rounded-lg p-3 border border-cyan-400/30">
              <div className="flex items-center gap-2">
                <div className="bg-cyan-400 rounded-full p-1.5">
                  <DollarSign className="w-4 h-4 text-black" />
                </div>
                <span className="font-inter text-xs text-gray-400 uppercase tracking-wider">Price</span>
              </div>
              <span className="font-rajdhani text-2xl font-bold text-cyan-400">
                ${price.toFixed(2)}
              </span>
            </div>
          )}

          <button
            onClick={() =>
              onShopNow({
                name: title,
                price,
                img: imageUrl,
                category,
                description,
              })
            }
            className="bg-gradient-to-r from-red-600 to-red-500 text-white px-6 py-3 border-none rounded-lg transition-all duration-200 hover:scale-105 hover:from-cyan-400 hover:to-blue-500 hover:shadow-[0_0_15px_rgba(0,255,255,0.7)] font-rajdhani font-bold text-lg tracking-wide w-full"
          >
            Shop Now
          </button>
        </div>
      </div>
    </div>
  );
}