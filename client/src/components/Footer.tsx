import type { SVGProps } from "react";
import { Zap } from "lucide-react";
import { playerAuth } from "@/lib/api";

const footerLinks: Record<string, { label: string; href: string }[]> = {
  Explore: [
    { label: "Sim Racing", href: "/#sim-racing" },
    { label: "The Rigs", href: "/#rigs" },
    { label: "Race Menu", href: "/#pricing" },
    { label: "Register to Play", href: "/#play" },
    { label: "My Sessions", href: "/me" },
  ],
  Visit: [
    { label: "Contact", href: "/#contact" },
    { label: "Instagram", href: "https://www.instagram.com/metaracing.hq/" },
    { label: "Facebook", href: "https://www.facebook.com/share/1NSsJFPgVw/" },
  ],
};

// lucide-react's brand icons are deprecated, so these two are drawn here (same 24px stroke style).
function InstagramIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <rect x="2" y="2" width="20" height="20" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.5" fill="currentColor" />
    </svg>
  );
}

function FacebookIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </svg>
  );
}

const socialLinks = [
  { icon: InstagramIcon, href: "https://www.instagram.com/metaracing.hq/", label: "Instagram" },
  { icon: FacebookIcon, href: "https://www.facebook.com/share/1NSsJFPgVw/", label: "Facebook" },
];

const tracks = [
  "Monza GP", "Silverstone", "Spa-Francorchamps", "Nürburgring",
  "Suzuka", "Monaco Street Circuit", "Melbourne GP", "Bahrain International",
  "Monza GP", "Silverstone", "Spa-Francorchamps", "Nürburgring",
];

export default function Footer() {
  const loggedIn = Boolean(playerAuth.token());
  return (
    <footer className="relative overflow-hidden border-t border-border/50" data-testid="footer">
      {/* Track ticker */}
      <div className="bg-primary/10 border-b border-primary/20 py-2 overflow-hidden">
        <div className="flex animate-marquee whitespace-nowrap">
          {tracks.map((track, i) => (
            <span key={i} className="inline-flex items-center gap-3 mx-6 font-racing text-xs uppercase tracking-widest text-primary/80">
              <Zap className="w-3 h-3" />
              {track}
            </span>
          ))}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="col-span-2">
            <img
              src="/images/metaracing-logo-full.webp"
              alt="MetaRacing: Race. Compete. Repeat."
              width={640}
              height={617}
              loading="lazy"
              className="h-32 w-auto mb-4 -ml-2"
            />
            <p className="text-sm text-muted-foreground leading-relaxed max-w-xs mb-6">
              Vijayawada's sim racing, PS5, RC car racing and VR destination.
            </p>

            {/* Social links */}
            <div className="flex gap-3 flex-wrap">
              {socialLinks.map((social) => {
                const Icon = social.icon;
                return (
                  <a
                    key={social.label}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`MetaRacing on ${social.label}`}
                    data-testid={`link-social-${social.label.toLowerCase()}`}
                    className="w-10 h-10 rounded-md bg-secondary border border-border/40 flex items-center justify-center text-muted-foreground hover:text-primary hover-elevate transition-colors"
                  >
                    <Icon className="w-4 h-4" />
                  </a>
                );
              })}
            </div>
          </div>

          {/* Links */}
          {Object.entries(footerLinks).map(([category, links]) => (
            <div key={category}>
              <h4 className="font-racing text-xs uppercase tracking-widest text-foreground mb-4">{category}</h4>
              <ul className="space-y-2">
                {links.filter((l) => l.href !== "/me" || loggedIn).map((link) => {
                  const external = link.href.startsWith("http");
                  return (
                    <li key={link.label}>
                      <a
                        href={link.href}
                        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                        data-testid={`link-footer-${link.label.toLowerCase().replace(/\s/g, "-")}`}
                        className="text-sm text-muted-foreground hover:text-primary transition-colors"
                      >
                        {link.label}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>

        <div className="neon-divider my-8 opacity-30" />

        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-muted-foreground">
            &copy; {new Date().getFullYear()} MetaRacing. All rights reserved.
            <a href="/admin" className="ml-3 underline underline-offset-2 hover:text-primary" data-testid="link-staff-login">
              Staff login
            </a>
          </p>
          <p className="text-xs text-muted-foreground font-racing uppercase tracking-widest">
            Built for Speed. Built for <span className="text-primary">Champions.</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
