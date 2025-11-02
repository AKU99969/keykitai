export interface User {
  uid: string;
  email: string | null;
  displayName: string | null;
}

export type MessageRole = 'user' | 'model';

export interface MessagePart {
  text?: string;
  inlineData?: {
    mimeType: string;
    data: string;
  };
}

export interface ChatMessage {
  role: MessageRole;
  parts: MessagePart[];
}

export enum Task {
  IDLE = "IDLE",
  TEXT = "TEXT",
  IMAGE_ANALYSIS = "IMAGE_ANALYSIS",
  IMAGE_GENERATION = "IMAGE_GENERATION",
  IMAGE_EDITING = "IMAGE_EDITING",
  VIDEO_GENERATION = "VIDEO_GENERATION",
  LIVE_CONVERSATION = "LIVE_CONVERSATION",
}

export interface LoadingState {
  isLoading: boolean;
  task: Task;
}

export interface AppState {
  chatHistory: ChatMessage[];
  loadingState: LoadingState;
  currentChatId: string | null;
  user: User | null;
}

export enum Model {
    FLASH = 'gemini-2.5-flash',
    PRO = 'gemini-2.5-pro',
    IMAGEN = 'imagen-4.0-generate-001',
    VEO = 'veo-3.1-fast-generate-preview',
    LIVE = 'gemini-2.5-flash-native-audio-preview-09-2025'
}

export interface ChatListItem {
    id: string;
    title: string;
}
