export type Mate = { key: string; userId?: number; name: string; guest: boolean; deaths: string };
export type MatchFormInitial = {
  mapId?: number; date: string; round: string; type: "public" | "private"; playerCount: string;
  notes: string; myDeaths: string; teammates: Mate[];
};

export const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
export const emptyInitial = (): MatchFormInitial => ({ date: today(), round: "", type: "public", playerCount: "", notes: "", myDeaths: "", teammates: [] });
