export type FactionId = 'aldecaldos' | 'arasaka' | 'netrunner';
export type LeftBayMode = 'radar' | 'cluster' | 'diagnostics';
export type RightBayMode = 'terminal' | 'radio' | 'target';
export type SwitchProfile = 'thock' | 'clicky' | 'retro';

export interface FactionTheme {
  id: FactionId;
  name: string;
  tag: string;
  primary: string;
  secondary: string;
  glow: string;
  bgTint: string;
  border: string;
  gridHex: number;
  sunTopHex: number;
  sunBotHex: number;
  fogHex: number;
}

export interface TerminalEntry {
  id: number;
  type: 'sys' | 'cmd' | 'ok' | 'warn' | 'err';
  text: string;
  time: string;
}

export interface BogeyTarget {
  id: string;
  callsign: string;
  faction: string;
  distanceKm: number;
  threat: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';
  bearing: number;
  speedMph: number;
}

export interface RadioStation {
  id: number;
  freq: string;
  name: string;
  genre: string;
  bpm: number;
  notes: number[];
}

export const FACTION_THEMES: Record<FactionId, FactionTheme> = {
  aldecaldos: {
    id: 'aldecaldos',
    name: 'ALDECALDOS',
    tag: 'NOMAD BADLANDS KIT',
    primary: '#f59e0b',
    secondary: '#fbbf24',
    glow: 'rgba(245, 158, 11, 0.42)',
    bgTint: 'rgba(245, 158, 11, 0.08)',
    border: 'rgba(245, 158, 11, 0.45)',
    gridHex: 0xf59e0b,
    sunTopHex: 0xfde047,
    sunBotHex: 0xdc2626,
    fogHex: 0x160d07,
  },
  arasaka: {
    id: 'arasaka',
    name: 'ARASAKA',
    tag: 'CORPO SECURITY KIT',
    primary: '#ef4444',
    secondary: '#f87171',
    glow: 'rgba(239, 68, 68, 0.42)',
    bgTint: 'rgba(239, 68, 68, 0.08)',
    border: 'rgba(239, 68, 68, 0.48)',
    gridHex: 0xef4444,
    sunTopHex: 0xfca5a5,
    sunBotHex: 0x7f1d1d,
    fogHex: 0x160709,
  },
  netrunner: {
    id: 'netrunner',
    name: 'NETRUNNER',
    tag: 'BLACKWALL DAEMON KIT',
    primary: '#06b6d4',
    secondary: '#c084fc',
    glow: 'rgba(6, 182, 212, 0.45)',
    bgTint: 'rgba(6, 182, 212, 0.09)',
    border: 'rgba(6, 182, 212, 0.48)',
    gridHex: 0x06b6d4,
    sunTopHex: 0x22d3ee,
    sunBotHex: 0x9333ea,
    fogHex: 0x07101c,
  },
};

export const RADIO_STATIONS: RadioStation[] = [
  {
    id: 0,
    freq: '98.7',
    name: 'BODY HEAT FM',
    genre: 'NIGHT CITY SYNTHWAVE',
    bpm: 118,
    notes: [55, 55, 65.41, 73.42, 82.41, 73.42, 65.41, 61.74],
  },
  {
    id: 1,
    freq: '103.5',
    name: 'MORRO ROCK',
    genre: 'BADLANDS INDUSTRIAL',
    bpm: 132,
    notes: [49, 49, 58.27, 49, 65.41, 61.74, 55, 49],
  },
  {
    id: 2,
    freq: '88.1',
    name: 'NIGHT FM',
    genre: 'MIDNIGHT DARKSYNTH',
    bpm: 96,
    notes: [65.41, 77.78, 98.0, 87.31, 73.42, 65.41, 58.27, 61.74],
  },
];

export const INITIAL_BOGEYS: BogeyTarget[] = [
  {
    id: 'BG-01',
    callsign: 'RAFFEN-SHIV // SHION',
    faction: 'WRAITHS',
    distanceKm: 1.4,
    threat: 'HIGH',
    bearing: 34,
    speedMph: 142,
  },
  {
    id: 'BG-02',
    callsign: 'MILITECH // BEHEMOTH',
    faction: 'MILITECH',
    distanceKm: 3.8,
    threat: 'CRITICAL',
    bearing: 312,
    speedMph: 88,
  },
  {
    id: 'BG-03',
    callsign: 'KANG TAO // AV-4',
    faction: 'KANG TAO',
    distanceKm: 5.2,
    threat: 'MODERATE',
    bearing: 78,
    speedMph: 210,
  },
  {
    id: 'BG-04',
    callsign: 'ARASAKA // WYVERN DRONE',
    faction: 'ARASAKA',
    distanceKm: 2.1,
    threat: 'HIGH',
    bearing: 196,
    speedMph: 115,
  },
];
