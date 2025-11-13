import React, { useState } from 'react';
import type { WorkspaceData } from '../types';
import { CodeIcon, ListChecksIcon, ShieldCheckIcon, CopyIcon, CheckIcon } from './Icon';
import { CodeBlock } from './CodeBlock';
import { ThinkingBlock } from './ThinkingBlock';
import { SystemFrame } from './SystemFrame';

const parseSimpleMarkdown = (text: string = ""): React.ReactNode => {
    const markdownRegex = /(\*\*[\s\S]+?\*\*|\*[\s\S]+?\*|`[\s\S]+?`)/g;
    const parts = text.split(markdownRegex);
    if (parts.length <= 1) return text;

    return parts.map((part, index) => {
        if (!part) return null;
        if (part.startsWith('**') && part.endsWith('**')) return <strong key={`md-${index}`}>{part.slice(2, -2)}</strong>;
        if (part.startsWith('*') && part.endsWith('*')) return <em key={`md-${index}`}>{part.slice(1, -1)}</em>;
        if (part.startsWith('`') && part.endsWith('`')) return <code key={`md-${index}`} className="bg-zinc-700/50 text-sky-300 font-mono text-sm rounded px-1.5 py-0.5 mx-0.5">{part.slice(1, -1)}</code>;
        return part;
    });
};


export const Workspace: React.FC<{ workspace: WorkspaceData }> = ({ workspace }) => {
    const [isCopied, setIsCopied] = useState(false);

    const handleCopy = async () => {
        if (!workspace.finalCode?.code) return;
        try {
          await navigator.clipboard.writeText(workspace.finalCode.code);
          setIsCopied(true);
          setTimeout(() => setIsCopied(false), 2000);
        } catch (err) {
          console.error('Failed to copy text: ', err);
        }
    };
    
    return (
        <div className="space-y-4 bg-zinc-900/50 p-5 border-t border-zinc-800">
            {workspace.thinking && (
                <ThinkingBlock thinking={workspace.thinking} />
            )}

            {workspace.finalCode && (
                 <SystemFrame
                    icon={<CodeIcon className="w-5 h-5 text-sky-400" />}
                    title={workspace.finalCode.title}
                    actions={
                        <>
                            <span className="font-mono text-sky-400 lowercase bg-zinc-700/50 px-2 py-0.5 rounded-md text-xs">{workspace.finalCode.language}</span>
                            <button
                                onClick={handleCopy}
                                className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-white transition-colors disabled:cursor-not-allowed"
                                disabled={isCopied}
                            >
                                {isCopied ? <CheckIcon className="w-4 h-4 text-green-400" /> : <CopyIcon className="w-4 h-4" />}
                                {isCopied ? 'Copied!' : 'Copy'}
                            </button>
                        </>
                    }
                >
                    <CodeBlock language={workspace.finalCode.language} code={workspace.finalCode.code} />
                </SystemFrame>
            )}
            
            {workspace.codeExplanation && (
                 <SystemFrame title="Как это работает" icon={<ListChecksIcon className="w-5 h-5 text-sky-400" />}>
                     <div className="prose prose-invert max-w-none prose-p:my-3 text-gray-300 p-4 whitespace-pre-wrap">
                        {parseSimpleMarkdown(workspace.codeExplanation)}
                     </div>
                </SystemFrame>
            )}

            {workspace.verificationStatus && (
                 <SystemFrame title="Статус верификации" icon={<ShieldCheckIcon className="w-5 h-5 text-sky-400" />}>
                     <div className="prose prose-invert max-w-none prose-p:my-3 text-gray-300 p-4 whitespace-pre-wrap">
                        {parseSimpleMarkdown(workspace.verificationStatus)}
                     </div>
                </SystemFrame>
            )}
        </div>
    );
};