import React from 'react';

export const TypingIndicator: React.FC = () => {
  return (
    <div className="flex items-center space-x-2">
      <div className="w-1 h-5 bg-sky-400 rounded-full animate-pulse"></div>
      <span className="text-gray-400">KOSON is typing...</span>
    </div>
  );
};