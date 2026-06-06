import React, { useState, useEffect } from "react";
import { 
  Settings, 
  Sparkles, 
  Volume2, 
  Palette, 
  Eye, 
  Server, 
  X,
  VolumeX,
  ShieldCheck,
  Cpu,
  Database,
  CheckCircle2
} from "lucide-react";
import { AppSettings } from "../types";

interface Props {
  settings: AppSettings;
  onChange: (s: AppSettings) => void;
  onClose?: () => void;
}

interface SupabaseStatus {
  configured: boolean;
  status: string;
  loadedFromCloud: boolean;
  url: string;
  sqlTemplate: string;
}

export function SettingsHUD({ settings, onChange, onClose }: Props) {
  const [supabaseStatus, setSupabaseStatus] = useState<SupabaseStatus | null>(null);

  useEffect(() => {
    fetch("/api/database/status")
      .then((res) => {
        if (!res.ok) throw new Error("Status endpoint unavailable");
        return res.json();
      })
      .then((data) => setSupabaseStatus(data))
      .catch((err) => console.warn("Supabase status pull skipped:", err));
  }, []);
  
  const setTheme = (theme: AppSettings["theme"]) => {
    onChange({ ...settings, theme });
  };

  const setAssistantMode = (assistantMode: AppSettings["assistantMode"]) => {
    onChange({ ...settings, assistantMode });
  };

  const setAIEngine = (aiEngine: "groq" | "huggingface") => {
    onChange({ ...settings, aiEngine });
  };

  const toggleVoice = () => {
    onChange({ ...settings, voicePlayback: !settings.voicePlayback });
  };

  const toggleHUD = () => {
    onChange({ ...settings, showSensorHUD: !settings.showSensorHUD });
  };

  return (
    <div className="space-y-4 p-4 font-mono text-xs">
      {/* Title */}
      <div className="flex justify-between items-center border-b border-[var(--border-color)] pb-2 font-mono text-xs">
        <span className="text-sm font-semibold text-highlight flex items-center gap-1.5 uppercase tracking-wide">
          <Settings className="w-4 h-4 text-amber-500 animate-spin-slow" />
          SYSTEM CONFIGURATION PANEL
        </span>
        {onClose && (
          <button 
            onClick={onClose} 
            className="p-1 hover:bg-[var(--bg-tertiary)] rounded text-muted hover:text-active cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* THEME SELECTION SECTION */}
      <div className="space-y-2">
        <label className="text-[10px] text-muted font-bold block uppercase flex items-center gap-1">
          <Palette className="w-3.5 h-3.5 text-cyan-400" />
          CONSOLE DESIGN VISUAL THEME
        </label>
        <div className="grid grid-cols-2 gap-1.5 text-[10px]">
          {/* Cyber-Gold */}
          <button
            onClick={() => setTheme("cyber-gold")}
            className={`px-2 py-1.5 rounded text-left border flex items-center gap-1.5 cursor-pointer ${
              settings.theme === "cyber-gold"
                ? "bg-amber-500/10 border-amber-500 text-amber-400 font-bold"
                : "bg-[var(--bg-tertiary)] border-[var(--border-color)] text-muted hover:text-active"
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-amber-500 flex-shrink-0" />
            <span>Cyber Gold</span>
          </button>

          {/* Lava Red */}
          <button
            onClick={() => setTheme("lava-red")}
            className={`px-2 py-1.5 rounded text-left border flex items-center gap-1.5 cursor-pointer ${
              settings.theme === "lava-red"
                ? "bg-red-500/10 border-red-500 text-red-400 font-bold"
                : "bg-[var(--bg-tertiary)] border-[var(--border-color)] text-muted hover:text-active"
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-red-500 flex-shrink-0" />
            <span>Lava Red</span>
          </button>

          {/* Emerald-Green */}
          <button
            onClick={() => setTheme("emerald-green")}
            className={`px-2 py-1.5 rounded text-left border flex items-center gap-1.5 cursor-pointer ${
              settings.theme === "emerald-green"
                ? "bg-emerald-500/10 border-emerald-500 text-emerald-400 font-bold"
                : "bg-[var(--bg-tertiary)] border-[var(--border-color)] text-muted hover:text-active"
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-emerald-500 flex-shrink-0" />
            <span>Emerald Green</span>
          </button>

          {/* Deep Dark */}
          <button
            onClick={() => setTheme("deep-dark")}
            className={`px-2 py-1.5 rounded text-left border flex items-center gap-1.5 cursor-pointer ${
              settings.theme === "deep-dark"
                ? "bg-slate-500/10 border-slate-500 text-slate-100 font-bold"
                : "bg-[var(--bg-tertiary)] border-[var(--border-color)] text-muted hover:text-active"
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-slate-100 flex-shrink-0" />
            <span>Slate Blue Dark</span>
          </button>

          {/* Industrial Light */}
          <button
            onClick={() => setTheme("industrial-light")}
            className={`px-2 py-1.5 rounded text-left border col-span-2 flex items-center gap-1.5 cursor-pointer ${
              settings.theme === "industrial-light"
                ? "bg-amber-600/10 border-amber-600 text-amber-700 font-bold"
                : "bg-[var(--bg-tertiary)] border-[var(--border-color)] text-muted hover:text-active"
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-amber-600 flex-shrink-0" />
            <span>Bright Industrial Light Mode</span>
          </button>
        </div>
      </div>

      {/* INTELLIGENCE ENGINE CHANNELS */}
      <div className="space-y-2 pt-2 border-t border-[var(--border-color)] border-dashed">
        <label className="text-[10px] text-muted font-bold block uppercase flex items-center gap-1">
          <Cpu className="w-3.5 h-3.5 text-[var(--accent-color)]" />
          ACTIVE AI INTELLIGENCE ENGINE
        </label>
        <div className="grid grid-cols-2 gap-1.5 text-[10px]">
          {/* Groq Engine */}
          <button
            onClick={() => setAIEngine("groq")}
            className={`px-2 py-1.5 rounded text-left border flex flex-col cursor-pointer transition-all ${
              (settings.aiEngine || "groq") === "groq"
                ? "bg-amber-500/10 border-amber-500 text-amber-400 font-bold shadow-sm shadow-amber-500/5"
                : "bg-[var(--bg-tertiary)] border-[var(--border-color)] text-muted hover:text-active"
            }`}
          >
            <span className="font-bold">Groq AI Engine</span>
            <span className="text-[8.5px] text-dim font-normal mt-0.5 leading-normal">Llama-3 70B & secondary failover active</span>
          </button>

          {/* Hugging Face Engine */}
          <button
            onClick={() => setAIEngine("huggingface")}
            className={`px-2 py-1.5 rounded text-left border flex flex-col cursor-pointer transition-all ${
              settings.aiEngine === "huggingface"
                ? "bg-pink-500/10 border-pink-500 text-pink-400 font-bold shadow-sm shadow-pink-500/5"
                : "bg-[var(--bg-tertiary)] border-[var(--border-color)] text-muted hover:text-active"
            }`}
          >
            <span className="font-bold">Hugging Face API</span>
            <span className="text-[8.5px] text-dim font-normal mt-0.5 leading-normal">Mistral-7B custom inference pipeline</span>
          </button>
        </div>
      </div>

      {/* INDEPENDENT PERSONALITY MODES */}
      <div className="space-y-2 pt-2 border-t border-[var(--border-color)] border-dashed">
        <label className="text-[10px] text-muted font-bold block uppercase flex items-center gap-1">
          <Sparkles className="w-3.5 h-3.5 text-yellow-500" />
          GEO-AI INTELLIGENCE PERSONALITY
        </label>
        <div className="space-y-1.5 text-[10px]">
          {[
            { mode: "Hologram Geology-AI", desc: "Interactive mineral analysis and chemistry calculations." },
            { mode: "Rigid DGMS Auditor", desc: "Strict compliance, gas checks, law codes enforcement focus." },
            { mode: "Operation Lead Chat", desc: "Operational drilling, shift timelines, rig load recommendations." }
          ].map((item) => {
            const isSel = settings.assistantMode === item.mode;
            return (
              <button
                key={item.mode}
                onClick={() => setAssistantMode(item.mode as AppSettings["assistantMode"])}
                className={`w-full p-2 text-left rounded border flex flex-col cursor-pointer transition-all ${
                  isSel
                    ? "bg-yellow-500/15 border-yellow-500 text-yellow-500"
                    : "bg-[var(--bg-tertiary)] border-[var(--border-color)] text-muted hover:text-active"
                }`}
              >
                <span className="font-bold">{item.mode}</span>
                <span className="text-[8.5px] text-dim font-normal mt-0.5">{item.desc}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* SUPABASE SECURE PERSISTENT SYNC STATUS */}
      <div className="space-y-2 pt-2 border-t border-[var(--border-color)] border-dashed">
        <label className="text-[10px] text-muted font-bold block uppercase flex items-center gap-1">
          <Database className="w-3.5 h-3.5 text-indigo-400" />
          SUPABASE SECURE CLOUD SYNC
        </label>

        {supabaseStatus ? (
          <div className="p-2.5 bg-zinc-950/40 border border-[var(--border-color)] rounded space-y-2 text-[10px]">
            <div className="flex justify-between items-center gap-2">
              <span className="text-muted">Cloud Status:</span>
              <span className={`px-1.5 py-0.5 rounded text-[8.5px] font-bold text-center block ${
                supabaseStatus.configured && !supabaseStatus.status.toLowerCase().includes("not found") && !supabaseStatus.status.toLowerCase().includes("error") && !supabaseStatus.status.toLowerCase().includes("disconnected")
                  ? "bg-emerald-950/40 text-emerald-400 border border-emerald-500/20" 
                  : "bg-amber-950/40 text-amber-400 border border-amber-500/20"
              }`}>
                {supabaseStatus.status}
              </span>
            </div>

            {supabaseStatus.url && (
              <div className="text-[8.5px] text-dim truncate max-w-full">
                Endpoint: <span className="text-cyan-400">{supabaseStatus.url}</span>
              </div>
            )}

            {supabaseStatus.status.includes("Table 'zerelion_workspace' not found") && (
              <div className="pt-2 border-t border-[var(--border-color)] border-dotted space-y-1">
                <span className="text-amber-400 font-semibold block text-[8px] uppercase">Database Setup Required:</span>
                <p className="text-dim text-[8.5px] leading-relaxed">
                  Run this SQL in your Supabase SQL Editor to enable real-time durable backups:
                </p>
                <pre className="p-1.5 bg-zinc-950 text-cyan-400 rounded text-[7.5px] overflow-x-auto whitespace-pre font-mono border border-zinc-900">
                  {supabaseStatus.sqlTemplate}
                </pre>
              </div>
            )}

            {supabaseStatus.configured && !supabaseStatus.status.includes("not found") && !supabaseStatus.status.includes("error") && (
              <div className="text-[8.5px] text-emerald-400 flex items-center gap-1 mt-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>All telemetry sessions and logs fully synced to Supabase!</span>
              </div>
            )}
          </div>
        ) : (
          <div className="p-2 text-center text-[9px] text-dim animate-pulse">
            Connecting to Sync Engine...
          </div>
        )}
      </div>

      {/* AUDIO VOICE TOGGLES */}
      <div className="space-y-2 pt-2 border-t border-[var(--border-color)] border-dashed">
        <label className="text-[10px] text-muted font-bold block uppercase flex items-center gap-1 mb-2">
          <Eye className="w-3.5 h-3.5 text-lime-400" />
          HARDWARE & COMPONENT TOGGLES
        </label>
        
        <div className="space-y-2">
          {/* Voice synthesis checkbox */}
          <div className="flex items-center justify-between">
            <div className="flex flex-col">
              <span className="font-bold flex items-center gap-1 text-[11px]">
                {settings.voicePlayback ? <Volume2 className="w-3.5 h-3.5 text-emerald-400" /> : <VolumeX className="w-3.5 h-3.5 text-red-400" />}
                Speech Synthesis Speaker
              </span>
              <span className="text-[9px] text-dim">Generate AI voice response out-of-browser.</span>
            </div>
            <button
              onClick={toggleVoice}
              className={`w-9 h-5 rounded-full p-0.5 transition-all cursor-pointer ${
                settings.voicePlayback ? "bg-emerald-500 text-right" : "bg-zinc-700 text-left"
              }`}
            >
              <div className="w-4 h-4 bg-white rounded-full inline-block" />
            </button>
          </div>

          {/* Sensor Telemetry panel visibility toggle */}
          <div className="flex items-center justify-between">
            <div className="flex flex-col">
              <span className="font-bold flex items-center gap-1 text-[11px]">
                <Server className="w-3.5 h-3.5 text-cyan-400" />
                Live Sensor HUD HUD
              </span>
              <span className="text-[9px] text-dim">Display real-time drills & gas telemetry on right rail.</span>
            </div>
            <button
              onClick={toggleHUD}
              className={`w-9 h-5 rounded-full p-0.5 transition-all cursor-pointer ${
                settings.showSensorHUD ? "bg-emerald-500 text-right" : "bg-zinc-700 text-left"
              }`}
            >
              <div className="w-4 h-4 bg-white rounded-full inline-block" />
            </button>
          </div>
        </div>
      </div>

      {/* DGMS SIGN OFF SECURITY SUMMARY */}
      <div className="p-2.5 bg-zinc-950/40 rounded border border-zinc-800 text-[10px] space-y-1 mt-2.5">
        <span className="font-bold text-active flex items-center gap-1">
          <ShieldCheck className="w-3.5 h-3.5 text-amber-500" />
          DGMS SECURITY ASSURED
        </span>
        <p className="text-dim leading-relaxed">
          Zerelion executes encrypted token parsing. Regulatory safety templates are bound inside local containers. Full sandboxing active.
        </p>
      </div>

    </div>
  );
}
