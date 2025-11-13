
import React, { useRef, useEffect, useState, useCallback } from 'react';
import { SendIcon, PaperclipIcon, XCircleIcon, FolderIcon, FileIcon } from './Icon';
import type { InlineData } from '../types';

// Augment React's HTMLAttributes to include non-standard `webkitdirectory`
declare global {
  namespace React {
    interface InputHTMLAttributes<T> {
      webkitdirectory?: string;
    }
  }
}

interface ChatInputProps {
  handleSend: (text: string, files: InlineData[]) => void;
  isLoading: boolean;
}

const fileToGenerativePart = async (file: File): Promise<InlineData> => {
  const base64EncodedData = await new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve((reader.result as string).split(',')[1]);
    reader.readAsDataURL(file);
  });
  return {
    mimeType: file.type,
    data: base64EncodedData,
    filename: file.name,
  };
};

export const ChatInput: React.FC<ChatInputProps> = ({ handleSend, isLoading }) => {
  const [text, setText] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [uploadWarning, setUploadWarning] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      const scrollHeight = textarea.scrollHeight;
      // Cap height at a reasonable max (e.g., 192px which is h-48)
      textarea.style.height = `${Math.min(scrollHeight, 192)}px`;
    }
  }, [text]);
  
  const onSend = useCallback(async () => {
    if (isLoading || (!text.trim() && files.length === 0)) return;
    
    const fileParts = await Promise.all(files.map(fileToGenerativePart));
    handleSend(text, fileParts);
    
    setText('');
    setFiles([]);
    if(fileInputRef.current) fileInputRef.current.value = '';
    if(folderInputRef.current) folderInputRef.current.value = '';
  }, [isLoading, text, files, handleSend]);
  
  const handleKeyDown = useCallback((event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      onSend();
    }
  }, [onSend]);

  const handleFileChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    setUploadWarning(null);
    const selectedFiles = event.target.files;
    if (selectedFiles) {
        const allFiles = Array.from(selectedFiles);
        const supportedFiles = allFiles.filter((file: File) => file.type && file.type !== 'image/svg+xml');
        const ignoredCount = allFiles.length - supportedFiles.length;
        if (ignoredCount > 0) {
            const message = `${ignoredCount} file${ignoredCount > 1 ? 's were' : ' was'} ignored due to an unsupported type (e.g., SVG).`;
            setUploadWarning(message);
            setTimeout(() => setUploadWarning(null), 5000);
        }
        setFiles(prevFiles => [...prevFiles, ...supportedFiles]);
    }
  }, []);

  const removeFile = useCallback((index: number) => {
    setFiles(prevFiles => prevFiles.filter((_, i) => i !== index));
  }, []);

  return (
    <footer className="p-4 sticky bottom-0 bg-gradient-to-t from-zinc-900 via-zinc-900/90 to-transparent">
      <div className="max-w-4xl mx-auto bg-zinc-800/80 rounded-xl shadow-lg transition-all ring-1 ring-zinc-700 focus-within:ring-2 focus-within:ring-sky-500 focus-within:ring-offset-2 focus-within:ring-offset-zinc-900">
        <div>
          {uploadWarning && (
              <div className="p-2 text-center text-xs text-yellow-400 bg-yellow-900/20 border-b border-zinc-700 rounded-t-xl">
                  {uploadWarning}
              </div>
          )}
          {files.length > 0 && (
            <div className="p-3 grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 border-b border-zinc-700 bg-zinc-900/50">
              {files.map((file, index) => (
                <div key={index} className="relative group bg-zinc-700 p-2 rounded-lg flex items-center gap-2 border border-transparent hover:border-sky-500/50 transition-all">
                  <FileIcon className="w-5 h-5 text-gray-400 flex-shrink-0" />
                  <span className="text-sm text-gray-300 truncate" title={file.name}>{file.name}</span>
                  <button onClick={() => removeFile(index)} className="absolute -top-1.5 -right-1.5 bg-zinc-800 rounded-full text-gray-400 hover:text-white hover:bg-red-600 transition-all opacity-0 group-hover:opacity-100" aria-label={`Remove ${file.name}`}>
                    <XCircleIcon className="w-5 h-5" />
                  </button>
                </div>
              ))}
            </div>
          )}
          <div className="flex items-end gap-2 p-2">
            <button onClick={() => fileInputRef.current?.click()} disabled={isLoading} className="p-2 text-gray-400 hover:text-sky-400 transition-colors rounded-lg disabled:opacity-40" aria-label="Attach files" title="Attach files">
              <PaperclipIcon className="w-5 h-5" />
            </button>
            <input type="file" multiple ref={fileInputRef} onChange={handleFileChange} className="hidden" />
            <button onClick={() => folderInputRef.current?.click()} disabled={isLoading} className="p-2 text-gray-400 hover:text-sky-400 transition-colors rounded-lg disabled:opacity-40" aria-label="Upload folder" title="Upload folder">
              <FolderIcon className="w-5 h-5" />
            </button>
            <input type="file" multiple ref={folderInputRef} onChange={handleFileChange} className="hidden" webkitdirectory="" />
            <textarea ref={textareaRef} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={handleKeyDown} placeholder="Message KOSON..." className="flex-1 bg-transparent text-gray-200 placeholder-gray-500 focus:outline-none resize-none px-2" rows={1} disabled={isLoading} />
            <button onClick={onSend} disabled={isLoading || (!text.trim() && files.length === 0)} className="p-2 rounded-lg transition-all duration-200 ease-in-out disabled:opacity-40 disabled:cursor-not-allowed enabled:bg-sky-500 enabled:hover:bg-sky-600 enabled:shadow-lg enabled:shadow-sky-500/20" aria-label="Send message">
              <SendIcon className="w-5 h-5 text-white" />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
