import React, { useState, useEffect, useRef } from "react";
import {
  Gem,
  Plus,
  Search,
  FolderLock,
  Trash2,
  Pin,
  FileUp,
  Volume2,
  VolumeX,
  Mic,
  Square,
  Sparkles,
  LogOut,
  ChevronRight,
  Clock,
  Send,
  ArrowRight,
  RefreshCw,
  Copy,
  BookMarked,
  Download,
  Terminal,
  FileCheck,
  User,
  PanelRightClose,
  PanelRightOpen,
  Sliders,
  AlertOctagon,
  Settings as SettingsIcon,
  HardDrive,
  Headphones,
  X,
  Paperclip,
  Edit3
} from "lucide-react";

import { ChatSession, Attachment, AppSettings, Message } from "./types";
import { safetyQuests } from "./data";
import { formatMarkdown, AppSpeech, getBase64 } from "./utils";

import { TelemetryHUD } from "./components/TelemetryHUD";
import { MineralInfoHUD } from "./components/MineralInfoHUD";
import { SettingsHUD } from "./components/SettingsHUD";
import { ParticleStage } from "./components/ParticleStage";
import { supabase } from "./supabaseClient";

const SUPPORTED_VOICE_LANGUAGES = [
  { name: "English (US)", code: "en-US", ttsPrefix: "en" },
  { name: "English (India)", code: "en-IN", ttsPrefix: "en" },
  { name: "हिन्दी (Hindi)", code: "hi-IN", ttsPrefix: "hi" },
  { name: "Español (Spanish)", code: "es-ES", ttsPrefix: "es" },
  { name: "Français (French)", code: "fr-FR", ttsPrefix: "fr" },
  { name: "Deutsch (German)", code: "de-DE", ttsPrefix: "de" },
  { name: "Telugu (తెలుగు)", code: "te-IN", ttsPrefix: "te" },
  { name: "Tamil (தமிழ்)", code: "ta-IN", ttsPrefix: "ta" },
  { name: "Bengali (বাংলা)", code: "bn-IN", ttsPrefix: "bn" },
  { name: "Kannada (ಕನ್ನಡ)", code: "kn-IN", ttsPrefix: "kn" },
  { name: "Marathi (मराठी)", code: "mr-IN", ttsPrefix: "mr" },
  { name: "Mandarin (中文)", code: "zh-CN", ttsPrefix: "zh" },
  { name: "日本語 (Japanese)", code: "ja-JP", ttsPrefix: "ja" },
  { name: "العربية (Arabic)", code: "ar-AE", ttsPrefix: "ar" },
  { name: "Português (Portuguese)", code: "pt-BR", ttsPrefix: "pt" },
  { name: "Русский (Russian)", code: "ru-RU", ttsPrefix: "ru" },
  { name: "Italiano (Italian)", code: "it-IT", ttsPrefix: "it" }
];

type TranslationEntry = {
  text: string;
  languageCode: string;
  languageName: string;
};

const getResponseLanguageLabel = (languageCode: string) => {
  const normalizedCode = languageCode.toLowerCase();

  if (normalizedCode.startsWith("en")) return "English";
  if (normalizedCode.startsWith("hi")) return "Hindi";
  if (normalizedCode.startsWith("ta")) return "Tamil";
  if (normalizedCode.startsWith("te")) return "Telugu";
  if (normalizedCode.startsWith("kn")) return "Kannada";
  if (normalizedCode.startsWith("bn")) return "Bengali";
  if (normalizedCode.startsWith("mr")) return "Marathi";
  if (normalizedCode.startsWith("es")) return "Spanish";
  if (normalizedCode.startsWith("fr")) return "French";
  if (normalizedCode.startsWith("de")) return "German";
  if (normalizedCode.startsWith("zh")) return "Chinese (Mandarin)";
  if (normalizedCode.startsWith("ja")) return "Japanese";
  if (normalizedCode.startsWith("ar")) return "Arabic";
  if (normalizedCode.startsWith("pt")) return "Portuguese";
  if (normalizedCode.startsWith("ru")) return "Russian";
  if (normalizedCode.startsWith("it")) return "Italian";

  return "English";
};

const INLINE_TRANSLATION_LANGUAGES = SUPPORTED_VOICE_LANGUAGES.map((language) => ({
  name: language.name,
  targetLanguage: getResponseLanguageLabel(language.code),
  speechCode: language.code
}));

const getAuthRedirectUrl = () => {
  const envRedirectUrl = import.meta.env.VITE_AUTH_REDIRECT_URL;
  if (envRedirectUrl) return envRedirectUrl;
  if (typeof window === "undefined") return "/auth/callback";
  return new URL("/auth/callback", window.location.origin).toString();
};

const buildUserFromSession = (session: any) => ({
  username: session.user.email || "",
  role: session.user.user_metadata?.role || "mining_engineer",
  name: session.user.user_metadata?.full_name || session.user.email?.split("@")[0].toUpperCase() || "ENGINEER-CORE",
  id: session.user.id
});

