/**
 * Client for the EdgeSync Django API, MetaRacing section.
 *
 * In production the site and the API share an origin: nginx serves the
 * build on metaracing.in and proxies /api/ to Django, so the base is the
 * relative path /api/metaracing. In development Vite proxies /api to a local
 * Django (see vite.config.ts). Override with VITE_API_BASE if needed.
 */

export const API_BASE: string = (import.meta.env.VITE_API_BASE as string | undefined) ?? "/api/metaracing";

const PLAYER_TOKEN_KEY = "mr_player_token";
const STAFF_TOKEN_KEY = "mr_staff_token";
const STAFF_NAME_KEY = "mr_staff_name";

export class ApiError extends Error {
  status: number;
  fields: Record<string, string>;
  constructor(status: number, message: string, fields: Record<string, string> = {}) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

/** Turn DRF errors ({detail} or {field: [msgs]}) into one message + per-field map. */
function parseError(status: number, body: unknown): ApiError {
  if (status === 429) return new ApiError(status, "Too many attempts. Please wait a minute and try again.");
  if (!body || typeof body !== "object") return new ApiError(status, `Request failed (${status})`);
  const fields: Record<string, string> = {};
  let detail = "";
  for (const [key, value] of Object.entries(body as Record<string, unknown>)) {
    const msg = Array.isArray(value) ? String(value[0]) : String(value);
    if (key === "detail" || key === "non_field_errors" || key === "error") detail = msg;
    else fields[key] = msg;
  }
  return new ApiError(status, detail || Object.values(fields)[0] || `Request failed (${status})`, fields);
}

async function request<T>(method: string, path: string, opts: { body?: unknown; token?: string | null } = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (opts.body !== undefined) headers["Content-Type"] = "application/json";
  if (opts.token) headers.Authorization = `Bearer ${opts.token}`;

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    });
  } catch {
    throw new ApiError(0, "Can't reach the server. Check your connection and try again.");
  }

  const text = await res.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }
  if (!res.ok) throw parseError(res.status, data);
  return data as T;
}

// ------------------------------------------------------------------ types

export interface Player {
  id: number;
  name: string;
  phone: string; // masked ("••••••3210") in player-facing responses
  email: string | null; // optional; masked ("ra•••@gmail.com") in player-facing responses
  created_at: string;
}

// Registration form answers (same wording as the old Google Form).
export const PERSONAS = ["Gamer", "Gaming Streamer", "Racer", "Exploring Simulators"] as const;
export const BIRTH_YEARS = ["1980-89", "1990-99", "2000-2009", "2010-19", "2020+"] as const;
export const GAME_OPTIONS = ["Simulator Racing", "RC Car", "VR", "Playstation"] as const;
export const DURATIONS = [
  { minutes: 15, label: "15 min" },
  { minutes: 20, label: "20 min" },
  { minutes: 30, label: "30 min" },
  { minutes: 60, label: "1 hr" },
  { minutes: 90, label: "1.5 hr" },
  { minutes: 120, label: "2 hr" },
  { minutes: 150, label: "2.5 hr" },
  { minutes: 180, label: "3 hr" },
  { minutes: 181, label: "3 hr+" }, // server value for "longer than 3 hours"
] as const;
export const HEARD_FROM = ["Instagram", "Events", "Referral - Friend / Family", "YouTube", "Google"] as const;

export function formatDuration(minutes: number | null | undefined): string {
  return DURATIONS.find((d) => d.minutes === minutes)?.label ?? "—";
}

export interface RegisterBody {
  name: string;
  phone: string;
  email: string | null;
  city: string;
  state: string;
  persona: string;
  birth_years: string;
  games: string[];
  heard_from: string;
  whatsapp_updates: boolean;
  duration_minutes: number;
}

/** Staff see the registration answers too. */
export interface PlayerProfile {
  city: string;
  state: string;
  persona: string;
  birth_years: string;
  games: string[];
  heard_from: string;
  whatsapp_updates: boolean | null;
}

export interface Slot {
  date: string; // YYYY-MM-DD, venue time
  start: string; // HH:MM
  end: string; // HH:MM
}

export interface VenueStatus {
  now: string;
  current_slot: Slot | null;
  next_slot: Slot | null;
  checked_in?: boolean;
  /** Rig assigned to the player's session in the current slot. */
  rig?: RigRef | null;
}

export interface RigRef {
  code: string;
  name: string;
}

