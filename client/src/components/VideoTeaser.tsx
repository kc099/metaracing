import { useMemo, useRef, useState } from "react";
import { Gift, Pause, Play } from "lucide-react";
import { FESTIVE, isLive } from "@/lib/offers";
import { Button } from "@/components/ui/button";
import { LoopVideo } from "@/components/fx/motion";

// Short racing loops from the venue footage (480x270, a few seconds each).
const strip = [
  { src: "cockpit", label: "Cockpit cam" },
  { src: "wheel-to-wheel", label: "Wheel to wheel" },
  { src: "rgb-wheel", label: "Lit-up wheel" },
  { src: "neon-tunnel", label: "Full send" },
  { src: "hands-on", label: "Hands on" },
  { src: "the-grid", label: "The grid" },
  { src: "pov", label: "Driver's eye" },
  { src: "orange-vs-red", label: "Orange vs red" },
  { src: "trophy-wall", label: "Trophy wall" },
];

function FilmTile({ src, label }: { src: string; label: string }) {
  return (
    <div className="film-frame flex-shrink-0 w-40 sm:w-52 lg:w-60 mx-1.5 sm:mx-2">
      <div className="relative aspect-video overflow-hidden rounded-[3px] bg-black">
        <LoopVideo src={`/mr-media/strip/${src}`} label={label} className="absolute inset-0 w-full h-full object-cover" />
        <span className="absolute bottom-1.5 left-1.5 rounded bg-black/70 px-1.5 py-0.5 font-racing text-[10px] uppercase tracking-widest text-white">
          {label}
        </span>
      </div>
    </div>
  );
}

function FilmRow({ items, reverse = false, className = "" }: { items: typeof strip; reverse?: boolean; className?: string }) {
  // the list is doubled so the marquee (which moves by -50%) loops seamlessly
  const run = [...items, ...items];
  return (
    <div className={`overflow-hidden motion-reduce:overflow-x-auto ${className}`}>
      <div
        className={`flex w-max animate-marquee hover:[animation-play-state:paused] ${reverse ? "[animation-direction:reverse]" : ""}`}
        style={{ animationDuration: reverse ? "70s" : "55s" }}
      >
        {run.map((c, i) => (
          <FilmTile key={i} {...c} />
        ))}
      </div>
    </div>
  );
}

export default function VideoTeaser() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(true);
  // phones get the 480p cut of the montage
  const heroSrc = useMemo(
    () => (window.matchMedia("(max-width: 767px)").matches ? "/mr-media/hero-montage-sm.mp4" : "/mr-media/hero-montage.mp4"),
    [],
  );

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (playing) v.pause();
    else v.play().catch(() => undefined);
    setPlaying(!playing);
  };

  return (
    <>
      <section
        id="home"
        className="relative w-full overflow-hidden h-[58vh] sm:h-[66vh] max-h-[720px] min-h-[360px]"
        data-testid="section-video-teaser"
      >
        <video
          ref={videoRef}
          src={heroSrc}
          poster="/mr-media/hero-montage.webp"
          autoPlay
          loop
          muted
          playsInline
          aria-label="MetaRacing: racers on our sim rigs"
          className="absolute inset-0 w-full h-full object-cover"
          data-testid="video-teaser"
        />

        <div className="absolute inset-0 bg-gradient-to-b from-background/50 via-transparent to-background pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-r from-background/60 via-transparent to-transparent pointer-events-none" />

        <div className="absolute bottom-0 left-0 right-0 pb-16 sm:pb-20 px-4 sm:px-6 md:px-10 flex items-end justify-between gap-3">
          <div className="max-w-xl">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="sticker bg-primary text-primary-foreground -rotate-2">
                <span className="w-2 h-2 rounded-full bg-white animate-pulse" /> Real rigs · Real racing
              </span>
              {isLive(FESTIVE) ? (
                <a href="#pricing" className="sticker bg-amber-400 text-black rotate-1 hover:rotate-0 hover:scale-105 transition-transform" data-testid="link-festive-offer">
                  <Gift className="w-3.5 h-3.5" /> Festive: {FESTIVE.simRacingOff}% off sim racing till {FESTIVE.untilLabel} →
                </a>
              ) : null}
            </div>
            <h1 className="font-racing text-3xl sm:text-5xl md:text-6xl font-bold uppercase tracking-tight text-foreground leading-[0.95] drop-shadow-lg">
              Race. <span className="text-primary">Compete.</span> Repeat.
            </h1>
            <p className="text-sm sm:text-base text-foreground/80 mt-2 mb-4">Sim racing, PS5, RC cars and VR in Vijayawada.</p>
            <div className="flex flex-wrap gap-3">
              <Button size="sm" asChild data-testid="button-teaser-book">
                <a href="#play">Register to Play</a>
              </Button>
              <Button size="sm" variant="outline" asChild className="bg-background/30 backdrop-blur-sm" data-testid="button-teaser-explore">
                <a href="#rigs">Meet the Rigs</a>
              </Button>
            </div>
          </div>

          <Button
            size="icon"
            variant="ghost"
            onClick={togglePlay}
            aria-label={playing ? "Pause video" : "Play video"}
            className="bg-background/30 backdrop-blur-sm border border-white/10 flex-shrink-0"
            data-testid="button-video-play-pause"
          >
            {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </Button>
        </div>
      </section>

      {/* Filmstrip of racing clips, overlapping the bottom of the hero */}
      <div
        className="relative z-10 -mt-12 sm:-mt-14 [mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)]"
        aria-label="Racing clips from MetaRacing"
        data-testid="hero-filmstrip"
      >
        <FilmRow items={strip} />
      </div>
    </>
  );
}
