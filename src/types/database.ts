export type AIProvider =
  | "openai"
  | "gemini"
  | "anthropic"
  | "openrouter"
  | "deepseek"
  | "groq"
  | "mistral"
  | "custom";

export type ThemeMode = "light" | "dark" | "system";
export type LanguageCode = "id" | "en";
export type ResponseStyle =
  | "balanced"
  | "concise"
  | "detailed"
  | "professional"
  | "casual"
  | "technical";

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  nickname: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at?: string;
}

export interface Conversation {
  id: string;
  user_id: string;
  title: string;
  is_pinned: boolean;
  is_archived: boolean;
  share_token?: string | null;
  is_shared?: boolean;
  created_at: string;
  updated_at: string;
}

export interface AttachmentItem {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  storagePath: string;
  signedUrl?: string;
  extractedText?: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  role: "user" | "assistant" | "system";
  content: string;
  provider: string | null;
  model: string | null;
  attachments: AttachmentItem[];
  feedback?: "like" | "dislike" | null;
  created_at: string;
}

/**
 * Public-safe representation of an AI connection returned to the frontend.
 * Never includes encrypted_api_key, encryption_nonce, authentication_tag, or plaintext key.
 */
export interface PublicAIConnection {
  id: string;
  user_id: string;
  connection_name: string;
  provider: AIProvider;
  masked_api_key: string;
  has_api_key: boolean;
  base_url: string;
  model_id: string;
  temperature: number;
  max_tokens: number;
  top_p: number;
  system_prompt: string;
  streaming: boolean;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserSettings {
  id: string;
  user_id: string;
  theme: ThemeMode;
  language: LanguageCode;
  default_connection_id: string | null;
  nickname: string;
  custom_instructions: string;
  system_prompt: string;
  response_style: ResponseStyle;
  created_at: string;
  updated_at: string;
}
