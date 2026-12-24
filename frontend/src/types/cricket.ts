export interface Ball {
  _id?: string;
  matchId: string;
  seq: number;
  innings: number;
  over: number;
  ballInOver: number;
  batter: string;
  bowler: string;
  batterRuns: number;
  extraType: string;
  extraRuns: number;
  totalRuns: number;
  isLegal: boolean;
  wicketType?: string | null;
}

export interface MatchInnings {
  runs: number;
  wickets: number;
  legalBalls: number;
  extras: number;
  isComplete: boolean;
  runRate?: number;
}
