import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CalendarCheck, CheckCircle2, Clock, Flag, Gamepad2, Loader2, LogOut, Mail, MonitorPlay, Phone } from "lucide-react";
import {
  ApiError,
  formatDay,
  formatDuration,
  formatSlot,
  formatWhen,
  playerApi,
  playerAuth,
  type CheckinResult,
  type PlayerPayload,
} from "@/lib/api";

function CheckinNotice({ result }: { result: CheckinResult }) {
  if (result.status === "counted")
    return (
      <span>
        Checked in for <b>{formatSlot(result.slot)}</b>. This visit counts as a session.
      </span>
    );
  if (result.status === "already_counted")
    return (
      <span>
        You're already checked in for <b>{formatSlot(result.slot)}</b>. Logging in again doesn't add another session.
      </span>
    );
  return <span>The venue is closed right now, so no session was counted.</span>;
}

export default function MePage() {
  const [, navigate] = useLocation();
  const [data, setData] = useState<PlayerPayload | null>(null);
  const [notice, setNotice] = useState<CheckinResult | null>(() => playerAuth.takeCheckin());
  const [error, setError] = useState("");
  const [checkingIn, setCheckingIn] = useState(false);

  const handleError = (err: unknown) => {
    if (err instanceof ApiError && err.status === 401) {
      playerAuth.clear();
      window.location.assign("/#play");
      return;
    }
    setError(err instanceof ApiError ? err.message : "Could not load your sessions");
  };

  useEffect(() => {
    if (!playerAuth.token()) {
      window.location.assign("/#play");
      return;
    }
    playerApi.me().then(setData).catch(handleError);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const checkIn = async () => {
    setCheckingIn(true);
    try {
      const res = await playerApi.checkIn();
      setData(res);
      setNotice(res.checkin);
    } catch (err) {
      handleError(err);
    } finally {
      setCheckingIn(false);
    }
  };

  const signOut = () => {
    playerAuth.clear();
    navigate("/");
  };

  const sessions = data?.sessions ?? [];
  const gameCount = sessions.reduce((n, s) => n + s.games.length, 0);
  const status = data?.status;

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      <div className="absolute inset-0 racing-grid opacity-10 pointer-events-none" />
      <header className="relative z-10 border-b border-border/50">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <a href="/" className="flex items-center gap-2.5">
            <img src="/images/metaracing-mark.png" alt="MetaRacing" width={240} height={172} className="h-8 w-auto object-contain" />
            <span className="font-racing font-bold tracking-widest uppercase text-foreground">
              Meta<span className="text-primary">Racing</span>
            </span>
          </a>
          <Button variant="ghost" size="sm" onClick={signOut} data-testid="button-player-signout">
            <LogOut className="w-4 h-4 mr-1.5" /> Sign out
          </Button>
        </div>
      </header>

      <main className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 py-10">
        {error ? (
          <p className="text-destructive" role="alert">{error}</p>
        ) : !data ? (
          <div className="flex justify-center py-24">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : (
          <>
            {notice ? (
              <div className="mb-6 flex items-start gap-2 rounded-md border border-primary/30 bg-primary/10 px-4 py-3 text-sm" role="status" data-testid="text-checkin-notice">
                <CheckCircle2 className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                <CheckinNotice result={notice} />
              </div>
            ) : null}

            <div className="mb-8">
              <Badge variant="outline" className="border-primary/40 text-primary font-racing text-xs tracking-widest uppercase mb-3">
                Racer Profile
              </Badge>
              <h1 className="font-racing text-3xl md:text-4xl font-bold uppercase tracking-tight text-foreground" data-testid="text-player-name">
                {data.player.name}
              </h1>
              <div className="flex flex-wrap gap-x-6 gap-y-1 mt-2 text-sm text-muted-foreground">
                <span className="flex items-center gap-1.5"><Phone className="w-3.5 h-3.5" /> {data.player.phone}</span>
                {data.player.email ? (
                  <span className="flex items-center gap-1.5"><Mail className="w-3.5 h-3.5" /> {data.player.email}</span>
                ) : null}
                <span>Registered {formatWhen(data.player.created_at)}</span>
              </div>
            </div>

            <Card className="border-border/50 mb-8" data-testid="card-current-slot">
              <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="flex items-start gap-3">
                  <Clock className="w-5 h-5 text-accent mt-0.5" />
                  {status?.current_slot ? (
                    <div>
                      <div className="text-xs uppercase tracking-widest font-racing text-muted-foreground">Current slot</div>
                      <div className="font-racing text-lg text-foreground">{formatSlot(status.current_slot)}</div>
                      <div className="text-sm text-muted-foreground">
                        {status.checked_in ? "You're checked in for this slot." : "You're not checked in for this slot yet."}
                      </div>
                      {status.checked_in ? (
                        <div className="flex items-center gap-1.5 mt-1 text-sm" data-testid="text-current-rig">
                          <MonitorPlay className="w-3.5 h-3.5 text-primary" />
                          {status.rig ? (
                            <span className="text-foreground">Your rig: <span className="font-medium">{status.rig.name}</span></span>
                          ) : (
                            <span className="text-muted-foreground">Rig not assigned yet; the front desk will set it.</span>
                          )}
                        </div>
                      ) : null}
                    </div>
                  ) : (
                    <div>
                      <div className="text-xs uppercase tracking-widest font-racing text-muted-foreground">Closed now</div>
                      <div className="text-sm text-muted-foreground">
                        {status?.next_slot
                          ? `Next slot: ${formatDay(status.next_slot.date)}, ${formatSlot(status.next_slot)}`
                          : "No upcoming slots this week."}
                      </div>
                    </div>
                  )}
                </div>
                {status?.current_slot && !status.checked_in ? (
                  <Button onClick={checkIn} disabled={checkingIn} className="font-racing uppercase tracking-widest" data-testid="button-player-checkin">
                    {checkingIn ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CalendarCheck className="w-4 h-4 mr-2" />}
                    Check in
                  </Button>
                ) : null}
              </CardContent>
            </Card>

            <div className="grid grid-cols-3 gap-4 mb-8">
              {[
                { icon: Flag, label: "Sessions", value: String(sessions.length) },
                { icon: Gamepad2, label: "Games played", value: String(gameCount) },
                { icon: CalendarCheck, label: "Last visit", value: sessions[0] ? formatDay(sessions[0].slot_date) : "—" },
              ].map(({ icon: Icon, label, value }) => (
                <Card key={label} className="border-border/50">
                  <CardContent className="p-4">
                    <Icon className="w-4 h-4 text-primary mb-2" />
                    <div className="font-racing text-xl md:text-2xl font-bold text-foreground">{value}</div>
                    <div className="text-xs uppercase tracking-widest text-muted-foreground font-racing">{label}</div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <Card className="border-border/50">
              <CardHeader>
                <CardTitle className="font-racing uppercase tracking-widest text-lg">Your sessions</CardTitle>
                <p className="text-xs text-muted-foreground">One session per 1-hour slot you visit, with the rig you raced on and the games you played.</p>
              </CardHeader>
              <CardContent>
                {sessions.length === 0 ? (
                  <div className="text-center py-10 text-muted-foreground">
                    <p className="mb-1">No sessions yet.</p>
                    <p className="text-sm">Log in at the venue during opening hours to check in.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Date</TableHead>
                          <TableHead>Slot</TableHead>
                          <TableHead>Rig</TableHead>
                          <TableHead>Games</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {sessions.map((s) => (
                          <TableRow key={s.id}>
                            <TableCell className="whitespace-nowrap">{formatDay(s.slot_date)}</TableCell>
                            <TableCell className="whitespace-nowrap">
                              {formatSlot({ start: s.slot_start, end: s.slot_end })}
                              {s.duration_minutes ? <div className="text-xs text-muted-foreground">{formatDuration(s.duration_minutes)}</div> : null}
                            </TableCell>
                            <TableCell className="whitespace-nowrap" data-testid={`text-session-rig-${s.id}`}>
                              {s.rig ? s.rig.name : <span className="text-muted-foreground">—</span>}
                            </TableCell>
                            <TableCell>
                              {s.games.length === 0 ? (
                                <span className="text-muted-foreground">—</span>
                              ) : (
                                <ul className="space-y-0.5">
                                  {s.games.map((g) => (
                                    <li key={g.id}>
                                      {g.game || "Game"}
                                      {g.track ? <span className="text-muted-foreground"> · {g.track}</span> : null}
                                      {g.rig && g.rig.code !== s.rig?.code ? <span className="text-muted-foreground"> · {g.rig.name}</span> : null}
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </main>
    </div>
  );
}
