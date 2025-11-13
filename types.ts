
export enum Role {
  USER = 'user',
  MODEL = 'model',
}

export interface InlineData {
  mimeType: string;
  data: string;
  filename:string;
}

export type Part = { text: string } | { inlineData: InlineData };

export interface GroundingSource {
  uri: string;
  title: string;
}

export interface Message {
  id: string; // Unique identifier for each message
  role: Role;
  parts?: Part[]; // Used for user messages with potential files
  text?: string;   // Raw text from model
  audioBase64?: string; // To store the base64 encoded audio for TTS
  groundingSources?: GroundingSource[];
}

export interface ChatSession {
  id: string;
  title: string;
  messages: Message[];
  timestamp: number;
}

export type VoiceOption = 'female' | 'male';

export interface Settings {
  useColor: boolean;
  useDramaticEffect: boolean;
  useVoice: boolean;
  voice: VoiceOption;
  isRudeMode: boolean;
}

export interface CodeBlockData {
  language: string;
  code: string;
  title: string;
}

export interface WorkspaceData {
  thinking?: string;
  finalCode?: CodeBlockData;
  codeExplanation?: string;
  verificationStatus?: string;
  isCorrected?: boolean;
}

export interface FileGenerationData {
  filename: string;
  content: string;
}

export interface FileEntry {
  path: string;
  content: string;
}

export interface ZipGenerationData {
  filename: string;
  files: FileEntry[];
}

// Represents the parsed content of a model's message
export interface ParsedContent {
  response: string;
  workspace?: WorkspaceData;
  fileGeneration?: FileGenerationData;
  zipGeneration?: ZipGenerationData;
}
