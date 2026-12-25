import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** True once the element has scrolled into view (or while it is in view, with once=false). */
export function useInView<T extends Element>(options: { once?: boolean; rootMargin?: string; threshold?: number } = {}) {
  const { once = true, rootMargin = "0px 0px -10% 0px", threshold = 0.15 } = options;
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          if (once) io.disconnect();
        } else if (!once) {
          setInView(false);
        }
      },
      { rootMargin, threshold },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [once, rootMargin, threshold]);

  return [ref, inView] as const;
}

type RevealProps = {
  children: ReactNode;
  className?: string;
  /** ms before this one animates, for staggered groups */
  delay?: number;
  /** start tilted by this many degrees, then straighten */
  tilt?: number;
  from?: "up" | "left" | "right" | "zoom";
};

/** Slides/fades its children in the first time they scroll into view. */
export function Reveal({ children, className = "", delay = 0, tilt = 0, from = "up" }: RevealProps) {
  const [ref, inView] = useInView<HTMLDivElement>();
  const style = { transitionDelay: `${delay}ms`, "--reveal-tilt": `${tilt}deg` } as CSSProperties;
  return (
    <div ref={ref} className={`reveal reveal-${from} ${inView ? "is-in" : ""} ${className}`} style={style}>
      {children}
    </div>
  );
}

type LoopVideoProps = {
  /** path without extension: /mr-media/clip-x  ->  clip-x.mp4 + clip-x.webp poster */
  src: string;
  className?: string;
  label: string;
};

/** A silent looping clip that only downloads and plays while it is on screen. */
export function LoopVideo({ src, className = "", label }: LoopVideoProps) {
  const [ref, inView] = useInView<HTMLVideoElement>({ once: false, rootMargin: "200px 0px", threshold: 0 });
  const [started, setStarted] = useState(false);

  useEffect(() => {
    const v = ref.current;
    if (!v || prefersReducedMotion()) return;
    if (inView) {
      setStarted(true);
      v.play().catch(() => undefined); // autoplay can be refused (e.g. low-power mode): the poster stays
    } else {
      v.pause();
    }
  }, [inView, ref]);

  return (
    <video
      ref={ref}
      className={className}
      poster={`${src}.webp`}
      muted
      loop
      playsInline
      preload={started ? "auto" : "none"}
      aria-label={label}
      disablePictureInPicture
    >
      <source src={`${src}.mp4`} type="video/mp4" />
    </video>
  );
}
