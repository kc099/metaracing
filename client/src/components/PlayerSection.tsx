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
import { CheckCircle2, Clock, Flag, Loader2, Search, UserPlus } from "lucide-react";
import {
  ApiError,
  BIRTH_YEARS,
  DURATIONS,
  GAME_OPTIONS,
  HEARD_FROM,
  PERSONAS,
  formatDay,
  formatSlot,
  playerApi,
  playerAuth,
  publicApi,
  type RegisterBody,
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

const lookupSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, "Enter your mobile number or email")
    .refine(
      (v) => (v.includes("@") ? z.string().email().safeParse(v).success : /^[6-9]\d{9}$/.test(v.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, ""))),
      "Enter a valid 10-digit mobile number or an email",
    ),
});

type RegisterForm = z.input<typeof registerSchema>;
type LookupForm = z.input<typeof lookupSchema>;

function RegisterPanel({ onDone }: { onDone: () => void }) {
  const [error, setError] = useState("");
  const form = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: "",
      phone: "",
      email: "",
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
          the current slot. Next time, just log in with your mobile number.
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
      playerAuth.stashCheckin(res.checkin);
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
        <p className="text-xs text-muted-foreground">Either one works. Logging in during opening hours checks you in for the current slot.</p>
        {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
        <Button type="submit" variant="outline" className="w-full font-racing uppercase tracking-widest" disabled={form.formState.isSubmitting} data-testid="button-lookup">
          {form.formState.isSubmitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Search className="w-4 h-4 mr-2" />}
          Log in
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

export default function PlayerSection() {
  const [mode, setMode] = useState<"register" | "lookup">("register");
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
              "At the venue, log in with your mobile number to check in",
              "Each 1-hour slot you visit counts as one session",
              "Games you play on the rigs are saved to that session",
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

          <Card className="lg:col-span-3 border-border/50 glow-border-red">
            <CardContent className="p-6">
              <div className="grid grid-cols-2 gap-2 mb-6" role="tablist">
                <Button
                  type="button"
                  role="tab"
                  aria-selected={mode === "register"}
                  variant={mode === "register" ? "default" : "outline"}
                  onClick={() => setMode("register")}
                  className="font-racing uppercase tracking-widest text-xs"
                  data-testid="tab-register"
                >
                  <UserPlus className="w-4 h-4 mr-2" /> New player
                </Button>
                <Button
                  type="button"
                  role="tab"
                  aria-selected={mode === "lookup"}
                  variant={mode === "lookup" ? "default" : "outline"}
                  onClick={() => setMode("lookup")}
                  className="font-racing uppercase tracking-widest text-xs"
                  data-testid="tab-lookup"
                >
                  <Search className="w-4 h-4 mr-2" /> Log in
                </Button>
              </div>
              {mode === "register" ? <RegisterPanel onDone={goToMe} /> : <LookupPanel onDone={goToMe} />}
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
}
