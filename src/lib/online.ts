import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { BattleMode, TeamSnapshot } from '../game/types';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isOnlineConfigured = Boolean(url && key);

let client: SupabaseClient | null = null;
if (isOnlineConfigured) {
  client = createClient(url as string, key as string, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

function requireClient(): SupabaseClient {
  if (!client) throw new Error('The online arena is not configured on this build.');
  return client;
}

function cleanMessage(message: string): string {
  if (/Invalid arena credentials/i.test(message)) return 'Arena identity was not recognized. Enter the arena again to refresh it.';
  if (/Failed to fetch|NetworkError|fetch failed/i.test(message)) return 'Could not reach the arena server. Check your connection and try again.';
  return message.replace(/^.*?:\s*/, '') || 'The arena server refused the request.';
}

async function rpc<T>(fn: string, params: Record<string, unknown>): Promise<T> {
  const { data, error } = await requireClient().rpc(fn, params);
  if (error) throw new Error(cleanMessage(error.message));
  return data as T;
}

function toArray(value: unknown): unknown[] {
  if (Array.isArray(value)) return value;
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

export interface ArenaProfile {
  id: string;
  name: string;
  rating: number;
  wins: number;
  losses: number;
  streak: number;
  best_streak: number;
  power: number;
  team: TeamSnapshot[];
  season: string;
  updated_at?: string;
}

export interface LadderEntry {
  id: string;
  name: string;
  rating: number;
  wins: number;
  losses: number;
  streak: number;
  best_streak: number;
  power: number;
  updated_at?: string;
}

export interface RivalEntry extends LadderEntry {
  team: TeamSnapshot[];
}

export interface ReplayPayload {
  mode?: BattleMode;
  playerUnits: TeamSnapshot[];
  enemyUnits: TeamSnapshot[];
  seed: number;
  playerName: string;
  enemyName: string;
}

export interface RecentMatch {
  id: string;
  challenger_id: string;
  opponent_id: string;
  challenger_name: string;
  opponent_name: string;
  challenger_rating: number;
  opponent_rating: number;
  result: 'win' | 'loss';
  my_result: 'win' | 'loss';
  my_side: 'challenger' | 'opponent';
  rating_delta: number;
  seed: number;
  replay: ReplayPayload | null;
  created_at: string;
}

export interface ReportResult {
  match_id: string;
  result: 'win' | 'loss';
  rating: number;
  delta: number;
  opponent_rating: number;
  wins: number;
  losses: number;
  streak: number;
  best_streak: number;
}

function normalizeProfile(raw: unknown): ArenaProfile {
  const r = (raw ?? {}) as Record<string, unknown>;
  return {
    id: String(r.id ?? ''),
    name: String(r.name ?? 'Wanderer'),
    rating: Number(r.rating ?? 1000),
    wins: Number(r.wins ?? 0),
    losses: Number(r.losses ?? 0),
    streak: Number(r.streak ?? 0),
    best_streak: Number(r.best_streak ?? 0),
    power: Number(r.power ?? 0),
    team: toArray(r.team) as TeamSnapshot[],
    season: String(r.season ?? ''),
    updated_at: typeof r.updated_at === 'string' ? r.updated_at : undefined,
  };
}

export async function onlineRegister(name: string, secret: string, season: string): Promise<ArenaProfile> {
  const data = await rpc<unknown>('mb_register_player', { p_name: name, p_secret: secret, p_season: season });
  return normalizeProfile(data);
}

export async function onlineGetProfile(playerId: string, secret: string): Promise<ArenaProfile> {
  const data = await rpc<unknown>('mb_get_profile', { p_player: playerId, p_secret: secret });
  return normalizeProfile(data);
}

export async function onlineSaveTeam(args: {
  playerId: string;
  secret: string;
  name: string;
  team: TeamSnapshot[];
  power: number;
  season: string;
}): Promise<ArenaProfile> {
  const data = await rpc<unknown>('mb_save_team', {
    p_player: args.playerId,
    p_secret: args.secret,
    p_name: args.name,
    p_team: args.team,
    p_power: args.power,
    p_season: args.season,
  });
  return normalizeProfile(data);
}

export async function onlineFindOpponents(playerId: string, secret: string, season: string, limit = 10): Promise<RivalEntry[]> {
  const data = await rpc<unknown>('mb_find_opponents', {
    p_player: playerId,
    p_secret: secret,
    p_season: season,
    p_limit: limit,
  });
  return toArray(data).map((row) => {
    const r = row as Record<string, unknown>;
    return {
      id: String(r.id ?? ''),
      name: String(r.name ?? 'Rival'),
      rating: Number(r.rating ?? 1000),
      wins: Number(r.wins ?? 0),
      losses: Number(r.losses ?? 0),
      streak: Number(r.streak ?? 0),
      best_streak: Number(r.best_streak ?? 0),
      power: Number(r.power ?? 0),
      updated_at: typeof r.updated_at === 'string' ? r.updated_at : undefined,
      team: toArray(r.team) as TeamSnapshot[],
    };
  });
}

export async function onlineLeaderboard(season: string, limit = 50): Promise<LadderEntry[]> {
  const data = await rpc<unknown>('mb_leaderboard', { p_season: season, p_limit: limit });
  return toArray(data).map((row) => {
    const r = row as Record<string, unknown>;
    return {
      id: String(r.id ?? ''),
      name: String(r.name ?? 'Wanderer'),
      rating: Number(r.rating ?? 1000),
      wins: Number(r.wins ?? 0),
      losses: Number(r.losses ?? 0),
      streak: Number(r.streak ?? 0),
      best_streak: Number(r.best_streak ?? 0),
      power: Number(r.power ?? 0),
      updated_at: typeof r.updated_at === 'string' ? r.updated_at : undefined,
    };
  });
}

export async function onlineReportMatch(args: {
  playerId: string;
  secret: string;
  opponentId: string;
  win: boolean;
  seed: number;
  replay: ReplayPayload;
  season: string;
}): Promise<ReportResult> {
  const data = await rpc<unknown>('mb_report_match', {
    p_player: args.playerId,
    p_secret: args.secret,
    p_opponent: args.opponentId,
    p_win: args.win,
    p_seed: args.seed,
    p_replay: args.replay,
    p_season: args.season,
  });
  const r = (data ?? {}) as Record<string, unknown>;
  return {
    match_id: String(r.match_id ?? ''),
    result: r.result === 'win' ? 'win' : 'loss',
    rating: Number(r.rating ?? 1000),
    delta: Number(r.delta ?? 0),
    opponent_rating: Number(r.opponent_rating ?? 1000),
    wins: Number(r.wins ?? 0),
    losses: Number(r.losses ?? 0),
    streak: Number(r.streak ?? 0),
    best_streak: Number(r.best_streak ?? 0),
  };
}

export async function onlineRecentMatches(playerId: string, secret: string, season: string, limit = 20): Promise<RecentMatch[]> {
  const data = await rpc<unknown>('mb_recent_matches', {
    p_player: playerId,
    p_secret: secret,
    p_season: season,
    p_limit: limit,
  });
  return toArray(data).map((row) => {
    const r = row as Record<string, unknown>;
    const rawReplay = r.replay && typeof r.replay === 'object' ? (r.replay as Record<string, unknown>) : null;
    let replay: ReplayPayload | null = null;
    if (rawReplay) {
      const playerUnits = toArray(rawReplay.playerUnits ?? rawReplay.player_units) as TeamSnapshot[];
      const enemyUnits = toArray(rawReplay.enemyUnits ?? rawReplay.enemy_units) as TeamSnapshot[];
      if (playerUnits.length && enemyUnits.length) {
        replay = {
          playerUnits,
          enemyUnits,
          seed: Number(rawReplay.seed ?? r.seed ?? 1),
          playerName: String(rawReplay.playerName ?? rawReplay.player_name ?? r.challenger_name ?? 'Challenger'),
          enemyName: String(rawReplay.enemyName ?? rawReplay.enemy_name ?? r.opponent_name ?? 'Opponent'),
        };
      }
    }
    return {
      id: String(r.id ?? ''),
      challenger_id: String(r.challenger_id ?? ''),
      opponent_id: String(r.opponent_id ?? ''),
      challenger_name: String(r.challenger_name ?? 'Challenger'),
      opponent_name: String(r.opponent_name ?? 'Opponent'),
      challenger_rating: Number(r.challenger_rating ?? 1000),
      opponent_rating: Number(r.opponent_rating ?? 1000),
      result: r.result === 'win' ? 'win' : 'loss',
      my_result: r.my_result === 'win' ? 'win' : 'loss',
      my_side: r.my_side === 'challenger' ? 'challenger' : 'opponent',
      rating_delta: Number(r.rating_delta ?? 0),
      seed: Number(r.seed ?? 1),
      replay,
      created_at: String(r.created_at ?? ''),
    };
  });
}
