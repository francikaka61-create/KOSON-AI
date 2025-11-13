import React from 'react';
import { BrainIcon } from './Icon';

interface ThinkingBlockProps {
  thinking: string;
}

export const ThinkingBlock: React.FC<ThinkingBlockProps> = ({ thinking }) => {
  const steps = thinking.trim().split('\n').map(line => line.trim().replace(/^- /, '')).filter(Boolean);

  if (steps.length === 0) {
    return null;
  }

  return (
    <div className="border border-zinc-700/50 rounded-lg bg-zinc-800/30 overflow-hidden animate-[fade-in_0.3s_ease-out]">
      <div className="flex justify-between items-center p-3 bg-zinc-800/50 border-b border-zinc-700/50">
        <div className="flex items-center gap-3">
          <BrainIcon className="w-5 h-5 text-sky-400" />
          <h3 className="font-semibold text-gray-200">Мыслительный процесс</h3>
        </div>
      </div>
      <div className="p-4">
        <ul className="space-y-2 pl-2 text-gray-300">
          {steps.map((step, index) => (
            <li key={index} className="flex items-start text-sm">
              <span className="text-sky-400/80 mr-3 mt-1">&#8227;</span>
              <span>{step}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};