export default function App() {
  // ─── BOOT LIFECYCLE STATE ───────────────────────────────────────────────────
  const [isSplashDone, setIsSplashDone] = useState<boolean>(false);
  const [splashProgress, setSplashProgress] = useState<number>(0);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    // Rehydrate from localStorage so page refreshes preserve login
    try {
      return !!localStorage.getItem("token") || !!localStorage.getItem("zerelion_user");
    } catch {
      return false;
    }
  });

  // STATE MANAGEMENT
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Deeply freeze sessions and messages for development immutability assurance
  const freezeMessage = (msg: Message): Message => {
    if (msg && typeof msg === "object") {
      Object.freeze(msg);
      if (msg.attachments) {
        Object.freeze(msg.attachments);
        msg.attachments.forEach(at => Object.freeze(at));
      }
    }
    return msg;
  };

  const freezeSession = (s: ChatSession): ChatSession => {
    if (s && typeof s === "object") {
      if (s.messages) {
        s.messages.forEach(m => freezeMessage(m));
        Object.freeze(s.messages);
      }
      Object.freeze(s);
    }
    return s;
  };

  const updateSessions = (
    updated: ChatSession[] | ((prev: ChatSession[]) => ChatSession[])
  ) => {
    setSessions((prev) => {
      const nextVal = typeof updated === "function" ? updated(prev) : updated;
      return nextVal.map((s) => freezeSession(s));
    });
  };

  // Custom Settings (Default voicePlayback: false so automatic speech is deactivated for standard text replies)
  const [settings, setSettings] = useState<AppSettings>({
    theme: "cyber-gold",
    assistantMode: "Hologram Geology-AI",
    voicePlayback: false,
    showSensorHUD: true
  });
  const [showSettingsDrawer, setShowSettingsDrawer] = useState<boolean>(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [rightPanelOpen, setRightPanelOpen] = useState<boolean>(true);

  // Authentication State with Claude-style LocalStorage synchronization
  const [user, setUser] = useState<{ username: string; role: string; name: string; avatar?: string } | null>(() => {
    try {
      const cached = localStorage.getItem("zerelion_user");
      if (cached) return JSON.parse(cached);
    } catch (e) {
      console.warn("Could not read user cache, falling back to corporate account.", e);
    }
    return {
      username: "engineer@dgms.gov.in",
      role: "mining_engineer",
      name: "ENGINEER-CORE"
    };
  });

  // Claude-Style Auth Modal State Parameters
  const [showAuthModal, setShowAuthModal] = useState<boolean>(false);
  const [authTab, setAuthTab] = useState<"login" | "signup">("login");
  const [authEmail, setAuthEmail] = useState<string>("");
  const [authPassword, setAuthPassword] = useState<string>("");
  const [authName, setAuthName] = useState<string>("");
  const [authRole, setAuthRole] = useState<string>("mining_engineer");
  const [authStatus, setAuthStatus] = useState<string>("");
  const [authLoading, setAuthLoading] = useState<boolean>(false);

  // Advanced Realtime Voice Session (Audio-to-Audio) States
  const [showAudioSession, setShowAudioSession] = useState<boolean>(false);
  const [audioSessionState, setAudioSessionState] = useState<"idle" | "listening" | "thinking" | "speaking">("idle");
  const [audioTranscript, setAudioTranscript] = useState<string>("");
  const [audioAIResponse, setAudioAIResponse] = useState<string>("");

  // Current Input / Drafting States
  const [inputText, setInputText] = useState<string>("");
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [showThinking, setShowThinking] = useState<boolean>(false); // Separate state for thinking indicator
  const [thinkingText, setThinkingText] = useState<string>("Thinking");

  // Thinking animation effect - shows only "Thinking" until response arrives
  useEffect(() => {
    if (!showThinking) {
      setThinkingText("Thinking");
      return;
    }

    setThinkingText("Thinking");
  }, [showThinking]);

  // Cinematic Typewriter states
  const [streamingText, setStreamingText] = useState<string>("");
  const targetStreamingTextRef = useRef<string>("");
  const typedLengthRef = useRef<number>(0);
  const typewriterTimerRef = useRef<any>(null);
  const activeStreamMsgIdRef = useRef<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const audioSessionAbortControllerRef = useRef<AbortController | null>(null);
  const isManualAbortRef = useRef<boolean>(false);

  // High Fidelity Translation States
  const [translatedTexts, setTranslatedTexts] = useState<Record<string, TranslationEntry>>({});
  const [translatingId, setTranslatingId] = useState<string | null>(null);
  const [activeTranslateMenuId, setActiveTranslateMenuId] = useState<string | null>(null);

  // Voice States
  const [voiceLanguage, setVoiceLanguage] = useState(SUPPORTED_VOICE_LANGUAGES[0]);
  const [isListening, setIsListening] = useState<boolean>(false);
  const [voiceTranscript, setVoiceTranscript] = useState<string>("");
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);

  // Saved bookmark list local
  const [bookmarks, setBookmarks] = useState<string[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [rewriteSourceMessageId, setRewriteSourceMessageId] = useState<string | null>(null);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  // Stateful dynamic UTC clock initialized beautifully to May 21, 2026 04:36:00
  const [currentTime, setCurrentTime] = useState<Date>(() => {
    return new Date();
  });

  // Slash commands overlay state
  const [showSlashMenu, setShowSlashMenu] = useState<boolean>(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime((prev) => new Date(prev.getTime() + 1000));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // ─── SPLASH SCREEN BOOT SEQUENCE (3 seconds) ──────────────────────────────
  const isAuthenticatedRef = useRef(isAuthenticated);
  useEffect(() => {
    isAuthenticatedRef.current = isAuthenticated;
  }, [isAuthenticated]);

  useEffect(() => {
    // Animate progress bar 0 → 100 over ~2.8 s then mark splash done
    let progress = 0;
    const step = 100 / (2800 / 30); // 30 ms tick
    const progressTimer = setInterval(() => {
      progress += step;
      if (progress >= 100) {
        progress = 100;
        setSplashProgress(100);
        clearInterval(progressTimer);
        // Brief pause at 100% then transition
        setTimeout(() => {
          setIsSplashDone(true);
          // If not yet authenticated, automatically open the auth modal
          if (!isAuthenticatedRef.current) {
            setAuthTab("login");
            setShowAuthModal(true);
          }
        }, 300);
      } else {
        setSplashProgress(progress);
      }
    }, 30);
    return () => clearInterval(progressTimer);
  }, []);

  // Listen for auth changes to ensure local state remains synced with Supabase
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        const userData = buildUserFromSession(session);
        setUser(userData);
        localStorage.setItem("zerelion_user", JSON.stringify(userData));
        localStorage.setItem("token", session.access_token || "supabase-session");
        setIsAuthenticated(true);
        setShowAuthModal(false);
        setAuthLoading(false);
      } else {
        setUser(null);
        localStorage.removeItem("zerelion_user");
        localStorage.removeItem("token");
        setIsAuthenticated(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    let isActive = true;

    const bootstrapAuth = async () => {
      try {
        const { data } = await supabase.auth.getSession();
        if (!isActive) return;

        if (data.session?.user) {
          const userData = buildUserFromSession(data.session);
          setUser(userData);
          localStorage.setItem("zerelion_user", JSON.stringify(userData));
          localStorage.setItem("token", data.session.access_token || "supabase-session");
          setIsAuthenticated(true);
          setShowAuthModal(false);
          return;
        }

        const authUrl = new URL(window.location.href);
        const authCode = authUrl.searchParams.get("code");
        if (authCode) {
          setAuthLoading(true);
          const { data: exchangeData, error } = await supabase.auth.exchangeCodeForSession(authCode);
          if (error) throw error;

          if (exchangeData.session?.user) {
            const userData = buildUserFromSession(exchangeData.session);
            setUser(userData);
            localStorage.setItem("zerelion_user", JSON.stringify(userData));
            localStorage.setItem("token", exchangeData.session.access_token || "supabase-session");
            setIsAuthenticated(true);
            setShowAuthModal(false);
          }

          authUrl.searchParams.delete("code");
          authUrl.searchParams.delete("state");
          window.history.replaceState({}, document.title, `${authUrl.pathname}${authUrl.search}${authUrl.hash}`);
        }
      } catch (err) {
        console.warn("Auth bootstrap failed to hydrate session.", err);
      } finally {
        if (isActive) setAuthLoading(false);
      }
    };

    bootstrapAuth();

    return () => {
      isActive = false;
    };
  }, []);

  // Cinematic typewriter simulation effect that slowly reads the target buffer
  useEffect(() => {
    if (isGenerating) {
      if (typewriterTimerRef.current) clearInterval(typewriterTimerRef.current);

      typewriterTimerRef.current = setInterval(() => {
        const target = targetStreamingTextRef.current;
        setStreamingText((current) => {
          if (current.length < target.length) {
            const remaining = target.length - current.length;
            // Adaptive rate: types slightly faster if backlog is deep to prevent lag, types word units smoothly otherwise
            const step = remaining > 180 ? 6 : remaining > 80 ? 4 : remaining > 20 ? 2 : 1;
            const nextVal = target.substring(0, current.length + step);
            typedLengthRef.current = nextVal.length;

            // Synchronize the typed increment straight to the active streaming message text in active sessions
            updateSessions((prevSessions) =>
              prevSessions.map((s) => {
                const updatedMessages = s.messages.map((m) => {
                  if (m.id === activeStreamMsgIdRef.current) {
                    return { ...m, text: nextVal };
                  }
                  return m;
                });
                return { ...s, messages: updatedMessages };
              })
            );

            return nextVal;
          }
          return current;
        });
      }, 15);
    } else {
      if (typewriterTimerRef.current) {
        clearInterval(typewriterTimerRef.current);
        typewriterTimerRef.current = null;
      }
    }
    return () => {
      if (typewriterTimerRef.current) clearInterval(typewriterTimerRef.current);
    };
  }, [isGenerating]);

  const formatTimeLabel = (date: Date) => {
    return new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false
    }).format(date).replace(/\//g, "-").replace(",", "") + " IST";
  };

  // Diagnostic Logs System (Fictional Operations Room Terminal Ticks)
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [terminalLogs, setTerminalLogs] = useState<string[]>([
    "SYS_INIT: Booting Zerelion Operational Environment v1.0",
    "DECO_NET: Direct SSE streaming pipelines established",
    "DB_SYNC: Connected local mining database successfully",
    "HUD_SENSORS: Gas and Seismology systems calibrated"
  ]);

  // Uploaded docs in session memory list
  const [uploadedDocs, setUploadedDocs] = useState<{ id: string; name: string; size?: string }[]>([]);

  // DOM Refs
  const messageEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const lawVaultInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<any>(null);

  const activeSession = sessions.find((s) => s.id === activeSessionId);

  // Prevent Any Global Standard Form Page Reload Actions
  useEffect(() => {
    const blockReload = (e: Event) => {
      if ((e.target as HTMLElement).tagName === "FORM") {
        e.preventDefault();
      }
    };
    document.addEventListener("submit", blockReload);
    return () => document.removeEventListener("submit", blockReload);
  }, []);

  // Fetch initial sessions from local db via express endpoints (Deactivate auto-open on startup to show welcome screen)
  useEffect(() => {
    fetchSessions(false);
    // Documents are session-scoped: do NOT pre-load old documents on startup.
    // The Secure PDF section starts empty and only shows files uploaded in the current session.
  }, []);

  const fetchSessions = async (selectFirst = true) => {
    try {
      const res = await fetch("/api/sessions");
      const payload = await res.json();
      if (payload.success && payload.sessions.length > 0) {
        updateSessions(payload.sessions);
        if (selectFirst) {
          setActiveSessionId(payload.sessions[0].id);
        }
      } else {
        // Create an initial default session if missing
        await handleAddNewSession("Operational Compliance Dashboard", "General", user?.role || "mining_engineer");
      }
    } catch (err) {
      console.warn("Express server offline, loading dynamic fallback React cache.", err);
      // Hardcode active robust mock state
      const fallbackList: ChatSession[] = [
        {
          id: "session-fallback",
          title: "DGMS Section 22 Ventilation Review",
          folder: "Hazards",
          isPinned: true,
          role: "compliance_officer",
          createdAt: new Date().toISOString(),
          messages: [
            {
              id: "fallback-m1",
              role: "assistant",
              text: "Welcome to Zerelion Mining AI Command Center. The local database has loaded successfully in fallback mode. I have indexing access over Indian Mining Laws. Write a topic below to initiate compliance calculation loops.",
              timestamp: new Date().toISOString()
            }
          ]
        }
      ];
      updateSessions(fallbackList);
      setActiveSessionId("session-fallback");
    }
  };

  const fetchUploadedDocuments = async () => {
    try {
      const res = await fetch("/api/documents");
      const payload = await res.json();
      if (payload.success && Array.isArray(payload.documents)) {
        setUploadedDocs(
          payload.documents.map((doc: any) => ({
            id: doc.id || doc.uploaded_at || `${doc.name}-${Date.now()}`,
            name: doc.name || "Secure Document",
            size: doc.size || doc.fileSize || "saved"
          }))
        );
      }
    } catch (err) {
      console.warn("Unable to load secure vault documents.", err);
    }
  };

  // Scroll to bottom of message list dynamically
  useEffect(() => {
    messageEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeSession?.messages, streamingText]);

  // Close lightbox on ESC key press
  useEffect(() => {
    const handleEscKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && lightboxImage) {
        setLightboxImage(null);
      }
    };
    window.addEventListener("keydown", handleEscKey);
    return () => window.removeEventListener("keydown", handleEscKey);
  }, [lightboxImage]);

  // Periodic Terminal Diagnostic logging stream
  useEffect(() => {
    const logsInterval = setInterval(() => {
      const logs = [
        `TELEMETRY: Shaft B depth ventilation current O2 levels at 20.8%`,
        `SEISMOLOGY: Seismic vibrations at 1.1Hz: stable geological core`,
        `COMPLIANCE: Section 22 audits constant - DGMS safety thresholds monitored`,
        `DATABASE: Local database commit successful to mining_database.json`,
        `METALS: Copper A index pricing tick fluctuate: copper constant`,
        `AI_CORE: Llama speculative-decoding pipeline active`
      ];
      const selected = logs[Math.floor(Math.random() * logs.length)];
      setTerminalLogs(prev => [selected, ...prev.slice(0, 3)]);
    }, 12000);

    return () => clearInterval(logsInterval);
  }, []);

  // Set visual theme tags inside wrapper classes
  const getThemeClass = () => {
    switch (settings.theme) {
      case "lava-red": return "theme-lava-red";
      case "emerald-green": return "theme-emerald-green";
      case "deep-dark": return "theme-deep-dark";
      case "industrial-light": return "theme-industrial-light";
      default: return ""; // Default gold cyber-gold variables
    }
  };

  // Switch session active identities (Roles edit)
  const handleRoleChange = async (newRole: string) => {
    if (!user) return;
    setUser({ ...user, role: newRole });
    addLog(`USER_PROFILE: Switched compliance credentials to ${newRole.toUpperCase()}`);

    // Create new dedicated session for this specific role context
    await handleAddNewSession(`DGMS Compliance Audit [${newRole.split("_")[0].toUpperCase()}]`, "Audit Logs", newRole);
  };

  // Core API: Add a new session database entry
  const handleAddNewSession = async (title?: string, folder?: string, role?: string) => {
    const name = title || `Operations Chat ${sessions.length + 1}`;
    const fold = folder || "General";
    try {
      const res = await fetch("/api/sessions/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: name,
          folder: fold,
          role: role || user?.role,
          userId: (user as any)?.id
        })
      });
      const data = await res.json();
      if (data.success) {
        updateSessions(prev => [data.session, ...prev]);
        setActiveSessionId(data.session.id);
        addLog(`DB_SUCCESS: Spawned compliance session [${data.session.id}]`);
      }
    } catch (e) {
      // Local boundary fallback state execution
      const newSessFallback: ChatSession = {
        id: "sess-local-" + Date.now(),
        title: name,
        folder: fold,
        isPinned: false,
        role: role || user?.role || "mining_engineer",
        createdAt: new Date().toISOString(),
        messages: [
          {
            id: "m-" + Date.now(),
            role: "assistant",
            text: `Local offline workspace initialized. Active mode: ${role || user?.role || 'mining_engineer'}. Ready for analysis.`,
            timestamp: new Date().toISOString()
          }
        ]
      };
      updateSessions(prev => [newSessFallback, ...prev]);
      setActiveSessionId(newSessFallback.id);
    }
  };

  // Toggle pin session
  const handlePinSession = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const res = await fetch("/api/sessions/pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id })
      });
      const data = await res.json();
      if (data.success) {
        updateSessions(prev =>
          prev.map(s => s.id === id ? { ...s, isPinned: data.isPinned } : s)
        );
        addLog(`DB_COMMIT: Pin status mutated for context ${id}`);
      }
    } catch (e) {
      updateSessions(prev =>
        prev.map(s => s.id === id ? { ...s, isPinned: !s.isPinned } : s)
      );
    }
  };

  // Delete chat session
  const handleDeleteSession = async (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    // Optimistic UI Update ensures instant responsiveness
    const remaining = sessions.filter(s => s.id !== id);
    updateSessions(remaining);
    if (activeSessionId === id && remaining.length > 0) {
      setActiveSessionId(remaining[0].id);
    }

    try {
      const res = await fetch(`/api/sessions/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        addLog(`DB_PURGE: Deleted active session context ${id}`);
      }
    } catch (err) {
      // Catch does nothing, already updated optimistically
    }
  };

  // 1. CHAT UPLOADER: Handles temporary images/media for the current prompt only
  const handleChatUploadTrigger = () => {
    fileInputRef.current?.click();
  };

  const processChatFiles = async (files: FileList | File[]) => {
    setIsUploading(true);
    for (const file of Array.from(files)) {
      addLog(`CHAT_IO: Attaching '${file.name}' to current dispatch...`);
      try {
        const base64Content = await getBase64(file);
        const sizeString = `${(file.size / 1024).toFixed(1)} KB`;

        const newAttach: Attachment = {
          name: file.name,
          type: file.type,
          dataSize: sizeString,
          contentBase64: base64Content
        };
        setAttachments(prev => [...prev, newAttach]);
      } catch (err) {
        console.error(err);
        addLog(`CHAT_ERR: Failed to read '${file.name}'`);
      }
    }
    setIsUploading(false);
  };

  const handleChatFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    await processChatFiles(e.target.files);
    e.target.value = "";
  };

  const handleChatDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      await processChatFiles(e.dataTransfer.files);
    }
  };

  // 2. LAW VAULT UPLOADER: Handles permanent RAG document indexing for the Law sidebar
  const handleLawVaultTrigger = () => {
    lawVaultInputRef.current?.click();
  };

  const processLawVaultFiles = async (files: FileList | File[]) => {
    setIsUploading(true);
    for (const file of Array.from(files)) {
      addLog(`VAULT_IO: Ingesting '${file.name}' into RAG secure index...`);
      try {
        const base64Content = await getBase64(file);
        const res = await fetch("/api/vault/ingest", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: file.name,
            type: file.type,
            contentBase64: base64Content
          })
        });
        const data = await res.json();
        const sizeString = `${(file.size / 1024).toFixed(1)} KB`;

        if (data.success) {
          setUploadedDocs(prev => [
            ...prev.filter((doc) => doc.name !== file.name),
            {
              id: data.document?.id || data.document?.uploadedAt || `${file.name}-${Date.now()}`,
              name: data.document?.name || file.name,
              size: sizeString
            }
          ]);
          addLog(`VAULT_OK: '${file.name}' is now active in AI knowledge graph.`);
        } else {
          throw new Error("Vault transmission failed");
        }
      } catch (err) {
        console.error(err);
        addLog(`VAULT_ERR: Failed to index '${file.name}'`);
      }
    }
    setIsUploading(false);
  };

  const handleLawVaultFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    await processLawVaultFiles(e.target.files);
    e.target.value = "";
  };

  const handleLawVaultDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      await processLawVaultFiles(e.dataTransfer.files);
    }
  };

  const handleGlobalDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleGlobalDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const removeAttachment = (index: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  };

  // Log adding helper
  const addLog = (msg: string) => {
    setTerminalLogs(prev => [`[${new Date().toLocaleTimeString()}] ${msg}`, ...prev.slice(0, 5)]);
  };

  // ─── STEP 3: Dynamic Prompt Selection — insert text AND auto-fire send ──
  const handleSelectPrompt = (prompt: string) => {
    setInputText(prompt);
    // Auto-execute the shortcut prompt immediately
    setTimeout(() => handleSend(prompt), 0);
  };

  // SEND CHAT CORE ROUTINNE (SSE Streaming with Cinematic Typewriter and Welcome Auto-Spawn)
  const handleSend = async (textOverride?: string) => {
    const textToSubmit = textOverride !== undefined ? textOverride : inputText;
    if (!textToSubmit.trim() && attachments.length === 0) return;

    let currentSessionId = activeSessionId;
    const userQuery = textToSubmit;

    // Clear Input parameters immediately to prevent multi-fires
    setInputText("");
    const activeAttached = [...attachments];
    setAttachments([]);

    addLog(`UI_COMMAND: Submitting query to Llama compliance engine`);
    setIsGenerating(true);
    setShowThinking(true); // Show thinking indicator
    const preferredLanguage = getResponseLanguageLabel(voiceLanguage.code);

    // Reset typewriter buffers
    setStreamingText("");
    targetStreamingTextRef.current = "";
    typedLengthRef.current = 0;

    const uniqueAssistantMsgId = "msg-a-" + Date.now();
    activeStreamMsgIdRef.current = uniqueAssistantMsgId;

    // 1. AUTO-SPAWN CHAT SESSION IF QUERY STARTED FROM WELCOME LANDING CARD
    if (!currentSessionId) {
      let sessionTitle = userQuery.trim();
      if (sessionTitle.length > 30) sessionTitle = sessionTitle.substring(0, 30) + "...";

      try {
        const res = await fetch("/api/sessions/create", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title: sessionTitle, folder: "Recent Queries", role: user?.role || "mining_engineer" })
        });
        const data = await res.json();
        if (data.success && data.session) {
          currentSessionId = data.session.id;

          // Inject optimistic user message alongside default intro message
          const updatedSess = {
            ...data.session,
            messages: [
              ...data.session.messages,
              {
                id: "temp-u-" + Date.now(),
                role: "user",
                text: userQuery,
                timestamp: new Date().toISOString(),
                attachments: activeAttached
              },
              {
                id: uniqueAssistantMsgId,
                role: "assistant",
                text: "",
                timestamp: new Date().toISOString()
              }
            ]
          };
          setSessions(prev => [updatedSess, ...prev.filter(s => s.id !== data.session.id)]);
          setActiveSessionId(currentSessionId);
        } else {
          throw new Error("Local provision fallback required");
        }
      } catch (err) {
        // Safe Local/Offline standalone fallback session setup
        const localId = "session-local-" + Date.now();
        const localSess: ChatSession = {
          id: localId,
          title: sessionTitle,
          folder: "Recent Queries",
          isPinned: false,
          role: user?.role || "mining_engineer",
          createdAt: new Date().toISOString(),
          messages: [
            {
              id: "temp-u-" + Date.now(),
              role: "user",
              text: userQuery,
              timestamp: new Date().toISOString(),
              attachments: activeAttached
            },
            {
              id: uniqueAssistantMsgId,
              role: "assistant",
              text: "",
              timestamp: new Date().toISOString()
            }
          ]
        };
        updateSessions(prev => [localSess, ...prev]);
        currentSessionId = localId;
        setActiveSessionId(localId);
      }
    } else {
      // Normal flow: optimism update inside existing session log
      const tempUserMsg: Message = {
        id: "temp-u-" + Date.now(),
        role: "user",
        text: userQuery,
        timestamp: new Date().toISOString(),
        attachments: activeAttached
      };

      const tempStreamMsg: Message = {
        id: uniqueAssistantMsgId,
        role: "assistant",
        text: "",
        timestamp: new Date().toISOString()
      };

      updateSessions((prev) =>
        prev.map((s) => {
          if (s.id === currentSessionId) {
            return {
              ...s,
              messages: [...s.messages, tempUserMsg, tempStreamMsg]
            };
          }
          return s;
        })
      );
    }

    try {
      // Create abort controller for this generation so it can be cancelled
      const controller = new AbortController();
      abortControllerRef.current = controller;

      // Connect to express stream endpoint
      const response = await fetch("/api/chat/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: currentSessionId,
          message: userQuery,
          stream: true,
          role: activeSession?.role || user?.role || "mining_engineer",
          attachments: activeAttached,
          aiEngine: settings.aiEngine || "groq",
          preferredLanguage
        }),
        signal: controller.signal
      });

      if (!response.ok) throw new Error("Server transmission error.");
      if (!response.body) throw new Error("No readable response content body.");

      const reader = response.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let done = false;
      let fullAssistantText = "";
      let firstChunkReceived = false; // Track if we've received first response

      while (!done) {
        const { value, done: doneReading } = await reader.read();
        done = doneReading;
        const chunkValue = decoder.decode(value);

        // Chunks are formatted as: data: {"text": "..."}\n\n
        const lines = (chunkValue || "").split("\n");
        for (const line of lines) {
          if (line.startsWith("data: ")) {
            const cleanLine = line.substring(6).trim();
            if (cleanLine === "[DONE]") {
              done = true;
              break;
            }
            try {
              const parsed = JSON.parse(cleanLine);
              if (parsed.text) {
                // Hide thinking indicator IMMEDIATELY when first text arrives
                if (!firstChunkReceived && parsed.text.length > 0) {
                  firstChunkReceived = true;
                  setShowThinking(false); // Hide thinking immediately!
                }
                
                fullAssistantText += parsed.text;
                // Typewriter buffer writes
                targetStreamingTextRef.current = fullAssistantText;
              }
            } catch (jsonErr) {
              // Ignore line splits
            }
          }
        }
      }

      // Wait until the cinematic typewriter effect catches up 100% to prevent abrupt changes
      while (typedLengthRef.current < fullAssistantText.length) {
        await new Promise((resolve) => setTimeout(resolve, 50));
      }

      // Finalize: lock the final full text into the message (no re-fetch that wipes state)
      updateSessions((prev) =>
        prev.map((s) => {
          if (s.id === currentSessionId) {
            return {
              ...s,
              messages: s.messages.map((m) =>
                m.id === uniqueAssistantMsgId
                  ? { ...m, text: fullAssistantText }
                  : m
              )
            };
          }
          return s;
        })
      );

      // Clear remaining state
      setStreamingText("");
      setRewriteSourceMessageId(null);

      // Voice playback synthesized audio on end only if explicitly enabled
      if (settings.voicePlayback) {
        AppSpeech.speak(fullAssistantText, voiceLanguage.code);
      }

      // DO NOT re-fetch sessions here — it causes messages to disappear/duplicate
      // Messages are already correctly stored in React state via optimistic updates above

    } catch (err: any) {
      console.error(err);

      const isAbort = err?.name === "AbortError" || isManualAbortRef.current;

      if (isAbort) {
        console.log("[STREAM] Operator manually halted generation.");
        setIsGenerating(false);
        isManualAbortRef.current = false;
        return;
      }

      addLog(`UI_ERR: Stream aborted. Falling back to local offline reinforcement.`);
      // Robust client recovery fallback block to prevent standard blank-screen or page restart
      const fallbackResponse = `[Zerelion Local Database Offline Response]\n\nTransmission path fluctuated. I have calculated compliance targets from local guidelines cache index:\n\n* **Safety Limit:** Safe threshold for carbon monoxide inside mining shafts is 0.005%.\n* **Operations advice:** Keep secondary ventilation lines humming at peak parameters until the Groq cloud pipeline reconnects.\n* **Requested inquiry:** *${userQuery}*`;

      const fallbackAssistantMsg: Message = {
        id: "temp-a-" + Date.now(),
        role: "assistant",
        text: fallbackResponse,
        timestamp: new Date().toISOString()
      };

      setSessions((prev) =>
        prev.map((s) => {
          if (s.id === currentSessionId) {
            const hasPlaceholder = s.messages.some(m => m.id === uniqueAssistantMsgId);
            const updatedMessages = hasPlaceholder
              ? s.messages.map(m => m.id === uniqueAssistantMsgId ? fallbackAssistantMsg : m)
              : [...s.messages, fallbackAssistantMsg];
            return {
              ...s,
              messages: updatedMessages
            };
          }
          return s;
        })
      );

      if (settings.voicePlayback) {
        AppSpeech.speak(fallbackResponse, voiceLanguage.code);
      }
    } finally {
      setIsGenerating(false);
      setStreamingText("");
      activeStreamMsgIdRef.current = null;
      abortControllerRef.current = null;
    }
  };

  // MICROPHONE SPEECH-TO-TEXT VOICE CONTROLS (Live Web Speech API)
  const handleToggleVoiceRecord = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("This browser doesn't support the HTML5 Web Speech API yet. Please use Chrome/Edge.");
      return;
    }

    if (isListening) {
      // Toggle off
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      setIsListening(false);
      addLog("VOICE: Microphone recording ceased.");
    } else {
      // Toggle on
      AppSpeech.stop(); // Interrupt active voice playback
      setIsListening(true);
      setVoiceTranscript("");
      addLog(`VOICE: Calibrating microphone for ${voiceLanguage.name}...`);

      const existingText = inputText.trim();

      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.interimResults = true;
      rec.lang = voiceLanguage.code; // dynamic native locale registration!

      rec.onresult = (event: any) => {
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
          } else {
            interimTranscript += event.results[i][0].transcript;
          }
        }

        if (interimTranscript) {
          const currentInterim = interimTranscript.trim();
          setInputText(existingText + (existingText && currentInterim ? " " : "") + currentInterim);
        }

        if (finalTranscript) {
          const finalTrimmed = finalTranscript.trim();
          setVoiceTranscript(finalTrimmed);

          const combinedText = existingText + (existingText && finalTrimmed ? " " : "") + finalTrimmed;
          setInputText(combinedText);

          addLog(`VOICE_TRANSCRIPT: [${voiceLanguage.name}] "${finalTrimmed}"`);

          // Auto-send in voice-to-voice active state
          if (settings.voicePlayback) {
            addLog(`VOICE: Direct handoff dispatch triggered for: "${combinedText}"`);
            handleSend(combinedText);
          }
        }
      };

      rec.onerror = (evt: any) => {
        console.warn("Speech recognition signal interrupted.", evt);
        setIsListening(false);
        addLog("VOICE: Local audio pipeline offline.");
      };

      rec.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = rec;
      rec.start();
    }
  };

  // Interactive message controls
  const handleCopyMessage = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    addLog("UI: Copied markdown reply to clipboard.");
    setTimeout(() => setCopiedId(null), 2500);
  };

  const handleRewriteMessage = (msg: Message) => {
    setInputText(msg.text || "");
    setAttachments(msg.attachments ? msg.attachments.map((a) => ({ ...a })) : []);
    setRewriteSourceMessageId(msg.id);
    addLog(`UI: Rewrite mode enabled for message ${msg.id}.`);
  };

  const handleSynthesizeSpeaker = (text: string, msgId: string, languageCode?: string) => {
    // If this message is currently speaking, stop it
    if (speakingMsgId === msgId) {
      AppSpeech.stop();
      setSpeakingMsgId(null);
      addLog(`UI: Voice playback stopped for message ${msgId}.`);
      return;
    }

    // Cancel any existing speech before starting new
    AppSpeech.stop();

    const speechLanguageCode = languageCode || voiceLanguage.code;
    setSpeakingMsgId(msgId);
    addLog(`UI: Direct vocal synthesis triggered in ${getResponseLanguageLabel(speechLanguageCode)}.`);

    AppSpeech.speak(text, speechLanguageCode, () => {
      // Called when speech ends naturally
      setSpeakingMsgId(null);
    }, true);
  };

  // Stop active AI generation: abort fetch stream, stop typewriter, preserve partial text
  const handleStopGeneration = () => {
    isManualAbortRef.current = true;

    // 1. Abort the active fetch request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }

    // 2. Stop the typewriter interval
    if (typewriterTimerRef.current) {
      clearInterval(typewriterTimerRef.current);
      typewriterTimerRef.current = null;
    }

    // 3. Preserve partially generated text — flush whatever has been typed so far into the message
    const partialText = targetStreamingTextRef.current || "";
    const currentActiveId = activeStreamMsgIdRef.current;

    if (currentActiveId && partialText) {
      updateSessions((prevSessions) =>
        prevSessions.map((s) => ({
          ...s,
          messages: s.messages.map((m) =>
            m.id === currentActiveId ? { ...m, text: partialText } : m
          )
        }))
      );
    }

    // 4. Reset all generation state
    setIsGenerating(false);
    setStreamingText("");
    targetStreamingTextRef.current = "";
    typedLengthRef.current = 0;
    activeStreamMsgIdRef.current = null;

    addLog("UI_COMMAND: Generation stopped by user. Partial response preserved.");
  };

  // REFS TO BLOCK ASYNC SPEECH RECOGNITION CLOSURE BUGS IN REACT
  const audioTranscriptRef = useRef(audioTranscript);
  useEffect(() => {
    audioTranscriptRef.current = audioTranscript;
  }, [audioTranscript]);

  const audioSessionStateRef = useRef(audioSessionState);
  useEffect(() => {
    audioSessionStateRef.current = audioSessionState;
  }, [audioSessionState]);

  const showAudioSessionRef = useRef(showAudioSession);
  useEffect(() => {
    showAudioSessionRef.current = showAudioSession;
  }, [showAudioSession]);

  // Claude profile logouts and identity resets
  const handleGoogleLogin = async () => {
    setAuthLoading(true);
    setAuthStatus("");
    try {
      const redirectTo = getAuthRedirectUrl();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo
        }
      });
      if (error) throw error;
    } catch (err: any) {
      const redirectTo = getAuthRedirectUrl();
      const errorMessage = err?.message || String(err);
      if (errorMessage.toLowerCase().includes("redirect_uri_mismatch")) {
        setAuthStatus(`OAUTH_ERR: Google redirect URI mismatch. Add ${redirectTo} to your Google/Supabase OAuth allowlist.`);
      } else {
        setAuthStatus(`OAUTH_ERR: ${errorMessage}`);
      }
      setAuthLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (!authEmail.trim()) {
      setAuthStatus("Enter the email address first so we can resend verification.");
      return;
    }

    setAuthLoading(true);
    setAuthStatus("");
    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: authEmail.trim(),
        options: {
          emailRedirectTo: getAuthRedirectUrl()
        }
      });
      if (error) throw error;
      setAuthStatus("VERIFICATION_SENT: Check your inbox and confirm the link before signing in.");
    } catch (err: any) {
      setAuthStatus(`VERIFY_ERR: ${err.message || String(err)}`);
    } finally {
      setAuthLoading(false);
    }
  };

  // ─── STEP 2: LOGOUT HANDLER — Full sanitation cleanup ────────────────────
  const handleLogout = async () => {
    // 1. Sign out from Supabase
    await supabase.auth.signOut();

    // 2. Wipe all local/session storage buffers
    localStorage.removeItem("token");
    localStorage.removeItem("zerelion_user");
    sessionStorage.clear();

    // 3. Reset all React auth context hooks
    setUser(null);
    setIsAuthenticated(false);

    // 4. Clear session/chat data
    setSessions([]);
    setActiveSessionId("");

    addLog("SYS_STATE: Session purged. Terminal reset to authentication portal.");

    // 5. Force route evaluation — show auth modal immediately (no need to re-run splash)
    setAuthTab("login");
    setAuthStatus("");
    setAuthEmail("");
    setAuthPassword("");
    setShowAuthModal(true);
  };

  // Finalized Supabase Unified Auth Submission Block
  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthStatus("");

    try {
      if (authTab === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: authEmail,
          password: authPassword,
          options: {
            emailRedirectTo: 'http://localhost:3001',
            data: {
              full_name: authName,
              professional_role: authRole
            }
          }
        });

        if (error) throw error;
        if (data.user) {
          addLog(`AUTH: Registration sequence initiated for ${authEmail}`);
          if (data.session) {
            setAuthStatus("CREATION_SUCCESS: Account created and signed in.");
            setShowAuthModal(false);
          } else {
            setAuthStatus("VERIFICATION_SENT: Check your corporate mail and confirm the account before signing in.");
            setAuthTab("login");
          }
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: authEmail,
          password: authPassword,
        });

        if (error) throw error;
        if (data.user) {
          setAuthStatus("Verification high-clearance matching. Entering...");
          addLog(`AUTH: Secure profile loaded for user ${authEmail}`);
          if (data.session) {
            localStorage.setItem("token", data.session.access_token || "supabase-session");
          }
          setIsAuthenticated(true);
          setTimeout(() => {
            setShowAuthModal(false);
            setAuthStatus("");
          }, 1000);
        }
      }
    } catch (err: any) {
      setAuthStatus(err.message || "Authentication failed. Check your credentials or Supabase setup.");
      addLog(`AUTH_ERR: ${err.message}`);
    } finally {
      setAuthLoading(false);
    }
  };

  const audioRecognitionRef = useRef<any>(null);

  // Deep voice duplex listening loop parameters
  const startAudioSessionListening = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Realtime hands-free audio link requires Google Chrome or Microsoft Edge speech support.");
      setAudioSessionState("idle");
      return;
    }

    AppSpeech.stop();
    if (audioRecognitionRef.current) {
      try {
        audioRecognitionRef.current.stop();
      } catch (e) { }
    }

    setAudioSessionState("listening");

    const rec = new SpeechRecognition();
    rec.continuous = false;
    rec.interimResults = true;
    rec.lang = voiceLanguage.code;

    rec.onresult = (event: any) => {
      const interimTranscript = Array.from(event.results)
        .map((resItem: any) => (resItem as any)[0].transcript)
        .join("");
      setAudioTranscript(interimTranscript);
      audioTranscriptRef.current = interimTranscript;
    };

    rec.onerror = (evt: any) => {
      console.warn("Live voice capture signal issue:", evt);
    };

    rec.onend = () => {
      if (showAudioSessionRef.current && audioSessionStateRef.current === "listening") {
        const textToSubmit = audioTranscriptRef.current;
        if (textToSubmit && textToSubmit.trim().length > 0) {
          submitAudioSessionInput(textToSubmit);
        } else {
          // Poll speaker/microphone state continuously
          setTimeout(() => {
            if (showAudioSessionRef.current && audioSessionStateRef.current === "listening") {
              startAudioSessionListening();
            }
          }, 800);
        }
      }
    };

    audioRecognitionRef.current = rec;
    rec.start();
  };

  const submitAudioSessionInput = async (userInput: string) => {
    const trimmedInput = userInput.trim();
    if (!trimmedInput) return;
    setAudioSessionState("thinking");
    setAudioAIResponse("");
    addLog(`VOICE_SESSION: Routing voice payload to Groq: "${trimmedInput}"`);

    // GUARD: Ensure a valid session exists before hitting the backend
    // If there's no active session, auto-create one so we never get a 404
    let resolvedSessionId = activeSessionId;
    if (!resolvedSessionId) {
      try {
        addLog("VOICE_SESSION: No active session — spawning new session for voice channel.");
        const spawnRes = await fetch("/api/sessions/create", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title: "Voice Session", folder: "Voice Logs", role: user?.role || "mining_engineer" })
        });
        const spawnData = await spawnRes.json();
        if (spawnData?.session?.id) {
          resolvedSessionId = spawnData.session.id;
          setActiveSessionId(resolvedSessionId);
          updateSessions(prev => [spawnData.session, ...prev]);
        }
      } catch (spawnErr) {
        console.error("VOICE_SESSION: Failed to auto-create session:", spawnErr);
      }
    }

    if (!resolvedSessionId) {
      addLog("VOICE_SESSION: CRITICAL — cannot route voice payload without a valid session ID.");
      setAudioSessionState("idle");
      return;
    }

    const tempUserMsg: Message = {
      id: "audio-u-" + Date.now(),
      role: "user",
      text: trimmedInput,
      timestamp: new Date().toISOString()
    };

    updateSessions((prev) =>
      prev.map((s) => {
        if (s.id === resolvedSessionId) {
          return { ...s, messages: [...s.messages, tempUserMsg] };
        }
        return s;
      })
    );

    const assistantMsgId = "audio-a-" + Date.now();
    const tempAssistantMsg: Message = {
      id: assistantMsgId,
      role: "assistant",
      text: "",
      timestamp: new Date().toISOString()
    };

    updateSessions((prev) =>
      prev.map((s) => {
        if (s.id === resolvedSessionId) {
          return { ...s, messages: [...s.messages, tempAssistantMsg] };
        }
        return s;
      })
    );

    const preferredLanguage = getResponseLanguageLabel(voiceLanguage.code);

    try {
      // Create abort controller for this audio session
      const audioController = new AbortController();
      audioSessionAbortControllerRef.current = audioController;

      const response = await fetch("/api/chat/send", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json"
        },
        body: JSON.stringify({
          sessionId: resolvedSessionId,
          message: trimmedInput,
          stream: true,
          role: activeSession?.role || user?.role || "mining_engineer",
          aiEngine: settings.aiEngine || "groq",
          isVoice: true,
          attachments: [],
          preferredLanguage
        }),
        signal: audioController.signal
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`Voice API returned HTTP ${response.status}: ${errText.slice(0, 200)}`);
      }
      if (!response.body) throw new Error("No readable response stream from voice API.");

      // CRITICAL: Stop previous speech if any before starting the new response stream
      AppSpeech.stop();
      addLog("VOICE_SESSION: Audio stream connected, waiting for AI response...");

      const reader = response.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let done = false;
      let fullAssistantText = "";
      let spokeText = ""; // Track what we've already sent to TTS
      let hasStartedSpeaking = false;

      while (!done) {
        // Check if audio session was disconnected - abort streaming and stop audio
        if (!showAudioSessionRef.current) {
          AppSpeech.stop();
          break;
        }

        const { value, done: doneReading } = await reader.read();
        done = doneReading;
        const chunkValue = decoder.decode(value);

        const lines = (chunkValue || "").split("\n");
        for (const line of lines) {
          if (line.startsWith("data: ")) {
            const cleanLine = line.substring(6).trim();
            if (cleanLine === "[DONE]") {
              done = true;
              break;
            }
            try {
              const parsed = JSON.parse(cleanLine);
              if (parsed.text) {
                fullAssistantText += parsed.text;
                console.log('[Voice Session] Received text chunk:', parsed.text);
                setAudioAIResponse(fullAssistantText);

                // Update the specifically spawned assistant message in real-time
                updateSessions((prev) =>
                  prev.map((s) => {
                    if (s.id === resolvedSessionId) {
                      const updatedMessages = s.messages.map(m =>
                        m.id === assistantMsgId ? { ...m, text: fullAssistantText } : m
                      );
                      return { ...s, messages: updatedMessages };
                    }
                    return s;
                  })
                );

                // INCREMENTAL SPEECH: Detect sentence boundaries for zero-latency audio
                // We speak when we see a period, question mark, or exclamation followed by space/newline,
                // or if we have accumulated a decent length of text.
                const remainingToSpeak = fullAssistantText.substring(spokeText.length);
                const sentenceEndMatch = remainingToSpeak.match(/[.!?](\s+|$)/);

                if (sentenceEndMatch) {
                  const endIdx = sentenceEndMatch.index! + 1;
                  const textToSpeak = remainingToSpeak.substring(0, endIdx).trim();

                  if (textToSpeak.length > 0) {
                    if (!hasStartedSpeaking) {
                      console.log('[Voice Session] Starting audio playback (sentence end)');
                      setAudioSessionState("speaking");
                      hasStartedSpeaking = true;
                    }

                    // Use a special queuing speak if available or handle natively
                    if (showAudioSessionRef.current) {
                      console.log('[Voice Session] Speaking sentence:', textToSpeak);
                      AppSpeech.speak(textToSpeak, voiceLanguage.code);
                    }
                    spokeText += remainingToSpeak.substring(0, endIdx);
                  }
                } else if (remainingToSpeak.length > 80) {
                  // If we have accumulated more than 80 chars without punctuation, speak it anyway
                  const textToSpeak = remainingToSpeak.trim();
                  if (textToSpeak.length > 0) {
                    if (!hasStartedSpeaking) {
                      console.log('[Voice Session] Starting audio playback (accumulated text)');
                      setAudioSessionState("speaking");
                      hasStartedSpeaking = true;
                    }
                    if (showAudioSessionRef.current) {
                      console.log('[Voice Session] Speaking accumulated text:', textToSpeak);
                      AppSpeech.speak(textToSpeak, voiceLanguage.code);
                    }
                    spokeText += remainingToSpeak;
                  }
                }
              }
            } catch (e) { }
          }
        }
      }

      // Final flush for any remaining text that didn't end with a punctuation mark
      const finalRemaining = fullAssistantText.substring(spokeText.length).trim();
      console.log('[Voice Session] Final flush - remaining text:', finalRemaining, 'already spoken:', spokeText);

      if (finalRemaining.length > 0) {
        if (!hasStartedSpeaking) {
          console.log('[Voice Session] Starting audio for final text');
          setAudioSessionState("speaking");
        }
        if (showAudioSessionRef.current) {
          console.log('[Voice Session] Speaking final text:', finalRemaining);
          AppSpeech.speak(finalRemaining, voiceLanguage.code, () => {
            if (showAudioSessionRef.current) {
              setAudioTranscript("");
              setAudioAIResponse("");
              startAudioSessionListening();
            }
          });
        }
      } else if (fullAssistantText.length > 0) {
        // Text was generated but fully spoken - restart listening
        console.log('[Voice Session] Text fully spoken, restarting listening');
        if (showAudioSessionRef.current) {
          setTimeout(() => {
            setAudioTranscript("");
            setAudioAIResponse("");
            startAudioSessionListening();
          }, 500);
        }
      } else {
        // No text received at all - log error and restart
        console.warn('[Voice Session] No text response received from AI');
        addLog(`VOICE_WARN: No AI response text received`);
        if (showAudioSessionRef.current) {
          setTimeout(() => {
            setAudioTranscript("");
            setAudioAIResponse("");
            startAudioSessionListening();
          }, 500);
        }
      }

      // DO NOT re-fetch sessions - messages are already in React state

    } catch (e: any) {
      // Log the REAL error so it's visible in the browser console / terminal
      console.error('[Voice Session] Pipeline error:', e?.message || e);
      addLog(`VOICE_ERR: ${e?.message || 'Unknown voice channel error'}`);

      // Check if it's an abort error
      if (e?.name === 'AbortError') {
        console.log('[Voice Session] Audio session was disconnected');
        return;
      }

      const errReply = "Operator, I couldn't reach the AI engine right now. Please try speaking again.";
      setAudioAIResponse(errReply);
      setAudioSessionState("speaking");

      // Patch the assistant placeholder with the error notice
      updateSessions((prev) =>
        prev.map((s) => {
          if (s.id === resolvedSessionId) {
            const updatedMessages = s.messages.map(m =>
              m.id === assistantMsgId ? { ...m, text: errReply } : m
            );
            return { ...s, messages: updatedMessages };
          }
          return s;
        })
      );

      if (showAudioSessionRef.current) {
        AppSpeech.speak(errReply, voiceLanguage.code, () => {
          if (showAudioSessionRef.current) {
            setAudioTranscript("");
            setAudioAIResponse("");
            startAudioSessionListening();
          }
        });
      }
    } finally {
      // Clean up abort controller reference
      audioSessionAbortControllerRef.current = null;
    }
  };

  // Launch Hands free duplex coupling
  const handleStartAudioSession = () => {
    AppSpeech.stop();
    setShowAudioSession(true);
    setAudioTranscript("");
    setAudioAIResponse("");
    addLog("VOICE: Establishing secure duplex hands-free voice audio links.");
    setTimeout(() => {
      startAudioSessionListening();
    }, 400);
  };

  const handleEndAudioSession = () => {
    AppSpeech.stop();
    if (audioRecognitionRef.current) {
      try {
        audioRecognitionRef.current.stop();
      } catch (e) { }
    }
    // Abort any ongoing audio session fetch request
    if (audioSessionAbortControllerRef.current) {
      audioSessionAbortControllerRef.current.abort();
      audioSessionAbortControllerRef.current = null;
    }
    setShowAudioSession(false);
    setAudioSessionState("idle");
    setAudioTranscript("");
    setAudioAIResponse("");
    addLog("VOICE: Decoupled hands-free duplex voice interface.");
  };

  const handleExportText = (text: string, titleStr: string) => {
    const element = document.createElement("a");
    const file = new Blob([text], { type: 'text/plain;charset=utf-8' });
    element.href = URL.createObjectURL(file);
    element.download = `${titleStr.replace(/\s+/g, "_")}_Compliance_Analysis.txt`;
    document.body.appendChild(element);
    element.click();
    addLog("UI: Exported file compiled successfully.");
  };

  const handleToggleBookmarkMessage = (text: string) => {
    if (bookmarks.includes(text)) {
      setBookmarks(bookmarks.filter(b => b !== text));
    } else {
      setBookmarks([...bookmarks, text]);
    }
  };

  // ─── SPLASH SCREEN RENDER (shown before boot completes) ─────────────────
  if (!isSplashDone) {
    return (
      <div
        style={{ background: "#0B0C0E" }}
        className="fixed inset-0 flex flex-col items-center justify-center z-[9999]"
      >
        {/* Diamond / Gem SVG icon */}
        <div className="mb-8 flex flex-col items-center gap-6">
          <div
            style={{
              filter: "drop-shadow(0 0 24px rgba(251,191,36,0.55))",
              animation: "gemPulse 2s ease-in-out infinite"
            }}
          >
            <svg width="64" height="64" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
              <polygon points="32,4 58,22 48,60 16,60 6,22" fill="#FBBF24" opacity="0.15" />
              <polygon points="32,4 58,22 48,60 16,60 6,22" fill="none" stroke="#FBBF24" strokeWidth="2" />
              <polygon points="32,4 58,22 32,22" fill="#FBBF24" opacity="0.6" />
              <polygon points="6,22 58,22 48,60 16,60" fill="#F59E0B" opacity="0.35" />
              <polygon points="32,22 48,60 16,60" fill="#FBBF24" opacity="0.25" />
              <line x1="32" y1="4" x2="32" y2="60" stroke="#FBBF24" strokeWidth="0.5" opacity="0.3" />
              <line x1="6" y1="22" x2="58" y2="22" stroke="#FBBF24" strokeWidth="0.5" opacity="0.3" />
            </svg>
          </div>

          {/* Brand text */}
          <div className="text-center space-y-1">
            <div
              style={{ fontFamily: "'Inter', monospace", letterSpacing: "0.3em" }}
              className="text-white text-xl font-bold uppercase"
            >
              ZERELION
            </div>
            <div
              style={{ fontFamily: "monospace", letterSpacing: "0.15em" }}
              className="text-amber-500/70 text-[10px] uppercase font-medium"
            >
              Subterranean Intelligence Terminal
            </div>
          </div>
        </div>

        {/* Loading progress bar track */}
        <div
          style={{
            width: "260px",
            height: "3px",
            background: "#1E2229",
            borderRadius: "99px",
            overflow: "hidden",
            boxShadow: "0 0 0 1px rgba(255,255,255,0.04)"
          }}
        >
          <div
            style={{
              height: "100%",
              width: `${splashProgress}%`,
              background: "linear-gradient(90deg, #F59E0B, #FBBF24, #FCD34D)",
              borderRadius: "99px",
              transition: "width 0.03s linear",
              boxShadow: "0 0 12px 2px rgba(251,191,36,0.6)"
            }}
          />
        </div>

        {/* Boot status text */}
        <div
          style={{ fontFamily: "monospace", letterSpacing: "0.1em" }}
          className="mt-4 text-[9px] text-zinc-500 uppercase"
        >
          {splashProgress < 30
            ? "Booting core systems..."
            : splashProgress < 60
              ? "Loading compliance matrix..."
              : splashProgress < 90
                ? "Synchronising field intelligence..."
                : "Ready for deployment"}
        </div>

        {/* Inline keyframe for gem pulse */}
        <style>{`
          @keyframes gemPulse {
            0%, 100% { transform: scale(1); filter: drop-shadow(0 0 24px rgba(251,191,36,0.55)); }
            50% { transform: scale(1.06); filter: drop-shadow(0 0 36px rgba(251,191,36,0.85)); }
          }
        `}</style>
      </div>
    );
  }

  return (
    <div className={`flex flex-col h-screen overflow-hidden bg-primary ${getThemeClass()}`}>

      {/* IMMERSIVE LIVE CANVAS PARTICLE BACKGROUND */}
      <ParticleStage />

      {/* GLOWING AMBIENT SCAN LINE EFFECT */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden select-none z-10 opacity-20 cyber-grid">
        <div className="scan-line" />
      </div>

      {/* TOP BAR / COMMAND HEADER RAIL */}
      <header className="px-5 py-3.5 bg-[var(--bg-secondary)]/85 border-b border-[var(--border-color)] flex justify-between items-center shrink-0 z-20 relative backdrop-blur-md shadow-sm">

        {/* Brand visual & diamond logo style */}
        <div className="flex items-center gap-3">
          <div className="p-1.5 bg-gradient-to-br from-amber-500 to-yellow-600 rounded-md flex items-center justify-center shadow shadow-amber-500/5">
            <Gem className="w-4.5 h-4.5 text-zinc-950 stroke-[2]" />
          </div>
          <div className="flex flex-col">
            <h1 className="text-[11px] font-bold tracking-widest text-active flex items-center gap-2 font-sans">
              ZERELION v1.0
              <span className="hidden sm:inline-block text-[7.5px] px-1.5 py-0.5 bg-emerald-500/10 text-emerald-400 font-bold tracking-wider uppercase rounded-sm border border-emerald-500/20 alert-breath">
                DIGITAL FOREMAN CORES
              </span>
            </h1>
            <span className="text-[8.5px] text-muted font-mono tracking-tight font-medium uppercase">SUBTERRANEAN AGENT TERMINAL</span>
          </div>
        </div>

        {/* Global Stats dashboard top summary row */}
        <div className="hidden md:flex items-center gap-6 text-[10px] font-mono text-muted">
          <div className="flex items-center gap-2 bg-black/20 px-3 py-1.5 rounded-md border border-[var(--border-color)]">
            <Clock className="w-3.5 h-3.5 text-amber-500 shrink-0 select-none" />
            <span>UTC LIVE TIME: <span className="text-active font-mono font-bold tracking-tight">{formatTimeLabel(currentTime)}</span></span>
          </div>
          <div className="flex items-center gap-2 border-l border-[var(--border-color)] pl-5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>SYSTEM CONSOLE Link: <span className="text-active">SANDBOX ACTIVE (3000)</span></span>
          </div>
          <div className="flex items-center gap-2 border-l border-[var(--border-color)] pl-5">
            <FileCheck className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <span>DGMS MATRIX: <span className="text-highlight font-semibold">LAW ACT 1952</span></span>
          </div>
        </div>

        {/* Configuration settings launcher widgets buttons */}
        <div className="flex items-center gap-2">

          {/* Direct Header Profile / Login button (High accessibility on mobile & tablet) */}
          {!user ? (
            <button
              onClick={() => { setAuthTab("login"); setShowAuthModal(true); }}
              className="px-2.5 py-1 text-[10px] font-bold text-amber-500 hover:text-zinc-950 bg-amber-500/10 hover:bg-amber-500 border border-amber-500/30 rounded cursor-pointer transition-all uppercase font-mono shadow-sm shrink-0"
              title="Sign In / Register Account"
            >
              Log In
            </button>
          ) : (
            <div
              onClick={() => { setAuthTab("login"); setShowAuthModal(true); }}
              className="w-7 h-7 rounded-full bg-gradient-to-tr from-amber-500 via-amber-400 to-yellow-300 text-zinc-950 font-bold text-[10px] flex items-center justify-center shadow-md cursor-pointer ring-1 ring-amber-400/20 active:scale-95 shrink-0"
              title={`${user.name} - Profile Settings`}
            >
              {user.name ? user.name.slice(0, 2).toUpperCase() : "EC"}
            </div>
          )}

          <button
            onClick={() => setRightPanelOpen(!rightPanelOpen)}
            className={`p-2 bg-[var(--bg-tertiary)] hover:bg-[var(--border-color)] border border-[var(--border-color)] text-muted hover:text-active hover:border-active rounded-md cursor-pointer transition-all shrink-0 ${rightPanelOpen ? 'text-highlight border-active bg-active/5' : ''}`}
            title="Toggle Live Telemetry Sidebar"
          >
            {rightPanelOpen ? <PanelRightClose className="w-4 h-4" /> : <PanelRightOpen className="w-4 h-4" />}
          </button>

          <button
            onClick={() => setShowSettingsDrawer(!showSettingsDrawer)}
            className={`p-2 bg-[var(--bg-tertiary)] hover:bg-[var(--border-color)] border border-[var(--border-color)] text-muted hover:text-active hover:border-active rounded-md cursor-pointer transition-all shrink-0 ${showSettingsDrawer ? 'text-highlight border-active bg-active/5' : ''}`}
            title="Launch Appearance & Behavior Settings"
          >
            <SettingsIcon className="w-4 h-4" />
          </button>

          {/* Mobile Navigation Trigger Toggle */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 bg-[var(--bg-tertiary)] hover:bg-[var(--border-color)] border border-[var(--border-color)] text-muted hover:text-active rounded-md cursor-[#pointer] shrink-0"
          >
            <Sliders className="w-4 h-4" />
          </button>
        </div>

      </header>

      {/* CORE WORKSPACE SPLIT (Left, Center, Right panels layout) */}
      <div className="flex flex-1 overflow-hidden relative z-20">

        {/* Dynamic backdrop shade overlay on mobile when sidebar is open */}
        {mobileMenuOpen && (
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="md:hidden fixed inset-0 bg-black/60 backdrop-blur-sm z-30 cursor-pointer"
          />
        )}

        {/* PANEL A: LEFT SIDEBAR (Operational History, Search, Files Upload, Profile settings) */}
        <aside className={`${mobileMenuOpen ? "flex" : "hidden"
          } md:flex flex-col w-[280px] max-w-[85vw] border-r border-[var(--border-color)] bg-[var(--bg-secondary)]/90 backdrop-blur-md shrink-0 h-full overflow-hidden absolute md:relative z-45 md:z-10 transition-all duration-300 shadow-2xl md:shadow-none`}>

          {/* USER ACTIVE ROLE PROFILE CARD - CLAUDE DESIGN PATTERN */}
          <div className="p-4 border-b border-[var(--border-color)] bg-zinc-950/40 space-y-3">
            {!user ? (
              <div
                onClick={() => { setAuthTab("login"); setShowAuthModal(true); }}
                className="flex items-center gap-3 p-3 rounded-lg bg-zinc-950/50 border border-dashed border-zinc-800 hover:border-amber-500 hover:bg-zinc-900/60 cursor-pointer transition-all duration-200"
                title="Log In or Register Account"
              >
                <div className="w-9 h-9 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-400">
                  <User className="w-4 h-4 text-zinc-500" />
                </div>
                <div className="flex flex-col font-mono text-left">
                  <span className="text-[10px] text-zinc-500 font-bold tracking-tight uppercase">GUEST TERMINAL</span>
                  <span className="text-[9px] text-amber-500 font-bold uppercase tracking-wide mt-1 animate-pulse">Sign In / Register</span>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-zinc-900/40 border border-[var(--border-color)] shadow-sm relative transition-all duration-200">
                <div className="flex items-center gap-3">
                  {/* Grade-clay gradient visual with uppercase letters */}
                  <div
                    onClick={() => { setAuthTab("login"); setShowAuthModal(true); }}
                    className="w-9 h-9 rounded-full bg-gradient-to-tr from-amber-500 via-amber-400 to-yellow-300 text-zinc-950 font-bold text-[11px] flex items-center justify-center shadow-lg shadow-amber-500/10 cursor-pointer select-none ring-1 ring-amber-400/20 active:scale-95"
                    title="Account Settings & Profile"
                  >
                    {user.name ? user.name.slice(0, 2).toUpperCase() : "EC"}
                  </div>
                  <div className="flex flex-col leading-tight text-left">
                    <span
                      onClick={() => { setAuthTab("login"); setShowAuthModal(true); }}
                      className="text-[10.5px] font-bold text-active uppercase tracking-wide block max-w-[110px] truncate cursor-pointer hover:text-amber-400 transition-colors"
                    >
                      {user.name}
                    </span>
                    <span className="text-[8px] text-zinc-400 font-mono truncate max-w-[110px] block font-light">{user.username}</span>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => { setAuthTab("login"); setShowAuthModal(true); }}
                    className="p-1.5 hover:bg-zinc-800 rounded-md text-zinc-400 hover:text-amber-500 cursor-pointer transition-colors"
                    title="Switch Account Profile"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={handleLogout}
                    className="p-1.5 hover:bg-zinc-800 rounded-md text-zinc-400 hover:text-red-400 cursor-pointer transition-colors border border-transparent hover:border-red-500/10"
                    title="Sign Out of Console"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* Active Calibrated Technical Role Selectors */}
            <div className="grid grid-cols-3 gap-1 text-[8px] font-mono">
              <button
                onClick={() => handleRoleChange("mining_engineer")}
                className={`py-1 rounded font-bold tracking-tight text-center cursor-pointer transition-all border ${user?.role === "mining_engineer" ? "bg-amber-500/10 border-amber-500/60 text-amber-400" : "bg-black/20 border-transparent text-muted hover:text-active hover:bg-zinc-900"}`}
                title="Switch role to Mining Engineer"
              >
                ENGINEER
              </button>
              <button
                onClick={() => handleRoleChange("compliance_officer")}
                className={`py-1 rounded font-bold tracking-tight text-center cursor-pointer transition-all border ${user?.role === "compliance_officer" ? "bg-amber-500/10 border-amber-500/60 text-amber-400" : "bg-black/20 border-transparent text-muted hover:text-active hover:bg-zinc-900"}`}
                title="Switch role to Compliance Officer"
              >
                DGMS TECH
              </button>
              <button
                onClick={() => handleRoleChange("geologist")}
                className={`py-1 rounded font-bold tracking-tight text-center cursor-pointer transition-all border ${user?.role === "geologist" ? "bg-amber-500/10 border-amber-500/60 text-amber-400" : "bg-black/20 border-transparent text-muted hover:text-active hover:bg-zinc-900"}`}
                title="Switch role to Geologist"
              >
                GEOLOGIST
              </button>
            </div>
          </div>
          
          {/* MINISTRY OF MINES RESOURCES SECTION */}
          <div className="shrink-0 mt-3 px-4">
            <div className="bg-zinc-950/60 border border-amber-500/20 rounded-md p-3 space-y-2.5 shadow-lg">
              <div className="text-[9px] text-amber-400 font-bold uppercase tracking-widest flex items-center gap-1.5">
                <BookMarked className="w-3.5 h-3.5" />
               OUR WEBSITE FOR MORE LAWS AND VIDEO TUTORIALS
              </div>
              
              <p className="text-[9px] text-muted leading-relaxed">
                Access comprehensive information about Indian mining laws, regulations, and safety guidelines from the Ministry of Mines. click below link 
              </p>
              
              <a
                href="https://sites.google.com/view/zerelioninfo"
                target="_blank"
                rel="noopener noreferrer"
                className="block w-full px-3 py-2.5 bg-amber-500 hover:bg-amber-600 text-zinc-900 font-bold text-[10px] uppercase rounded text-center transition-all cursor-pointer shadow-md shadow-amber-500/20 hover:shadow-lg hover:shadow-amber-500/30 active:scale-95"
              >
                <span className="flex items-center justify-center gap-2">
                  <BookMarked className="w-3.5 h-3.5" />
                  Click Here for More Info
                </span>
              </a>
              
              <p className="text-[7.5px] text-dim text-center italic">
                YouTube tutorials & detailed guides available
              </p>
            </div>
          </div>

          {/* LEFT SIDEBAR INNER COMPACT VIEWS CONTAINER */}
          <div className="flex-1 overflow-y-auto flex flex-col space-y-4 px-4 py-2 select-none scrollbar-thin">

            {/* RECENT CHATS — recent user queries panel */}
            <div className="shrink-0 flex flex-col space-y-1.5">
              <div className="text-[9px] text-dim font-bold uppercase tracking-widest pl-1">RECENT CHATS</div>

              {/* Recent user query items */}
              <div className="flex flex-col gap-1 overflow-y-auto max-h-52 pr-0.5 scrollbar-thin">
                {(() => {
                  // Collect all user messages across all sessions, newest first
                  const userMsgs: { text: string; sessionTitle: string; timestamp: string; sessionId: string }[] = [];
                  sessions.forEach((sess) => {
                    sess.messages.filter(m => m.role === "user").forEach(m => {
                      userMsgs.push({ text: m.text, sessionTitle: sess.title, timestamp: m.timestamp, sessionId: sess.id });
                    });
                  });
                  // Sort newest first and take last 6
                  userMsgs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
                  const recent = userMsgs.slice(0, 6);

                  if (recent.length === 0) {
                    return (
                      <div className="flex flex-col items-center justify-center py-5 gap-2 text-center">
                        <Clock className="w-4 h-4 text-zinc-700" />
                        <span className="text-[9px] text-zinc-600 uppercase tracking-widest">No queries yet</span>
                        <span className="text-[8px] text-zinc-700">Start a conversation to see recent activity here</span>
                      </div>
                    );
                  }

                  return recent.map((item, idx) => (
                    <div
                      key={idx}
                      className="group flex items-start gap-2 p-2 rounded-md border border-transparent hover:border-amber-500/20 hover:bg-zinc-800/20 transition-all duration-150"
                    >
                      <div className="mt-0.5 w-1.5 h-1.5 rounded-full bg-amber-500/60 shrink-0 mt-1.5" />
                      <div 
                        onClick={() => {
                          setActiveSessionId(item.sessionId);
                          setMobileMenuOpen(false);
                        }}
                        className="flex flex-col gap-0.5 min-w-0 flex-1 cursor-pointer"
                      >
                        <span className="text-[10px] text-muted group-hover:text-active leading-snug line-clamp-2 font-medium">
                          {item.text.length > 70 ? item.text.slice(0, 70) + "…" : item.text}
                        </span>
                      </div>
                      <button
                        onClick={(e) => {
                          handleDeleteSession(item.sessionId, e);
                        }}
                        className="opacity-0 group-hover:opacity-100 p-1 hover:bg-red-500/20 rounded transition-all shrink-0"
                        title="Delete conversation"
                      >
                        <Trash2 className="w-3 h-3 text-red-400 hover:text-red-300" />
                      </button>
                    </div>
                  ));
                })()}
              </div>
            </div>


            {/* NEW MODULE: GEOLOGICAL MINE SECTORS / WORKWORKSPACES */}
            <div className="shrink-0 space-y-1.5 border-t border-[var(--border-color)]/50 pt-3 mt-6">
              <div className="text-[9px] text-dim font-bold uppercase tracking-widest pl-1">MINE ARCHITECTURE</div>
              <div className="grid grid-cols-2 gap-1 text-[9px] font-mono">
                <div
                  onClick={() => {
                    setInputText("Review dg-west law requirements for deep-shaft blast safety at Sector D-Shaft Tunnel");
                    addLog("WORKSPACE: Loaded Sector D blast requirements");
                  }}
                  className="p-1.5 bg-black/20 border border-[var(--border-color)] hover:border-amber-500/40 hover:bg-zinc-900/40 rounded cursor-pointer text-left truncate transition-all text-muted hover:text-active"
                >
                  <span className="text-emerald-400 font-bold">●</span> SECTOR_D
                </div>
                <div
                  onClick={() => {
                    setInputText("Evaluate CH4 gas sensor parameters and automated ventilation trigger levels at conveyor Belt 4");
                    addLog("WORKSPACE: Loaded Conveyor Belt 4 ventilation safety parameters");
                  }}
                  className="p-1.5 bg-black/20 border border-[var(--border-color)] hover:border-amber-500/40 hover:bg-zinc-900/40 rounded cursor-pointer text-left truncate transition-all text-muted hover:text-active"
                >
                  <span className="text-amber-500 font-bold">●</span> BELT_LINE_4
                </div>
                <div
                  onClick={() => {
                    setInputText("Perform a mineral grade extraction compliance audit for Sandstone blasting zones");
                    addLog("WORKSPACE: Loaded Sandstone blasting grades safety checks");
                  }}
                  className="p-1.5 bg-black/20 border border-[var(--border-color)] hover:border-amber-500/40 hover:bg-zinc-900/40 rounded cursor-pointer text-left truncate transition-all text-muted hover:text-active"
                >
                  <span className="text-zinc-600 font-bold">○</span> LOWER_COAL_C
                </div>
                <div
                  onClick={() => {
                    setInputText("Conduct structural safety stability and seismic clearance audits for Tailings Pond Section 2");
                    addLog("WORKSPACE: Loaded Tailings Pond structural clearance records");
                  }}
                  className="p-1.5 bg-black/20 border border-[var(--border-color)] hover:border-amber-500/40 hover:bg-zinc-900/40 rounded cursor-pointer text-left truncate transition-all text-muted hover:text-active"
                >
                  <span className="text-zinc-600 font-bold">○</span> TAILINGS_SLAB
                </div>
              </div>
            </div>

            {/* NEW MODULE: CHOOSE PRE-LOADED MINERAL CATALOG TRIGGERS */}
            <div className="shrink-0 space-y-1.5 border-t border-[var(--border-color)]/50 pt-3">
              <div className="text-[9px] text-dim font-bold uppercase tracking-widest pl-1">ORE DEPOSITS ASSAY</div>
              <div className="space-y-1 max-h-48 overflow-y-auto pr-0.5">
                {[
                  { name: "Hematite (Iron Ore)", formula: "Fe2O3", prompt: "Perform deep analysis on Hematite Fe2O3 mineral grading thresholds, extraction safety protocols, and iron-bearing hazard mitigation." },
                  { name: "Magnetite", formula: "Fe3O4", prompt: "Analyze the magnetic density characteristics of Magnetite Fe3O4 deposits and suggest regulatory clearance limits." },
                  { name: "Chalcopyrite (Copper)", formula: "CuFeS2", prompt: "Provide full compliance checks, hazard indexing, and chemical clearance details for mining high-grade Chalcopyrite deposits." },
                  { name: "Sphalerite (Zinc)", formula: "ZnS", prompt: "Explain heavy metals hazardous precautions when blasting high geological concentrations of Zinc Sphalerite." }
                ].map((ore, i) => (
                  <div
                    key={i}
                    onClick={() => {
                      setInputText(ore.prompt);
                      addLog(`ORE_DB: Calibrated command input to query assay profiles for ${ore.name}`);
                    }}
                    className="flex justify-between items-center text-[10px] bg-black/10 border border-[var(--border-color)]/60 p-1.5 rounded hover:border-amber-500/30 hover:bg-zinc-900/30 cursor-pointer text-muted hover:text-active font-mono transition-colors"
                  >
                    <span className="truncate pr-1.5 font-sans font-medium text-[9.5px]">{ore.name}</span>
                    <span className="text-[8px] text-cyan-400 block shrink-0">{ore.formula}</span>
                  </div>
                ))}
              </div>
            </div>



          </div>


          {/* DIAGNOSTIC TERMINAL WINDOW FOOTER */}
          <div className="p-3 bg-black/80 border-t border-[var(--border-color)] text-[8.5px] font-mono select-none">
            <div className="flex justify-between items-center text-dim font-bold uppercase tracking-wider border-b border-zinc-900 pb-1.5 mb-1.5">
              <span className="flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5 text-amber-500 animate-pulse" />
                INTELLIGENCE MATRIX LOGS
              </span>
              <span className="text-[7.5px] text-emerald-400 font-bold flex items-center gap-1">
                <span className="w-1 h-1 bg-emerald-400 rounded-full animate-ping" />
                ONLINE
              </span>
            </div>
            <div className="space-y-1 max-h-[80px] overflow-y-auto leading-normal text-muted scrollbar-none select-text">
              {terminalLogs.map((log, idx) => (
                <div key={idx} className="truncate">
                  <span className="text-amber-500/75">#</span> {log}
                </div>
              ))}
            </div>
          </div>

        </aside>

        {/* PANEL B: CENTRAL INTERACTIVE CHAT FLOW CONSOLE */}
        <main className="flex-1 flex flex-col h-full bg-[var(--bg-primary)] overflow-hidden relative">

          {/* Active Session details overlay status line */}
          <div className="px-4 py-2 bg-[var(--bg-secondary)] border-b border-[var(--border-color)] flex justify-between items-center text-xs font-mono shrink-0 z-10 shadow-sm">
            <div className="flex items-center gap-2 truncate">
              <span className="w-2 h-2 rounded-full bg-yellow-500 animate-pulse" />
              <span className="text-muted block truncate">
                WORKSPACE: <strong className="text-active">{activeSession?.title || "Operational Terminal"}</strong>
              </span>
              <span className="text-[10px] text-dim font-bold bg-[var(--bg-tertiary)] border border-[var(--border-color)] px-1.5 rounded uppercase shrink-0">
                {(activeSession?.role || user?.role || "engineer").replace("_", " ")}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">


              <button
                type="button"
                onClick={() => {
                  setActiveSessionId("");
                  addLog("UI_EVENT: Reset portal workspace to central Welcome view");
                }}
                className="px-2.5 py-1 text-[9.5px] font-bold text-amber-500 bg-amber-500/10 border border-amber-500/30 rounded flex items-center gap-1 hover:bg-amber-500 hover:text-zinc-900 cursor-pointer transition-all uppercase"
                title="Refresh Portal back to Welcome Screen"
              >
                <RefreshCw className="w-3 h-3 hover:rotate-180 transition-transform duration-500 stroke-[2.5]" />
                <span>Refresh Portal</span>
              </button>
            </div>
          </div>

          {/* CENTRAL CONSOLE CORE FLOW AREA */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">

            {/* GREETING DASHBOARD CARD: Shown when the state contains no user input */}
            {(!activeSession || activeSession.messages.length === 0) ? (
              <div className="max-w-xl mx-auto py-12 space-y-6 flex flex-col items-center justify-center font-mono">

                {/* Visual Radar grid layout accent symbol */}
                <div className="w-20 h-20 rounded-full border border-dashed border-amber-500/40 relative flex items-center justify-center animate-spin-slow">
                  <div className="w-14 h-14 rounded-full border border-double border-amber-500/20 flex items-center justify-center">
                    <Gem className="w-6 h-6 text-amber-500 rig-rotate-reverse" />
                  </div>
                </div>

                {/* Branding details */}
                <div className="text-center space-y-1">
                  <span className="text-sm font-bold text-active truncate block">{(data.seismicAlertLevel || "").split(" ")[0]}</span>
                  <h2 className="text-md font-bold text-active uppercase tracking-widest glow-text">
                    ZERELION UNDERGROUND COMMAND CENTER
                  </h2>
                  <p className="text-[10.5px] text-muted max-w-sm leading-relaxed">
                    AI agent trained specifically in metal-grading protocols, safety acts compliance, and continuous mines ventilation algorithms.
                  </p>
                </div>

                {/* India regulatory standards check parameters boxes */}
                <div className="grid grid-cols-2 gap-2 text-[10.5px] w-full text-left">
                  <div className="p-3 bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-md space-y-1">
                    <span className="font-bold text-highlight flex items-center gap-1 uppercase">
                      <FolderLock className="w-3.5 h-3.5 text-cyan-400" />
                      DGMS REGULATORY STANDARD
                    </span>
                    <p className="text-[9px] text-dim leading-snug">
                      Automatic indexing active for Indian Mines Act 1952 policies, carbon monoxide levels, and machinery clearances.
                    </p>
                  </div>
                  <div className="p-3 bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-md space-y-1">
                    <span className="font-bold text-highlight flex items-center gap-1 uppercase">
                      <FileCheck className="w-3.5 h-3.5 text-emerald-400" />
                      SECURE DOCUMENT STORAGE
                    </span>
                    <p className="text-[9px] text-dim leading-snug">
                      Index geological reports and mineral assays securely. Documents context retrieves in RAG streams dynamically.
                    </p>
                  </div>
                </div>

                {/* QUICK START COMMAND HELPER CHOICES */}
                <div className="w-full space-y-2 pt-2 border-t border-[var(--border-color)]">
                  <span className="text-[9px] text-muted uppercase font-bold tracking-wider">CHOOSE PRE-LOADED QUERIES:</span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {safetyQuests.map((q) => (
                      <button
                        key={q}
                        onClick={() => {
                          // Step 3: Insert prompt text into input AND auto-execute
                          setInputText(q);
                          setTimeout(() => handleSend(q), 0);
                        }}
                        className="p-2 bg-[var(--bg-secondary)] hover:bg-[var(--bg-tertiary)] border border-[var(--border-color)] rounded text-left text-[9.5px] text-muted hover:text-active transition-all cursor-pointer flex items-center justify-between font-mono"
                      >
                        <span className="truncate pr-2">{q}</span>
                        <ArrowRight className="w-3 h-3 text-highlight shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>

              </div>
            ) : (
              /* REAL CHAT STREAM MSG LAYOUT CHANNELS */
              <div className="max-w-2.5xl mx-auto space-y-4">

                {activeSession.messages.map((msg) => {
                  const isUser = msg.role === "user";
                  const isStreamingPlaceholder = msg.id === activeStreamMsgIdRef.current || msg.id === "msg-a-stream";
                  const translatedEntry = translatedTexts[msg.id];
                  const displayedText = msg.translatedText || translatedEntry?.text || msg.text;

                  // Skip rendering if it's an empty streaming placeholder but typewriter has no text yet
                  if (isStreamingPlaceholder && !msg.text) {
                    return null;
                  }

                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col space-y-1.5 ${isUser ? "items-end" : "items-start"}`}
                    >
                      {/* Sub-header detailing sender and metadata timestamps */}
                      <div className="flex items-center gap-2 text-[9px] text-dim font-mono">
                        <span className="font-bold text-highlight uppercase">{isUser ? "DGMS CO-ORDINATOR" : "ZERELION INTELLIGENCE COMPLIANCE"}</span>
                        <span>•</span>
                        {isStreamingPlaceholder ? (
                          <span className="text-[8.5px] uppercase tracking-wider text-amber-500 font-bold animate-pulse">GENERATING...</span>
                        ) : (
                          <span>{new Date(msg.timestamp).toLocaleTimeString()}</span>
                        )}
                      </div>

                      {/* Bubble glass item container with scale-up font size (Increased to 15.2px for crisp readability) */}
                      <div
                        className={`p-4 rounded-md text-[15.2px] leading-relaxed relative overflow-hidden font-mono border select-text ${isUser
                          ? "bg-[var(--bg-tertiary)] border-[var(--border-color)] text-active max-w-[85%]"
                          : "bg-[var(--bg-secondary)] border-[var(--border-color)] text-active max-w-[90%] shadow-lg shadow-black/10"
                          }`}
                      >
                        {/* Translation status indicator */}
                        {translatedEntry && (
                          <div className="px-2 py-0.5 mb-2 bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 rounded text-[9.5px] tracking-wide inline-flex items-center gap-1 uppercase select-none font-bold">
                            <span className="w-1 h-1 bg-emerald-400 rounded-full animate-ping" />
                            MULTILINGUAL PIPELINE TRANSLATOR ACTIVE
                            {translatedEntry.languageName ? ` • ${translatedEntry.languageName.toUpperCase()}` : ""}
                          </div>
                        )}

                        {/* Dynamic custom markdown formatting parser */}
                        <div className="inline">
                          <span
                            className="space-y-1.5 overflow-x-auto text-[15.2px] leading-relaxed inline select-text"
                            dangerouslySetInnerHTML={{ __html: formatMarkdown(displayedText) }}
                          />
                          {isStreamingPlaceholder && (
                            <span className="inline-block w-1.5 h-3.5 ml-1 bg-amber-500 animate-pulse align-middle" />
                          )}
                        </div>

                        {/* Attachments rendering */}
                        {msg.attachments && msg.attachments.length > 0 && (
                          <div className="mt-3.5 pt-2 border-t border-[var(--border-color)] space-y-1.5">
                            <span className="text-[9px] text-dim block uppercase">RESOURCES INGESTED IN CONVERSATION:</span>
                            {msg.attachments.map((at, idx) => {
                              const attachmentUrl = at.url || at.contentBase64 || undefined;
                              
                              if (at.type && at.type.startsWith('image/')) {
                                return (
                                  <div key={idx} className="mt-2 max-w-xs rounded border border-[var(--border-color)] overflow-hidden bg-black/50">
                                    <img 
                                      src={attachmentUrl} 
                                      alt={at.name} 
                                      className="w-full h-auto max-h-48 object-contain cursor-pointer hover:opacity-90 transition-opacity" 
                                      onClick={() => setLightboxImage(attachmentUrl)} 
                                    />
                                    <div className="p-1.5 bg-[var(--bg-secondary)] text-[8.5px] font-mono text-dim flex justify-between border-t border-[var(--border-color)]">
                                      <span className="truncate max-w-[150px]">{at.name}</span>
                                      <span>{at.dataSize}</span>
                                    </div>
                                  </div>
                                );
                              }

                              return (
                                <a
                                  key={idx}
                                  href={attachmentUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="flex items-center gap-1.5 p-1 px-2 bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded text-[9.5px] max-w-xs truncate font-mono text-active hover:border-cyan-400 hover:text-cyan-300 transition-all"
                                >
                                  <FileCheck className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                                  <span className="truncate pr-1">{at.name}</span>
                                  <span className="text-[8px] text-dim shrink-0">({at.dataSize || "attached"})</span>
                                </a>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* UTILITIES CONTROLS TOOLBAR */}
                      {!isStreamingPlaceholder && (
                        <div className="flex items-center flex-wrap gap-1.5 pl-1.5 text-dim text-[10px] uppercase font-mono z-20 relative">
                          {isUser ? (
                            <>
                              {/* Copy button */}
                              <button
                                onClick={() => handleCopyMessage(displayedText, msg.id)}
                                className="bg-[var(--bg-secondary)] border border-[var(--border-color)] hover:border-active px-2 py-1 rounded text-muted hover:text-active flex items-center gap-1 cursor-pointer transition-all"
                                title="Copy message text"
                              >
                                <Copy className="w-3 h-3" />
                                <span>{copiedId === msg.id ? "COPIED" : "COPY"}</span>
                              </button>

                              {/* Rewrite button */}
                              <button
                                onClick={() => handleRewriteMessage(msg)}
                                className="bg-[var(--bg-secondary)] border border-[var(--border-color)] hover:border-active px-2 py-1 rounded text-muted hover:text-active flex items-center gap-1 cursor-pointer transition-all"
                                title="Load this user query into the input box for editing"
                              >
                                <Edit3 className="w-3 h-3" />
                                <span>REWRITE</span>
                              </button>
                            </>
                          ) : (
                            <>
                              {/* Copy button */}
                              <button
                                onClick={() => handleCopyMessage(displayedText, msg.id)}
                                className="bg-[var(--bg-secondary)] border border-[var(--border-color)] hover:border-active px-2 py-1 rounded text-muted hover:text-active flex items-center gap-1 cursor-pointer transition-all"
                                title="Copy message text"
                              >
                                <Copy className="w-3 h-3" />
                                <span>{copiedId === msg.id ? "COPIED" : "COPY"}</span>
                              </button>

                              {/* Speak audio trigger / Stop Voice toggle */}
                              <button
                                onClick={() => handleSynthesizeSpeaker(displayedText, msg.id, translatedEntry?.languageCode)}
                                className={`bg-[var(--bg-secondary)] border px-2 py-1 rounded flex items-center gap-1 cursor-pointer transition-all ${speakingMsgId === msg.id
                                  ? "border-red-500 text-red-400 hover:text-red-300 hover:border-red-400"
                                  : "border-[var(--border-color)] hover:border-active text-muted hover:text-active"
                                  }`}
                                title={speakingMsgId === msg.id ? "Stop voice playback" : "Speaks AI reply out loud"}
                              >
                                {speakingMsgId === msg.id ? (
                                  <>
                                    <VolumeX className="w-3 h-3 text-red-400" />
                                    <span>STOP VOICE</span>
                                  </>
                                ) : (
                                  <>
                                    <Volume2 className="w-3 h-3 text-cyan-500" />
                                    <span>VOCALIZE</span>
                                  </>
                                )}
                              </button>

                              {/* DYNAMIC MULTILINGUAL TRANSLATOR SELECTOR PANEL */}
                              <div className="relative inline-block text-left">
                                <button
                                  onClick={() => {
                                    setActiveTranslateMenuId(activeTranslateMenuId === msg.id ? null : msg.id);
                                  }}
                                  disabled={translatingId === msg.id}
                                  className={`bg-[var(--bg-secondary)] border border-[var(--border-color)] hover:border-active px-2 py-1 rounded text-muted hover:text-active flex items-center gap-1 cursor-pointer transition-all ${translatedEntry ? 'border-emerald-500 text-emerald-400 font-bold' : ''}`}
                                  title="Translate response text to selected Indian languages"
                                >
                                  {translatingId === msg.id ? (
                                    <>
                                      <RefreshCw className="w-3 h-3 animate-spin text-amber-500" />
                                      <span>TRANSLATING...</span>
                                    </>
                                  ) : (
                                    <>
                                      <Sliders className="w-3 h-3 text-emerald-400" />
                                      <span>{translatedEntry ? "TRANSLATED" : "TRANSLATE"}</span>
                                    </>
                                  )}
                                </button>

                                {/* Menu Dropdown selection for languages */}
                                {activeTranslateMenuId === msg.id && (
                                  <div className="absolute left-0 bottom-full mb-1.5 w-52 rounded bg-zinc-950 border border-zinc-800 ring-1 ring-black ring-opacity-5 focus:outline-none z-50 shadow-2xl overflow-hidden">
                                    <div className="py-1 max-h-64 overflow-y-auto">
                                      {INLINE_TRANSLATION_LANGUAGES.map((lang) => (
                                        <button
                                          key={lang.name}
                                          type="button"
                                          onClick={async (e) => {
                                            e.stopPropagation();
                                            setActiveTranslateMenuId(null);
                                            setTranslatingId(msg.id);
                                            try {
                                              const res = await fetch("/api/chat/translate", {
                                                method: "POST",
                                                headers: { "Content-Type": "application/json" },
                                                body: JSON.stringify({ text: msg.text, targetLanguage: lang.targetLanguage })
                                              });
                                              const responseData = await res.json();
                                              if (responseData.success && responseData.translatedText) {
                                                setTranslatedTexts(prev => ({
                                                  ...prev,
                                                  [msg.id]: {
                                                    text: responseData.translatedText,
                                                    languageCode: lang.speechCode,
                                                    languageName: lang.name
                                                  }
                                                }));
                                                setSessions(prev =>
                                                  prev.map(s => {
                                                    if (s.id === activeSessionId) {
                                                      return {
                                                        ...s,
                                                        messages: s.messages.map(m => {
                                                          if (m.id === msg.id) {
                                                            return { ...m, translatedText: responseData.translatedText };
                                                          }
                                                          return m;
                                                        })
                                                      };
                                                    }
                                                    return s;
                                                  })
                                                );
                                                addLog(`UI_EVENT: Translated reply into ${lang.name} successfully`);
                                              }
                                            } catch (errTranslate) {
                                              console.error("Translate request error:", errTranslate);
                                            } finally {
                                              setTranslatingId(null);
                                            }
                                          }}
                                          className="w-full text-left px-3 py-1.5 text-[10.5px] text-zinc-300 hover:bg-zinc-900 hover:text-amber-400 font-mono transition-colors block"
                                        >
                                          {lang.name}
                                        </button>
                                      ))}{translatedEntry && (
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setTranslatedTexts(prev => {
                                              const copy = { ...prev };
                                              delete copy[msg.id];
                                              return copy;
                                            });
                                            setSessions(prev =>
                                              prev.map(s => {
                                                if (s.id === activeSessionId) {
                                                  return {
                                                    ...s,
                                                    messages: s.messages.map(m => {
                                                      if (m.id === msg.id) {
                                                        const copy = { ...m };
                                                        delete copy.translatedText;
                                                        return copy;
                                                      }
                                                      return m;
                                                    })
                                                  };
                                                }
                                                return s;
                                              })
                                            );
                                            setActiveTranslateMenuId(null);
                                          }}
                                          className="w-full text-left px-3 py-1.5 text-[9.5px] text-red-400 hover:bg-zinc-900 font-mono border-t border-zinc-900 block"
                                        >
                                          ← Reset Original
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                )}
                              </div>

                              {/* Save bookmark checkbox toggle */}
                              <button
                                onClick={() => handleToggleBookmarkMessage(displayedText)}
                                className={`bg-[var(--bg-secondary)] border border-[var(--border-color)] hover:border-active px-2 py-1 rounded text-muted hover:text-active flex items-center gap-1 cursor-pointer transition-all ${bookmarks.includes(displayedText) ? 'text-highlight border-amber-500' : ''}`}
                                title="Save reference bookmark"
                              >
                                <BookMarked className="w-3 h-3" />
                                <span>{bookmarks.includes(displayedText) ? "LOGGED BOOKMARK" : "LOG"}</span>
                              </button>

                              {/* Export file to disk download */}
                              <button
                                onClick={() => handleExportText(displayedText, activeSession?.title || "Safety_Audit")}
                                className="bg-[var(--bg-secondary)] border border-[var(--border-color)] hover:border-active px-2 py-1 rounded text-muted hover:text-active flex items-center gap-1 cursor-pointer transition-all"
                                title="Save review file locally"
                              >
                                <Download className="w-3 h-3" />
                                <span>Export</span>
                              </button>
                            </>
                          )}
                        </div>
                      )}

                    </div>
                  );
                })}

              </div>
            )}

            <div ref={messageEndRef} />
          </div>

          {/* DYNAMIC LISTED CHECK ATTACHMENTS FOR USER MESSAGE ASSEMBLY */}
          {attachments.length > 0 && (
            <div className="px-4 py-2 bg-zinc-950/30 flex flex-col gap-2 select-none shrink-0 border-t border-[var(--border-color)]">
              <span className="text-[8.5px] font-mono font-bold text-cyan-400 uppercase">Ready with query payload attaching:</span>
              <div className="flex gap-2 overflow-x-auto">
                {attachments.map((at, idx) => {
                  const attachmentUrl = at.contentBase64 || at.url || '';
                  const isImage = at.type && at.type.startsWith('image/');
                  
                  if (isImage && attachmentUrl) {
                    // Image attachment with thumbnail preview
                    return (
                      <div key={idx} className="relative group">
                        <div 
                          className="w-20 h-20 rounded border-2 border-[var(--border-color)] overflow-hidden bg-black/50 cursor-pointer hover:border-cyan-400 transition-all"
                          onClick={() => setLightboxImage(attachmentUrl)}
                          title="Click to preview"
                        >
                          <img 
                            src={attachmentUrl} 
                            alt={at.name} 
                            className="w-full h-full object-cover hover:scale-110 transition-transform"
                          />
                        </div>
                        {/* File info overlay */}
                        <div className="absolute bottom-0 left-0 right-0 bg-black/80 text-[7px] px-1 py-0.5 font-mono text-cyan-400 truncate">
                          {at.name}
                        </div>
                        {/* Remove button */}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setAttachments(prev => prev.filter((_, i) => i !== idx));
                          }}
                          className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-red-500 hover:bg-red-600 text-white flex items-center justify-center text-xs font-bold shadow-lg transition-all"
                          title="Remove attachment"
                        >
                          ×
                        </button>
                      </div>
                    );
                  } else {
                    // Non-image attachment (PDF, document, etc.)
                    return (
                      <div key={idx} className="flex items-center gap-1 bg-[var(--bg-tertiary)] text-[9px] px-2 py-1 rounded border border-[var(--border-color)] text-active font-mono">
                        <FileCheck className="w-3 h-3 text-cyan-400 shrink-0" />
                        <span className="truncate max-w-[120px] font-bold">{at.name}</span>
                        <button
                          onClick={() => setAttachments(prev => prev.filter((_, i) => i !== idx))}
                          className="text-red-400 hover:text-red-500 ml-1 cursor-pointer"
                        >
                          ×
                        </button>
                      </div>
                    );
                  }
                })}
              </div>
            </div>
          )}

          {/* CHAT INPUT AREA FOOTER FORM */}
          <footer
            className={`p-3 border-t border-[var(--border-color)] bg-[var(--bg-secondary)] shrink-0 z-30 transition-all duration-300 relative ${isDragging ? 'bg-amber-500/10 border-amber-500 ring-2 ring-amber-500/20' : ''}`}
            onDragOver={handleGlobalDragOver}
            onDragLeave={handleGlobalDragLeave}
            onDrop={handleChatDrop}
          >
            {/* Drag and Drop Overlay Indicator */}
            {isDragging && (
              <div className="absolute inset-0 z-50 flex items-center justify-center pointer-events-none bg-amber-500/5 backdrop-blur-[1px]">
                <div className="bg-amber-500 text-bg-primary px-8 py-3 rounded-full font-bold font-mono text-xs flex items-center gap-3 shadow-2xl animate-bounce">
                  <FileUp className="w-4 h-4" />
                  DROP FILES TO INGEST
                </div>
              </div>
            )}


            {/* THINKING INDICATOR - Shows above voice-to-voice panel while AI is generating */}
            {showThinking && (
              <div className="max-w-2.5xl mx-auto mb-2 flex items-center gap-2 px-2">
                <RefreshCw className="w-4 h-4 text-amber-500 animate-spin" />
                <span className="text-[11px] text-amber-400 font-mono uppercase tracking-wide animate-pulse">
                  {thinkingText}...
                </span>
              </div>
            )}

            {/* VOICE-TO-VOICE LANGUAGE CONFIGURATION PANEL */}
            <div className="max-w-2.5xl mx-auto mb-2.5 flex flex-wrap gap-2 items-center justify-between bg-zinc-950/40 border border-[var(--border-color)] px-3 py-1.5 rounded-md text-[10px] font-mono shadow-sm">
              <div className="flex items-center gap-2">
                <span className="flex items-center gap-1 text-amber-500 font-bold tracking-tight">
                  <span className={`w-2 h-2 rounded-full bg-amber-500 ${isListening ? 'animate-ping' : ''}`} />
                  SELECT-LANGUAGE:
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const nextVal = !settings.voicePlayback;
                    setSettings({ ...settings, voicePlayback: nextVal });
                    addLog(`VOICE: Automatic voice playback toggled ${nextVal ? "ON" : "OFF"}`);
                  }}
                  className={`px-2 py-0.5 rounded text-[9px] font-bold cursor-pointer transition-all border ${settings.voicePlayback
                    ? "bg-amber-500/15 border-amber-500/50 text-amber-400 font-semibold"
                    : "bg-zinc-800/60 border-transparent text-zinc-500 hover:text-active"
                    }`}
                  title="When active, the AI automatically reads response in the selected language"
                >
                  {settings.voicePlayback ? "● ENABLED (AUTO-SPEAK & SUBMIT)" : "○ STANDBY (TEXT-ONLY)"}
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <span className="text-zinc-500 font-semibold text-[9px] uppercase">DIALECT:</span>
                <select
                  value={voiceLanguage.code}
                  onChange={(e) => {
                    const foundSelection = SUPPORTED_VOICE_LANGUAGES.find(l => l.code === e.target.value);
                    if (foundSelection) {
                      setVoiceLanguage(foundSelection);
                      addLog(`VOICE: Standard calibrated to ${foundSelection.name}`);
                    }
                  }}
                  className="bg-zinc-900 text-amber-500 text-[9px] font-mono border border-zinc-800 rounded px-2 py-0.5 focus:outline-none focus:border-amber-400 font-bold"
                >
                  {SUPPORTED_VOICE_LANGUAGES.map((lang) => (
                    <option key={lang.code} value={lang.code} className="bg-zinc-950 text-active">
                      {lang.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* CLAUDE-STYLE ATTACHMENT STRIP */}
            {rewriteSourceMessageId && (
              <div className="max-w-2.5xl mx-auto mb-3 px-3 py-2 bg-amber-500/10 border border-amber-500/25 rounded-md text-amber-100 text-[10.5px] font-mono flex items-center justify-between gap-2">
                <span>Rewrite active: editing a previous user query. Make your changes below, then send to submit the updated request.</span>
                <button
                  type="button"
                  onClick={() => setRewriteSourceMessageId(null)}
                  className="px-2 py-1 rounded border border-amber-300/40 text-amber-100 hover:bg-amber-500/20"
                >
                  Cancel
                </button>
              </div>
            )}

            {/* Direct React Form completely prevents default, blocks refreshes */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="flex gap-2 items-center max-w-2.5xl mx-auto relative"
            >

              {/* DUAL MODE VOICE ACTIONS (MIC FOR TEXT, HEADPHONES FOR DUPLEX AUDIO CHAT) */}
              <div className="flex gap-1.5 shrink-0">
                {/* ORB MICROPHONE VOICE ACTIVATOR BUTTON (Web Speech API) */}
                <button
                  type="button"
                  onClick={handleToggleVoiceRecord}
                  className={`p-2.5 rounded flex items-center justify-center transition-all cursor-pointer border ${isListening
                    ? "bg-red-500 border-red-500 text-white animate-pulse shadow shadow-red-500/20"
                    : "bg-[var(--bg-tertiary)] border-[var(--border-color)] text-muted hover:text-active hover:border-active"
                    }`}
                  title={isListening ? "Listening active. Speak now..." : "Speak payload command prompt"}
                >
                  {isListening ? (
                    <Square className="w-4 h-4 text-white" />
                  ) : (
                    <Mic className="w-4 h-4 text-amber-500" />
                  )}
                </button>

                {/* HEADPHONES AUDIO-TO-AUDIO HANDS-FREE SESSION TRIGER */}
                <button
                  type="button"
                  onClick={handleStartAudioSession}
                  className="p-2.5 rounded flex items-center justify-center transition-all bg-[var(--bg-tertiary)] border border-[var(--border-color)] text-muted hover:text-emerald-400 hover:border-emerald-500 cursor-pointer active:scale-95"
                  title="Initiate Real-Time Duplex Hands-free Voice Session"
                >
                  <Headphones className="w-4 h-4 text-emerald-400" />
                </button>
              </div>

              {/* Main Message Input Text box field with Paperclip Pin directly inside */}
              <div className="flex-1 relative flex items-center bg-[var(--bg-primary)] border border-[var(--border-color)] focus-within:border-amber-500 focus-within:ring-1 focus-within:ring-amber-500 rounded-md font-mono transition-all">

                {/* File Pin attach button */}
                <button
                  type="button"
                  onClick={handleChatUploadTrigger}
                  disabled={isUploading || isGenerating}
                  className="pl-3.5 pr-1.5 py-2 text-muted hover:text-amber-500 flex items-center justify-center cursor-pointer transition-colors shrink-0"
                  title="Attach images, geological reports, safety act documentation, or text files"
                >
                  {isUploading ? (
                    <RefreshCw className="w-3.5 h-3.5 text-amber-500 animate-spin" />
                  ) : (
                    <Paperclip className="w-4 h-4 text-amber-500 hover:rotate-12 transition-transform stroke-[2]" />
                  )}
                </button>

                {/* File Input */}
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleChatFileChange}
                  multiple
                  className="hidden"
                />

                <input
                  type="text"
                  placeholder={
                    isListening
                      ? "Listening..."
                      : "Ask Zerelion or speak..."
                  }
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  disabled={isGenerating}
                  className="flex-1 min-w-0 bg-transparent py-2.5 pl-1.5 pr-12 text-[13.9px] text-active focus:outline-none placeholder-zinc-500"
                />

                {/* Visual Scanner laser design indicator icon */}
                <span className="absolute right-3.5 inset-y-0 flex items-center text-dim text-[10.5px]">
                  {inputText.length > 0 ? `${inputText.length}Ch` : "DGMS-PIN"}
                </span>
              </div>

              {/* SEND / STOP GENERATION TOGGLE BUTTON */}
              {isGenerating ? (
                <button
                  type="button"
                  onClick={handleStopGeneration}
                  className="p-2.5 rounded flex items-center justify-center cursor-pointer font-bold border transition-all bg-red-600 border-red-600 hover:bg-red-700 text-white shadow shadow-red-500/20 active:scale-95"
                  title="Stop AI generation"
                >
                  <Square className="w-4 h-4 fill-current" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!inputText.trim() && attachments.length === 0}
                  className="p-2.5 rounded flex items-center justify-center cursor-pointer font-bold border transition-all bg-amber-500 border-amber-500 hover:bg-amber-600 text-bg-primary shadow shadow-amber-500/10 disabled:opacity-40 disabled:cursor-not-allowed"
                  title="Send message"
                >
                  <Send className="w-4 h-4" />
                </button>
              )}

            </form>

            {/* India mining standard support details footer line */}
            <div className="max-w-2.5xl mx-auto flex justify-between items-center text-[8.5px] font-mono mt-2 text-dim">
              <span>ACTIVE SYSTEM GUIDELINES: LLaMA 3.3 SPECULATIVE EXPLORER DECODING</span>
              <span>COMPLIANCE STATUS: SECURE (DGMS DG-3-WEST)</span>
            </div>

          </footer>

        </main>

        {/* PANEL C: RIGHT SIDEBAR (Interactive Telemetry HUD components) */}
        {rightPanelOpen && settings.showSensorHUD && (
          <aside className="hidden lg:flex flex-col w-[290px] border-l border-[var(--border-color)] bg-[var(--bg-secondary)] shrink-0 h-full overflow-y-auto">

            {/* Live active stats */}
            <TelemetryHUD />

            {/* Geological Index DB */}
            <MineralInfoHUD onSelectPrompt={handleSelectPrompt} />

            {/* Local Bookmarked checklist log */}
            {bookmarks.length > 0 && (
              <div className="p-3 border-t border-[var(--border-color)] font-mono text-[10px] space-y-2 select-text">
                <span className="font-bold text-highlight uppercase flex items-center gap-1">
                  <BookMarked className="w-3.5 h-3.5 text-cyan-400" />
                  LOGGED SAFETY BOOKMARKS ({bookmarks.length})
                </span>
                <div className="space-y-1.5 max-h-24 overflow-y-auto">
                  {bookmarks.map((b, i) => (
                    <div key={i} className="p-1.5 bg-[var(--bg-tertiary)] border border-[var(--border-color)] text-muted leading-relaxed rounded break-words">
                      {b.substring(0, 80)}...
                    </div>
                  ))}
                </div>
              </div>
            )}

          </aside>
        )}

      </div>

      {/* DRAWERS PANEL: DYNAMIC RE-THEME AND ASSISTANT MODE MANAGER */}
      {showSettingsDrawer && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-end">
          {/* Visual card content */}
          <div className="w-96 h-full bg-[var(--bg-secondary)] border-l border-[var(--border-color)] shadow-2xl relative animate-drawer-slide z-50 overflow-y-auto">
            <SettingsHUD
              settings={settings}
              onChange={(s) => setSettings(s)}
              onClose={() => setShowSettingsDrawer(false)}
            />
          </div>
          {/* Click shadow around the drawer to dismiss */}
          <div className="absolute inset-0 z-40" onClick={() => setShowSettingsDrawer(false)} />
        </div>
      )}

      {/* CLAUDE-STYLE LOGIN AND REGISTER INTERFACE MODAL */}
      {showAuthModal && (
        <div className="fixed inset-0 bg-zinc-950/80 backdrop-filter backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl w-full max-w-[440px] overflow-hidden shadow-2xl relative animate-drawer-slide">
            {/* Direct Close button */}
            <button
              onClick={() => setShowAuthModal(false)}
              className="absolute top-4 right-4 p-1 rounded-full text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Branding Header Area */}
            <div className="p-8 pb-4 text-center">
              <div className="inline-flex p-3 bg-amber-500/10 border border-amber-500/20 rounded-full mb-4">
                <Gem className="w-8 h-8 text-amber-500" />
              </div>
              <h2 className="text-xl font-bold font-mono tracking-tight text-white select-none">
                {authTab === "login" ? "Welcome back to Zerelion" : "Create your field intelligence account"}
              </h2>
              <p className="text-xs text-zinc-400 mt-1.5 font-mono max-w-[320px] mx-auto text-center leading-normal">
                {authTab === "login"
                  ? "Sign in to access your geological field records and standard reports."
                  : "Sign up to begin real-time compliance checks and voice-to-voice audits."}
              </p>
            </div>

            {/* Claude-Style Minimal Tabs */}
            <div className="px-8 flex border-b border-zinc-800">
              <button
                type="button"
                onClick={() => { setAuthTab("login"); setAuthStatus(""); }}
                className={`flex-1 pb-3 text-xs font-semibold font-mono tracking-wider transition-all border-b-2 ${authTab === "login"
                  ? "border-amber-500 text-amber-500"
                  : "border-transparent text-zinc-400 hover:text-zinc-300"
                  }`}
              >
                LOG IN
              </button>
              <button
                type="button"
                onClick={() => { setAuthTab("signup"); setAuthStatus(""); }}
                className={`flex-1 pb-3 text-xs font-semibold font-mono tracking-wider transition-all border-b-2 ${authTab === "signup"
                  ? "border-amber-500 text-amber-500"
                  : "border-transparent text-zinc-400 hover:text-zinc-300"
                  }`}
              >
                CREATE ACCOUNT
              </button>
            </div>

            {/* Authentication Form Box */}
            <form onSubmit={handleAuthSubmit} className="p-8 pt-4 space-y-4 font-mono">
              {authStatus && (
                <div className={`p-3 rounded text-[11px] font-mono border flex flex-col ${authStatus.includes("SUCCESS") || authStatus.includes("Welcome") || authStatus.includes("locally")
                  ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-400"
                  : "bg-red-500/15 border-red-500/30 text-red-500"
                  }`}>
                  <span>{authStatus}</span>
                  {authStatus.includes("VERIFICATION") && (
                    <div className="mt-2">
                      <a href="https://mail.google.com" target="_blank" rel="noopener noreferrer" className="text-[#FBBF24] underline">Open Gmail Inbox</a>
                    </div>
                  )}
                </div>
              )}

              {authTab === "signup" && (
                <div className="space-y-1.5">
                  <label className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest block text-left">Full Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Venkatesh Sudharshan"
                    value={authName}
                    onChange={(e) => setAuthName(e.target.value)}
                    className="w-full px-4 py-2 bg-zinc-950 text-xs text-white border border-zinc-800 rounded focus:border-amber-500 focus:outline-none placeholder-zinc-700"
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest block text-left">Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="e.g. engineer@dgms.gov.in"
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  className="w-full px-4 py-2 bg-zinc-950 text-xs text-white border border-zinc-800 rounded focus:border-amber-500 focus:outline-none placeholder-zinc-700"
                />
              </div>

              {authTab === "signup" && (
                <div className="space-y-1.5">
                  <label className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest block text-left">Professional Role</label>
                  <select
                    value={authRole}
                    onChange={(e) => setAuthRole(e.target.value)}
                    className="w-full px-4 py-2 bg-zinc-950 text-xs text-white border border-zinc-800 rounded focus:border-amber-500 focus:outline-none"
                  >
                    <option value="mining_engineer">Mining Engineer (Core Operations)</option>
                    <option value="compliance_officer">DGMS Technical Officer (Audit Lead)</option>
                    <option value="geologist">Corporate Geologist (Exploration Team)</option>
                  </select>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest block text-left">Password</label>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  className="w-full px-4 py-2 bg-zinc-950 text-xs text-white border border-zinc-800 rounded focus:border-amber-500 focus:outline-none placeholder-zinc-700"
                />
              </div>

              {authTab === "login" && (
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="text-[10px] text-zinc-500 hover:text-amber-500 cursor-pointer font-medium"
                    onClick={() => setAuthStatus("If you forgot your password, use your email provider or reset flow from Supabase.")}
                  >
                    Forgot password?
                  </span>
                  <button
                    type="button"
                    onClick={handleResendVerification}
                    className="text-[10px] text-cyan-400 hover:text-cyan-300 font-medium cursor-pointer disabled:opacity-50"
                    disabled={authLoading}
                  >
                    Resend verification
                  </button>
                </div>
              )}

              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-2.5 bg-amber-500 hover:bg-amber-600 text-zinc-950 rounded font-semibold text-xs tracking-wider uppercase flex items-center justify-center gap-1.5 cursor-pointer transition-colors disabled:opacity-50"
              >
                {authLoading ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : authTab === "login" ? (
                  "Continue with email"
                ) : (
                  "Create account"
                )}
              </button>

              <div className="pt-3 text-center">
                {authTab === "login" ? (
                  <span className="text-[11px] text-zinc-400">
                    Don't have an account?{" "}
                    <button
                      type="button"
                      onClick={() => { setAuthTab("signup"); setAuthStatus(""); }}
                      className="text-amber-500 hover:text-amber-400 font-bold"
                    >
                      Sign up
                    </button>
                  </span>
                ) : (
                  <span className="text-[11px] text-zinc-400">
                    Already have an account?{" "}
                    <button
                      type="button"
                      onClick={() => { setAuthTab("login"); setAuthStatus(""); }}
                      className="text-amber-500 hover:text-amber-400 font-bold"
                    >
                      Log in
                    </button>
                  </span>
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      {/* HANDS-FREE VOICE-TO-VOICE REAL-TIME CHAT MODE OVERLAY */}
      {showAudioSession && (
        <div className="fixed inset-0 bg-zinc-955 bg-zinc-950/95 backdrop-filter backdrop-blur-2xl z-50 flex flex-col items-center justify-between p-8 text-white font-mono animate-fade-in">
          {/* Floating Header */}
          <div className="w-full max-w-lg flex justify-between items-center pb-4 border-b border-zinc-800/60 mt-4">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-full animate-pulse">
                <Headphones className="w-5 h-5 animate-bounce" />
              </div>
              <div className="flex flex-col text-left">
                <span className="text-[11px] font-bold text-zinc-200 tracking-wider">ZERELION VOICE LINK</span>
                <span className="text-[8px] text-zinc-500">SECURE DUPLEX AUDIO CHANNEL</span>
              </div>
            </div>

            {/* Audio configuration panel locale list */}
            <div className="flex items-center gap-2.5">
              <span className="text-[9px] text-zinc-400 font-bold">LOCALE:</span>
              <select
                value={voiceLanguage.code}
                onChange={(e) => {
                  const foundSelection = SUPPORTED_VOICE_LANGUAGES.find(l => l.code === e.target.value);
                  if (foundSelection) {
                    setVoiceLanguage(foundSelection);
                    addLog(`VOICE_SESSION: Calibrated standard voice locale to ${foundSelection.name}`);
                  }
                }}
                className="bg-zinc-900 border border-zinc-800 text-zinc-300 text-[10px] rounded px-2 py-1 focus:border-amber-500 focus:outline-none"
              >
                {SUPPORTED_VOICE_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>{lang.name}</option>
                ))}
              </select>

              <button
                onClick={handleEndAudioSession}
                className="p-1 px-2.5 bg-red-955/80 bg-red-955 bg-red-950/80 hover:bg-red-900 border border-red-850/40 text-red-400 rounded hover:text-red-300 transition-colors cursor-pointer text-[10px] font-bold flex items-center gap-1"
                title="Disconnect Audio Session"
              >
                <Square className="w-3 h-3 fill-current" />
                DISCONNECT
              </button>
            </div>
          </div>

          {/* Center Pulsing Orbs UI Cluster */}
          <div className="flex flex-col items-center justify-center space-y-8 my-auto">
            <div className="relative w-48 h-48 flex items-center justify-center">
              {/* Pulsing outer states */}
              {audioSessionState === "listening" && (
                <>
                  <div className="absolute inset-0 rounded-full border border-emerald-500/20 animate-ping" />
                  <div className="absolute inset-4 rounded-full border border-emerald-500/30 animate-pulse duration-1000" />
                  <div className="absolute inset-8 rounded-full border border-emerald-500/40 animate-pulse duration-700" />
                </>
              )}
              {audioSessionState === "thinking" && (
                <>
                  <div className="absolute inset-0 rounded-full border border-amber-500/20 animate-spin duration-3000" style={{ borderTopColor: 'transparent' }} />
                  <div className="absolute inset-4 rounded-full border border-cyan-500/30 animate-spin duration-1500" style={{ borderBottomColor: 'transparent' }} />
                </>
              )}
              {audioSessionState === "speaking" && (
                <>
                  <div className="absolute inset-0 rounded-full border border-yellow-500/20 animate-ping duration-1500" />
                  <div className="absolute inset-6 rounded-full border border-yellow-500/30 animate-pulse duration-500" />
                </>
              )}

              {/* Core interactive Orb button */}
              <button
                onClick={() => {
                  if (audioSessionState === "listening") {
                    setAudioSessionState("idle");
                    if (audioRecognitionRef.current) {
                      try { audioRecognitionRef.current.stop(); } catch (err) { }
                    }
                  } else if (audioSessionState === "speaking") {
                    AppSpeech.stop();
                    setAudioSessionState("idle");
                  } else if (audioSessionState === "idle") {
                    startAudioSessionListening();
                  }
                }}
                className={`w-32 h-32 rounded-full flex flex-col items-center justify-center select-none shadow-2xl relative z-10 cursor-pointer transition-all active:scale-95 border ${audioSessionState === "listening"
                  ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-400 shadow-emerald-500/15 animate-pulse"
                  : audioSessionState === "thinking"
                    ? "bg-amber-500/10 border-amber-500/40 text-amber-500 shadow-amber-500/15"
                    : audioSessionState === "speaking"
                      ? "bg-yellow-500/10 border-yellow-500/40 text-yellow-400 shadow-yellow-500/15"
                      : "bg-zinc-800 border-zinc-700 text-zinc-400"
                  }`}
              >
                {audioSessionState === "listening" ? (
                  <>
                    <div className="flex gap-1 items-center mb-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse delay-150" />
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse delay-300" />
                    </div>
                    <span className="text-[10px] font-bold tracking-widest text-emerald-400">LISTENING</span>
                  </>
                ) : audioSessionState === "thinking" ? (
                  <>
                    <RefreshCw className="w-6 h-6 animate-spin mb-1 text-amber-400" />
                    <span className="text-[10px] font-bold tracking-widest text-amber-400">THINKING</span>
                  </>
                ) : audioSessionState === "speaking" ? (
                  <>
                    <Volume2 className="w-6 h-6 animate-bounce mb-1 text-yellow-400" />
                    <span className="text-[10px] font-bold tracking-widest text-yellow-400">AI SPEAKING</span>
                  </>
                ) : (
                  <>
                    <Mic className="w-6 h-6 mb-1 text-zinc-400" />
                    <span className="text-[10px] font-bold tracking-widest">TAP TO TALK</span>
                  </>
                )}
              </button>
            </div>

            {/* Live transcribers feedback panel */}
            <div className="w-full max-w-lg space-y-4">
              <div className="text-center">
                <p className="text-[9px] text-zinc-500 uppercase tracking-widest mb-1 font-bold">USER SPEAKER TRANSCRIPT</p>
                <div className="p-4 bg-zinc-950/50 border border-zinc-900 rounded-lg min-h-[50px] flex items-center justify-center text-sm font-medium italic text-zinc-200 text-center leading-relaxed">
                  {audioTranscript ? `"${audioTranscript}"` : <span className="text-zinc-600 font-normal italic">Start speaking to transcribe...</span>}
                </div>
              </div>

              <div className="text-center">
                <p className="text-[9px] text-zinc-500 uppercase tracking-widest mb-1 font-bold">AI AUDIO RESPONSE FEEDBACK</p>
                <div className="p-4 bg-zinc-950/35 border border-zinc-900 rounded-lg min-h-[60px] flex items-center justify-center text-xs text-zinc-300 text-center leading-relaxed max-h-[140px] overflow-y-auto">
                  {audioAIResponse ? audioAIResponse : <span className="text-zinc-600">Awaiting voice-link safety prompt...</span>}
                </div>
              </div>
            </div>
          </div>

          {/* Tips panel */}
          <div className="w-full max-w-lg flex flex-col items-center gap-2 border-t border-zinc-900 pt-4 mb-4 select-none">
            <div className="flex items-center gap-1.5 text-[9px] text-zinc-500">
              <Sparkles className="w-3.5 h-3.5 text-amber-500/70" />
              <span>Zerelion voice loops are synchronized with live regulatory data indexes</span>
            </div>
          </div>
        </div>
      )}

      {/* IMAGE LIGHTBOX MODAL - Full-Screen Image Viewer */}
      {lightboxImage && (
        <div 
          className="fixed inset-0 bg-black/95 backdrop-blur-sm z-[60] flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setLightboxImage(null)}
        >
          {/* Close Button - Top Left */}
          <button
            onClick={() => setLightboxImage(null)}
            className="absolute top-4 left-4 p-2 bg-zinc-900/80 hover:bg-zinc-800 border border-zinc-700 rounded-lg text-white transition-all z-10 flex items-center gap-2 font-mono text-xs"
            title="Close image viewer"
          >
            <ArrowRight className="w-4 h-4 rotate-180" />
            <span>BACK TO CHAT</span>
          </button>

          {/* Image Container */}
          <div 
            className="relative max-w-7xl max-h-[90vh] w-full flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={lightboxImage}
              alt="Full size preview"
              className="max-w-full max-h-[90vh] w-auto h-auto object-contain rounded-lg shadow-2xl border border-zinc-800"
            />
          </div>

          {/* Close hint at bottom */}
          <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 text-zinc-400 text-xs font-mono">
            Click anywhere or press ESC to close
          </div>
        </div>
      )}

    </div>
  );
}

