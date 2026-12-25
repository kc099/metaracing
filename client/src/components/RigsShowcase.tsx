import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowRight, Car, Flag, Monitor, MonitorPlay } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LoopVideo, prefersReducedMotion } from "@/components/fx/motion";

// The four rigs at the venue. Nicknames are just for fun: rename freely.
type Rig = {
  kind: "rig";
  no: string;
  name: string;
  screens: "Triple screen" | "Single screen";
  img: string;
  alt: string;
  line: string;
  from: number; // 30-minute price from the race menu
  accent: string; // tailwind classes for the sticker
};
type Clip = { kind: "clip"; src: string; title: string; caption: string; tilt: string };
type Item = { kind: "intro" } | Rig | Clip | { kind: "finish" };

const items: Item[] = [
  { kind: "intro" },
  {
    kind: "rig",
    no: "01",
    name: "The Triple Threat",
    screens: "Triple screen",
    img: "/mr-media/rig-triple.webp",
    alt: "Triple-screen sim rig with a bucket seat and wheel",
    line: "Three curved screens wrap the track around you. Look into the corner, not at a bezel.",
    from: 350,
    accent: "bg-primary text-primary-foreground",
  },
  { kind: "clip", src: "/mr-media/clip-cockpit", title: "Cockpit cam", caption: "Lights out and away we go.", tilt: "-rotate-2" },
  {
    kind: "rig",
    no: "02",
    name: "Blue Bolt",
    screens: "Single screen",
    img: "/mr-media/rig-blue.webp",
    alt: "Blue single-screen sim rig with bucket seat",
    line: "Bucket seat, wheel, pedals, big screen. Everything you need to chase a clean lap.",
    from: 300,
    accent: "bg-blue-500 text-white",
  },
  {
    kind: "rig",
    no: "03",
    name: "Orange Flame",
    screens: "Single screen",
    img: "/mr-media/rig-orange.webp",
    alt: "Orange single-screen sim rig with an RGB wheel",
    line: "Bright orange chassis and a wheel that lights up. You'll find the brake points fast.",
    from: 300,
    accent: "bg-orange-500 text-black",
  },
  { kind: "clip", src: "/mr-media/clip-hands-on", title: "Hands on", caption: "Feel every kerb through the wheel.", tilt: "rotate-2" },
  {
    kind: "rig",
    no: "04",
    name: "Red Rocket",
    screens: "Single screen",
    img: "/mr-media/rig-red.webp",
    alt: "Red single-screen sim rig",
    line: "Parked right beside the others. Bring a friend and settle it wheel to wheel.",
    from: 300,
    accent: "bg-red-600 text-white",
  },
  { kind: "clip", src: "/mr-media/clip-side-by-side", title: "Wheel to wheel", caption: "Four rigs. One race. No mercy.", tilt: "-rotate-1" },
  { kind: "finish" },
];

/** How far the row has to slide: from its start to the end of its last element. */
function trackDistance(track: HTMLElement): number {
  const last = track.lastElementChild as HTMLElement | null;
  const contentWidth = last ? last.offsetLeft + last.offsetWidth : track.scrollWidth;
  return Math.max(0, contentWidth - window.innerWidth);
}

const cardW = "w-[80vw] sm:w-[54vw] lg:w-[36vw] xl:w-[32vw] flex-shrink-0";
const mediaH = "h-[34vh] sm:h-[40vh] max-h-[26rem] min-h-[11rem]";

function IntroCard() {
  return (
    <div className={`${cardW} flex flex-col justify-center pr-4`}>
      <div className="font-racing text-[5.5rem] sm:text-[8rem] leading-none font-bold text-outline select-none">4</div>
      <h3 className="font-racing text-3xl sm:text-5xl font-bold uppercase tracking-tight text-foreground leading-[0.95] -mt-4">
        Rigs. <span className="text-primary">Zero</span> excuses.
      </h3>
      <p className="text-muted-foreground mt-4 max-w-sm">
        One triple-screen monster and three single-screen racers, side by side. Pick your weapon.
      </p>
      <div className="mt-6 inline-flex items-center gap-2 font-racing text-xs uppercase tracking-widest text-primary">
        Keep scrolling to take a lap <ArrowRight className="w-4 h-4 animate-nudge" />
      </div>
    </div>
  );
}

