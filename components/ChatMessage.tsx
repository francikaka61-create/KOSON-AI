
import React, { memo, useMemo } from 'react';
import type { Message, Part, Settings, InlineData, WorkspaceData, FileGenerationData, GroundingSource, ZipGenerationData, FileEntry, ParsedContent } from '../types';
import { Role } from '../types';
import { UserIcon, KOSONIcon, FileIcon, SpeakerIcon, DownloadIcon, GlobeIcon, ZipIcon } from './Icon';
import { Workspace } from './Workspace';
import { TypingIndicator } from './TypingIndicator';
import JSZip from 'jszip';

// --- Utility Functions ---

const colorRegex = /\[COLOR:(\w+)\]([\s\S]*?)\[\/COLOR\]/g;
const parseColors = (text: string) => {
    const parts = text.split(colorRegex);
    if (parts.length <= 1) return text;
    
    return parts.map((part, i) => {
      if (i % 3 !== 1) return part;
      const color = parts[i];
      const content = parts[i + 1];
      let colorClass = '';
      switch (color) {
          case 'cyan': colorClass = 'text-cyan-400'; break;
          case 'green': colorClass = 'text-green-400'; break;
          case 'yellow': colorClass = 'text-yellow-400'; break;
          case 'purple': colorClass = 'text-purple-400'; break;
          case 'red': colorClass = 'text-red-500'; break;
          case 'blood': colorClass = 'text-red-500 font-bold'; break;
          default: colorClass = '';
      }
      return <span key={i} className={colorClass}>{content}</span>;
    });
};

const parseModelResponse = (text: string = ""): ParsedContent => {
    const result: ParsedContent = { response: "" };
    if (!text) return result;

    let remainingText = text;

    // --- Extract ZIP Generation ---
    const zipMatch = remainingText.match(/\[ZIP_GENERATION filename="([^"]+)"]([\s\S]*?)\[\/ZIP_GENERATION\]/);
    if (zipMatch) {
        const filename = zipMatch[1];
        const zipContent = zipMatch[2];
        remainingText = remainingText.replace(zipMatch[0], '').trim();

        const files: FileEntry[] = [];
        const fileRegex = /\[FILE path="([^"]+)"]([\s\S]*?)\[\/FILE\]/g;
        let fileMatch;
        while ((fileMatch = fileRegex.exec(zipContent)) !== null) {
            files.push({ path: fileMatch[1], content: fileMatch[2].trim() });
        }
        result.zipGeneration = { filename, files };
    }

    // --- Extract Single File Generation ---
    const fileMatch = remainingText.match(/\[FILE_GENERATION filename="([^"]+)"]([\s\S]*?)\[\/FILE_GENERATION\]/);
    if (fileMatch) {
        result.fileGeneration = { filename: fileMatch[1], content: fileMatch[2].trim() };
        remainingText = remainingText.replace(fileMatch[0], '').trim();
    }

    // --- Extract Workspace ---
    const workspaceRegex = /\[WORKSPACE(?: isCorrected="([^"]+)")?\]([\s\S]*?)\[\/WORKSPACE\]/;
    const workspaceMatch = remainingText.match(workspaceRegex);
    if (workspaceMatch) {
        const isCorrected = workspaceMatch[1] === 'true';
        const workspaceContent = workspaceMatch[2];
        remainingText = remainingText.replace(workspaceMatch[0], '').trim();
        
        const workspace: WorkspaceData = { isCorrected };
        const thinkingMatch = workspaceContent.match(/\[THINKING\]([\s\S]*?)\[\/THINKING\]/);
        if (thinkingMatch) workspace.thinking = thinkingMatch[1].trim();
        
        const codeMatch = workspaceContent.match(/\[FINAL_CODE lang="([^"]+)"(?: title="([^"]*)")?\]([\s\S]*?)\[\/FINAL_CODE\]/);
        if (codeMatch) {
            workspace.finalCode = { language: codeMatch[1], title: codeMatch[2] || 'Code', code: codeMatch[3].trim() };
        }

        const explanationMatch = workspaceContent.match(/\[CODE_EXPLANATION\]([\s\S]*?)\[\/CODE_EXPLANATION\]/);
        if (explanationMatch) workspace.codeExplanation = explanationMatch[1].trim();
        
        const verificationMatch = workspaceContent.match(/\[VERIFICATION_STATUS\]([\s\S]*?)\[\/VERIFICATION_STATUS\]/);
        if (verificationMatch) workspace.verificationStatus = verificationMatch[1].trim();
        
        result.workspace = workspace;
    }

    result.response = remainingText.trim();
    return result;
};


