import React from 'react';

interface SystemFrameProps {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
  actions?: React.ReactNode;
}

export const SystemFrame: React.FC<SystemFrameProps> = ({ icon, title, children, actions }) => {
  return (
    <div className="border border-zinc-700/50 rounded-lg bg-zinc-800/30 overflow-hidden animate-[fade-in_0.3s_ease-out]">
      <div className="flex justify-between items-center p-3 bg-zinc-800/50 border-b border-zinc-700/50">
        <div className="flex items-center gap-3">
          {icon}
          <h3 className="font-semibold text-gray-200">{title}</h3>
        </div>
        {actions && <div className="flex items-center gap-4">{actions}</div>}
      </div>
      <div>
        {children}
      </div>
    </div>
  );
};