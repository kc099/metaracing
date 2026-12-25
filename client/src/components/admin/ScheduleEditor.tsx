import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Loader2, Plus, Save, Trash2 } from "lucide-react";
import {
  ApiError,
  WEEKDAY_NAMES,
  formatClock,
  formatDay,
  formatSlot,
  staffApi,
  type ScheduleConfig,
  type WeeklyHours,
} from "@/lib/api";

const EVERY_DAY = "every";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="text-xs uppercase tracking-widest font-racing text-muted-foreground">{label}</label>
      {children}
    </div>
  );
}

export default function ScheduleEditor({ onAuthError, onChanged }: { onAuthError: (e: unknown) => void; onChanged: () => void }) {
  const [config, setConfig] = useState<ScheduleConfig | null>(null);
  const [weekly, setWeekly] = useState<WeeklyHours[]>([]);
  const [savingWeekly, setSavingWeekly] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [brk, setBrk] = useState({ weekday: EVERY_DAY, starts_at: "13:00", ends_at: "14:00", label: "" });
  const [ovr, setOvr] = useState({ date: "", is_open: false, opens_at: "10:00", closes_at: "18:00", note: "" });

  const apply = (c: ScheduleConfig) => {
    setConfig(c);
    setWeekly(c.weekly);
    onChanged();
  };

  useEffect(() => {
    staffApi
      .schedule()
      .then((c) => {
        setConfig(c);
        setWeekly(c.weekly);
      })
      .catch(onAuthError);
  }, [onAuthError]);

  const run = async (fn: () => Promise<ScheduleConfig>, ok: string) => {
    setError("");
    setMessage("");
    try {
      apply(await fn());
      setMessage(ok);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) onAuthError(err);
      else setError(err instanceof ApiError ? err.message : "Could not save");
    }
  };

  const saveWeekly = async () => {
    setSavingWeekly(true);
    await run(() => staffApi.saveWeekly(weekly), "Opening hours saved.");
    setSavingWeekly(false);
  };

  const setDay = (weekday: number, patch: Partial<WeeklyHours>) =>
    setWeekly((rows) => rows.map((r) => (r.weekday === weekday ? { ...r, ...patch } : r)));

  if (!config) {
    return (
      <div className="flex justify-center py-10">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  const today = config.today;

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">
        Slots are {config.slot_minutes} minutes, starting at opening time and after each break. Times are venue time ({config.timezone}).
        Players are checked in to whichever slot is running when they log in.
      </p>
      {message ? <p className="text-sm text-green-400" role="status">{message}</p> : null}
      {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}

      <Card className="border-border/50">
        <CardHeader>
          <CardTitle className="font-racing uppercase tracking-widest text-base">
            Today · {formatDay(today.date)}
            {today.special_hours ? <Badge variant="outline" className="ml-2 text-amber-400 border-amber-500/40">Special hours</Badge> : null}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {today.slots.length === 0 ? (
            <p className="text-muted-foreground">Closed today{today.note ? ` (${today.note})` : ""}.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {today.slots.map((s) => (
                <span key={s.start} className="rounded-md border border-border/50 px-2.5 py-1 text-xs font-racing">
                  {formatSlot(s)}
                </span>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="border-border/50">
        <CardHeader>
          <CardTitle className="font-racing uppercase tracking-widest text-base">Weekly opening hours</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {weekly.map((d) => (
            <div key={d.weekday} className="grid grid-cols-[7rem_auto_1fr_1fr] items-center gap-3" data-testid={`row-weekday-${d.weekday}`}>
              <span className="text-sm font-medium">{WEEKDAY_NAMES[d.weekday]}</span>
              <div className="flex items-center gap-2">
                <Switch checked={d.is_open} onCheckedChange={(v) => setDay(d.weekday, { is_open: v })} aria-label={`${WEEKDAY_NAMES[d.weekday]} open`} />
                <span className="text-xs text-muted-foreground w-12">{d.is_open ? "Open" : "Closed"}</span>
              </div>
              <Input type="time" step={300} value={d.opens_at} disabled={!d.is_open} onChange={(e) => setDay(d.weekday, { opens_at: e.target.value })} aria-label="Opens at" />
              <Input type="time" step={300} value={d.closes_at} disabled={!d.is_open} onChange={(e) => setDay(d.weekday, { closes_at: e.target.value })} aria-label="Closes at" />
            </div>
          ))}
          <div className="pt-2">
            <Button onClick={saveWeekly} disabled={savingWeekly} data-testid="button-save-weekly">
              {savingWeekly ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
              Save hours
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/50">
        <CardHeader>
          <CardTitle className="font-racing uppercase tracking-widest text-base">Breaks</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {config.breaks.length === 0 ? (
            <p className="text-sm text-muted-foreground">No breaks.</p>
          ) : (
            <ul className="space-y-2">
              {config.breaks.map((b) => (
                <li key={b.id} className="flex items-center justify-between rounded-md border border-border/40 px-3 py-2 text-sm">
                  <span>
                    <b>{b.weekday === null ? "Every day" : WEEKDAY_NAMES[b.weekday]}</b> · {formatClock(b.starts_at)} – {formatClock(b.ends_at)}
                    {b.label ? <span className="text-muted-foreground"> · {b.label}</span> : null}
                  </span>
                  <Button size="sm" variant="ghost" aria-label="Remove break" onClick={() => run(() => staffApi.deleteBreak(b.id), "Break removed.")}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
          <div className="grid gap-3 sm:grid-cols-5 items-end">
            <Field label="Day">
              <Select value={brk.weekday} onValueChange={(weekday) => setBrk({ ...brk, weekday })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={EVERY_DAY}>Every day</SelectItem>
                  {WEEKDAY_NAMES.map((n, i) => (
                    <SelectItem key={n} value={String(i)}>{n}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="From">
              <Input type="time" step={300} value={brk.starts_at} onChange={(e) => setBrk({ ...brk, starts_at: e.target.value })} />
            </Field>
            <Field label="To">
              <Input type="time" step={300} value={brk.ends_at} onChange={(e) => setBrk({ ...brk, ends_at: e.target.value })} />
            </Field>
            <Field label="Label">
              <Input value={brk.label} maxLength={50} placeholder="Lunch" onChange={(e) => setBrk({ ...brk, label: e.target.value })} />
            </Field>
            <Button
              variant="outline"
              data-testid="button-add-break"
              onClick={() =>
                run(
                  () =>
                    staffApi.addBreak({
                      weekday: brk.weekday === EVERY_DAY ? null : Number(brk.weekday),
                      starts_at: brk.starts_at,
                      ends_at: brk.ends_at,
                      label: brk.label.trim(),
                    }),
                  "Break added.",
                )
              }
            >
              <Plus className="w-4 h-4 mr-1.5" /> Add break
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/50">
        <CardHeader>
          <CardTitle className="font-racing uppercase tracking-widest text-base">Holidays & special hours</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {config.overrides.length === 0 ? (
            <p className="text-sm text-muted-foreground">None coming up.</p>
          ) : (
            <ul className="space-y-2">
              {config.overrides.map((o) => (
                <li key={o.id} className="flex items-center justify-between rounded-md border border-border/40 px-3 py-2 text-sm">
                  <span>
                    <b>{formatDay(o.date)}</b> · {o.is_open ? `${formatClock(o.opens_at)} – ${formatClock(o.closes_at)}` : "Closed"}
                    {o.note ? <span className="text-muted-foreground"> · {o.note}</span> : null}
                  </span>
                  <Button size="sm" variant="ghost" aria-label="Remove" onClick={() => run(() => staffApi.deleteOverride(o.id), "Removed.")}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
          <div className="grid gap-3 sm:grid-cols-6 items-end">
            <Field label="Date">
              <Input type="date" value={ovr.date} onChange={(e) => setOvr({ ...ovr, date: e.target.value })} />
            </Field>
            <Field label="Open?">
              <div className="flex items-center gap-2 h-9">
                <Switch checked={ovr.is_open} onCheckedChange={(is_open) => setOvr({ ...ovr, is_open })} aria-label="Open on this date" />
                <span className="text-xs text-muted-foreground">{ovr.is_open ? "Special hours" : "Closed"}</span>
              </div>
            </Field>
            <Field label="Opens">
              <Input type="time" step={300} value={ovr.opens_at} disabled={!ovr.is_open} onChange={(e) => setOvr({ ...ovr, opens_at: e.target.value })} />
            </Field>
            <Field label="Closes">
              <Input type="time" step={300} value={ovr.closes_at} disabled={!ovr.is_open} onChange={(e) => setOvr({ ...ovr, closes_at: e.target.value })} />
            </Field>
            <Field label="Note">
              <Input value={ovr.note} maxLength={100} placeholder="Diwali" onChange={(e) => setOvr({ ...ovr, note: e.target.value })} />
            </Field>
            <Button
              variant="outline"
              disabled={!ovr.date}
              data-testid="button-save-override"
              onClick={() =>
                run(
                  () =>
                    staffApi.saveOverride({
                      date: ovr.date,
                      is_open: ovr.is_open,
                      opens_at: ovr.is_open ? ovr.opens_at : null,
                      closes_at: ovr.is_open ? ovr.closes_at : null,
                      note: ovr.note.trim(),
                    }),
                  "Date saved.",
                )
              }
            >
              <Save className="w-4 h-4 mr-1.5" /> Save date
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
