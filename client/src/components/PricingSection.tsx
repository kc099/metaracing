import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Baby, Car, Clock, Crown, Gamepad2, Gift, Glasses, Monitor, Timer, Users, UsersRound } from "lucide-react";
import { FESTIVE, isLive } from "@/lib/offers";

// From the MetaRacing race menu. All prices in INR.
const simRacing = [
  { duration: "30 mins", single: 300, triple: 350 },
  { duration: "1 hour", single: 500, triple: 600 },
];

const singles = [
  { id: "rc", icon: Car, title: "RC Car Racing", tagline: "Small cars. Big rush.", duration: "20 mins", price: 180 },
  { id: "vr", icon: Glasses, title: "VR Experience", tagline: "Step into another world.", duration: "15 mins", price: 180 },
];

// PS5 "The Gaming Arena" play-time price list
const ps5 = [
  { duration: "1 hour", price: 400 },
  { duration: "2 hours", price: 700 },
  { duration: "3 hours", price: 1000 },
];

const discounts = [
  { icon: Users, title: "Group", who: "4 or more members", off: 10 },
  { icon: Baby, title: "Family", who: "Parents + children", off: 10 },
  { icon: UsersRound, title: "Generation Trio", who: "Grandfather + father + son", off: 15 },
  { icon: UsersRound, title: "Grandmother Trio", who: "Grandmother + mother + daughter", off: 15 },
];

const memberships = [
  { price: 6000, hours: 20 },
  { price: 10000, hours: 45 },
];

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