export interface Game {
  id: number;
  rig: { code: string; name: string } | null;
  game: string;
  track: string;
  played_at: string;
  source: "rig" | "staff";
}

export type SessionSource = "player" | "rig" | "staff" | "import";

/** One visit: counted once per player per 1-hour slot. */
export interface PlaySession {
  id: number;
  slot_date: string;
  slot_start: string;
  slot_end: string;
  duration_minutes: number | null;
  rig: RigRef | null;
  checked_in_at: string;
  source: SessionSource;
  games: Game[];
}

export interface StaffPlaySession extends PlaySession {
  player: { id: number; name: string; phone: string; email: string };
  notes: string;
  recorded_by: string | null;
}

export interface StaffPlayer extends Player, PlayerProfile {
  session_count: number;
  last_played_at: string | null;
}

export interface Rig {
  id: number;
  code: string;
  name: string;
  is_active: boolean;
  last_seen_at: string | null;
}

export interface Page<T> {
  count: number;
  limit: number;
  offset: number;
  results: T[];
}

export type CheckinResult =
  | { status: "counted" | "already_counted"; slot: Slot }
  | { status: "closed" };

/** Answer to the public check-in form (no login, so no history in it). */
export interface PublicCheckin {
  status: "counted" | "already_counted";
  name: string;
  slot: Slot;
  duration_minutes: number;
  rig: RigRef;
}

export interface PlayerPayload {
  player: Player;
  sessions: PlaySession[];
  status: VenueStatus;
}

export interface DayPlan {
  date: string;
  is_open: boolean;
  opens_at: string | null;
  closes_at: string | null;
  note: string;
  special_hours: boolean;
  breaks: { start: string; end: string; label: string }[];
  slots: Slot[];
}

export interface StaffStats {
  players_total: number;
  players_today: number;
  sessions_total: number;
  sessions_today: number;
  games_today: number;
  in_current_slot: number;
  rigs_active: number;
  status: VenueStatus;
}

export interface WeeklyHours {
  weekday: number; // 0 = Monday
  is_open: boolean;
  opens_at: string;
  closes_at: string;
}

export interface ScheduleBreak {
  id: number;
  weekday: number | null; // null = every day
  starts_at: string;
  ends_at: string;
  label: string;
}

export interface DateOverride {
  id: number;
  date: string;
  is_open: boolean;
  opens_at: string | null;
  closes_at: string | null;
  note: string;
}

export interface ScheduleConfig {
  slot_minutes: number;
  timezone: string;
  weekly: WeeklyHours[];
  breaks: ScheduleBreak[];
  overrides: DateOverride[];
  today: DayPlan;
}

// --------------------------------------------------------------- public

export const publicApi = {
  schedule: (date?: string) => request<DayPlan & { status: VenueStatus }>("GET", `/schedule/${date ? `?date=${date}` : ""}`),
  /** Active rigs, as added in the admin dashboard. */
  rigs: () => request<RigRef[]>("GET", "/rigs/"),
};

// ---------------------------------------------------------------- players

const LAST_CHECKIN_KEY = "mr_last_checkin";

export const playerAuth = {
  token: () => localStorage.getItem(PLAYER_TOKEN_KEY),
  save: (token: string) => localStorage.setItem(PLAYER_TOKEN_KEY, token),
  clear: () => localStorage.removeItem(PLAYER_TOKEN_KEY),
  /** Hand the registration's check-in result to the /me page once. */
  stashCheckin: (c: CheckinResult) => sessionStorage.setItem(LAST_CHECKIN_KEY, JSON.stringify(c)),
  takeCheckin: (): CheckinResult | null => {
    const raw = sessionStorage.getItem(LAST_CHECKIN_KEY);
    sessionStorage.removeItem(LAST_CHECKIN_KEY);
    try {
      return raw ? (JSON.parse(raw) as CheckinResult) : null;
    } catch {
      return null;
    }
  },
};

type LoginResponse = PlayerPayload & { token: string };

export const playerApi = {
  register: (body: RegisterBody) => request<LoginResponse & { checkin: CheckinResult }>("POST", "/players/", { body }),
  /** Shows history; never counts a session. identifier = mobile number OR email */
  lookup: (identifier: string) => request<LoginResponse>("POST", "/players/lookup/", { body: { identifier } }),
  me: () => request<PlayerPayload>("GET", "/players/me/", { token: playerAuth.token() }),
  /** Counts a session for the current slot. No login needed. */
  checkIn: (body: { identifier: string; duration_minutes: number; rig: string }) =>
    request<PublicCheckin>("POST", "/players/checkin/", { body }),
};

