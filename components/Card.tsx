import React, { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
  title?: string;
  icon?: ReactNode;
}

export const Card: React.FC<CardProps> = ({ children, className = '', title, icon }) => {
  return (
    <div className={`bg-white rounded-2xl shadow-sm border border-slate-100 p-6 transition-all hover:shadow-md ${className}`}>
      {(title || icon) && (
        <div className="flex items-center gap-3 mb-4 border-b border-slate-50 pb-3">
          {icon && <span className="text-teal-600">{icon}</span>}
          {title && <h3 className="text-lg font-bold text-slate-800">{title}</h3>}
        </div>
      )}
      {children}
    </div>
  );
};