function RigCard({ rig }: { rig: Rig }) {
  const ScreenIcon = rig.screens === "Triple screen" ? MonitorPlay : Monitor;
  return (
    <article className={`${cardW} group`} data-testid={`rig-card-${rig.no}`}>
      <div className="relative rounded-xl overflow-hidden border border-border/60 bg-card shadow-2xl">
        <div className={`relative ${mediaH}`}>
          <img src={rig.img} alt={rig.alt} loading="lazy" className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
          <div className="absolute inset-0 bg-gradient-to-t from-card via-card/10 to-transparent" />
          <span className="absolute top-3 left-3 font-racing text-6xl sm:text-7xl font-bold leading-none text-white/90 drop-shadow-[0_4px_12px_rgba(0,0,0,0.6)]">
            {rig.no}
          </span>
          <span className={`sticker absolute top-4 right-3 rotate-3 ${rig.accent}`}>
            <ScreenIcon className="w-3.5 h-3.5" />
            {rig.screens}
          </span>
        </div>
        <div className="p-4 sm:p-5 -mt-8 relative">
          <h3 className="font-racing text-2xl font-bold uppercase tracking-wide text-foreground">{rig.name}</h3>
          <p className="text-sm text-muted-foreground mt-1 leading-relaxed">{rig.line}</p>
          <div className="mt-3 flex items-center justify-between">
            <span className="text-xs uppercase tracking-widest font-racing text-muted-foreground">
              From <span className="text-primary text-base">₹{rig.from}</span> / 30 min
            </span>
            <a href="#pricing" className="text-xs font-racing uppercase tracking-widest text-foreground/80 hover:text-primary">
              Race menu →
            </a>
          </div>
        </div>
      </div>
    </article>
  );
}

function ClipCard({ clip }: { clip: Clip }) {
  return (
    <figure className={`${cardW} ${clip.tilt}`}>
      <div className="relative rounded-xl overflow-hidden border-4 border-white/90 shadow-2xl bg-black">
        <LoopVideo src={clip.src} label={clip.title} className={`w-full ${mediaH} object-cover`} />
        <span className="sticker absolute bottom-3 left-3 bg-black/70 text-white backdrop-blur-sm">
          <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" /> {clip.title}
        </span>
      </div>
      <figcaption className="mt-3 font-racing text-lg uppercase tracking-wide text-foreground/90">{clip.caption}</figcaption>
    </figure>
  );
}

