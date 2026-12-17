export type SudariPreferences = Readonly<{
  enabled: boolean;
  hidden: boolean;
  height: number;
  position: { x: number; y: number } | null;
  pausedUntil: number;
}>;

export type SudariClaim = 'shown' | 'seen' | 'suppressed';
