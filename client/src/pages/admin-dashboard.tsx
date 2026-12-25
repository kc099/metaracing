import { useCallback, useEffect, useState } from "react";
import { useLocation } from "wouter";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Activity, CalendarCheck, CalendarClock, Clock, Gamepad2, Loader2, LogOut, MonitorPlay, PlusCircle, RefreshCw, ShieldCheck, Trash2, UserPlus, Users } from "lucide-react";
import ScheduleEditor from "@/components/admin/ScheduleEditor";
import RigsPanel from "@/components/admin/RigsPanel";
import {
  ApiError,
  DURATIONS,
  formatDay,
  formatDuration,
  formatSlot,
  formatWhen,
  staffApi,
  staffAuth,
  type Page,
  type Player,
  type PlayerProfile,
  type Rig,
  type StaffPlaySession,
  type StaffPlayer,
  type StaffStats,
} from "@/lib/api";

const PAGE_SIZE = 25;
const ANY = "__any__";
const NONE = "__none__";

function useDebounced<T>(value: T, ms = 300): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

function Pager({ page, onOffset }: { page: Page<unknown> | null; onOffset: (offset: number) => void }) {
  if (!page || page.count <= page.limit) return null;
  const from = page.offset + 1;
  const to = Math.min(page.offset + page.limit, page.count);
  return (
    <div className="flex items-center justify-between pt-4 text-sm text-muted-foreground">
      <span>
        {from}–{to} of {page.count}
      </span>
      <div className="flex gap-2">
        <Button size="sm" variant="outline" disabled={page.offset === 0} onClick={() => onOffset(Math.max(page.offset - page.limit, 0))}>
          Previous
        </Button>
        <Button size="sm" variant="outline" disabled={to >= page.count} onClick={() => onOffset(page.offset + page.limit)}>
          Next
        </Button>
      </div>
    </div>
  );
}

function SourceBadge({ s }: { s: StaffPlaySession }) {
  if (s.source === "rig") return <Badge className="bg-accent/15 text-accent border-accent/30">Rig</Badge>;
  if (s.source === "import") return <Badge variant="outline" className="text-muted-foreground">Google Form</Badge>;
  if (s.source === "player") return <Badge className="bg-green-600/15 text-green-400 border-green-600/30">Self check-in</Badge>;
  return <Badge className="bg-primary/15 text-primary border-primary/30">Desk{s.recorded_by ? ` · ${s.recorded_by}` : ""}</Badge>;
}

function GamesList({ s }: { s: StaffPlaySession }) {
  if (s.games.length === 0) return <span className="text-muted-foreground">—</span>;
  return (
    <ul className="space-y-0.5">
      {s.games.map((g) => (
        <li key={g.id}>
          {g.game || "Game"}
          {g.track ? <span className="text-muted-foreground"> · {g.track}</span> : null}
          {g.rig ? <span className="text-muted-foreground"> · {g.rig.name}</span> : null}
        </li>
      ))}
    </ul>
  );
}

// ------------------------------------------------------------ play log tab

