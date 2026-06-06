import React, { useState, useEffect } from "react";
import { 
  Zap, 
  Activity, 
  AlertTriangle, 
  TrendingUp, 
  Flame, 
  Wind, 
  Globe2, 
  Layers 
} from "lucide-react";
import { TelemetryStats, MetalPrice } from "../types";

export function TelemetryHUD() {
  const [data, setData] = useState<TelemetryStats | null>(null);
  const [prices, setPrices] = useState<MetalPrice[]>([]);
  const [drillSpeed, setDrillSpeed] = useState<number>(310);
  const [gasLevel, setGasLevel] = useState<number>(0.22);
  const [drillPulse, setDrillPulse] = useState<boolean>(false);

  // Fetch initial telemetry state from express endpoint
  useEffect(() => {
    fetch("/api/dashboard-telemetry")
      .then((res) => {
        if (!res.ok) throw new Error("Faulty response");
        return res.json();
      })
      .then((payload) => {
        setData(payload);
        setPrices(payload.metalsPricing);
      })
      .catch((err) => {
        console.warn("Express API unreachable yet, loading local fallback telemetry stream.", err);
        // Fallback robust local default data
        const localFallback: TelemetryStats = {
          seismicAlertLevel: "Stable (1.0 Richter equivalent)",
          ventilationO2: "20.8%",
          ch4Accumulation: "0.22% (Safe Threshold)",
          shaftDepthState: "Shaft B at 480 meters - Core Drilling Status: High Quality Ore",
          recentSafetyHazards: [
            { id: "h1", location: "Sector-D Tunnel", criticalLevel: "Low", description: "Water dripping reported at roof support.", date: "Today" },
            { id: "h2", location: "Conveyor Line 4", criticalLevel: "Normal", description: "Dust collection fan cleaning scheduled.", date: "Yesterday" }
          ],
          metalsPricing: [
            { id: "coal", name: "Coking Coal", price: "248.50", unit: "USD/Ton", change: "+1.2%" },
            { id: "copper", name: "Grade A Copper", price: "8950.00", unit: "USD/Ton", change: "-0.4%" },
            { id: "iron", name: "Iron Ore (62% Fe)", price: "116.80", unit: "USD/Dry Ton", change: "+2.1%" },
            { id: "gold", name: "Refined Gold", price: "2450.00", unit: "USD/Oz", change: "+0.85%" }
          ]
        };
        setData(localFallback);
        setPrices(localFallback.metalsPricing);
      });
  }, []);



  if (!data) {
    return (
      <div className="p-4 space-y-4">
        <div className="h-24 glass-panel rounded-md flex items-center justify-center">
          <span className="text-xs font-mono alert-breath text-amber-500">SYNCHRONIZING OPERATIONS CONSOLE...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 p-3 font-mono text-xs">
      
      {/* SECTION: Operational Parameters Grid */}
      <div className="grid grid-cols-2 gap-2 text-[10px]">
        {/* Oxygen level */}
        <div className="glass-panel p-2.5 rounded-md flex flex-col justify-between border-l-2 border-l-cyan-500">
          <div className="flex items-center justify-between text-muted">
            <span>O2 CONCENTRATION</span>
            <Wind className="w-3.5 h-3.5 text-cyan-400" />
          </div>
          <div className="mt-1">
            <span className="text-sm font-bold text-active glow-text">{data.ventilationO2}</span>
            <span className="ml-1 text-[8px] text-emerald-400">DGMS CLEAR</span>
          </div>
        </div>

        {/* Methane level */}
        <div className="glass-panel p-2.5 rounded-md flex flex-col justify-between border-l-2 border-l-yellow-600">
          <div className="flex items-center justify-between text-muted">
            <span>CH4 (FIREDAMP)</span>
            <Flame className="w-3.5 h-3.5 text-amber-500" />
          </div>
          <div className="mt-1">
            <span className={`text-sm font-bold text-active ${gasLevel > 0.35 ? "text-yellow-500" : ""}`}>{gasLevel}%</span>
            <span className="ml-1 text-[8px] text-dim">{gasLevel > 0.35 ? "CAUTION" : "THRESHOLD SAFE"}</span>
          </div>
        </div>

        {/* Drill RPM */}
        <div className="glass-panel p-2.5 rounded-md flex flex-col justify-between border-l-2 border-l-yellow-500">
          <div className="flex items-center justify-between text-muted">
            <span>DRILL ROTARY SPEED</span>
            <Zap className={`w-3.5 h-3.5 ${drillPulse ? "text-yellow-500 scale-110" : "text-dim"} transition-all`} />
          </div>
          <div className="mt-1">
            <span className="text-sm font-bold text-active">{drillSpeed} RPM</span>
            <span className="ml-1 text-[8px] text-emerald-400">ACTIVE</span>
          </div>
        </div>

        {/* Seismology status */}
        <div className="glass-panel p-2.5 rounded-md flex flex-col justify-between border-l-2 border-l-emerald-500">
          <div className="flex items-center justify-between text-muted">
            <span>SEISMOLOGY METER</span>
            <Activity className="w-3.5 h-3.5 text-emerald-500" />
          </div>
          <div className="mt-1">
            <span className="text-sm font-bold text-active truncate block">{(data.seismicAlertLevel || "").split(" ")[0]}</span>
            <span className="ml-1 text-[8px] text-emerald-400">STABLE CORE</span>
          </div>
        </div>
      </div>

      {/* SECTION: Interactive Mine Depth Visualizer */}
      <div className="glass-panel p-3 rounded-md space-y-1.5 bg-gradient-to-r from-transparent to-[var(--glow-color)] transition-all">
        <div className="flex items-center justify-between mb-1.5 text-[10px] text-muted">
          <span className="flex items-center gap-1">
            <Layers className="w-3.5 h-3.5 text-amber-500" />
            ACTIVE UNDERGROUND WELLS
          </span>
          <span className="text-highlight">SHAFT B</span>
        </div>
        <div className="space-y-1">
          <div className="flex justify-between text-[10px] text-active">
            <span>Total Depth</span>
            <span>480m / 500m Limit</span>
          </div>
          {/* Custom gauge tracking */}
          <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden border border-[var(--border-color)]">
            <div className="h-full bg-amber-500 rounded-full" style={{ width: "92%" }}></div>
          </div>
          <p className="text-[9px] text-dim leading-relaxed mt-1">
            Current Layer: Siltstone and rich High-Grade Pyrite Ore formations. Drilling torque constant.
          </p>
        </div>
      </div>

      {/* SECTION: Live Metals Index Ticker */}
      <div className="glass-panel p-3 rounded-md space-y-2">
        <div className="flex items-center justify-between text-[10px] text-muted border-b border-[var(--border-color)] pb-1">
          <span className="flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5 text-yellow-500" />
            LME METALS PRICE FEED (TICK)
          </span>
          <span className="text-[9px] bg-[var(--glow-color)] px-1 rounded text-highlight">LIVE</span>
        </div>
        <div className="space-y-1.5">
          {prices.map((m) => {
            const isNegative = m.change.startsWith("-");
            return (
              <div key={m.id} className="flex justify-between items-center text-[11px]">
                <span className="text-muted font-medium">{m.name}</span>
                <div className="flex gap-2 items-center text-right font-mono">
                  <span className="text-active font-semibold">${m.price}</span>
                  <span className={`px-1 text-[9px] font-bold rounded ${isNegative ? "text-red-400 bg-red-950/40" : "text-emerald-400 bg-emerald-950/40"}`}>
                    {m.change}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* SECTION: Safety hazard telemetry warning */}
      <div className="glass-panel p-2.5 rounded-md border-l-4 border-l-orange-500 bg-orange-950/15">
        <div className="flex items-center gap-1.5 text-[10px] text-orange-400 font-bold">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          <span>DGMS COMPLIANCE ALERTS</span>
        </div>
        <div className="mt-1.5 space-y-1">
          {data.recentSafetyHazards.map((haz) => (
            <div key={haz.id} className="text-[10px] border-b border-orange-500/10 pb-1 last:border-0 last:pb-0">
              <div className="flex justify-between items-center text-active">
                <span className="font-semibold text-highlight">{haz.location}</span>
                <span className="text-[8px] bg-amber-500/10 px-1 rounded text-amber-400">{haz.criticalLevel} RISK</span>
              </div>
              <p className="text-[9px] text-muted line-clamp-1 mt-0.5">{haz.description}</p>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}
