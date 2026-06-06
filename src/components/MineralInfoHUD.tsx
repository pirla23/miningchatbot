import React, { useState } from "react";
import { Info, ShieldAlert, Award, Compass, DollarSign, Database } from "lucide-react";
import { mineralCatalog } from "../data";
import { MineralInfo } from "../types";

interface Props {
  onSelectPrompt: (prompt: string) => void;
}

export function MineralInfoHUD({ onSelectPrompt }: Props) {
  const [selected, setSelected] = useState<MineralInfo>(mineralCatalog[0]);

  return (
    <div className="space-y-3 p-3 text-xs font-mono">
      {/* Title */}
      <h3 className="text-[10px] text-muted border-b border-[var(--border-color)] pb-1 flex items-center gap-1.5 uppercase font-semibold">
        <Database className="w-3.5 h-3.5 text-amber-500" />
        Mineralogical Research Index
      </h3>

      {/* Select buttons for mineral catalog list */}
      <div className="flex flex-wrap gap-1">
        {mineralCatalog.map((m) => {
          const isSel = m.name === selected.name;
          return (
            <button
              key={m.name}
              onClick={() => setSelected(m)}
              className={`px-2 py-1 text-[10px] rounded transition-all cursor-pointer font-semibold ${
                isSel
                  ? "bg-amber-500 text-bg-primary font-bold shadow-md shadow-amber-500/10"
                  : "bg-[var(--bg-tertiary)] text-muted hover:text-active hover:bg-[var(--border-color)]"
              }`}
            >
              {m.name}
            </button>
          );
        })}
      </div>

      {/* Primary detail review panel */}
      <div className="glass-panel p-3 rounded-md space-y-2.5 transition-all text-[11px] relative overflow-hidden bg-gradient-to-br from-transparent via-transparent to-[var(--glow-color)]">
        {/* Abstract design absolute shadow background color icon */}
        <div 
          className="absolute right-[-10px] bottom-[-10px] opacity-10 font-bold text-6xl"
          style={{ color: selected.colorHex }}
        >
          {selected.formula}
        </div>

        {/* Mineral Header info */}
        <div className="flex items-center justify-between">
          <span className="text-sm font-bold text-active tracking-tight glow-text flex items-center gap-1.5">
            <span 
              className="w-2.5 h-2.5 rounded-full inline-block animate-pulse shrink-0" 
              style={{ backgroundColor: selected.colorHex }} 
            />
            {selected.name}
          </span>
          <span className="px-1.5 py-0.5 bg-[var(--bg-tertiary)] text-[9px] font-bold rounded text-highlight uppercase border border-[var(--border-color)]">
            {selected.formula}
          </span>
        </div>

        {/* Mineral summary tags layout */}
        <div className="grid grid-cols-2 gap-1.5 text-[9px] text-muted border-b border-[var(--border-color)] pb-2">
          <div className="flex items-center gap-1">
            <Compass className="w-3 h-3 text-cyan-400 shrink-0" />
            <span>SYS: <b>{selected.system}</b></span>
          </div>
          <div className="flex items-center gap-1">
            <Award className="w-3 h-3 text-yellow-500 shrink-0" />
            <span>RARITY: <b>{selected.rarity}</b></span>
          </div>
          <div className="flex items-center gap-1 col-span-2">
            <DollarSign className="w-3 h-3 text-emerald-400 shrink-0" />
            <span>MARKET VALUE: <b className="text-emerald-400 font-semibold">{selected.marketPrice}</b></span>
          </div>
        </div>

        {/* Text paragraph */}
        <div className="space-y-1">
          <span className="text-[9px] text-dim font-bold block uppercase">Physical & Industrial Profile:</span>
          <p className="text-muted leading-relaxed text-[10px]">
            {selected.description}
          </p>
        </div>

        {/* Compliance Safety Notice Callout */}
        <div className="p-2 bg-red-950/20 border border-red-500/25 rounded text-[10px] space-y-1">
          <div className="flex items-center gap-1 text-red-400 font-bold uppercase text-[9px]">
            <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
            <span>DGMS OCCUPATIONAL SAFETY CHECKS</span>
          </div>
          <p className="text-red-300 leading-normal text-[9.5px]">
            {selected.safetyCheck}
          </p>
        </div>

        {/* Quick Action prompts triggers */}
        <div className="mt-1 pt-2 border-t border-[var(--border-color)]">
          <button
            onClick={() => onSelectPrompt(`Generate a DGMS compliance clearance safety guidelines checklist for mining and crushing ${selected.name} minerals (${selected.formula}) in a shaft at 480 meters. Reference required safety tools and gas thresholds.`)}
            className="w-full py-1 bg-[var(--bg-tertiary)] hover:bg-[var(--border-color)] text-highlight text-[9.5px] rounded font-semibold transition-all flex items-center justify-center gap-1.5"
          >
            <Info className="w-3 h-3 shrink-0" />
            <span>Consult AI for {selected.name} direct guidelines</span>
          </button>
        </div>
      </div>
    </div>
  );
}
