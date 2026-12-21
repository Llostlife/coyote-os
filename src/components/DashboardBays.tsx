import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Crosshair,
  Gauge,
  Radio,
  Radar,
  ShieldAlert,
  Terminal,
  Volume2,
  Play,
  Square,
} from 'lucide-react';
import {
  BogeyTarget,
  FactionTheme,
  LeftBayMode,
  RADIO_STATIONS,
  RightBayMode,
  TerminalEntry,
} from '../types';
import { synthEngine } from '../audio/synthEngine';

interface LeftBayProps {
  mode: LeftBayMode;
  onChangeMode: (m: LeftBayMode) => void;
  poweredOn: boolean;
  speedMph: number;
  overdrive: boolean;
  radarPulseTick: number;
  bogeys: BogeyTarget[];
  lockedTargetId: string | null;
  theme: FactionTheme;
}

export const LeftDashboardBay: React.FC<LeftBayProps> = ({
  mode,
  onChangeMode,
  poweredOn,
  speedMph,
  overdrive,
  radarPulseTick,
  bogeys,
  lockedTargetId,
  theme,
}) => {
  const [swapKey, setSwapKey] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const handleSwap = (next: LeftBayMode, e: React.MouseEvent<HTMLButtonElement>) => {
    e.currentTarget.blur();
    if (next === mode) return;
    synthEngine.playSwitchToggle();
    setSwapKey((k) => k + 1);
    onChangeMode(next);
  };

  // Live sweeping LIDAR canvas
  useEffect(() => {
    if (mode !== 'radar' || !poweredOn) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let angle = 0;

    const draw = () => {
      raf = requestAnimationFrame(draw);
      const w = canvas.width;
      const h = canvas.height;
      const cx = w / 2;
      const cy = h / 2;
      const maxR = Math.min(cx, cy) - 10;

      ctx.fillStyle = 'rgba(7, 9, 14, 0.28)';
      ctx.fillRect(0, 0, w, h);

      // Range rings
      ctx.strokeStyle = theme.border;
      ctx.lineWidth = 1;
      [0.33, 0.66, 1].forEach((frac) => {
        ctx.beginPath();
        ctx.arc(cx, cy, maxR * frac, 0, Math.PI * 2);
        ctx.stroke();
      });

      // Crosshairs
      ctx.beginPath();
      ctx.moveTo(cx - maxR, cy);
      ctx.lineTo(cx + maxR, cy);
      ctx.moveTo(cx, cy - maxR);
      ctx.lineTo(cx, cy + maxR);
      ctx.stroke();

      // Rotating sweep wedge
      angle = (angle + 0.045) % (Math.PI * 2);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, maxR);
      grad.addColorStop(0, theme.glow);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, maxR, -0.45, 0);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = theme.primary;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(maxR, 0);
      ctx.stroke();
      ctx.restore();

      // Plot bogeys
      bogeys.forEach((b) => {
        const rad = ((b.bearing - 90) * Math.PI) / 180;
        const distNorm = Math.min(0.92, b.distanceKm / 6);
        const bx = cx + Math.cos(rad) * maxR * distNorm;
        const by = cy + Math.sin(rad) * maxR * distNorm;
        const isLocked = b.id === lockedTargetId;

        ctx.fillStyle = isLocked ? '#ef4444' : theme.secondary;
        ctx.beginPath();
        ctx.arc(bx, by, isLocked ? 4.5 : 3, 0, Math.PI * 2);
        ctx.fill();

        if (isLocked) {
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(bx - 7, by - 7, 14, 14);
        }
      });
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [mode, poweredOn, theme, bogeys, lockedTargetId, radarPulseTick]);

  const rpm = Math.min(8200, Math.round(1400 + speedMph * 29 + (overdrive ? 950 : 0)));
  const gear = speedMph < 30 ? '1' : speedMph < 65 ? '2' : speedMph < 105 ? '3' : speedMph < 150 ? '4' : speedMph < 195 ? '5' : '6';
  const arcPct = Math.min(1, rpm / 8500);
  const arcLen = 251.2;

  return (
    <div
      className="coyote-chamfer flex flex-col h-full bg-[#0b0e15]/95 border p-2.5"
      style={{ borderColor: poweredOn ? theme.border : 'rgba(51,65,85,0.45)' }}
    >
      {/* Bay Header Tabs */}
      <div className="flex items-center justify-between border-b border-white/10 pb-1.5 mb-2">
        <span className="font-mono text-[10px] tracking-[0.2em] text-slate-400">
          BAY-L // MODULAR
        </span>
        <div className="flex gap-1">
          {(
            [
              { id: 'radar', label: 'RADAR', Icon: Radar },
              { id: 'cluster', label: 'CLUSTER', Icon: Gauge },
              { id: 'diagnostics', label: 'DIAG', Icon: ShieldAlert },
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = mode === id;
            return (
              <button
                key={id}
                type="button"
                onClick={(e) => handleSwap(id, e)}
                className="px-2 py-0.5 font-mono text-[10px] tracking-wider flex items-center gap-1 border transition-colors"
                style={{
                  borderColor: active ? theme.primary : 'rgba(148,163,184,0.2)',
                  backgroundColor: active ? theme.bgTint : 'transparent',
                  color: active ? theme.secondary : '#94a3b8',
                }}
              >
                <Icon className="w-3 h-3" />
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Bay Body */}
      <div key={swapKey} className="bay-swap-anim flex-1 min-h-0 flex flex-col justify-center">
        {!poweredOn ? (
          <div className="text-center font-mono text-[11px] text-slate-600 tracking-widest">
            [ BAY OFFLINE ]
          </div>
        ) : mode === 'radar' ? (
          <div className="flex flex-col items-center justify-between h-full">
            <canvas
              ref={canvasRef}
              width={220}
              height={176}
              className="w-full max-w-[220px] h-[165px] rounded-sm"
            />
            <div className="w-full flex justify-between font-mono text-[10px] text-slate-400 pt-1 border-t border-white/10">
              <span>CONTACTS: {bogeys.length}</span>
              <span style={{ color: theme.primary }}>RANGE: 6.0 KM</span>
            </div>
          </div>
        ) : mode === 'cluster' ? (
          <div className="flex flex-col items-center justify-between h-full py-1">
            <div className="relative w-44 h-28 flex items-center justify-center">
              <svg viewBox="0 0 180 110" className="w-full h-full">
                <path
                  d="M 20 95 A 70 70 0 0 1 160 95"
                  fill="none"
                  stroke="rgba(148,163,184,0.18)"
                  strokeWidth="10"
                  strokeLinecap="round"
                />
                <path
                  d="M 20 95 A 70 70 0 0 1 160 95"
                  fill="none"
                  stroke={overdrive ? '#ef4444' : theme.primary}
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={arcLen}
                  strokeDashoffset={arcLen * (1 - arcPct)}
                />
              </svg>
              <div className="absolute bottom-1 text-center">
                <div className="font-display text-3xl font-black leading-none text-white">
                  {Math.round(speedMph)}
                </div>
                <div className="font-mono text-[10px] tracking-[0.2em] text-slate-400">
                  MPH // GEAR {gear}
                </div>
              </div>
            </div>

            <div className="w-full grid grid-cols-3 gap-1.5 font-mono text-[10px]">
              <div className="bg-black/45 border border-white/10 p-1.5 text-center">
                <div className="text-slate-500">RPM</div>
                <div style={{ color: theme.secondary }} className="font-bold">
                  {rpm}
                </div>
              </div>
              <div className="bg-black/45 border border-white/10 p-1.5 text-center">
                <div className="text-slate-500">BOOST</div>
                <div className="font-bold text-emerald-400">
                  {overdrive ? '24.8 PSI' : '11.2 PSI'}
                </div>
              </div>
              <div className="bg-black/45 border border-white/10 p-1.5 text-center">
                <div className="text-slate-500">CHOOH2</div>
                <div style={{ color: theme.primary }} className="font-bold">
                  94%
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-3 h-full px-1">
            {/* Top-down Armored Nomad Chassis SVG */}
            <svg viewBox="0 0 110 175" className="h-[168px] w-24 shrink-0">
              <polygon
                points="32,14 78,14 90,42 90,140 76,162 34,162 20,140 20,42"
                fill={theme.bgTint}
                stroke={theme.primary}
                strokeWidth="2"
              />
              <rect x="33" y="42" width="44" height="34" fill="rgba(0,0,0,0.6)" stroke={theme.secondary} strokeWidth="1.2" />
              <rect x="36" y="88" width="38" height="44" fill="rgba(0,0,0,0.45)" stroke={theme.primary} strokeWidth="1" strokeDasharray="3 2" />
              <rect x="11" y="34" width="7" height="28" fill={theme.primary} />
              <rect x="92" y="34" width="7" height="28" fill={theme.primary} />
              <rect x="11" y="114" width="7" height="28" fill={theme.primary} />
              <rect x="92" y="114" width="7" height="28" fill={theme.primary} />
            </svg>
            <div className="flex-1 space-y-2 font-mono text-[10px]">
              <div className="flex items-center gap-1.5 text-emerald-400 font-bold">
                <Activity className="w-3.5 h-3.5" />
                ALL SYSTEMS NOMINAL
              </div>
              {[
                ['FRONT ARMOR', '98%'],
                ['CRYSTALDOME', '100%'],
                ['SUSPENSION', '95%'],
                ['THERMAL CORE', overdrive ? '91°C' : '64°C'],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between border-b border-white/10 pb-0.5">
                  <span className="text-slate-400">{k}</span>
                  <span style={{ color: theme.secondary }} className="font-bold">
                    {v}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

interface RightBayProps {
  mode: RightBayMode;
  onChangeMode: (m: RightBayMode) => void;
  poweredOn: boolean;
  theme: FactionTheme;
  logs: TerminalEntry[];
  inputBuffer: string;
  radioPlaying: boolean;
  stationIdx: number;
  radioVolume: number;
  onToggleRadio: () => void;
  onSelectStation: (idx: number) => void;
  onChangeVolume: (vol: number) => void;
  bogeys: BogeyTarget[];
  lockedTargetId: string | null;
  onLockTarget: (id: string) => void;
}

export const RightDashboardBay: React.FC<RightBayProps> = ({
  mode,
  onChangeMode,
  poweredOn,
  theme,
  logs,
  inputBuffer,
  radioPlaying,
  stationIdx,
  radioVolume,
  onToggleRadio,
  onSelectStation,
  onChangeVolume,
  bogeys,
  lockedTargetId,
  onLockTarget,
}) => {
  const [swapKey, setSwapKey] = useState(0);
  const [spectrum, setSpectrum] = useState<number[]>(new Array(16).fill(8));
  const logEndRef = useRef<HTMLDivElement | null>(null);

  const handleSwap = (next: RightBayMode, e: React.MouseEvent<HTMLButtonElement>) => {
    e.currentTarget.blur();
    if (next === mode) return;
    synthEngine.playSwitchToggle();
    setSwapKey((k) => k + 1);
    onChangeMode(next);
  };

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs, mode]);

  useEffect(() => {
    if (mode !== 'radio' || !poweredOn) return;
    const id = window.setInterval(() => {
      setSpectrum(synthEngine.getSpectrumData());
    }, 65);
    return () => clearInterval(id);
  }, [mode, poweredOn, radioPlaying]);

  const currentStation = RADIO_STATIONS[stationIdx];

  return (
    <div
      className="coyote-chamfer flex flex-col h-full bg-[#0b0e15]/95 border p-2.5"
      style={{ borderColor: poweredOn ? theme.border : 'rgba(51,65,85,0.45)' }}
    >
      {/* Bay Header Tabs */}
      <div className="flex items-center justify-between border-b border-white/10 pb-1.5 mb-2">
        <span className="font-mono text-[10px] tracking-[0.2em] text-slate-400">
          BAY-R // COMMS
        </span>
        <div className="flex gap-1">
          {(
            [
              { id: 'terminal', label: 'TERM', Icon: Terminal },
              { id: 'radio', label: 'RADIO', Icon: Radio },
              { id: 'target', label: 'TARGET', Icon: Crosshair },
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = mode === id;
            return (
              <button
                key={id}
                type="button"
                onClick={(e) => handleSwap(id, e)}
                className="px-2 py-0.5 font-mono text-[10px] tracking-wider flex items-center gap-1 border transition-colors"
                style={{
                  borderColor: active ? theme.primary : 'rgba(148,163,184,0.2)',
                  backgroundColor: active ? theme.bgTint : 'transparent',
                  color: active ? theme.secondary : '#94a3b8',
                }}
              >
                <Icon className="w-3 h-3" />
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Bay Body */}
      <div key={swapKey} className="bay-swap-anim flex-1 min-h-0 flex flex-col">
        {!poweredOn ? (
          <div className="m-auto font-mono text-[11px] text-slate-600 tracking-widest">
            [ BAY OFFLINE ]
          </div>
        ) : mode === 'terminal' ? (
          <div className="flex flex-col h-full min-h-0 font-mono text-[11px]">
            <div className="cyber-scroll flex-1 overflow-y-auto space-y-1 pr-1">
              {logs.map((entry) => (
                <div key={entry.id} className="leading-snug break-words">
                  <span className="text-slate-600 mr-1.5">[{entry.time}]</span>
                  <span
                    className={
                      entry.type === 'err'
                        ? 'text-red-400'
                        : entry.type === 'warn'
                        ? 'text-amber-300'
                        : entry.type === 'ok'
                        ? 'text-emerald-400'
                        : entry.type === 'cmd'
                        ? 'text-white font-bold'
                        : 'text-slate-300'
                    }
                  >
                    {entry.text}
                  </span>
                </div>
              ))}
              <div ref={logEndRef} />
            </div>

            {/* Active Command Line Prompt */}
            <div
              className="mt-1.5 pt-1.5 border-t flex items-center gap-1.5 text-xs"
              style={{ borderColor: theme.border }}
            >
              <span style={{ color: theme.primary }} className="font-bold">
                COYOTE&gt;
              </span>
              <span className="text-white tracking-wider truncate">{inputBuffer}</span>
              <span
                className="inline-block w-2 h-3.5 animate-pulse"
                style={{ backgroundColor: theme.primary }}
              />
            </div>
          </div>
        ) : mode === 'radio' ? (
          <div className="flex flex-col justify-between h-full">
            <div className="flex items-center justify-between bg-black/50 border border-white/10 px-2.5 py-1.5">
              <div>
                <div style={{ color: theme.primary }} className="font-display text-sm font-bold">
                  {currentStation.freq} // {currentStation.name}
                </div>
                <div className="font-mono text-[10px] text-slate-400">
                  {currentStation.genre} &bull; {currentStation.bpm} BPM
                </div>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleRadio();
                }}
                className="px-2.5 py-1.5 border font-mono text-[10px] flex items-center gap-1"
                style={{
                  borderColor: theme.primary,
                  backgroundColor: radioPlaying ? theme.bgTint : 'transparent',
                  color: theme.secondary,
                }}
              >
                {radioPlaying ? <Square className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                {radioPlaying ? 'STOP' : 'PLAY'}
              </button>
            </div>

            {/* Live Spectrum Bars */}
            <div className="flex items-end justify-between gap-1 h-16 px-1 my-1">
              {spectrum.map((val, idx) => (
                <div
                  key={idx}
                  className="flex-1 rounded-t-sm transition-all duration-75"
                  style={{
                    height: `${Math.max(8, val)}%`,
                    backgroundColor: idx % 3 === 0 ? theme.secondary : theme.primary,
                    opacity: radioPlaying ? 0.9 : 0.25,
                  }}
                />
              ))}
            </div>

            {/* Station Presets + Volume */}
            <div className="space-y-1.5">
              <div className="grid grid-cols-3 gap-1">
                {RADIO_STATIONS.map((st, idx) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onSelectStation(idx);
                    }}
                    className="py-1 font-mono text-[10px] border truncate px-1"
                    style={{
                      borderColor: stationIdx === idx ? theme.primary : 'rgba(148,163,184,0.2)',
                      backgroundColor: stationIdx === idx ? theme.bgTint : 'transparent',
                      color: stationIdx === idx ? theme.secondary : '#94a3b8',
                    }}
                  >
                    {st.freq}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2 font-mono text-[10px] text-slate-400">
                <Volume2 className="w-3.5 h-3.5" style={{ color: theme.primary }} />
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={radioVolume}
                  onChange={(e) => onChangeVolume(parseFloat(e.target.value))}
                  className="w-full accent-amber-500 h-1 bg-slate-800 rounded cursor-pointer"
                />
                <span>{Math.round(radioVolume * 100)}%</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="cyber-scroll flex-1 overflow-y-auto space-y-1.5 pr-1 font-mono text-[10px]">
            {bogeys.map((b) => {
              const locked = b.id === lockedTargetId;
              return (
                <div
                  key={b.id}
                  className="p-1.5 border bg-black/45 flex items-center justify-between gap-2"
                  style={{
                    borderColor: locked ? '#ef4444' : 'rgba(148,163,184,0.2)',
                  }}
                >
                  <div className="min-w-0">
                    <div className="text-white font-bold truncate">{b.callsign}</div>
                    <div className="text-slate-400">
                      {b.distanceKm} KM &bull; BRG {b.bearing}° &bull;{' '}
                      <span
                        className={
                          b.threat === 'CRITICAL'
                            ? 'text-red-400'
                            : b.threat === 'HIGH'
                            ? 'text-amber-400'
                            : 'text-cyan-400'
                        }
                      >
                        {b.threat}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onLockTarget(b.id);
                    }}
                    className="px-2 py-1 border shrink-0 font-bold"
                    style={{
                      borderColor: locked ? '#ef4444' : theme.primary,
                      backgroundColor: locked ? 'rgba(239,68,68,0.2)' : theme.bgTint,
                      color: locked ? '#fca5a5' : theme.secondary,
                    }}
                  >
                    {locked ? 'LOCKED' : 'LOCK'}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
