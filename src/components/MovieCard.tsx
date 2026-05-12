import React from "react";
import { Movie } from "../types";

interface MovieCardProps {
  movie: Movie;
  onClick: () => void;
}

export const MovieCard: React.FC<MovieCardProps> = ({ movie, onClick }) => {
  const posterUrl = (movie as any).poster_url || '';
  const firstGenre = movie.genres.split('|')[0];

  return (
    <div
      onClick={onClick}
      className="bg-surface-container border-4 border-black shadow-chunky hover:-translate-y-1 hover:-translate-x-1 hover:shadow-chunky-lg transition-all cursor-pointer group flex flex-col h-full"
    >
      <div className="aspect-[2/3] relative overflow-hidden border-b-4 border-black flex-1 bg-black">
        <img
          src={posterUrl}
          alt={movie.title}
          onError={(e) => { e.currentTarget.style.display = 'none'; }}
          className="w-full h-full object-cover grayscale group-hover:grayscale-0 group-hover:scale-105 transition-all duration-500 opacity-80 group-hover:opacity-100"
        />
        <div className="absolute top-2 right-2 bg-glitch-red text-white py-0.5 px-2 font-mono text-[10px] border-2 border-black font-bold">
          ⭐ {movie.vote_average}
        </div>
      </div>
      
      <div className="p-3 bg-surface-container">
        {/* Başlık uzunsa taşmasını engellemek için truncate (...'lı gösterim) kullanıldı */}
        <h3 className="font-mono text-[11px] text-pixel-secondary mb-1 truncate uppercase group-hover:text-pixel-primary transition-colors font-bold" title={movie.title}>
          {movie.title}
        </h3>
        <div className="flex justify-between items-center mt-2">
          <span className="text-[10px] font-mono text-on-surface-variant font-bold">
            {movie.year}
          </span>
          <span className="text-[8px] font-mono text-pixel-tertiary uppercase truncate px-1 py-0.5 border border-pixel-tertiary max-w-[60%]">
            {firstGenre}
          </span>
        </div>
      </div>
    </div>
  );
};