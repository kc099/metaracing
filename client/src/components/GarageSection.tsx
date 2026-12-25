import { Gamepad2, Sparkles, Trophy, Users } from "lucide-react";
import type { ReactNode } from "react";
import { LoopVideo, Reveal } from "@/components/fx/motion";

/** Tilted red band with the brand line scrolling across it. */
export function RaceTicker() {
  const words = ["Race", "Compete", "Repeat", "4 Rigs", "Triple Screen", "PS5", "RC Cars", "VR"];
  const run = [...words, ...words, ...words, ...words];
  return (
    <div className="relative py-10 overflow-hidden" aria-hidden="true">
      <div className="-rotate-2 scale-105 bg-primary py-3 shadow-[0_0_40px_hsl(14_100%_52%/0.35)]">
        <div className="flex w-max animate-marquee whitespace-nowrap">
          {run.map((w, i) => (
            <span key={i} className="mx-5 font-racing text-2xl sm:text-3xl font-bold uppercase tracking-wider text-primary-foreground">
              {w} <span className="opacity-60 mx-3">✦</span>
            </span>
          ))}
        </div>
      </div>
      <div className="rotate-1 -mt-1 checker-flag h-3 opacity-70" />
    </div>
  );
}

function Tile({ children, label, icon, className = "", stickerClass = "bg-black/70 text-white" }: { children: ReactNode; label: string; icon: ReactNode; className?: string; stickerClass?: string }) {
  return (
    <div className={`group relative h-full rounded-xl overflow-hidden border border-border/50 bg-card ${className}`}>
      {children}
      <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent pointer-events-none" />
      <span className={`sticker absolute bottom-3 left-3 backdrop-blur-sm transition-transform duration-300 group-hover:-rotate-3 group-hover:scale-110 ${stickerClass}`}>
        {icon}
        {label}
      </span>
    </div>
  );
}

const img = "absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-110";

export default function GarageSection() {
  return (
    <section id="garage" className="py-20 relative overflow-hidden" data-testid="section-garage">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal className="text-center mb-10">
          <span className="sticker bg-accent text-accent-foreground rotate-2">Inside the Garage</span>
          <h2 className="font-racing text-4xl md:text-5xl font-bold uppercase tracking-tight text-foreground mt-3">
            Come for the race. <span className="text-primary">Stay for the vibe.</span>
          </h2>
        </Reveal>

        <div className="grid grid-cols-2 md:grid-cols-4 auto-rows-[9rem] sm:auto-rows-[11rem] md:auto-rows-[12rem] gap-3 sm:gap-4">
          <Reveal className="col-span-2 row-span-2" from="left" tilt={-3}>
            <Tile label="Trophy wall" icon={<Trophy className="w-3.5 h-3.5" />} stickerClass="bg-amber-400 text-black">
              <LoopVideo src="/mr-media/clip-trophy-wall" label="Our trophy and model car wall" className={img} />
            </Tile>
          </Reveal>
          <Reveal className="row-span-2" delay={120} tilt={3}>
            <Tile label="The grid" icon={<Users className="w-3.5 h-3.5" />}>
              <img src="/mr-media/rigs-lineup.webp" alt="Sim rigs lined up side by side" loading="lazy" className={img} />
            </Tile>
          </Reveal>
          <Reveal className="row-span-2" delay={240} tilt={-2}>
            <Tile label="Bucket seats" icon={<Sparkles className="w-3.5 h-3.5" />} stickerClass="bg-primary text-primary-foreground">
              <img src="/mr-media/rig-triple-seat.webp" alt="Bucket seat facing three curved screens" loading="lazy" className={img} />
            </Tile>
          </Reveal>
          <Reveal className="col-span-2 row-span-2 md:row-span-1" from="zoom" delay={100}>
            <Tile label="Race night" icon={<span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />}>
              <LoopVideo src="/mr-media/clip-full-grid" label="Racers on the rigs" className={img} />
            </Tile>
          </Reveal>
          <Reveal className="col-span-2 row-span-2 md:row-span-1" from="right" delay={200} tilt={2}>
            <Tile label="PS5 lounge" icon={<Gamepad2 className="w-3.5 h-3.5" />} stickerClass="bg-blue-600 text-white">
              <img src="/mr-media/ps5-lounge.webp" alt="PS5 lounge with two controllers" loading="lazy" className={img} />
            </Tile>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
