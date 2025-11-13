
import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import type { ChatSession } from '../types';
import { PlusIcon, PencilIcon, TrashIcon, CheckIcon, XIcon } from './Icon';

interface ChatHistoryProps {
  sessions: ChatSession[];
  activeSessionId: string | null;
  isOpen: boolean;
  onSelectSession: (id: string) => void;
  onNewChat: () => void;
  onDeleteSession: (id: string) => void;
  onRenameSession: (id: string, newTitle: string) => void;
}

const formatDateGroup = (timestamp: number) => {
    const date = new Date(timestamp);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
  
    if (date.toDateString() === today.toDateString()) return 'Today';
    if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
    
    const sevenDaysAgo = new Date(today);
    sevenDaysAgo.setDate(today.getDate() - 7);
    if (date > sevenDaysAgo) {
      return new Intl.DateTimeFormat('en-US', { weekday: 'long' }).format(date);
    }
    
    return date.toLocaleDateString('en-GB');
};

const SessionItem: React.FC<{
  session: ChatSession,
  isActive: boolean,
  onSelect: (id: string) => void,
  onDelete: (id: string) => void,
  onRename: (id: string, newTitle: string) => void
}> = ({ session, isActive, onSelect, onDelete, onRename }) => {
    const [isEditing, setIsEditing] = useState(false);
    const [title, setTitle] = useState(session.title);
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (isEditing) {
            inputRef.current?.focus();
            inputRef.current?.select();
        }
    }, [isEditing]);
    
    useEffect(() => {
        if (!isEditing) {
            setTitle(session.title);
        }
    }, [session.title, isEditing]);

    const handleRename = useCallback(() => {
        if (title.trim() && title.trim() !== session.title) {
            onRename(session.id, title.trim());
        }
        setIsEditing(false);
    }, [title, session.title, session.id, onRename]);
    
    const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
        if (e.key === 'Enter') handleRename();
        else if (e.key === 'Escape') {
            setTitle(session.title);
            setIsEditing(false);
        }
    }, [handleRename, session.title]);

    const startEditing = (e: React.MouseEvent) => {
        e.stopPropagation();
        setIsEditing(true);
    };

    const confirmDelete = (e: React.MouseEvent) => {
        e.stopPropagation();
        onDelete(session.id);
    };

    return (
        <div 
            className={`group relative flex items-center p-2 rounded-lg cursor-pointer transition-colors ${isActive ? 'bg-sky-500/20' : 'hover:bg-zinc-700/50'}`}
            onClick={() => !isEditing && onSelect(session.id)}
        >
            {isEditing ? (
                <input ref={inputRef} type="text" value={title} onChange={(e) => setTitle(e.target.value)} onBlur={handleRename} onKeyDown={handleKeyDown} className="flex-grow bg-transparent text-gray-200 text-sm focus:outline-none" />
            ) : (
                <p className="flex-grow text-sm text-gray-300 truncate pr-16">{session.title}</p>
            )}
            
            <div className="absolute right-1 flex items-center bg-inherit">
              {isEditing ? (
                <>
                  <button onClick={handleRename} className="p-1.5 text-gray-400 hover:text-green-400"><CheckIcon className="w-4 h-4" /></button>
                  <button onClick={() => setIsEditing(false)} className="p-1.5 text-gray-400 hover:text-red-400"><XIcon className="w-4 h-4" /></button>
                </>
              ) : (
                <div className={`flex items-center transition-opacity ${isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
                    <button onClick={startEditing} className="p-1.5 text-gray-400 hover:text-white"><PencilIcon className="w-4 h-4" /></button>
                    <button onClick={confirmDelete} className="p-1.5 text-gray-400 hover:text-red-400"><TrashIcon className="w-4 h-4" /></button>
                </div>
              )}
            </div>
        </div>
    );
};

export const ChatHistory: React.FC<ChatHistoryProps> = ({
  sessions,
  activeSessionId,
  isOpen,
  onSelectSession,
  onNewChat,
  onDeleteSession,
  onRenameSession,
}) => {

  const groupedSessions = useMemo(() => {
    return sessions.reduce((acc, session) => {
        const groupKey = formatDateGroup(session.timestamp);
        if (!acc[groupKey]) acc[groupKey] = [];
        acc[groupKey].push(session);
        return acc;
    }, {} as Record<string, ChatSession[]>);
  }, [sessions]);

  const sortedGroupKeys = useMemo(() => Object.keys(groupedSessions).sort((a, b) => {
    const dateA = groupedSessions[a][0].timestamp;
    const dateB = groupedSessions[b][0].timestamp;
    return dateB - dateA;
  }), [groupedSessions]);

  return (
    <aside className={`bg-zinc-900 border-r border-zinc-800/50 flex flex-col transition-all duration-300 ease-in-out ${isOpen ? 'w-64 min-w-[16rem] p-3' : 'w-0 p-0 overflow-hidden'}`}>
      <div className={`flex-1 flex flex-col min-w-0 transition-opacity duration-200 ${isOpen ? 'opacity-100' : 'opacity-0'}`}>
        <div className="flex-shrink-0 mb-4">
          <button onClick={onNewChat} className="w-full flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-gray-200 bg-zinc-800 hover:bg-zinc-700 rounded-lg transition-colors">
            <PlusIcon className="w-4 h-4" /> New Chat
          </button>
        </div>
        
        <div className="flex-1 overflow-y-auto pr-1">
          <div className="space-y-4">
            {sortedGroupKeys.map(groupKey => (
                <div key={groupKey}>
                    <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider px-2 mb-2">{groupKey}</h3>
                    <div className="space-y-1">
                        {groupedSessions[groupKey].map(session => (
                           <SessionItem key={session.id} session={session} isActive={session.id === activeSessionId} onSelect={onSelectSession} onDelete={onDeleteSession} onRename={onRenameSession} />
                        ))}
                    </div>
                </div>
            ))}
          </div>
        </div>
      </div>
    </aside>
  );
};