function FestiveBanner() {
  const hh = FESTIVE.ps5HappyHours;
  return (
    <div
      className="relative mb-10 rounded-xl overflow-hidden border border-amber-400/50 bg-gradient-to-r from-primary/25 via-card to-amber-500/20 shadow-[0_0_30px_hsl(40_100%_50%/0.15)]"
      data-testid="festive-offers"
    >
      <div className="checker-flag absolute right-0 top-0 h-full w-16 opacity-10 hidden sm:block" />
      <div className="relative p-5 sm:p-6 grid md:grid-cols-[auto_1fr_1fr] gap-5 md:gap-8 items-center">
        <div className="flex items-center gap-3">
          <Gift className="w-9 h-9 text-amber-400 animate-wiggle flex-shrink-0" />
          <div>
            <div className="font-racing text-2xl sm:text-3xl font-bold uppercase leading-none text-foreground">
              Festive <span className="text-amber-400">Offers</span>
            </div>
            <div className="text-xs uppercase tracking-widest font-racing text-muted-foreground mt-1">Valid till {FESTIVE.untilLabel}</div>
          </div>
        </div>
        <div className="rounded-lg bg-background/40 border border-border/40 px-4 py-3">
          <div className="text-xs uppercase tracking-widest font-racing text-muted-foreground">Sim racing</div>
          <div className="font-racing text-2xl font-bold text-foreground">
            Flat <span className="text-amber-400">{FESTIVE.simRacingOff}% off</span>
          </div>
        </div>
        <div className="rounded-lg bg-background/40 border border-border/40 px-4 py-3">
          <div className="text-xs uppercase tracking-widest font-racing text-muted-foreground flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" /> PS5 happy hours · {hh.from} – {hh.to}
          </div>
          <div className="font-racing text-2xl font-bold text-foreground">
            <span className="text-amber-400">{inr(hh.perHour)}</span>
            <span className="text-sm text-muted-foreground font-sans font-normal"> / hour</span>
            <span className="text-muted-foreground mx-2">·</span>
            <span className="text-amber-400">{inr(hh.twoHours)}</span>
            <span className="text-sm text-muted-foreground font-sans font-normal"> / 2 hours</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function SectionNumber({ n }: { n: string }) {
  return <span className="font-racing text-2xl font-bold text-primary leading-none">{n}</span>;
}

export default function PricingSection() {
  const festive = isLive(FESTIVE);
  return (
    <section id="pricing" className="py-24 relative overflow-hidden" data-testid="section-pricing">
      <div className="absolute top-0 left-0 right-0 h-px neon-divider opacity-40" />
      <div className="absolute inset-0 pointer-events-none checkered-bg opacity-30" />
      <div className="absolute inset-0 bg-gradient-to-b from-background via-transparent to-background pointer-events-none" />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="text-center mb-12">
          <Badge variant="outline" className="border-primary/40 text-primary font-racing text-xs tracking-widest uppercase mb-4">
            Race Menu
          </Badge>
          <h2 className="font-racing text-4xl md:text-5xl font-bold uppercase tracking-tight text-foreground mb-4">
            Choose Your Race. <span className="text-primary">Set Your Pace.</span>
          </h2>
          <p className="text-muted-foreground max-w-xl mx-auto text-base leading-relaxed">All prices in INR.</p>
        </div>

        {festive ? <FestiveBanner /> : null}

        <div className="grid lg:grid-cols-5 gap-5">
          {/* Sim racing */}
          <Card className="lg:col-span-3 border-primary/50 glow-border-red bg-card" data-testid="pricing-sim-racing">
            <CardContent className="p-5 sm:p-6">
              <div className="flex items-center gap-3 mb-1">
                <SectionNumber n="01" />
                <h3 className="font-racing text-xl sm:text-2xl font-bold uppercase tracking-wide text-foreground">Sim Racing</h3>
              </div>
              <p className="text-xs uppercase tracking-widest text-muted-foreground font-racing mb-5">Real cars. Real tracks. Real thrills.</p>

              <div className="rounded-md border border-border/50 overflow-hidden">
                <div className="grid grid-cols-3 bg-primary/15 text-[11px] sm:text-xs font-racing uppercase tracking-widest text-primary">
                  <div className="px-3 py-2.5">Duration</div>
                  <div className="px-3 py-2.5 flex items-center gap-1.5"><Monitor className="w-3.5 h-3.5 hidden sm:block" />Single screen</div>
                  <div className="px-3 py-2.5 flex items-center gap-1.5"><Monitor className="w-3.5 h-3.5 hidden sm:block" />Triple screen</div>
                </div>
                {simRacing.map((row) => (
                  <div key={row.duration} className="grid grid-cols-3 border-t border-border/40 items-center">
                    <div className="px-3 py-3 flex items-center gap-2 text-sm font-medium text-foreground whitespace-nowrap">
                      <Timer className="w-4 h-4 text-muted-foreground flex-shrink-0 hidden sm:block" />
                      {row.duration}
                    </div>
                    <div className="px-3 py-3 font-racing text-xl sm:text-2xl font-bold text-foreground">{inr(row.single)}</div>
                    <div className="px-3 py-3 font-racing text-xl sm:text-2xl font-bold text-primary">{inr(row.triple)}</div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* RC + VR */}
          <div className="lg:col-span-2 grid sm:grid-cols-2 lg:grid-cols-1 gap-5">
            {singles.map((item, i) => {
              const Icon = item.icon;
              return (
                <Card key={item.id} className="border-border/50 bg-card" data-testid={`pricing-${item.id}`}>
                  <CardContent className="p-5 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex items-center gap-3 mb-1">
                        <SectionNumber n={`0${i + 2}`} />
                        <h3 className="font-racing text-lg font-bold uppercase tracking-wide text-foreground">{item.title}</h3>
                      </div>
                      <p className="text-xs uppercase tracking-widest text-muted-foreground font-racing">{item.tagline}</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <div className="flex items-center justify-end gap-1.5 text-xs text-muted-foreground">
                        <Icon className="w-3.5 h-3.5" />
                        {item.duration}
                      </div>
                      <div className="font-racing text-3xl font-bold text-primary leading-tight">{inr(item.price)}</div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>

        {/* PS5 */}
        <Card className="mt-5 border-blue-500/40 bg-card overflow-hidden" data-testid="pricing-ps5">
          <CardContent className="p-5 sm:p-6 grid md:grid-cols-[1fr_auto] gap-5 items-center">
            <div>
              <div className="flex items-center gap-3 mb-1">
                <SectionNumber n="04" />
                <h3 className="font-racing text-xl sm:text-2xl font-bold uppercase tracking-wide text-foreground">PS5 Gaming Arena</h3>
                <Gamepad2 className="w-5 h-5 text-blue-400" />
              </div>
              <p className="text-xs uppercase tracking-widest text-muted-foreground font-racing">Grab a controller. Bring a friend.</p>
              {festive ? (
                <p className="mt-3 text-sm text-amber-400">
                  Happy hours {FESTIVE.ps5HappyHours.from} – {FESTIVE.ps5HappyHours.to}: {inr(FESTIVE.ps5HappyHours.perHour)} / hour,{" "}
                  {inr(FESTIVE.ps5HappyHours.twoHours)} for 2 hours (till {FESTIVE.untilLabel}).
                </p>
              ) : null}
            </div>
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              {ps5.map((row) => (
                <div key={row.duration} className="rounded-lg border border-blue-500/30 bg-blue-500/10 px-3 sm:px-5 py-3 text-center">
                  <div className="flex items-center justify-center gap-1 text-[11px] sm:text-xs uppercase tracking-widest text-muted-foreground font-racing whitespace-nowrap">
                    <Timer className="w-3 h-3 hidden sm:block" /> {row.duration}
                  </div>
                  <div className="font-racing text-xl sm:text-2xl font-bold text-foreground">{inr(row.price)}</div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Discounts + membership */}
        <div className="mt-12">
          <h3 className="font-racing text-2xl md:text-3xl font-bold uppercase tracking-tight text-foreground text-center mb-2">
            Special <span className="text-primary">Discounts</span>
          </h3>
          <p className="text-center text-sm text-muted-foreground mb-6">Discounts apply on sim racing.</p>

          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            {discounts.map((d) => {
              const Icon = d.icon;
              return (
                <Card key={d.title} className="border-border/50 bg-card text-center" data-testid={`discount-${d.title.toLowerCase().replace(/\s/g, "-")}`}>
                  <CardContent className="p-4 flex flex-col items-center justify-center h-full">
                    <Icon className="w-6 h-6 text-foreground/80 mb-2" />
                    <div className="font-racing text-sm font-bold uppercase tracking-wide text-foreground">{d.title}</div>
                    <div className="text-xs text-muted-foreground mb-3">{d.who}</div>
                    <div className="font-racing text-3xl font-bold text-primary leading-none">{d.off}% off</div>
                  </CardContent>
                </Card>
              );
            })}

            <Card className="col-span-2 lg:col-span-1 border-amber-500/50 bg-card text-center" data-testid="pricing-membership">
              <CardContent className="p-4 flex flex-col items-center h-full">
                <Crown className="w-6 h-6 text-amber-400 mb-2" />
                <div className="font-racing text-sm font-bold uppercase tracking-wide text-foreground mb-3">Membership Plans</div>
                <div className="space-y-2 w-full">
                  {memberships.map((m) => (
                    <div key={m.hours} className="rounded-md bg-amber-500/10 border border-amber-500/30 px-2 py-1.5">
                      <div className="font-racing text-xl font-bold text-amber-400 leading-tight">{inr(m.price)}</div>
                      <div className="text-[11px] uppercase tracking-widest text-muted-foreground">for {m.hours} hours / month</div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-3 text-center">
          <Button asChild className="font-racing uppercase tracking-widest" data-testid="button-pricing-register">
            <a href="#play">Register to Play</a>
          </Button>
          <p className="text-sm text-muted-foreground">
            Questions about groups or memberships?{" "}
            <a href="#contact" className="text-primary underline underline-offset-2">Contact us</a>
          </p>
        </div>
      </div>
    </section>
  );
}
