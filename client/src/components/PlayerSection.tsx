import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CalendarCheck, CheckCircle2, Clock, Flag, History, Loader2, UserPlus } from "lucide-react";
import {
  ApiError,
  BIRTH_YEARS,
  DURATIONS,
  GAME_OPTIONS,
  HEARD_FROM,
  PERSONAS,
  formatDay,
  formatDuration,
  formatSlot,
  playerApi,
  playerAuth,
  publicApi,
  type PublicCheckin,
  type RegisterBody,
  type RigRef,
  type VenueStatus,
} from "@/lib/api";

const phoneSchema = z
  .string()
  .trim()
  .transform((v) => v.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, ""))
  .refine((v) => /^[6-9]\d{9}$/.test(v), "Enter a valid 10-digit mobile number");

const emailSchema = z.string().trim().toLowerCase().email("Enter a valid email");

const OTHER = "Other";
const CITIES = ["Vijayawada"];
const STATES = ["Andhra Pradesh", "Telangana"];

const pickOrOther = (choice: string, other: string) => (choice === OTHER ? other.trim().replace(/\s+/g, " ") : choice);

const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Enter your name")
      .max(100)
      .regex(/^[A-Za-z][A-Za-z .'-]*$/, "Use letters and spaces only"),
    phone: phoneSchema,
    email: z.union([z.literal(""), emailSchema]),
    cityChoice: z.string().min(1, "Choose your city"),
    cityOther: z.string().max(100),
    stateChoice: z.string().min(1, "Choose your state"),
    stateOther: z.string().max(100),
    persona: z.enum(PERSONAS, { errorMap: () => ({ message: "Choose one" }) }),
    birth_years: z.string(),
    games: z.array(z.string()).min(1, "Pick at least one"),
    duration: z.string().min(1, "Choose how long you'll play"),
    heardChoice: z.string().min(1, "Choose one"),
    heardOther: z.string().max(100),
    whatsapp: z.enum(["yes", "no"], { errorMap: () => ({ message: "Choose yes or no" }) }),
  })
  .superRefine((v, ctx) => {
    if (v.cityChoice === OTHER && !v.cityOther.trim()) ctx.addIssue({ code: "custom", path: ["cityOther"], message: "Enter your city" });
    if (v.stateChoice === OTHER && !v.stateOther.trim()) ctx.addIssue({ code: "custom", path: ["stateOther"], message: "Enter your state" });
    if (v.heardChoice === OTHER && !v.heardOther.trim()) ctx.addIssue({ code: "custom", path: ["heardOther"], message: "Tell us where" });
  });

const labelCls = "text-xs uppercase tracking-widest font-racing";

const identifierSchema = z
  .string()
  .trim()
  .min(1, "Enter your mobile number or email")
  .refine(
    (v) => (v.includes("@") ? z.string().email().safeParse(v).success : /^[6-9]\d{9}$/.test(v.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, ""))),
    "Enter a valid 10-digit mobile number or an email",
  );

const lookupSchema = z.object({ identifier: identifierSchema });

const checkinSchema = z.object({
  identifier: identifierSchema,
  duration: z.string().min(1, "Choose how long you'll play"),
  rig: z.string().min(1, "Choose a rig"),
});


type RegisterForm = z.input<typeof registerSchema>;
type LookupForm = z.input<typeof lookupSchema>;
type CheckinForm = z.input<typeof checkinSchema>;