function FinishCard() {
  return (
    <div className={`${cardW} flex flex-col justify-center`}>
      <div className="relative rounded-xl overflow-hidden border border-border/60">
        <div className="checker-flag absolute inset-0 opacity-15" />
        <div className="relative p-6 sm:p-8">
          <Flag className="w-10 h-10 text-primary animate-wiggle" />
          <h3 className="font-racing text-4xl sm:text-5xl font-bold uppercase tracking-tight text-foreground mt-3 leading-[0.95]">
            Your <span className="text-primary">turn.</span>
          </h3>
          <p className="text-muted-foreground mt-3">Register once, walk in, pick a rig. We'll have the seat warm.</p>
          <div className="flex flex-wrap gap-3 mt-6">
            <Button asChild className="font-racing uppercase tracking-widest">
              <a href="#play">Register to Play</a>
            </Button>
            <Button asChild variant="outline" className="font-racing uppercase tracking-widest">
              <a href="#pricing">See prices</a>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function renderItem(item: Item, i: number) {
  switch (item.kind) {
    case "intro":
      return <IntroCard key={i} />;
    case "finish":
      return <FinishCard key={i} />;
    case "clip":
      return <ClipCard key={i} clip={item} />;
    default:
      return <RigCard key={i} rig={item} />;
  }
}

/**
 * "Take a lap": while this section is on screen, scrolling down slides the row of rigs
 * sideways (the section stays pinned). Falls back to a swipeable row for reduced motion
 * and very short screens.
 */
export default function RigsShowcase() {
  const outerRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const carRef = useRef<HTMLDivElement>(null);
  const lapRef = useRef<HTMLSpanElement>(null);
  const [pinned, setPinned] = useState(false);
  const [height, setHeight] = useState<number | undefined>(undefined);

  // decide whether to pin, and how tall the scroll runway must be
  useLayoutEffect(() => {
    const measure = () => {
      const pin = !prefersReducedMotion() && window.innerHeight >= 520;
      setPinned(pin);
      const track = trackRef.current;
      if (!pin || !track) {
        setHeight(undefined);
        return;
      }
      setHeight(trackDistance(track) + window.innerHeight);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [pinned]);

  useEffect(() => {
    if (!pinned) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const outer = outerRef.current;
      const track = trackRef.current;
      if (!outer || !track) return;
      const runway = outer.offsetHeight - window.innerHeight;
      const p = runway > 0 ? Math.min(1, Math.max(0, -outer.getBoundingClientRect().top / runway)) : 0;
      const distance = trackDistance(track);
      track.style.transform = `translate3d(${-p * distance}px,0,0)`;
      if (barRef.current) barRef.current.style.transform = `scaleX(${p})`;
      if (carRef.current) carRef.current.style.left = `${p * 100}%`;
      if (lapRef.current) lapRef.current.textContent = p >= 0.995 ? "Chequered flag!" : `Lap 1 · ${Math.round(p * 100)}%`;
      // cards drift: tilt and dip as they move away from the centre of the screen
      const mid = window.innerWidth / 2;
      for (const child of Array.from(track.children) as HTMLElement[]) {
        const r = child.getBoundingClientRect();
        const d = Math.max(-1, Math.min(1, (r.left + r.width / 2 - mid) / window.innerWidth));
        const inner = child.firstElementChild as HTMLElement | null;
        if (inner) inner.style.transform = `rotate(${d * 6}deg) translateY(${Math.abs(d) * 28}px) scale(${1 - Math.abs(d) * 0.06})`;
      }
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [pinned, height]);

  const header = (
    <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 flex items-end justify-between gap-4 mb-4 sm:mb-6">
      <div>
        <span className="sticker bg-primary text-primary-foreground -rotate-2">The Grid</span>
        <h2 className="font-racing text-3xl sm:text-5xl font-bold uppercase tracking-tight text-foreground mt-2">
          Meet the <span className="text-primary">Rigs</span>
        </h2>
      </div>
      {pinned ? (
        <span ref={lapRef} className="font-racing text-xs sm:text-sm uppercase tracking-widest text-muted-foreground whitespace-nowrap">
          Lap 1 · 0%
        </span>
      ) : null}
    </div>
  );

  const progress = pinned ? (
    <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 mt-6">
      <div className="relative h-2 rounded-full bg-secondary border border-border/40">
        <div className="absolute inset-y-0 left-0 right-0 border-t border-dashed border-white/25 top-1/2" />
        <div ref={barRef} className="absolute inset-0 rounded-full bg-gradient-to-r from-primary/60 to-primary origin-left" style={{ transform: "scaleX(0)" }} />
        <div ref={carRef} className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ left: "0%" }}>
          <div className="w-7 h-7 rounded-full bg-primary flex items-center justify-center shadow-[0_0_16px_hsl(14_100%_52%/0.8)]">
            <Car className="w-4 h-4 text-primary-foreground" />
          </div>
        </div>
        <div className="checker-flag absolute -right-1 -top-2 w-5 h-6 rounded-sm" />
      </div>
    </div>
  ) : null;

  return (
    <section id="rigs" className="relative bg-background" data-testid="section-rigs">
      <div className="absolute top-0 left-0 right-0 h-px neon-divider opacity-40" />
      {pinned ? (
        <div ref={outerRef} style={{ height }} className="relative">
          <div className="sticky top-0 h-[100dvh] overflow-hidden flex flex-col justify-center pt-16">
            <div className="absolute inset-0 pointer-events-none">
              <div className="absolute top-1/4 -left-24 w-96 h-96 rounded-full bg-primary/10 blur-3xl" />
              <div className="absolute bottom-0 right-0 w-96 h-96 rounded-full bg-accent/10 blur-3xl" />
            </div>
            {header}
            <div ref={trackRef} className="relative flex items-center gap-6 sm:gap-10 px-[6vw] will-change-transform">
              {items.map((item, i) => (
                <div key={i} className="flex-shrink-0">
                  <div className="transition-transform duration-200 ease-out">{renderItem(item, i)}</div>
                </div>
              ))}
              {/* trailing room so the finish card can reach the middle (end padding isn't counted in scrollWidth) */}
              <div aria-hidden="true" className="flex-shrink-0 w-[4vw] sm:w-[16vw] lg:w-[26vw] xl:w-[28vw]" />
            </div>
            {progress}
          </div>
        </div>
      ) : (
        <div className="py-20">
          {header}
          <div ref={trackRef} className="flex gap-5 overflow-x-auto snap-x snap-mandatory px-4 sm:px-6 pb-4 [scrollbar-width:thin]">
            {items.map((item, i) => (
              <div key={i} className="snap-center flex-shrink-0">
                {renderItem(item, i)}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
