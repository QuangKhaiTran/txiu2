export enum GameState {
  WAITING = 'WAITING',   // Betting phase
  SHAKING = 'SHAKING',   // Dice rolling
  RESULT = 'RESULT',     // Bowl closed, waiting to open
  REVEALED = 'REVEALED'  // Showing winners
}

export type BetOption = 'TAI' | 'XIU';

export interface HistoryRecord {
  id: number;
  result: BetOption;
  total: number;
  dice: number[];
}

export const CHIP_VALUES = [1000, 5000, 10000, 50000, 100000, 500000];