function RegisterPanel({ onDone, initialContact }: { onDone: () => void; initialContact: string }) {
  const [error, setError] = useState("");
  const form = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: "",
      phone: initialContact.includes("@") ? "" : initialContact,
      email: initialContact.includes("@") ? initialContact : "",
      cityChoice: "Vijayawada",
      cityOther: "",
      stateChoice: "Andhra Pradesh",
      stateOther: "",
      persona: undefined,
      birth_years: "",
      games: [],
      duration: "",
      heardChoice: "",
      heardOther: "",
      whatsapp: undefined,
    },
  });
  const [cityChoice, stateChoice, heardChoice] = form.watch(["cityChoice", "stateChoice", "heardChoice"]);

  const onSubmit = async (values: RegisterForm) => {
    setError("");
    const v = registerSchema.parse(values);
    const body: RegisterBody = {
      name: v.name,
      phone: v.phone,
      email: v.email || null,
      city: pickOrOther(v.cityChoice, v.cityOther),
      state: pickOrOther(v.stateChoice, v.stateOther),
      persona: v.persona,
      birth_years: v.birth_years,
      games: v.games,
      heard_from: pickOrOther(v.heardChoice, v.heardOther),
      whatsapp_updates: v.whatsapp === "yes",
      duration_minutes: Number(v.duration),
    };
    try {
      const res = await playerApi.register(body);
      playerAuth.save(res.token);
      playerAuth.stashCheckin(res.checkin);
      onDone();
    } catch (err) {
      if (err instanceof ApiError) {
        const fieldMap: Record<string, keyof RegisterForm> = {
          name: "name",
          phone: "phone",
          email: "email",
          city: "cityOther",
          state: "stateOther",
          persona: "persona",
          birth_years: "birth_years",
          games: "games",
          heard_from: "heardOther",
          whatsapp_updates: "whatsapp",
          duration_minutes: "duration",
        };
        let fieldErrorShown = false;
        for (const [key, field] of Object.entries(fieldMap)) {
          if (err.fields[key]) {
            form.setError(field, { message: err.fields[key] });
            fieldErrorShown = true;
          }
        }
        if (!fieldErrorShown) setError(err.message);
      } else {
        setError("Something went wrong. Please try again.");
      }
    }
  };

  const choiceSelect = (name: "cityChoice" | "stateChoice" | "heardChoice", label: string, options: readonly string[], placeholder: string) => (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel className={labelCls}>{label}</FormLabel>
          <Select value={field.value} onValueChange={field.onChange}>
            <FormControl>
              <SelectTrigger data-testid={`select-${name}`}>
                <SelectValue placeholder={placeholder} />
              </SelectTrigger>
            </FormControl>
            <SelectContent>
              {options.map((o) => (
                <SelectItem key={o} value={o}>{o}</SelectItem>
              ))}
              <SelectItem value={OTHER}>Other</SelectItem>
            </SelectContent>
          </Select>
          <FormMessage />
        </FormItem>
      )}
    />
  );

  const otherInput = (name: "cityOther" | "stateOther" | "heardOther", placeholder: string) => (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormControl>
            <Input placeholder={placeholder} maxLength={100} {...field} data-testid={`input-${name}`} />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5" data-testid="form-register">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel className={labelCls}>Full name</FormLabel>
              <FormControl>
                <Input autoComplete="name" placeholder="Your name" {...field} data-testid="input-name" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="grid sm:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="phone"
            render={({ field }) => (
              <FormItem>
                <FormLabel className={labelCls}>Mobile number</FormLabel>
                <FormControl>
                  <Input type="tel" inputMode="tel" autoComplete="tel" placeholder="98765 43210" {...field} data-testid="input-phone" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel className={labelCls}>
                  Email <span className="normal-case tracking-normal text-muted-foreground">(optional)</span>
                </FormLabel>
                <FormControl>
                  <Input type="email" autoComplete="email" placeholder="you@example.com" {...field} data-testid="input-email" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            {choiceSelect("cityChoice", "City", CITIES, "Choose your city")}
            {cityChoice === OTHER ? otherInput("cityOther", "Your city") : null}
          </div>
          <div className="space-y-2">
            {choiceSelect("stateChoice", "State", STATES, "Choose your state")}
            {stateChoice === OTHER ? otherInput("stateOther", "Your state") : null}
          </div>
        </div>

        <FormField
          control={form.control}
          name="persona"
          render={({ field }) => (
            <FormItem>
              <FormLabel className={labelCls}>Who are you?</FormLabel>
              <FormControl>
                <RadioGroup value={field.value ?? ""} onValueChange={field.onChange} className="grid grid-cols-2 gap-2" data-testid="radio-persona">
                  {PERSONAS.map((p) => (
                    <label key={p} className="flex items-center gap-2 rounded-md border border-border/50 px-3 py-2 text-sm cursor-pointer has-[[data-state=checked]]:border-primary/60">
                      <RadioGroupItem value={p} />
                      {p}
                    </label>
                  ))}
                </RadioGroup>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="games"
          render={({ field }) => (
            <FormItem>
              <FormLabel className={labelCls}>What games do you play?</FormLabel>
              <div className="grid grid-cols-2 gap-2" data-testid="checkbox-games">
                {GAME_OPTIONS.map((g) => (
                  <label key={g} className="flex items-center gap-2 rounded-md border border-border/50 px-3 py-2 text-sm cursor-pointer has-[[data-state=checked]]:border-primary/60">
                    <Checkbox
                      checked={field.value.includes(g)}
                      onCheckedChange={(on) => field.onChange(on ? [...field.value, g] : field.value.filter((x) => x !== g))}
                    />
                    {g}
                  </label>
                ))}
              </div>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid sm:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="duration"
            render={({ field }) => (
              <FormItem>
                <FormLabel className={labelCls}>How long will you play?</FormLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <FormControl>
                    <SelectTrigger data-testid="select-duration">
                      <SelectValue placeholder="Choose" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {DURATIONS.map((d) => (
                      <SelectItem key={d.minutes} value={String(d.minutes)}>{d.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="birth_years"
            render={({ field }) => (
              <FormItem>
                <FormLabel className={labelCls}>
                  Born in <span className="normal-case tracking-normal text-muted-foreground">(optional)</span>
                </FormLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <FormControl>
                    <SelectTrigger data-testid="select-birth-years">
                      <SelectValue placeholder="Choose" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {BIRTH_YEARS.map((b) => (
                      <SelectItem key={b} value={b}>{b}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            {choiceSelect("heardChoice", "How did you hear about us?", HEARD_FROM, "Choose")}
            {heardChoice === OTHER ? otherInput("heardOther", "Where did you hear about us?") : null}
          </div>
          <FormField
            control={form.control}
            name="whatsapp"
            render={({ field }) => (
              <FormItem>
                <FormLabel className={labelCls}>Updates on our WhatsApp group?</FormLabel>
                <FormControl>
                  <RadioGroup value={field.value ?? ""} onValueChange={field.onChange} className="flex gap-2" data-testid="radio-whatsapp">
                    {[["yes", "Yes"], ["no", "No"]].map(([value, label]) => (
                      <label key={value} className="flex flex-1 items-center gap-2 rounded-md border border-border/50 px-3 py-2 text-sm cursor-pointer has-[[data-state=checked]]:border-primary/60">
                        <RadioGroupItem value={value} />
                        {label}
                      </label>
                    ))}
                  </RadioGroup>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <p className="text-xs text-muted-foreground">
          One registration per mobile number. Your visit date and time slot are taken from the venue clock: if we're open, this checks you in for
          the current slot. Next time, just use Check in with your mobile number.
        </p>
        {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
        <Button type="submit" className="w-full font-racing uppercase tracking-widest" disabled={form.formState.isSubmitting} data-testid="button-register">
          {form.formState.isSubmitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Flag className="w-4 h-4 mr-2" />}
          Register to play
        </Button>
      </form>
    </Form>
  );
}

function LookupPanel({ onDone }: { onDone: () => void }) {
  const [error, setError] = useState("");
  const form = useForm<LookupForm>({
    resolver: zodResolver(lookupSchema),
    defaultValues: { identifier: "" },
  });

  const onSubmit = async (values: LookupForm) => {
    setError("");
    try {
      const res = await playerApi.lookup(values.identifier.trim());
      playerAuth.save(res.token);
      onDone();
    } catch (err) {
      setError(err instanceof ApiError ? err.fields.identifier || err.message : "Something went wrong. Please try again.");
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" data-testid="form-lookup">
        <FormField
          control={form.control}
          name="identifier"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-xs uppercase tracking-widest font-racing">Mobile number or email</FormLabel>
              <FormControl>
                <Input autoComplete="username" placeholder="98765 43210 or you@example.com" {...field} data-testid="input-lookup-identifier" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <p className="text-xs text-muted-foreground">See your past sessions, rigs and games. Logging in does not count a session; use Check in when you come to play.</p>
        {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
        <Button type="submit" className="w-full font-racing uppercase tracking-widest" disabled={form.formState.isSubmitting} data-testid="button-lookup">
          {form.formState.isSubmitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <History className="w-4 h-4 mr-2" />}
          See my history
        </Button>
      </form>
    </Form>
  );
}

function CheckinPanel({ onRegister }: { onRegister: (contact: string) => void }) {
  const [rigs, setRigs] = useState<RigRef[] | null>(null); // null = still loading
  const [rigsFailed, setRigsFailed] = useState(false);
  const [error, setError] = useState("");
  const [unknown, setUnknown] = useState(""); // contact that isn't registered yet
  const [done, setDone] = useState<PublicCheckin | null>(null);
  const form = useForm<CheckinForm>({
    resolver: zodResolver(checkinSchema),
    defaultValues: { identifier: "", duration: "", rig: "" },
  });

  const loadRigs = () => {
    setRigsFailed(false);
    publicApi.rigs().then(setRigs).catch(() => setRigsFailed(true));
  };
  useEffect(() => {
    loadRigs();
  }, []);

  const onSubmit = async (values: CheckinForm) => {
    setError("");
    setUnknown("");
    const identifier = values.identifier.trim();
    try {
      setDone(
        await playerApi.checkIn({
          identifier,
          duration_minutes: Number(values.duration),
          rig: values.rig,
        }),
      );
    } catch (err) {
      if (!(err instanceof ApiError)) return setError("Something went wrong. Please try again.");
      if (err.status === 404) return setUnknown(identifier);
      if (err.fields.identifier) form.setError("identifier", { message: err.fields.identifier });
      else if (err.fields.duration_minutes) form.setError("duration", { message: err.fields.duration_minutes });
      else if (err.fields.rig) {
        // removed by the admin while this page was open
        form.setValue("rig", "");
        form.setError("rig", { message: err.fields.rig });
        loadRigs();
      } else setError(err.message);
    }
  };

  if (done)
    return (
      <div className="text-center py-6 space-y-4" role="status" data-testid="panel-checkin-done">
        <CheckCircle2 className="w-12 h-12 text-primary mx-auto" />
        <div>
          <h3 className="font-racing text-2xl uppercase tracking-tight text-foreground">
            {done.status === "counted" ? "You're checked in" : "Already checked in"}
          </h3>
          <p className="text-sm text-muted-foreground mt-1">
            {done.status === "counted"
              ? `Have a great race, ${done.name}. This visit counts as one session.`
              : `${done.name}, this slot was already counted, so no extra session was added. Your details below are up to date.`}
          </p>
        </div>
        <dl className="grid sm:grid-cols-3 gap-2 text-sm">
          {[
            ["Slot", formatSlot(done.slot)],
            ["Playing for", formatDuration(done.duration_minutes)],
            ["Rig", done.rig.name],
          ].map(([label, value]) => (
            <div key={label} className="rounded-md border border-border/50 px-3 py-2">
              <dt className="text-xs uppercase tracking-widest font-racing text-muted-foreground">{label}</dt>
              <dd className="text-foreground break-words">{value}</dd>
            </div>
          ))}
        </dl>
        <Button
          type="button"
          variant="outline"
          className="font-racing uppercase tracking-widest text-xs"
          onClick={() => {
            form.reset();
            setDone(null);
            loadRigs();
          }}
          data-testid="button-checkin-another"
        >
          Check in another racer
        </Button>
      </div>
    );

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" data-testid="form-checkin">
        <FormField
          control={form.control}
          name="identifier"
          render={({ field }) => (
            <FormItem>
              <FormLabel className={labelCls}>Mobile number or email</FormLabel>
              <FormControl>
                <Input autoComplete="tel" placeholder="98765 43210" {...field} data-testid="input-checkin-identifier" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="grid sm:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="duration"
            render={({ field }) => (
              <FormItem>
                <FormLabel className={labelCls}>Slot</FormLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <FormControl>
                    <SelectTrigger data-testid="select-checkin-duration">
                      <SelectValue placeholder="How long will you play?" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {DURATIONS.map((d) => (
                      <SelectItem key={d.minutes} value={String(d.minutes)}>{d.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="rig"
            render={({ field }) => (
              <FormItem>
                <FormLabel className={labelCls}>Rig</FormLabel>
                <Select value={field.value} onValueChange={field.onChange} disabled={!rigs?.length}>
                  <FormControl>
                    <SelectTrigger data-testid="select-checkin-rig">
                      <SelectValue placeholder={rigs?.length === 0 ? "No rigs available yet" : "Choose your rig"} />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {(rigs ?? []).map((r) => (
                      <SelectItem key={r.code} value={r.code}>{r.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {rigsFailed ? (
                  <p className="text-xs text-destructive" role="alert" data-testid="text-rigs-failed">
                    Couldn't load the rigs.{" "}
                    <button type="button" className="underline" onClick={loadRigs}>Try again</button>
                  </p>
                ) : null}
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <p className="text-xs text-muted-foreground">At the venue? Check in here, no login needed. This counts as one session for the current slot.</p>
        {unknown ? (
          <div className="rounded-md border border-primary/40 bg-primary/10 px-4 py-3 text-sm space-y-2" role="alert" data-testid="text-checkin-unknown">
            <p>We couldn't find a racer with {unknown}. Check it for typos, or register if this is your first visit.</p>
            <Button type="button" size="sm" variant="outline" onClick={() => onRegister(unknown)} data-testid="button-checkin-register">
              <UserPlus className="w-4 h-4 mr-2" /> Register
            </Button>
          </div>
        ) : null}
        {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
        <Button type="submit" className="w-full font-racing uppercase tracking-widest" disabled={form.formState.isSubmitting} data-testid="button-checkin">
          {form.formState.isSubmitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CalendarCheck className="w-4 h-4 mr-2" />}
          Check in
        </Button>
      </form>
    </Form>
  );
}

function VenueStatusBanner() {
  const [status, setStatus] = useState<VenueStatus | null>(null);
  useEffect(() => {
    publicApi.schedule().then((d) => setStatus(d.status)).catch(() => setStatus(null));
  }, []);
  if (!status) return null;
  const today = status.now.slice(0, 10);
  return (
    <div className="flex items-center gap-2 rounded-md border border-border/50 bg-card/60 px-4 py-3 text-sm" data-testid="text-venue-status">
      <Clock className="w-4 h-4 text-accent flex-shrink-0" />
      {status.current_slot ? (
        <span>
          Open now. Current slot: <span className="font-racing text-primary">{formatSlot(status.current_slot)}</span>
        </span>
      ) : status.next_slot ? (
        <span>
          Closed now. Next slot:{" "}
          <span className="font-racing text-primary">
            {status.next_slot.date === today ? "" : `${formatDay(status.next_slot.date)}, `}
            {formatSlot(status.next_slot)}
          </span>
        </span>
      ) : (
        <span>Closed. No upcoming slots this week.</span>
      )}
    </div>
  );
}

type Mode = "checkin" | "lookup" | "register";

const TABS = [
  { mode: "checkin", label: "Check in", icon: CalendarCheck },
  { mode: "lookup", label: "Log in", icon: History },
  { mode: "register", label: "New player", icon: UserPlus },
] as const;

/** Links that open a tab: /#checkin, /#login, and /#play for registering. */
const HASH_MODES: Record<string, Mode> = { "#checkin": "checkin", "#login": "lookup", "#play": "register" };

export default function PlayerSection() {
  const [mode, setMode] = useState<Mode>(() => HASH_MODES[window.location.hash] ?? "register");
  const [contact, setContact] = useState("");

  useEffect(() => {
    const openFromHash = () => {
      const next = HASH_MODES[window.location.hash];
      if (!next) return;
      setMode(next);
      // #checkin and #login have no element of their own to jump to
      document.getElementById("play")?.scrollIntoView();
    };
    // On page load, jump once the sections above have their final height.
    const timer = window.setTimeout(() => {
      if (HASH_MODES[window.location.hash]) document.getElementById("play")?.scrollIntoView({ behavior: "instant" });
    }, 150);
    window.addEventListener("hashchange", openFromHash);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("hashchange", openFromHash);
    };
  }, []);

  const [, navigate] = useLocation();
  const goToMe = () => navigate("/me");

  return (
    <section id="play" className="py-24 relative overflow-hidden" data-testid="section-play">
      <div className="absolute top-0 left-0 right-0 h-px neon-divider opacity-40" />
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/3 right-1/4 w-80 h-80 rounded-full bg-primary/10 blur-3xl" />
      </div>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="text-center mb-10">
          <Badge variant="outline" className="border-primary/40 text-primary font-racing text-xs tracking-widest uppercase mb-4">
            Play
          </Badge>
          <h2 className="font-racing text-4xl md:text-5xl font-bold uppercase tracking-tight text-foreground mb-4">
            Get On The <span className="text-primary">Grid</span>
          </h2>
          <p className="text-muted-foreground max-w-xl mx-auto text-base leading-relaxed">
            Register once with your mobile number. Every race you run at the venue is logged to your profile.
          </p>
        </div>

        <div className="grid lg:grid-cols-5 gap-6 items-start">
          <div className="lg:col-span-2 space-y-3">
            {[
              "Register once: a few quick questions, no password",
              "At the venue, check in with your mobile number, slot and rig. No login needed",
              "Each 1-hour slot you visit counts as one session",
              "Log in any time to see your history. It never counts a session",
            ].map((step, i) => (
              <Card key={step} className="border-border/40">
                <CardContent className="p-4 flex items-start gap-3">
                  <span className="font-racing text-primary text-lg leading-none mt-0.5">{i + 1}</span>
                  <span className="text-sm text-muted-foreground">{step}</span>
                </CardContent>
              </Card>
            ))}
            <VenueStatusBanner />
            <div className="flex items-center gap-2 text-xs text-muted-foreground pt-1">
              <CheckCircle2 className="w-4 h-4 text-accent" /> No password needed.
            </div>
          </div>

          <Card className="order-first lg:order-none lg:col-span-3 border-border/50 glow-border-red">
            <CardContent className="p-6">
              <div className="grid grid-cols-3 gap-2 mb-6" role="tablist">
                {TABS.map(({ mode: m, label, icon: Icon }) => (
                  <Button
                    key={m}
                    type="button"
                    role="tab"
                    aria-selected={mode === m}
                    variant={mode === m ? "default" : "outline"}
                    onClick={() => setMode(m)}
                    className="font-racing uppercase tracking-wide sm:tracking-widest text-[11px] sm:text-xs px-1 sm:px-4"
                    data-testid={`tab-${m}`}
                  >
                    <Icon className="w-4 h-4 mr-2 hidden sm:block" /> {label}
                  </Button>
                ))}
              </div>
              {mode === "checkin" ? (
                <CheckinPanel
                  onRegister={(c) => {
                    setContact(c);
                    setMode("register");
                  }}
                />
              ) : mode === "lookup" ? (
                <LookupPanel onDone={goToMe} />
              ) : (
                <RegisterPanel onDone={goToMe} initialContact={contact} />
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
}
