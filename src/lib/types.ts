export type ImageAttachment = {
  name: string;
  path?: string;    // new: "/api/uploads/<filename>" (saved to disk)
  dataUrl?: string; // legacy: "data:image/png;base64,..." (old chats)
};

export type Message = {
  role: 'user' | 'assistant';
  content: string;
  image?: ImageAttachment;
  // Assistant-only: alternative answers to the same question (ChatGPT/Claude style)
  variants?: string[];
  selectedVariant?: number;
};

export type ChatSession = {
  id: string;
  title: string;
  messages: Message[];
  updatedAt: number;
};

export type CustomSkill = {
  id: string;
  name: string;
  instruction: string;
  active: boolean;
};

export type ContextSize =
  | 4096
  | 8192
  | 16384
  | 32768
  | 65536
  | 131072
  | 262144;

export const CONTEXT_SIZES: readonly ContextSize[] = [
  4096,
  8192,
  16384,
  32768,
  65536,
  131072,
  262144,
];