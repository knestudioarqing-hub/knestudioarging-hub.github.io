export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  content: string;
  image?: string; // Base64 string
  isStreaming?: boolean;
}

export interface GenerationConfig {
  temperature?: number;
  topK?: number;
  topP?: number;
}
