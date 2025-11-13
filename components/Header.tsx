import React from 'react';
import { PlusIcon, SettingsIcon, MenuIcon } from './Icon';

interface HeaderProps {
  onNewChat: () => void;
  onOpenSettings: () => void;
  onToggleSidebar: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onNewChat, onOpenSettings, onToggleSidebar }) => {
  return (
    <header className="py-4 px-4 sm:px-6 flex justify-between items-center z-10 sticky top-0 bg-zinc-900/50 backdrop-blur-md border-b border-zinc-800/50 flex-shrink-0">
      <div className="flex items-center gap-2 w-1/3">
        <button
          onClick={onToggleSidebar}
          className="flex items-center justify-center text-sm text-gray-400 hover:text-white transition-colors w-9 h-9 rounded-full hover:bg-zinc-800"
          aria-label="Toggle Sidebar"
          title="Toggle Sidebar"
        >
          <MenuIcon className="w-5 h-5" />
        </button>
      </div>
      <div className="w-1/3 text-center">
        <h1 
          className="text-2xl font-bold tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-sky-400 to-violet-500"
          style={{ fontFamily: "'Orbitron', sans-serif" }}
        >
          KOSON
        </h1>
      </div>
      <div className="flex items-center justify-end gap-2 w-1/3">
        <button 
          onClick={onOpenSettings} 
          className="flex items-center justify-center text-sm text-gray-400 hover:text-white transition-colors w-9 h-9 rounded-full hover:bg-zinc-800"
          aria-label="Settings"
          title="Settings"
        >
          <SettingsIcon className="w-5 h-5" />
        </button>
        <button 
          onClick={onNewChat} 
          className="flex items-center justify-center text-sm text-gray-400 hover:text-white transition-colors w-9 h-9 rounded-full hover:bg-zinc-800"
          aria-label="New Chat"
          title="New Chat"
        >
          <PlusIcon className="w-5 h-5" />
        </button>
      </div>
    </header>
  );
};