// --- Sub-Components ---

const UserMessage: React.FC<{ parts: Part[] }> = memo(({ parts }) => {
    const imageParts = parts.filter(p => 'inlineData' in p && p.inlineData.mimeType.startsWith('image/')) as { inlineData: InlineData }[];
    const otherFileParts = parts.filter(p => 'inlineData' in p && !p.inlineData.mimeType.startsWith('image/')) as { inlineData: InlineData }[];
    const textPart = parts.find(p => 'text' in p) as { text: string } | undefined;

    return (
        <div className="flex items-start gap-4">
            <div className="flex-shrink-0 w-8 h-8 rounded-full bg-zinc-700 flex items-center justify-center">
                <UserIcon className="w-5 h-5 text-gray-300" />
            </div>
            <div className="flex-1 pt-1 space-y-3">
                {textPart?.text && <p className="text-gray-200 whitespace-pre-wrap">{textPart.text}</p>}
                {imageParts.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {imageParts.map((part, index) => (
                            <img key={index} src={`data:${part.inlineData.mimeType};base64,${part.inlineData.data}`} alt={`attachment ${index + 1}`} className="rounded-lg object-cover w-full h-auto" />
                        ))}
                    </div>
                )}
                {otherFileParts.length > 0 && (
                     <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {otherFileParts.map((part, index) => (
                             <div key={index} className="bg-zinc-700 p-2 rounded-lg flex items-center gap-2">
                                <FileIcon className="w-5 h-5 text-gray-400 flex-shrink-0" />
                                <span className="text-sm text-gray-300 truncate" title={part.inlineData.filename}>{part.inlineData.filename}</span>
                              </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
});

const GroundingSources: React.FC<{ sources: GroundingSource[] }> = memo(({ sources }) => (
  <div className="bg-zinc-900/50 p-4 border-t border-zinc-800">
    <div className="flex items-center gap-2 mb-3">
      <GlobeIcon className="w-4 h-4 text-gray-400" />
      <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Источники</h4>
    </div>
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
      {sources.map((source, index) => (
        <a key={index} href={source.uri} target="_blank" rel="noopener noreferrer" className="text-sm text-sky-400 hover:text-sky-300 bg-zinc-800/50 hover:bg-zinc-700/50 p-2 rounded-md transition-colors truncate" title={source.title}>
          {source.title}
        </a>
      ))}
    </div>
  </div>
));

const ZipDownloadBlock: React.FC<{ zipData: ZipGenerationData }> = memo(({ zipData }) => {
    const handleDownload = async () => {
      const zip = new JSZip();
      zipData.files.forEach(file => zip.file(file.path, file.content));
      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = zipData.filename;
      a.click();
      URL.revokeObjectURL(url);
    };
  
    return (
      <div className="border border-zinc-700/50 rounded-lg bg-zinc-800/30 overflow-hidden">
        <div className="flex justify-between items-center p-3 bg-zinc-800/50 border-b border-zinc-700/50">
          <div className="flex items-center gap-3"><ZipIcon className="w-5 h-5 text-sky-400" /><h3 className="font-semibold text-gray-200">Сгенерированный ZIP-архив</h3></div>
          <button onClick={handleDownload} className="flex items-center gap-1.5 text-xs text-gray-300 hover:text-white bg-sky-600/50 hover:bg-sky-500 px-3 py-1.5 rounded-md transition-colors"><DownloadIcon className="w-4 h-4" />Скачать {zipData.filename}</button>
        </div>
        <div className="p-4 text-gray-300">
            <p className="mb-3">Архив готов к загрузке и содержит:</p>
            <div className="max-h-48 overflow-y-auto bg-zinc-900/50 p-2 rounded-md"><ul className="text-sm space-y-1">
                {zipData.files.map((file, index) => <li key={index} className="flex items-center gap-2"><FileIcon className="w-4 h-4 text-gray-400 flex-shrink-0" /><code className="font-mono text-gray-300">{file.path}</code></li>)}
            </ul></div>
        </div>
      </div>
    );
});
  
const FileDownloadBlock: React.FC<{ file: FileGenerationData }> = memo(({ file }) => {
  const handleDownload = () => {
    const blob = new Blob([file.content], { type: 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="border border-zinc-700/50 rounded-lg bg-zinc-800/30 overflow-hidden">
        <div className="flex justify-between items-center p-3 bg-zinc-800/50 border-b border-zinc-700/50">
            <div className="flex items-center gap-3"><FileIcon className="w-5 h-5 text-sky-400" /><h3 className="font-semibold text-gray-200">Сгенерированный файл</h3></div>
            <button onClick={handleDownload} className="flex items-center gap-1.5 text-xs text-gray-300 hover:text-white bg-sky-600/50 hover:bg-sky-500 px-3 py-1.5 rounded-md transition-colors"><DownloadIcon className="w-4 h-4" />Скачать</button>
        </div>
        <div className="p-4 text-gray-300"><p>Файл готов к загрузке: <code className="bg-zinc-700/50 text-sky-300 font-mono text-sm rounded px-1.5 py-0.5 mx-0.5">{file.filename}</code></p></div>
    </div>
  );
});


// --- Main ChatMessage Component ---
export const ChatMessage: React.FC<{
  message: Message;
  settings: Settings;
  isStreaming: boolean;
  onPlayAudio: (base64Audio: string) => void;
}> = memo(({ message, settings, isStreaming, onPlayAudio }) => {
  const { role, parts, text, audioBase64, groundingSources } = message;

  const parsedContent = useMemo(() => parseModelResponse(text), [text]);

  if (role === Role.USER) {
    return <UserMessage parts={parts || []} />;
  }
  
  const hasContent = parsedContent.response || parsedContent.workspace || parsedContent.fileGeneration || parsedContent.zipGeneration;

  return (
    <div className="flex items-start gap-4 animate-[message-slide-in_0.3s_ease-out]">
      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-br from-sky-500 to-violet-600 flex items-center justify-center shadow-lg">
        <KOSONIcon className="w-5 h-5 text-white" />
      </div>
      <div className="flex-1 pt-1 w-full min-w-0">
        <div className="group relative bg-zinc-800/50 rounded-lg rounded-tl-none border border-zinc-700/50 shadow-md w-full">
            <div className="p-4 text-gray-200">
                {isStreaming && !hasContent ? <TypingIndicator /> : <div className="whitespace-pre-wrap">{settings.useColor ? parseColors(parsedContent.response) : parsedContent.response}</div>}
            </div>
            {audioBase64 && (
                <button onClick={() => onPlayAudio(audioBase64)} className="absolute -top-3 -right-3 p-1.5 bg-zinc-700 hover:bg-sky-500 text-gray-300 hover:text-white rounded-full transition-all opacity-0 group-hover:opacity-100 focus:opacity-100" aria-label="Play audio response">
                    <SpeakerIcon className="w-4 h-4" />
                </button>
            )}
            
            {parsedContent.workspace && <Workspace workspace={parsedContent.workspace} />}
            {parsedContent.fileGeneration && <div className="p-4 border-t border-zinc-700/50"><FileDownloadBlock file={parsedContent.fileGeneration} /></div>}
            {parsedContent.zipGeneration && <div className="p-4 border-t border-zinc-700/50"><ZipDownloadBlock zipData={parsedContent.zipGeneration} /></div>}
            {groundingSources && groundingSources.length > 0 && <GroundingSources sources={groundingSources} />}
        </div>
      </div>
    </div>
  );
});
