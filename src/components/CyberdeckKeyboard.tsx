import React from 'react';
import { FactionTheme, SwitchProfile } from '../types';

interface KeyDef {
  code: string;
  label: string;
  width?: string;
  homing?: boolean;
}

const KEY_ROWS: KeyDef[][] = [
  [
    { code: 'Escape', label: 'ESC' },
    { code: 'Digit1', label: '1' },
    { code: 'Digit2', label: '2' },
    { code: 'Digit3', label: '3' },
    { code: 'Digit4', label: '4' },
    { code: 'Digit5', label: '5' },
    { code: 'Digit6', label: '6' },
    { code: 'Digit7', label: '7' },
    { code: 'Digit8', label: '8' },
    { code: 'Digit9', label: '9' },
    { code: 'Digit0', label: '0' },
    { code: 'Minus', label: '-' },
    { code: 'Backspace', label: 'BKSP', width: 'w-14' },
  ],
  [
    { code: 'Tab', label: 'TAB', width: 'w-11' },
    { code: 'KeyQ', label: 'Q' },
    { code: 'KeyW', label: 'W' },
    { code: 'KeyE', label: 'E' },
    { code: 'KeyR', label: 'R' },
    { code: 'KeyT', label: 'T' },
    { code: 'KeyY', label: 'Y' },
    { code: 'KeyU', label: 'U' },
    { code: 'KeyI', label: 'I' },
    { code: 'KeyO', label: 'O' },
    { code: 'KeyP', label: 'P' },
    { code: 'BracketLeft', label: '[' },
    { code: 'BracketRight', label: ']' },
  ],
  [
    { code: 'CapsLock', label: 'CAPS', width: 'w-12' },
    { code: 'KeyA', label: 'A' },
    { code: 'KeyS', label: 'S' },
    { code: 'KeyD', label: 'D' },
    { code: 'KeyF', label: 'F', homing: true },
    { code: 'KeyG', label: 'G' },
    { code: 'KeyH', label: 'H' },
    { code: 'KeyJ', label: 'J', homing: true },
    { code: 'KeyK', label: 'K' },
    { code: 'KeyL', label: 'L' },
    { code: 'Semicolon', label: ';' },
    { code: 'Enter', label: 'EXEC', width: 'w-16' },
  ],
  [
    { code: 'ShiftLeft', label: 'SHIFT', width: 'w-14' },
    { code: 'KeyZ', label: 'Z' },
    { code: 'KeyX', label: 'X' },
    { code: 'KeyC', label: 'C' },
    { code: 'KeyV', label: 'V' },
    { code: 'KeyB', label: 'B' },
    { code: 'KeyN', label: 'N' },
    { code: 'KeyM', label: 'M' },
    { code: 'Comma', label: ',' },
    { code: 'Period', label: '.' },
    { code: 'Slash', label: '/' },
    { code: 'ArrowUp', label: '▲' },
  ],
  [
    { code: 'ControlLeft', label: 'CTRL', width: 'w-11' },
    { code: 'AltLeft', label: 'ALT', width: 'w-10' },
    { code: 'Space', label: 'CYBERDECK // SPACE', width: 'flex-1' },
    { code: 'ArrowLeft', label: '◄' },
    { code: 'ArrowDown', label: '▼' },
    { code: 'ArrowRight', label: '►' },
  ],
];

interface CyberdeckKeyboardProps {
  pressedCodes: Set<string>;
  poweredOn: boolean;
  switchProfile: SwitchProfile;
  theme: FactionTheme;
  onVirtualKey: (code: string, label: string) => void;
}

export const CyberdeckKeyboard: React.FC<CyberdeckKeyboardProps> = ({
  pressedCodes,
  poweredOn,
  switchProfile,
  theme,
  onVirtualKey,
}) => {
  return (
    <div
      className="coyote-chamfer bg-[#090b10] border px-3 py-2 select-none"
      style={{
        borderColor: poweredOn ? theme.border : 'rgba(51,65,85,0.45)',
        boxShadow: poweredOn ? `inset 0 0 22px ${theme.bgTint}` : 'none',
      }}
    >
      <div className="flex items-center justify-between mb-1.5 font-mono text-[9px] tracking-[0.25em] text-slate-500">
        <span>MILITECH-MOD 65% CYBERDECK // TYPE COMMANDS DIRECTLY</span>
        <span style={{ color: poweredOn ? theme.primary : '#475569' }}>
          ACOUSTIC SWITCH: {switchProfile.toUpperCase()}
        </span>
      </div>

      <div className="space-y-1">
        {KEY_ROWS.map((row, rIdx) => (
          <div key={rIdx} className="flex gap-1 justify-center">
            {row.map((k) => {
              const isDown = pressedCodes.has(k.code);
              const isExec = k.code === 'Enter';
              return (
                <button
                  key={k.code}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    e.currentTarget.blur();
                    onVirtualKey(k.code, k.label);
                  }}
                  className={`relative h-7 md:h-8 ${
                    k.width || 'w-8 md:w-9'
                  } rounded-[3px] font-mono text-[10px] font-bold transition-transform duration-75 flex items-center justify-center border`}
                  style={{
                    transform: isDown ? 'translateY(2px) scale(0.96)' : 'translateY(0)',
                    backgroundColor: isDown
                      ? theme.primary
                      : isExec && poweredOn
                      ? theme.bgTint
                      : '#121620',
                    color: isDown
                      ? '#050609'
                      : isExec && poweredOn
                      ? theme.secondary
                      : poweredOn
                      ? '#cbd5e1'
                      : '#475569',
                    borderColor: isDown
                      ? theme.secondary
                      : isExec && poweredOn
                      ? theme.primary
                      : 'rgba(148,163,184,0.2)',
                    boxShadow: isDown
                      ? `0 0 12px ${theme.glow}`
                      : '0 2px 0 rgba(0,0,0,0.85)',
                  }}
                >
                  {k.label}
                  {k.homing && (
                    <span
                      className="absolute bottom-1 w-2.5 h-[1.5px] rounded-full"
                      style={{ backgroundColor: isDown ? '#050609' : theme.primary }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
};
