
import React, { useState, useEffect, useRef, useCallback, memo, useMemo } from 'react';
import { ChatMessage } from './components/ChatMessage';
import { ChatInput } from './components/ChatInput';
import { Header } from './components/Header';
import { ChatHistory } from './components/ChatHistory';
import { getSystemInstruction } from './services/geminiService';
import type { Message, Part, InlineData, Settings, GroundingSource, VoiceOption, ChatSession } from './types';
import { Role } from './types';
import { AlertIcon } from './components/Icon';
import { GoogleGenAI, type Content, Modality } from '@google/genai';
import { SettingsModal } from './components/SettingsModal';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });

// --- Audio Helper Functions ---
function decode(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

// --- Blood Rain Effect Component ---
const BloodRainEffect: React.FC<{ show: boolean }> = memo(({ show }) => {
  if (!show) return null;
  const drops = Array.from({ length: 150 }).map((_, i) => {
      const style = {
          left: `${Math.random() * 100}%`,
          animationDuration: `${0.5 + Math.random() * 0.5}s`,
          animationDelay: `${Math.random() * 5}s`,
      };
      return <i key={i} className="rain-drop" style={style}></i>;
  });
  return <div className="blood-rain">{drops}</div>;
});

// --- Main App Component ---
const App: React.FC = () => {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(window.innerWidth > 768);
  const [settings, setSettings] = useState<Settings>(() => {
    try {
      const savedSettings = localStorage.getItem('koson-chat-settings');
      const defaultSettings = { useColor: true, useDramaticEffect: false, useVoice: true, voice: 'female' as VoiceOption, isRudeMode: false };
      return savedSettings ? { ...defaultSettings, ...JSON.parse(savedSettings) } : defaultSettings;
    } catch (err) {
      console.error("Could not load settings from localStorage", err);
      return { useColor: true, useDramaticEffect: false, useVoice: true, voice: 'female' as VoiceOption, isRudeMode: false };
    }
  });

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const isTitleGenerating = useRef(false);

  // --- Effects ---

  // Initialization
  useEffect(() => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    }
    if (!process.env.API_KEY) {
      setError('API key is not configured. Please set the API_KEY environment variable.');
    }
    loadSessions();
    const handleResize = () => setIsSidebarOpen(window.innerWidth > 768);
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      audioContextRef.current?.close();
    };
  }, []);

  // Persist sessions and settings
  useEffect(() => {
    if (sessions.length > 0) {
      localStorage.setItem('koson-chat-sessions', JSON.stringify(sessions));
    }
    if (currentSessionId) {
      localStorage.setItem('koson-current-session-id', currentSessionId);
    }
  }, [sessions, currentSessionId]);

  useEffect(() => {
    localStorage.setItem('koson-chat-settings', JSON.stringify(settings));
  }, [settings]);

  // Scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [sessions, currentSessionId, isLoading]);

  // --- Memoized Derived State ---
  const currentSession = useMemo(() => sessions.find(s => s.id === currentSessionId), [sessions, currentSessionId]);
  const messages = useMemo(() => currentSession?.messages || [], [currentSession]);

  // Dramatic Effect
  const showBloodRain = useMemo(() => {
    if (!settings.useDramaticEffect) return false;
    const lastMessage = messages[messages.length - 1];
    return lastMessage?.role === Role.MODEL && lastMessage.text?.includes('[COLOR:blood]');
  }, [messages, settings.useDramaticEffect]);

  // --- Core Logic ---

  const handleNewChat = useCallback(() => {
    const newSession: ChatSession = { id: crypto.randomUUID(), title: 'New Chat', messages: [], timestamp: Date.now() };
    setSessions(prev => [newSession, ...prev]);
    setCurrentSessionId(newSession.id);
    setIsLoading(false);
    setError(null);
  }, []);

  const loadSessions = useCallback(() => {
    try {
      const savedSessions = localStorage.getItem('koson-chat-sessions');
      const savedCurrentId = localStorage.getItem('koson-current-session-id');
      if (savedSessions) {
        const parsedSessions: ChatSession[] = JSON.parse(savedSessions);
        if (parsedSessions.length > 0) {
          setSessions(parsedSessions);
          const validId = savedCurrentId && parsedSessions.some(s => s.id === savedCurrentId) ? savedCurrentId : parsedSessions[0].id;
          setCurrentSessionId(validId);
          return;
        }
      }
    } catch (err) {
      console.error("Could not load sessions from localStorage", err);
    }
    handleNewChat();
  }, [handleNewChat]);

  const handleDeleteSession = useCallback((sessionId: string) => {
    setSessions(prev => {
      const remaining = prev.filter(s => s.id !== sessionId);
      if (currentSessionId === sessionId) {
        if (remaining.length > 0) {
          setCurrentSessionId(remaining[0].id);
        } else {
          // This will call handleNewChat internally
          setCurrentSessionId(null); 
        }
      }
      return remaining;
    });
    // If last session was deleted, create a new one
    if (sessions.length === 1 && sessions[0].id === sessionId) {
        handleNewChat();
    }
  }, [sessions, currentSessionId, handleNewChat]);


  const handleRenameSession = useCallback((sessionId: string, newTitle: string) => {
    setSessions(prev => prev.map(s => s.id === sessionId ? { ...s, title: newTitle } : s));
  }, []);

  const playAudio = useCallback(async (base64Audio: string) => {
    if (!audioContextRef.current) return;
    try {
      await audioContextRef.current.resume();
      const audioBuffer = await decodeAudioData(decode(base64Audio), audioContextRef.current, 24000, 1);
      const source = audioContextRef.current.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(audioContextRef.current.destination);
      source.start();
    } catch (e) {
      console.error("Failed to play audio", e);
    }
  }, []);

  const generateTitle = useCallback(async (sessionId: string, conversation: Message[]) => {
    if (isTitleGenerating.current) return;
    isTitleGenerating.current = true;
    try {
      const userPrompt = conversation.find(m => m.role === Role.USER)?.parts?.find(p => 'text' in p) as {text: string} | undefined;
      const modelResponse = conversation.find(m => m.role === Role.MODEL)?.text || '';
      if (!userPrompt?.text) return;
      
      const titlePrompt = `Generate a very short, concise title (3-5 words) for the following conversation. Only return the title itself, with no quotes or extra text. USER: "${userPrompt.text.substring(0, 100)}" MODEL: "${modelResponse.substring(0, 200)}" TITLE:`;

      const response = await ai.models.generateContent({ model: 'gemini-2.5-flash', contents: titlePrompt });
      const newTitle = response.text.trim().replace(/"/g, '');
      if (newTitle) handleRenameSession(sessionId, newTitle);
    } catch (err) {
      console.error("Failed to generate title:", err);
    } finally {
      isTitleGenerating.current = false;
    }
  }, [handleRenameSession]);

  const streamResponse = useCallback(async (sessionId: string, userMessage: Message) => {
    setIsLoading(true);
    setError(null);
    const modelMessagePlaceholder: Message = { id: crypto.randomUUID(), role: Role.MODEL, text: "" };

    const sessionForApi = sessions.find(s => s.id === sessionId);
    const historyForApi = [...(sessionForApi?.messages || []), userMessage];

    setSessions(prev => prev.map(s => s.id === sessionId ? { 
        ...s, 
        messages: [...s.messages, userMessage, modelMessagePlaceholder],
        timestamp: Date.now()
    } : s));

    try {
      const contentsForApi: Content[] = historyForApi.map(msg => {
          const apiParts: ({ text: string; } | { inlineData: InlineData; })[] = [];
          if (msg.parts) { // Primarily for user messages
              msg.parts.forEach(p => {
                  if ('text' in p) {
                      const text = msg.role === Role.USER ? `[MSG_ID: ${msg.id}]\n${p.text}` : p.text;
                      apiParts.push({ text });
                  } else {
                      apiParts.push(p);
                  }
              });
          } else if (msg.text) { // Primarily for model messages
              apiParts.push({ text: msg.text });
          }
          return { role: msg.role, parts: apiParts };
      }).filter(content => content.parts.length > 0);
      
      if (contentsForApi.length === 0) {
        throw new Error("Cannot send an empty message to the API.");
      }
      
      const stream = await ai.models.generateContentStream({
        model: 'gemini-2.5-pro',
        contents: contentsForApi,
        config: { 
          temperature: 0.9,
          systemInstruction: getSystemInstruction(settings), 
          tools: [{ googleSearch: {} }] 
        },
      });
      
      let fullResponseText = "";
      const sources: GroundingSource[] = [];
      for await (const chunk of stream) {
        fullResponseText += chunk.text;
        const groundingMetadata = chunk.candidates?.[0]?.groundingMetadata;
        if (groundingMetadata?.groundingChunks) {
          groundingMetadata.groundingChunks.forEach(chunkItem => {
            if (chunkItem.web && !sources.some(s => s.uri === chunkItem.web!.uri)) {
              sources.push({ uri: chunkItem.web.uri, title: chunkItem.web.title || chunkItem.web.uri });
            }
          });
        }

        setSessions(prev => prev.map(s => s.id === sessionId ? {
          ...s,
          messages: s.messages.map(m => m.id === modelMessagePlaceholder.id ? { ...m, text: fullResponseText, groundingSources: sources.length > 0 ? sources : undefined } : m)
        } : s));
      }
      
      // Final processing after stream ends
      setSessions(prev => {
          const sessionToUpdate = prev.find(s => s.id === sessionId);
          if (!sessionToUpdate) return prev;
          
          let finalMessages = [...sessionToUpdate.messages];
          const correctionMatch = fullResponseText.match(/\[CORRECT_CODE messageId="([^"]+)"\]([\s\S]*)\[\/CORRECT_CODE\]/);

          if (correctionMatch) {
              const messageIdToCorrect = correctionMatch[1];
              const newContent = correctionMatch[2].trim();
              finalMessages = finalMessages
                .map(m => m.id === messageIdToCorrect ? { ...m, text: newContent, audioBase64: undefined, groundingSources: undefined } : m)
                .filter(m => m.id !== modelMessagePlaceholder.id);
          }
          
          if (finalMessages.length === 2 && !correctionMatch) {
              generateTitle(sessionId, finalMessages);
          }

          if (!correctionMatch && settings.useVoice && fullResponseText) {
              (async () => {
                  try {
                      const textToSpeak = fullResponseText.replace(/\[.*?\]/g, '').trim();
                      if (!textToSpeak) return;
                      const ttsResponse = await ai.models.generateContent({
                          model: "gemini-2.5-flash-preview-tts",
                          contents: { parts: [{ text: textToSpeak }] },
                          config: {
                              responseModalities: [Modality.AUDIO],
                              speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: settings.voice === 'female' ? 'Zephyr' : 'Puck' } } },
                          },
                      });
                      const audioBase64 = ttsResponse.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
                      if (audioBase64) {
                          setSessions(prevSess => prevSess.map(s => s.id === sessionId ? {
                            ...s,
                            messages: s.messages.map(m => m.id === modelMessagePlaceholder.id ? { ...m, audioBase64 } : m)
                          } : s));
                      }
                  } catch (ttsError) { console.error("TTS generation failed:", ttsError); }
              })();
          }

          return prev.map(s => s.id === sessionId ? { ...s, messages: finalMessages, timestamp: Date.now() } : s);
      });

    } catch (err) {
      console.error('Error during Gemini API call:', err);
      let errorMessage = err instanceof Error ? err.message : 'An error occurred. Please try again.';
      if (err instanceof Error && /API key not valid/i.test(err.message)) {
          errorMessage = 'Your API key is invalid. Please verify your configuration.';
      }
      setSessions(prev => prev.map(s => s.id === sessionId ? {
          ...s,
          messages: s.messages.filter(m => m.id !== modelMessagePlaceholder.id).concat([{
              id: crypto.randomUUID(), role: Role.MODEL, text: `[COLOR:red]Error:[/COLOR] ${errorMessage}`
          }])
      } : s));
    } finally {
      setIsLoading(false);
    }
  }, [sessions, settings, generateTitle]);

  const handleSend = useCallback(async (text: string, files: InlineData[]) => {
    if ((!text.trim() && files.length === 0) || !currentSessionId) return;

    const parts: Part[] = [];
    if (text.trim()) parts.push({ text });
    files.forEach(file => parts.push({ inlineData: file }));
    const userMessage: Message = { id: crypto.randomUUID(), role: Role.USER, parts };
    
    streamResponse(currentSessionId, userMessage);
  }, [currentSessionId, streamResponse]);

  // --- Render Logic ---
  if (error && !messages.length) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-zinc-900 text-gray-300 p-4 text-center">
        <div className="bg-zinc-800 border border-red-900/50 p-8 rounded-lg shadow-2xl shadow-red-900/20 max-w-md w-full">
          <AlertIcon className="mx-auto h-12 w-12 text-red-500" />
          <h2 className="mt-4 text-2xl font-bold text-white">Configuration Error</h2>
          <p className="mt-2 text-md text-gray-400">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-screen flex">
      <BloodRainEffect show={showBloodRain} />
      <ChatHistory 
        sessions={sessions}
        activeSessionId={currentSessionId}
        isOpen={isSidebarOpen}
        onSelectSession={setCurrentSessionId}
        onNewChat={handleNewChat}
        onDeleteSession={handleDeleteSession}
        onRenameSession={handleRenameSession}
      />
      <div className="flex flex-col flex-1 h-screen bg-transparent text-gray-200">
        <Header 
          onNewChat={handleNewChat} 
          onOpenSettings={() => setIsSettingsOpen(true)}
          onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
        />
        <main className="flex-1 overflow-y-auto p-4 md:p-6">
          <div className="space-y-8 max-w-4xl mx-auto">
            {messages.map((msg, index) => (
              <ChatMessage 
                key={msg.id} 
                message={msg} 
                settings={settings} 
                isStreaming={isLoading && index === messages.length - 1}
                onPlayAudio={playAudio}
              />
            ))}
            <div ref={messagesEndRef} />
          </div>
        </main>
        <ChatInput handleSend={handleSend} isLoading={isLoading} />
        <SettingsModal 
          isOpen={isSettingsOpen} 
          onClose={() => setIsSettingsOpen(false)} 
          settings={settings}
          onSettingsChange={setSettings}
        />
      </div>
    </div>
  );
};

export default App;
