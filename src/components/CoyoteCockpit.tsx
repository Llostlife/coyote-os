import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  CloudRain,
  EyeOff,
  Flame,
  Power,
  Radar,
  Volume2,
  Zap,
} from 'lucide-react';
import {
  FACTION_THEMES,
  FactionId,
  INITIAL_BOGEYS,
  LeftBayMode,
  RADIO_STATIONS,
  RightBayMode,
  SwitchProfile,
  TerminalEntry,
} from '../types';
import { synthEngine } from '../audio/synthEngine';
import { CrystalDomeCanvas } from './CrystalDomeCanvas';
import { LeftDashboardBay, RightDashboardBay } from './DashboardBays';
import { CyberdeckKeyboard } from './CyberdeckKeyboard';

const timeStamp = () => {
  const d = new Date();
  return d.toTimeString().slice(0, 8);
};

export const CoyoteCockpit: React.FC = () => {
  const [poweredOn, setPoweredOn] = useState(false);
  const [faction, setFaction] = useState<FactionId>('aldecaldos');
  const [leftBay, setLeftBay] = useState<LeftBayMode>('radar');
  const [rightBay, setRightBay] = useState<RightBayMode>('terminal');
  const [switchProfile, setSwitchProfile] = useState<SwitchProfile>('thock');

  const [overdrive, setOverdrive] = useState(false);
  const [rain, setRain] = useState(false);
  const [stealth, setStealth] = useState(false);
  const [empActive, setEmpActive] = useState(false);
  const [radarPulseTick, setRadarPulseTick] = useState(0);
  const [speedMph, setSpeedMph] = useState(0);

  const [radioPlaying, setRadioPlaying] = useState(false);
  const [stationIdx, setStationIdx] = useState(0);
  const [radioVolume, setRadioVolume] = useState(0.35);

  const [lockedTargetId, setLockedTargetId] = useState<string | null>(null);
  const [pressedCodes, setPressedCodes] = useState<Set<string>>(new Set());

  const [inputBuffer, setInputBuffer] = useState('');
  const [cmdHistory, setCmdHistory] = useState<string[]>([]);
  const [historyIdx, setHistoryIdx] = useState(-1);
  const logIdRef = useRef(1);

  const [logs, setLogs] = useState<TerminalEntry[]>([
    {
      id: 0,
      type: 'sys',
      text: 'COYOTE // OS v2.4 KERNEL READY — TYPE "help" FOR DAEMONS',
      time: timeStamp(),
    },
  ]);

  const theme = FACTION_THEMES[faction];

  const pushLog = useCallback((type: TerminalEntry['type'], text: string) => {
    logIdRef.current += 1;
    setLogs((prev) => [...prev.slice(-40), { id: logIdRef.current, type, text, time: timeStamp() }]);
  }, []);

  // Smooth speed simulation & RPM audio tracking
  useEffect(() => {
    const targetSpeed = !poweredOn ? 0 : overdrive ? 228 : stealth ? 54 : 112;
    const id = window.setInterval(() => {
      setSpeedMph((curr) => {
        const next = curr + (targetSpeed - curr) * 0.14;
        const wobble = poweredOn ? Math.sin(performance.now() * 0.004) * 1.4 : 0;
        const val = Math.max(0, next + wobble);
        if (poweredOn) {
          synthEngine.updateEngineRpm(val, overdrive, stealth);
        }
        return val;
      });
    }, 60);
    return () => clearInterval(id);
  }, [poweredOn, overdrive, stealth]);

  const bootRig = useCallback(() => {
    setPoweredOn(true);
    synthEngine.playBootSequence();
    pushLog('ok', 'IGNITION ENGAGED // CHOOH2 TURBINE ONLINE');
    pushLog('sys', 'CRYSTALDOME OPTICS CALIBRATED — WELCOME BACK, CHOOM.');
  }, [pushLog]);

  const shutdownRig = useCallback(() => {
    setPoweredOn(false);
    setOverdrive(false);
    setRadioPlaying(false);
    synthEngine.playShutdownSequence();
    pushLog('warn', 'POWERING DOWN RIG — CRYSTALDOME SHUTTERS LOCKED.');
  }, [pushLog]);

  const triggerRadarScan = useCallback(() => {
    synthEngine.playRadarPing();
    setRadarPulseTick((t) => t + 1);
    setLeftBay('radar');
    pushLog('ok', `LIDAR SWEEP COMPLETE — ${INITIAL_BOGEYS.length} CONTACTS IN SECTOR 09`);
  }, [pushLog]);

  const triggerEmp = useCallback(() => {
    synthEngine.playEmpBlast();
    setEmpActive(true);
    pushLog('warn', 'EMP COUNTERMEASURE DISCHARGED — OPTICS REBOOTING...');
    window.setTimeout(() => {
      setEmpActive(false);
      pushLog('ok', 'CRYSTALDOME STABILIZED.');
    }, 1500);
  }, [pushLog]);

  const executeCommand = useCallback(
    (raw: string) => {
      const cmd = raw.trim().toLowerCase();
      if (!cmd) return;

      pushLog('cmd', `> ${cmd}`);
      setCmdHistory((h) => [cmd, ...h.slice(0, 24)]);
      setHistoryIdx(-1);

      switch (cmd) {
        case 'help':
          pushLog(
            'sys',
            'CMDS: overdrive | cruise | scan | emp | rain | stealth | radio | aldecaldos | arasaka | netrunner | thock | clicky | retro | status | cls | shutdown'
          );
          break;
        case 'overdrive':
        case 'nitro':
        case 'boost':
          setOverdrive(true);
          setStealth(false);
          synthEngine.playSwitchToggle();
          pushLog('ok', 'OVERDRIVE ENGAGED // CHOOH2 INJECTORS AT 100% — 228 MPH');
          break;
        case 'cruise':
        case 'normal':
          setOverdrive(false);
          setStealth(false);
          synthEngine.playSwitchToggle();
          pushLog('ok', 'CRUISE SPEED RESTORED.');
          break;
        case 'scan':
        case 'ping':
        case 'radar':
          triggerRadarScan();
          break;
        case 'emp':
          triggerEmp();
          break;
        case 'rain':
        case 'weather':
          setRain((r) => {
            const next = !r;
            pushLog('ok', next ? 'ACID RAIN FRONT DETECTED.' : 'BADLANDS SKIES CLEARED.');
            return next;
          });
          synthEngine.playSwitchToggle();
          break;
        case 'stealth':
          setStealth((s) => {
            const next = !s;
            if (next) setOverdrive(false);
            pushLog('ok', next ? 'STEALTH RUNNING // THERMAL SIGNATURE MASKED.' : 'STEALTH DISENGAGED.');
            return next;
          });
          synthEngine.playSwitchToggle();
          break;
        case 'radio':
          setRightBay('radio');
          setRadioPlaying((p) => {
            const next = !p;
            if (next) synthEngine.startRadio(stationIdx);
            else synthEngine.stopRadio();
            pushLog('ok', next ? `TUNED TO ${RADIO_STATIONS[stationIdx].name}` : 'RADIO MUTED.');
            return next;
          });
          break;
        case 'aldecaldos':
        case 'aldecados':
        case 'nomad':
          setFaction('aldecaldos');
          synthEngine.playSwitchToggle();
          pushLog('ok', 'CHASSIS KIT LOADED: ALDECALDOS NOMAD.');
          break;
        case 'arasaka':
        case 'corpo':
          setFaction('arasaka');
          synthEngine.playSwitchToggle();
          pushLog('ok', 'CHASSIS KIT LOADED: ARASAKA SECURITY.');
          break;
        case 'netrunner':
        case 'blackwall':
          setFaction('netrunner');
          synthEngine.playSwitchToggle();
          pushLog('ok', 'CHASSIS KIT LOADED: NETRUNNER DAEMON.');
          break;
        case 'thock':
        case 'clicky':
        case 'retro':
          setSwitchProfile(cmd);
          synthEngine.playKeySwitch(cmd, true);
          pushLog('ok', `CYBERDECK ACOUSTICS SET TO ${cmd.toUpperCase()}.`);
          break;
        case 'status':
          pushLog(
            'sys',
            `KIT:${faction.toUpperCase()} | SPD:${Math.round(speedMph)}MPH | BOOST:${overdrive ? 'ON' : 'OFF'} | SWITCH:${switchProfile.toUpperCase()}`
          );
          break;
        case 'cls':
        case 'clear':
          setLogs([]);
          break;
        case 'shutdown':
        case 'poweroff':
          shutdownRig();
          break;
        default:
          synthEngine.playError();
          pushLog('err', `UNKNOWN DAEMON "${cmd}" — TYPE "help"`);
          break;
      }
    },
    [faction, overdrive, pushLog, shutdownRig, speedMph, stationIdx, switchProfile, triggerEmp, triggerRadarScan]
  );

  // Physical Keyboard Listener — Airtight focus-safe Enter architecture
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      // Prevent space/enter from accidentally clicking focused buttons
      if (e.code === 'Enter' || e.code === 'Space') {
        if (document.activeElement instanceof HTMLButtonElement) {
          document.activeElement.blur();
        }
        e.preventDefault();
      }

      setPressedCodes((prev) => {
        const next = new Set(prev);
        next.add(e.code);
        return next;
      });

      const isHeavy = e.code === 'Space' || e.code === 'Enter' || e.code === 'Backspace';
      synthEngine.playKeySwitch(switchProfile, isHeavy);

      // When powered off, only Enter boots the rig
      if (!poweredOn) {
        if (e.code === 'Enter') {
          bootRig();
        }
        return;
      }

      if (e.code === 'Enter') {
        executeCommand(inputBuffer);
        setInputBuffer('');
        return;
      }

      if (e.code === 'Backspace') {
        setInputBuffer((b) => b.slice(0, -1));
        return;
      }

      if (e.code === 'Escape') {
        setInputBuffer('');
        return;
      }

      if (e.code === 'ArrowUp') {
        e.preventDefault();
        if (cmdHistory.length > 0) {
          const nextIdx = Math.min(cmdHistory.length - 1, historyIdx + 1);
          setHistoryIdx(nextIdx);
          setInputBuffer(cmdHistory[nextIdx]);
        }
        return;
      }

      if (e.code === 'ArrowDown') {
        e.preventDefault();
        if (historyIdx <= 0) {
          setHistoryIdx(-1);
          setInputBuffer('');
        } else {
          const nextIdx = historyIdx - 1;
          setHistoryIdx(nextIdx);
          setInputBuffer(cmdHistory[nextIdx]);
        }
        return;
      }

      if (e.key.length === 1) {
        setRightBay('terminal');
        setInputBuffer((b) => (b.length < 28 ? b + e.key : b));
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      setPressedCodes((prev) => {
        const next = new Set(prev);
        next.delete(e.code);
        return next;
      });
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [bootRig, cmdHistory, executeCommand, historyIdx, inputBuffer, poweredOn, switchProfile]);

  const handleVirtualKey = (code: string, label: string) => {
    setPressedCodes((prev) => new Set(prev).add(code));
    window.setTimeout(() => {
      setPressedCodes((prev) => {
        const next = new Set(prev);
        next.delete(code);
        return next;
      });
    }, 120);

    synthEngine.playKeySwitch(switchProfile, code === 'Space' || code === 'Enter');

    if (!poweredOn) {
      if (code === 'Enter') bootRig();
      return;
    }

    if (code === 'Enter') {
      executeCommand(inputBuffer);
      setInputBuffer('');
    } else if (code === 'Backspace') {
      setInputBuffer((b) => b.slice(0, -1));
    } else if (code === 'Escape') {
      setInputBuffer('');
    } else if (code === 'Space') {
      setInputBuffer((b) => (b.length < 28 ? b + ' ' : b));
    } else if (label.length === 1) {
      setRightBay('terminal');
      setInputBuffer((b) => (b.length < 28 ? b + label.toLowerCase() : b));
    }
  };

  const lockedTarget = INITIAL_BOGEYS.find((b) => b.id === lockedTargetId) ?? null;

  return (
    <div className="h-screen w-screen bg-[#06070b] text-slate-100 flex flex-col p-2 md:p-3 gap-2 overflow-hidden">
      {/* TOP INSTRUMENT BAR */}
      <header
        className="coyote-chamfer-sm shrink-0 bg-[#0b0e15] border px-3 py-1.5 flex flex-wrap items-center justify-between gap-2"
        style={{ borderColor: poweredOn ? theme.border : 'rgba(51,65,85,0.45)' }}
      >
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span
              className={`w-2.5 h-2.5 rounded-full ${poweredOn ? 'animate-pulse' : ''}`}
              style={{ backgroundColor: poweredOn ? theme.primary : '#334155' }}
            />
            <span className="font-display text-sm md:text-base font-black tracking-[0.2em] text-white">
              COYOTE <span style={{ color: theme.primary }}>//</span> OS
            </span>
          </div>
          <span className="hidden sm:inline font-mono text-[10px] tracking-[0.2em] text-slate-400 border-l border-white/10 pl-3">
            {theme.tag}
          </span>
        </div>

        {/* Faction Kit Switcher */}
        <div className="flex items-center gap-1.5">
          {(['aldecaldos', 'arasaka', 'netrunner'] as FactionId[]).map((id) => {
            const t = FACTION_THEMES[id];
            const active = faction === id;
            return (
              <button
                key={id}
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  synthEngine.playSwitchToggle();
                  setFaction(id);
                }}
                className="px-2.5 py-1 font-mono text-[10px] font-bold tracking-wider border transition-all"
                style={{
                  borderColor: active ? t.primary : 'rgba(148,163,184,0.2)',
                  backgroundColor: active ? t.bgTint : 'transparent',
                  color: active ? t.secondary : '#94a3b8',
                }}
              >
                {t.name}
              </button>
            );
          })}
        </div>

        {/* Ignition Master Switch */}
        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            if (poweredOn) shutdownRig();
            else bootRig();
          }}
          className="px-3.5 py-1 font-display text-[11px] font-bold tracking-[0.2em] border flex items-center gap-1.5 transition-all"
          style={{
            borderColor: poweredOn ? '#22c55e' : theme.primary,
            backgroundColor: poweredOn ? 'rgba(34,197,94,0.16)' : theme.bgTint,
            color: poweredOn ? '#4ade80' : theme.secondary,
            boxShadow: poweredOn ? '0 0 14px rgba(34,197,94,0.25)' : 'none',
          }}
        >
          <Power className="w-3.5 h-3.5" />
          {poweredOn ? 'IGNITION ON' : 'IGNITION'}
        </button>
      </header>

      {/* MAIN CRYSTALDOME VIEWPORT */}
      <main className="flex-1 min-h-0">
        <CrystalDomeCanvas
          poweredOn={poweredOn}
          overdrive={overdrive}
          rain={rain}
          stealth={stealth}
          empActive={empActive}
          radarPulseTick={radarPulseTick}
          speedMph={speedMph}
          theme={theme}
          lockedTargetName={lockedTarget ? lockedTarget.callsign : null}
        />
      </main>

      {/* PHYSICAL TOGGLE SWITCH RAIL */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={!poweredOn}
            onClick={(e) => {
              e.currentTarget.blur();
              synthEngine.playSwitchToggle();
              setOverdrive((o) => {
                const next = !o;
                if (next) setStealth(false);
                pushLog('ok', next ? 'OVERDRIVE BOOST ENGAGED.' : 'OVERDRIVE DISENGAGED.');
                return next;
              });
            }}
            className="px-2.5 py-1 font-mono text-[10px] font-bold tracking-wider border flex items-center gap-1.5 disabled:opacity-35"
            style={{
              borderColor: overdrive ? '#ef4444' : 'rgba(148,163,184,0.25)',
              backgroundColor: overdrive ? 'rgba(239,68,68,0.2)' : '#0b0e15',
              color: overdrive ? '#fca5a5' : '#cbd5e1',
            }}
          >
            <Flame className="w-3.5 h-3.5" />
            OVERDRIVE
          </button>

          <button
            type="button"
            disabled={!poweredOn}
            onClick={(e) => {
              e.currentTarget.blur();
              triggerRadarScan();
            }}
            className="px-2.5 py-1 font-mono text-[10px] font-bold tracking-wider border border-white/15 bg-[#0b0e15] text-slate-300 hover:text-white flex items-center gap-1.5 disabled:opacity-35"
          >
            <Radar className="w-3.5 h-3.5" style={{ color: theme.primary }} />
            LIDAR PING
          </button>

          <button
            type="button"
            disabled={!poweredOn}
            onClick={(e) => {
              e.currentTarget.blur();
              triggerEmp();
            }}
            className="px-2.5 py-1 font-mono text-[10px] font-bold tracking-wider border border-white/15 bg-[#0b0e15] text-slate-300 hover:text-white flex items-center gap-1.5 disabled:opacity-35"
          >
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            EMP PULSE
          </button>

          <button
            type="button"
            disabled={!poweredOn}
            onClick={(e) => {
              e.currentTarget.blur();
              synthEngine.playSwitchToggle();
              setRain((r) => !r);
            }}
            className="px-2.5 py-1 font-mono text-[10px] font-bold tracking-wider border flex items-center gap-1.5 disabled:opacity-35"
            style={{
              borderColor: rain ? theme.primary : 'rgba(148,163,184,0.2)',
              backgroundColor: rain ? theme.bgTint : '#0b0e15',
              color: rain ? theme.secondary : '#cbd5e1',
            }}
          >
            <CloudRain className="w-3.5 h-3.5" />
            ACID RAIN
          </button>

          <button
            type="button"
            disabled={!poweredOn}
            onClick={(e) => {
              e.currentTarget.blur();
              synthEngine.playSwitchToggle();
              setStealth((s) => {
                const next = !s;
                if (next) setOverdrive(false);
                return next;
              });
            }}
            className="px-2.5 py-1 font-mono text-[10px] font-bold tracking-wider border flex items-center gap-1.5 disabled:opacity-35"
            style={{
              borderColor: stealth ? '#a855f7' : 'rgba(148,163,184,0.2)',
              backgroundColor: stealth ? 'rgba(168,85,247,0.18)' : '#0b0e15',
              color: stealth ? '#d8b4fe' : '#cbd5e1',
            }}
          >
            <EyeOff className="w-3.5 h-3.5" />
            STEALTH
          </button>
        </div>

        {/* Acoustic Key Switch Selector */}
        <div className="flex items-center gap-1 font-mono text-[10px]">
          <Volume2 className="w-3.5 h-3.5 text-slate-500 mr-1" />
          {(['thock', 'clicky', 'retro'] as SwitchProfile[]).map((prof) => (
            <button
              key={prof}
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                setSwitchProfile(prof);
                synthEngine.playKeySwitch(prof, true);
              }}
              className="px-2 py-1 border uppercase"
              style={{
                borderColor: switchProfile === prof ? theme.primary : 'rgba(148,163,184,0.2)',
                backgroundColor: switchProfile === prof ? theme.bgTint : '#0b0e15',
                color: switchProfile === prof ? theme.secondary : '#94a3b8',
              }}
            >
              {prof}
            </button>
          ))}
        </div>
      </div>

      {/* LOWER COCKPIT CONSOLE: LEFT BAY | CYBERDECK | RIGHT BAY */}
      <section className="shrink-0 grid grid-cols-1 lg:grid-cols-12 gap-2 h-[238px]">
        <div className="lg:col-span-3 min-h-0">
          <LeftDashboardBay
            mode={leftBay}
            onChangeMode={setLeftBay}
            poweredOn={poweredOn}
            speedMph={speedMph}
            overdrive={overdrive}
            radarPulseTick={radarPulseTick}
            bogeys={INITIAL_BOGEYS}
            lockedTargetId={lockedTargetId}
            theme={theme}
          />
        </div>

        <div className="lg:col-span-6 flex items-center justify-center min-h-0">
          <div className="w-full">
            <CyberdeckKeyboard
              pressedCodes={pressedCodes}
              poweredOn={poweredOn}
              switchProfile={switchProfile}
              theme={theme}
              onVirtualKey={handleVirtualKey}
            />
          </div>
        </div>

        <div className="lg:col-span-3 min-h-0">
          <RightDashboardBay
            mode={rightBay}
            onChangeMode={setRightBay}
            poweredOn={poweredOn}
            theme={theme}
            logs={logs}
            inputBuffer={inputBuffer}
            radioPlaying={radioPlaying}
            stationIdx={stationIdx}
            radioVolume={radioVolume}
            onToggleRadio={() => {
              if (!poweredOn) return;
              if (radioPlaying) {
                synthEngine.stopRadio();
                setRadioPlaying(false);
              } else {
                synthEngine.startRadio(stationIdx);
                setRadioPlaying(true);
              }
            }}
            onSelectStation={(idx) => {
              setStationIdx(idx);
              synthEngine.playSwitchToggle();
              if (radioPlaying) {
                synthEngine.startRadio(idx);
              }
            }}
            onChangeVolume={(vol) => {
              setRadioVolume(vol);
              synthEngine.setRadioVolume(vol);
            }}
            bogeys={INITIAL_BOGEYS}
            lockedTargetId={lockedTargetId}
            onLockTarget={(id) => {
              synthEngine.playRadarPing();
              setLockedTargetId((curr) => (curr === id ? null : id));
            }}
          />
        </div>
      </section>
    </div>
  );
};