function SessionRigSelect({ s, rigs, onSaved, onAuthError }: { s: StaffPlaySession; rigs: Rig[]; onSaved: () => void; onAuthError: (e: unknown) => void }) {
  const [busy, setBusy] = useState(false);
  const value = s.rig?.code ?? NONE;
  const change = async (code: string) => {
    setBusy(true);
    try {
      await staffApi.setSessionRig(s.id, code === NONE ? null : code);
      onSaved();
    } catch (err) {
      onAuthError(err);
    } finally {
      setBusy(false);
    }
  };
  // a deleted rig is gone from the list; a rig turned off still shows if it is assigned
  const options = rigs.filter((r) => r.is_active || r.code === s.rig?.code);
  return (
    <Select value={value} onValueChange={change} disabled={busy}>
      <SelectTrigger className="h-8 w-36" aria-label={`Rig for ${s.player.name}`} data-testid={`select-session-rig-${s.id}`}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={NONE}>Not assigned</SelectItem>
        {options.map((r) => (
          <SelectItem key={r.code} value={r.code}>{r.name}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function PlayLog({ rigs, refreshKey, onAuthError, onChanged }: { rigs: Rig[]; refreshKey: number; onAuthError: (e: unknown) => void; onChanged: () => void }) {
  const [q, setQ] = useState("");
  const [rig, setRig] = useState(ANY);
  const [source, setSource] = useState(ANY);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [offset, setOffset] = useState(0);
  const [page, setPage] = useState<Page<StaffPlaySession> | null>(null);
  const [loading, setLoading] = useState(false);
  const dq = useDebounced(q);

  useEffect(() => setOffset(0), [dq, rig, source, dateFrom, dateTo]);

  const remove = async (s: StaffPlaySession) => {
    if (!confirm(`Delete ${s.player.name}'s session for ${formatDay(s.slot_date)} ${formatSlot({ start: s.slot_start, end: s.slot_end })}?`)) return;
    try {
      await staffApi.deleteSession(s.id);
      onChanged();
    } catch (err) {
      onAuthError(err);
    }
  };

  useEffect(() => {
    let live = true;
    setLoading(true);
    staffApi
      .sessions({
        q: dq,
        rig: rig === ANY ? undefined : rig,
        source: source === ANY ? undefined : source,
        date_from: dateFrom,
        date_to: dateTo,
        limit: PAGE_SIZE,
        offset,
      })
      .then((p) => live && setPage(p))
      .catch(onAuthError)
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, [dq, rig, source, dateFrom, dateTo, offset, refreshKey, onAuthError]);

  return (
    <Card className="border-border/50">
      <CardHeader>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Input placeholder="Search player or game" value={q} onChange={(e) => setQ(e.target.value)} className="lg:col-span-2" data-testid="input-log-search" />
          <Select value={rig} onValueChange={setRig}>
            <SelectTrigger aria-label="Rig"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value={ANY}>All rigs</SelectItem>
              {rigs.map((r) => (
                <SelectItem key={r.code} value={r.code}>{r.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={source} onValueChange={setSource}>
            <SelectTrigger aria-label="Source"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value={ANY}>All check-ins</SelectItem>
              <SelectItem value="player">Self check-in</SelectItem>
              <SelectItem value="rig">Reported by rig</SelectItem>
              <SelectItem value="staff">Entered at desk</SelectItem>
              <SelectItem value="import">Imported (Google Form)</SelectItem>
            </SelectContent>
          </Select>
          <div className="flex gap-2">
            <Input type="date" aria-label="From date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
            <Input type="date" aria-label="To date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {loading && !page ? (
          <div className="flex justify-center py-10"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
        ) : !page || page.results.length === 0 ? (
          <p className="text-center text-muted-foreground py-10">No sessions match.</p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Slot</TableHead>
                  <TableHead>Player</TableHead>
                  <TableHead>Rig</TableHead>
                  <TableHead>Games</TableHead>
                  <TableHead>Checked in</TableHead>
                  <TableHead className="w-10" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {page.results.map((s) => (
                  <TableRow key={s.id} className={loading ? "opacity-60" : ""}>
                    <TableCell className="whitespace-nowrap">{formatDay(s.slot_date)}</TableCell>
                    <TableCell className="whitespace-nowrap">
                      {formatSlot({ start: s.slot_start, end: s.slot_end })}
                      {s.duration_minutes ? <div className="text-xs text-muted-foreground">plays {formatDuration(s.duration_minutes)}</div> : null}
                    </TableCell>
                    <TableCell>
                      <div className="font-medium">{s.player.name}</div>
                      <div className="text-xs text-muted-foreground">{s.player.phone}</div>
                    </TableCell>
                    <TableCell>
                      <SessionRigSelect s={s} rigs={rigs} onSaved={onChanged} onAuthError={onAuthError} />
                    </TableCell>
                    <TableCell>
                      <GamesList s={s} />
                      {s.notes ? <div className="text-xs text-muted-foreground italic">{s.notes}</div> : null}
                    </TableCell>
                    <TableCell>
                      <SourceBadge s={s} />
                      <div className="text-xs text-muted-foreground mt-1 whitespace-nowrap">{formatWhen(s.checked_in_at)}</div>
                    </TableCell>
                    <TableCell>
                      <Button size="sm" variant="ghost" aria-label="Delete session" onClick={() => remove(s)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
        <Pager page={page} onOffset={setOffset} />
      </CardContent>
    </Card>
  );
}

// ------------------------------------------------------------- players tab

function ProfileGrid({ p }: { p: PlayerProfile }) {
  const rows: [string, string][] = [
    ["Who", p.persona],
    ["From", [p.city, p.state].filter(Boolean).join(", ")],
    ["Born", p.birth_years],
    ["Plays", p.games.join(", ")],
    ["Heard via", p.heard_from],
    ["WhatsApp", p.whatsapp_updates === null ? "" : p.whatsapp_updates ? "Yes" : "No"],
  ];
  return (
    <dl className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-2 text-sm" data-testid="player-profile">
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt className="text-xs uppercase tracking-widest font-racing text-muted-foreground">{label}</dt>
          <dd>{value || "—"}</dd>
        </div>
      ))}
    </dl>
  );
}

function PlayerDetailDialog({ playerId, onClose, onAuthError }: { playerId: number | null; onClose: () => void; onAuthError: (e: unknown) => void }) {
  const [data, setData] = useState<{ player: Player & PlayerProfile; sessions: StaffPlaySession[] } | null>(null);

  useEffect(() => {
    setData(null);
    if (playerId === null) return;
    staffApi.player(playerId).then(setData).catch(onAuthError);
  }, [playerId, onAuthError]);

  return (
    <Dialog open={playerId !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle className="font-racing uppercase tracking-widest">{data?.player.name ?? "Player"}</DialogTitle>
          <DialogDescription>
            {data
              ? [data.player.phone, data.player.email, `registered ${formatWhen(data.player.created_at)}`].filter(Boolean).join(" · ")
              : "Loading…"}
          </DialogDescription>
        </DialogHeader>
        {data ? <ProfileGrid p={data.player} /> : null}
        {!data ? (
          <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
        ) : data.sessions.length === 0 ? (
          <p className="text-muted-foreground py-6 text-center">No sessions yet.</p>
        ) : (
          <div className="max-h-[60vh] overflow-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Slot</TableHead>
                  <TableHead>Rig</TableHead>
                  <TableHead>Games</TableHead>
                  <TableHead>Checked in</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.sessions.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="whitespace-nowrap">{formatDay(s.slot_date)}</TableCell>
                    <TableCell className="whitespace-nowrap">
                      {formatSlot({ start: s.slot_start, end: s.slot_end })}
                      {s.duration_minutes ? <div className="text-xs text-muted-foreground">plays {formatDuration(s.duration_minutes)}</div> : null}
                    </TableCell>
                    <TableCell>{s.rig?.name ?? "—"}</TableCell>
                    <TableCell><GamesList s={s} /></TableCell>
                    <TableCell><SourceBadge s={s} /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function Players({ refreshKey, onAuthError }: { refreshKey: number; onAuthError: (e: unknown) => void }) {
  const [q, setQ] = useState("");
  const [offset, setOffset] = useState(0);
  const [page, setPage] = useState<Page<StaffPlayer> | null>(null);
  const [loading, setLoading] = useState(false);
  const [openId, setOpenId] = useState<number | null>(null);
  const dq = useDebounced(q);

  useEffect(() => setOffset(0), [dq]);

  useEffect(() => {
    let live = true;
    setLoading(true);
    staffApi
      .players({ q: dq, limit: PAGE_SIZE, offset })
      .then((p) => live && setPage(p))
      .catch(onAuthError)
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, [dq, offset, refreshKey, onAuthError]);

  return (
    <Card className="border-border/50">
      <CardHeader>
        <Input placeholder="Search name, mobile or email" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-md" data-testid="input-player-search" />
      </CardHeader>
      <CardContent>
        {loading && !page ? (
          <div className="flex justify-center py-10"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
        ) : !page || page.results.length === 0 ? (
          <p className="text-center text-muted-foreground py-10">No players match.</p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Mobile</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>City</TableHead>
                  <TableHead>Who</TableHead>
                  <TableHead>Registered</TableHead>
                  <TableHead className="text-right">Sessions</TableHead>
                  <TableHead>Last played</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {page.results.map((p) => (
                  <TableRow key={p.id} className={`cursor-pointer hover:bg-muted/40 ${loading ? "opacity-60" : ""}`} onClick={() => setOpenId(p.id)}>
                    <TableCell className="font-medium">{p.name}</TableCell>
                    <TableCell>{p.phone}</TableCell>
                    <TableCell className="break-all">{p.email || <span className="text-muted-foreground">—</span>}</TableCell>
                    <TableCell>{p.city || "—"}</TableCell>
                    <TableCell className="whitespace-nowrap">{p.persona || "—"}</TableCell>
                    <TableCell className="whitespace-nowrap">{formatWhen(p.created_at)}</TableCell>
                    <TableCell className="text-right">{p.session_count}</TableCell>
                    <TableCell className="whitespace-nowrap">{formatWhen(p.last_played_at)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
        <Pager page={page} onOffset={setOffset} />
      </CardContent>
      <PlayerDetailDialog playerId={openId} onClose={() => setOpenId(null)} onAuthError={onAuthError} />
    </Card>
  );
}

// --------------------------------------------------------- check-in dialog

function CheckInDialog({ open, onOpenChange, rigs, slotLabel, onSaved }: { open: boolean; onOpenChange: (o: boolean) => void; rigs: Rig[]; slotLabel: string | null; onSaved: (msg: string) => void }) {
  const empty = { who: "", rig: ANY, duration: ANY, game: "", track: "", notes: "" };
  const [form, setForm] = useState(empty);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(empty);
      setError("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const who = form.who.trim();
    if (!who) {
      setError("Enter the player's mobile number or email");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const res = await staffApi.checkIn({
        identifier: who,
        rig: form.rig === ANY ? null : form.rig,
        duration_minutes: form.duration === ANY ? null : Number(form.duration),
        game: form.game.trim(),
        track: form.track.trim(),
        notes: form.notes.trim(),
      });
      onOpenChange(false);
      onSaved(res.session_created ? `Checked in ${res.player.name} for ${formatSlot({ start: res.slot_start, end: res.slot_end })}.` : `${res.player.name} was already checked in for this slot${form.rig !== ANY ? "; rig updated" : ""}${form.game.trim() ? "; game added" : ""}.`);
    } catch (err) {
      setError(err instanceof ApiError ? err.fields.player || err.message : "Could not save");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={submit}>
          <DialogHeader>
            <DialogTitle className="font-racing uppercase tracking-widest">Check in a player</DialogTitle>
            <DialogDescription>{slotLabel ? `Counts a session for the current slot (${slotLabel}), once per player. Pick the rig they will play on; add a game to log what they play.` : "The venue is closed right now, so check-ins will be refused. Change today's hours in Schedule if needed."}</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-4">
            <div>
              <label className="text-xs uppercase tracking-widest font-racing text-muted-foreground">Mobile or email</label>
              <Input value={form.who} onChange={(e) => setForm({ ...form, who: e.target.value })} placeholder="98765 43210" autoFocus data-testid="input-checkin-who" />
            </div>
            <div>
              <label className="text-xs uppercase tracking-widest font-racing text-muted-foreground">Rig</label>
              <Select value={form.rig} onValueChange={(rig) => setForm({ ...form, rig })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={ANY}>Not assigned yet</SelectItem>
                  {rigs.filter((r) => r.is_active).map((r) => (
                    <SelectItem key={r.code} value={r.code}>{r.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-xs uppercase tracking-widest font-racing text-muted-foreground">Play time</label>
              <Select value={form.duration} onValueChange={(duration) => setForm({ ...form, duration })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={ANY}>Not set</SelectItem>
                  {DURATIONS.map((d) => (
                    <SelectItem key={d.minutes} value={String(d.minutes)}>{d.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs uppercase tracking-widest font-racing text-muted-foreground">Game</label>
                <Input value={form.game} onChange={(e) => setForm({ ...form, game: e.target.value })} placeholder="Assetto Corsa" />
              </div>
              <div>
                <label className="text-xs uppercase tracking-widest font-racing text-muted-foreground">Track</label>
                <Input value={form.track} onChange={(e) => setForm({ ...form, track: e.target.value })} placeholder="Monza" />
              </div>
            </div>
            <div>
              <label className="text-xs uppercase tracking-widest font-racing text-muted-foreground">Notes</label>
              <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} maxLength={1000} />
            </div>
            {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={saving} data-testid="button-checkin-save">
              {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
              Check in
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ------------------------------------------------------------------- page

export default function AdminDashboardPage() {
  const [, navigate] = useLocation();
  const [stats, setStats] = useState<StaffStats | null>(null);
  const [rigs, setRigs] = useState<Rig[]>([]);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [checkInOpen, setCheckInOpen] = useState(false);
  const [notice, setNotice] = useState("");

  const signOut = useCallback(() => {
    staffAuth.clear();
    navigate("/admin");
  }, [navigate]);

  const onAuthError = useCallback(
    (err: unknown) => {
      if (err instanceof ApiError && err.status === 401) signOut();
      else setError(err instanceof ApiError ? err.message : "Something went wrong");
    },
    [signOut],
  );

  useEffect(() => {
    if (!staffAuth.token()) {
      navigate("/admin");
      return;
    }
    setError("");
    staffApi.stats().then(setStats).catch(onAuthError);
    staffApi.rigs().then(setRigs).catch(onAuthError);
  }, [refreshKey, navigate, onAuthError]);

  const refresh = () => setRefreshKey((k) => k + 1);

  const slot = stats?.status.current_slot ?? null;
  const tiles = [
    { icon: Clock, label: slot ? `Now: ${formatSlot(slot)}` : "Closed now", value: slot ? stats?.in_current_slot : "—" },
    { icon: CalendarCheck, label: "Sessions today", value: stats?.sessions_today },
    { icon: Gamepad2, label: "Games today", value: stats?.games_today },
    { icon: UserPlus, label: "New players today", value: stats?.players_today },
    { icon: Users, label: "Players", value: stats?.players_total },
    { icon: MonitorPlay, label: "Active rigs", value: stats?.rigs_active },
  ];

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border/50 bg-background/95 sticky top-0 z-20 backdrop-blur">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-primary" />
            <span className="font-racing font-bold tracking-widest uppercase text-foreground">
              MetaRacing <span className="text-primary">Admin</span>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground hidden sm:inline">{staffAuth.name()}</span>
            <Button size="sm" variant="outline" onClick={refresh} aria-label="Refresh">
              <RefreshCw className="w-4 h-4" />
            </Button>
            <Button size="sm" onClick={() => setCheckInOpen(true)} data-testid="button-open-checkin">
              <PlusCircle className="w-4 h-4 mr-1.5" /> Check in
            </Button>
            <Button size="sm" variant="ghost" onClick={signOut} aria-label="Sign out" data-testid="button-staff-signout">
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {error ? <p className="text-destructive" role="alert">{error}</p> : null}
        {notice ? <p className="text-sm text-green-400" role="status">{notice}</p> : null}

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {tiles.map(({ icon: Icon, label, value }) => (
            <Card key={label} className="border-border/50">
              <CardContent className="p-4">
                <Icon className="w-4 h-4 text-primary mb-2" />
                <div className="font-racing text-2xl font-bold text-foreground">{value ?? "—"}</div>
                <div className="text-xs uppercase tracking-widest text-muted-foreground font-racing">{label}</div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Tabs defaultValue="log">
          <TabsList>
            <TabsTrigger value="log"><Activity className="w-4 h-4 mr-1.5" /> Play log</TabsTrigger>
            <TabsTrigger value="players"><Users className="w-4 h-4 mr-1.5" /> Players</TabsTrigger>
            <TabsTrigger value="rigs" data-testid="tab-rigs"><MonitorPlay className="w-4 h-4 mr-1.5" /> Rigs</TabsTrigger>
            <TabsTrigger value="schedule" data-testid="tab-schedule"><CalendarClock className="w-4 h-4 mr-1.5" /> Schedule</TabsTrigger>
          </TabsList>
          <TabsContent value="log" className="mt-4">
            <PlayLog rigs={rigs} refreshKey={refreshKey} onAuthError={onAuthError} onChanged={refresh} />
          </TabsContent>
          <TabsContent value="players" className="mt-4">
            <Players refreshKey={refreshKey} onAuthError={onAuthError} />
          </TabsContent>
          <TabsContent value="rigs" className="mt-4">
            <RigsPanel rigs={rigs} onAuthError={onAuthError} onChanged={refresh} />
          </TabsContent>
          <TabsContent value="schedule" className="mt-4">
            <ScheduleEditor onAuthError={onAuthError} onChanged={refresh} />
          </TabsContent>
        </Tabs>

      </main>

      <CheckInDialog open={checkInOpen} onOpenChange={setCheckInOpen} rigs={rigs} slotLabel={slot ? formatSlot(slot) : null} onSaved={(msg) => { setNotice(msg); refresh(); }} />
    </div>
  );
}