// ------------------------------------------------------------------ staff

export const staffAuth = {
  token: () => localStorage.getItem(STAFF_TOKEN_KEY),
  name: () => localStorage.getItem(STAFF_NAME_KEY) || "",
  save: (token: string, name: string) => {
    localStorage.setItem(STAFF_TOKEN_KEY, token);
    localStorage.setItem(STAFF_NAME_KEY, name);
  },
  clear: () => {
    localStorage.removeItem(STAFF_TOKEN_KEY);
    localStorage.removeItem(STAFF_NAME_KEY);
  },
};

function qs(params: Record<string, string | number | undefined>) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== "") p.set(k, String(v));
  const s = p.toString();
  return s ? `?${s}` : "";
}

const st = () => ({ token: staffAuth.token() });

export const staffApi = {
  login: (username: string, password: string) =>
    request<{ token: string; staff: { username: string; display_name: string } }>("POST", "/staff/login/", {
      body: { username, password },
    }),
  stats: () => request<StaffStats>("GET", "/staff/stats/", st()),
  rigs: () => request<Rig[]>("GET", "/staff/rigs/", st()),
  /** The response's key is shown once; the server keeps only its hash. */
  addRig: (body: { name: string; code?: string }) =>
    request<{ rig: Rig; key: string }>("POST", "/staff/rigs/", { body, ...st() }),
  deleteRig: (id: number) => request<null>("DELETE", `/staff/rigs/${id}/`, st()),
  rotateRigKey: (id: number) => request<{ rig: Rig; key: string }>("POST", `/staff/rigs/${id}/rotate-key/`, st()),
  players: (params: { q?: string; limit?: number; offset?: number }) =>
    request<Page<StaffPlayer>>("GET", `/staff/players/${qs(params)}`, st()),
  player: (id: number) => request<{ player: Player & PlayerProfile; sessions: StaffPlaySession[] }>("GET", `/staff/players/${id}/`, st()),
  sessions: (params: {
    q?: string;
    rig?: string;
    source?: string;
    date_from?: string;
    date_to?: string;
    limit?: number;
    offset?: number;
  }) => request<Page<StaffPlaySession>>("GET", `/staff/sessions/${qs(params)}`, st()),
  checkIn: (body: { identifier: string; rig?: string | null; duration_minutes?: number | null; game?: string; track?: string; notes?: string }) =>
    request<StaffPlaySession & { session_created: boolean }>("POST", "/staff/sessions/", { body, ...st() }),
  deleteSession: (id: number) => request<null>("DELETE", `/staff/sessions/${id}/`, st()),
  setSessionRig: (id: number, rig: string | null) =>
    request<StaffPlaySession>("PATCH", `/staff/sessions/${id}/`, { body: { rig }, ...st() }),
  schedule: () => request<ScheduleConfig>("GET", "/staff/schedule/", st()),
  saveWeekly: (rows: WeeklyHours[]) => request<ScheduleConfig>("PUT", "/staff/schedule/weekly/", { body: rows, ...st() }),
  addBreak: (b: Omit<ScheduleBreak, "id">) => request<ScheduleConfig>("POST", "/staff/schedule/breaks/", { body: b, ...st() }),
  deleteBreak: (id: number) => request<ScheduleConfig>("DELETE", `/staff/schedule/breaks/${id}/`, st()),
  saveOverride: (o: Omit<DateOverride, "id">) =>
    request<ScheduleConfig>("POST", "/staff/schedule/overrides/", { body: o, ...st() }),
  deleteOverride: (id: number) => request<ScheduleConfig>("DELETE", `/staff/schedule/overrides/${id}/`, st()),
};

// ---------------------------------------------------------------- helpers

export const WEEKDAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

/** "15:00" -> "3:00 PM" */
export function formatClock(hhmm: string | null | undefined): string {
  if (!hhmm) return "—";
  const [h, m] = hhmm.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${suffix}`;
}

export function formatSlot(slot: { start: string; end: string } | null | undefined): string {
  return slot ? `${formatClock(slot.start)} – ${formatClock(slot.end)}` : "—";
}

/** "2026-12-28" -> "Mon, 28 Dec 2026" (parsed as a plain date, no timezone shift) */
export function formatDay(ymd: string): string {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
}

export function formatWhen(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}
