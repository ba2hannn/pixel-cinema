/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { motion } from "motion/react";
import { LucideIcon } from "lucide-react";

interface PixelButtonProps {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: "primary" | "secondary" | "tertiary" | "surface";
  icon?: LucideIcon;
  className?: string;
  active?: boolean;
}

export const PixelButton: React.FC<PixelButtonProps> = ({ 
  children, 
  onClick, 
  variant = "primary", 
  icon: Icon,
  className = "",
  active = false
}) => {
  const variants = {
    primary: "bg-pixel-secondary text-black",
    secondary: "bg-surface-container-highest text-on-surface",
    tertiary: "bg-pixel-tertiary text-black",
    surface: "bg-surface-container text-pixel-primary"
  };

  return (
    <motion.button
      whileTap={{ x: 4, y: 4, boxShadow: "0px 0px 0px 0px rgba(0,0,0,1)" }}
      onClick={onClick}
      className={`
        flex items-center gap-2 px-6 py-3 border-4 border-black font-mono text-sm uppercase tracking-tighter
        ${variants[variant]}
        ${!active ? "shadow-chunky" : "translate-x-1 translate-y-1 shadow-none"}
        active:translate-x-1 active:translate-y-1 active:shadow-none transition-all
        cursor-pointer ${className}
      `}
    >
      {Icon && <Icon size={18} />}
      {children}
    </motion.button>
  );
};

export const GenreBadge: React.FC<{ genre: string; color?: string }> = ({ genre, color = "bg-pixel-primary" }) => (
  <span className={`${color} text-black font-mono text-[10px] px-2 py-0.5 border-2 border-black inline-block uppercase`}>
    {genre}
  </span>
);

export const SectionHeader: React.FC<{ title: string; onSeeAll?: () => void }> = ({ title, onSeeAll }) => (
  <div className="flex justify-between items-end mb-8">
    <h2 className="font-mono text-2xl uppercase border-l-8 border-pixel-tertiary pl-4">
      {title}
    </h2>
    {onSeeAll && (
      <button 
        onClick={onSeeAll}
        className="font-mono text-xs text-pixel-secondary hover:underline uppercase cursor-pointer"
      >
        TÜMÜNÜ GÖR &gt;
      </button>
    )}
  </div>
);
