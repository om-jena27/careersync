import React from 'react';

interface GlassCardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}

export const GlassCard: React.FC<GlassCardProps> = ({ children, className = '', onClick }) => {
  return (
    <div
      onClick={onClick}
      className={`backdrop-blur-xl bg-[#180f2c]/72 border border-violet-400/20 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06),0_14px_34px_-12px_rgba(7,3,15,0.85)] rounded-2xl p-6 transition-all duration-300 ${
        onClick
          ? 'cursor-pointer hover:border-pink-400/45 hover:bg-[#21143a]/82 hover:shadow-violet-900/35 hover:-translate-y-0.5'
          : ''
      } ${className}`}
    >
      {children}
    </div>
  );
};
