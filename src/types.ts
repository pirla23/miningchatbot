export interface Attachment {
  name: string;
  type: string;
  url?: string;
  dataSize?: string;
  contentBase64?: string;
}


export interface Message {
  id: string;
  role: "user" | "assistant";
  text: string;
  translatedText?: string;
  timestamp: string;
  attachments?: Attachment[];
}

export interface ChatSession {
  id: string;
  title: string;
  folder: string;
  isPinned: boolean;
  role: string; // 'mining_engineer' | 'compliance_officer' | 'geologist' | 'admin'
  createdAt: string;
  messages: Message[];
}

export interface MetalPrice {
  id: string;
  name: string;
  price: string;
  unit: string;
  change: string;
}

export interface HazardAlert {
  id: string;
  location: string;
  criticalLevel: "Low" | "Normal" | "High";
  description: string;
  date: string;
}

export interface TelemetryStats {
  seismicAlertLevel: string;
  ventilationO2: string;
  ch4Accumulation: string;
  shaftDepthState: string;
  recentSafetyHazards: HazardAlert[];
  metalsPricing: MetalPrice[];
}

export interface MineralInfo {
  name: string;
  formula: string;
  system: string;
  rarity: string;
  marketPrice: string;
  safetyCheck: string;
  description: string;
  colorHex: string;
}

export interface AppSettings {
  theme: "cyber-gold" | "lava-red" | "emerald-green" | "deep-dark" | "industrial-light";
  assistantMode: "Hologram Geology-AI" | "Rigid DGMS Auditor" | "Operation Lead Chat";
  voicePlayback: boolean;
  apiKeyCustom?: string;
  showSensorHUD: boolean;
  aiEngine?: "groq" | "huggingface";
}
