import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Menu, X, User } from "lucide-react";
import { playerAuth } from "@/lib/api";

const navLinks = [
  { label: "Home", href: "#home" },
  { label: "Sim Racing", href: "#sim-racing" },
  { label: "The Rigs", href: "#rigs" },
  { label: "Race Menu", href: "#pricing" },
  { label: "Contact", href: "#contact" },
];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const loggedIn = Boolean(playerAuth.token());
  const [activeSection, setActiveSection] = useState("home");

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 40);
      const sections = ["home", "sim-racing", "rigs", "pricing", "garage", "play", "contact"];
      for (const sec of sections) {
        const el = document.getElementById(sec);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= 100 && rect.bottom >= 100) {
            setActiveSection(sec);
            break;
          }
        }
      }
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled || mobileOpen
          ? "bg-background/95 backdrop-blur-md border-b border-border/50"
          : "bg-gradient-to-b from-black/80 via-black/40 to-transparent"
      }`}
      data-testid="navbar"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          {/* Logo — bigger, name hides on scroll */}
          <a href="/" className="flex items-center gap-2.5 flex-shrink-0" data-testid="link-logo">
            <img
              src="/images/metaracing-mark.png"
              alt="MetaRacing logo"
              width={240}
              height={172}
              className={`object-contain w-auto transition-all duration-300 ${scrolled ? "h-8" : "h-10"}`}
            />
            <span
              className={`font-racing font-bold tracking-widest uppercase glow-red text-foreground transition-all duration-300 overflow-hidden ${
                scrolled ? "max-w-0 opacity-0" : "max-w-xs opacity-100 text-xl"
              }`}
            >
              Meta<span className="text-primary">Racing</span>
            </span>
          </a>

          {/* Desktop Nav */}
          <div className="hidden lg:flex items-center gap-1">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                data-testid={`link-nav-${link.label.toLowerCase()}`}
                className={`px-3 py-2 text-xs font-medium tracking-wider uppercase transition-colors rounded-md relative group ${
                  activeSection === link.href.replace("#", "")
                    ? "text-primary"
                    : "text-muted-foreground"
                }`}
              >
                {link.label}
                <span
                  className={`absolute bottom-0 left-0 h-px bg-primary transition-all duration-300 ${
                    activeSection === link.href.replace("#", "") ? "w-full" : "w-0 group-hover:w-full"
                  }`}
                />
              </a>
            ))}
          </div>

          {/* Auth CTA area */}
          <div className="hidden lg:flex items-center gap-2 flex-shrink-0">
            {loggedIn ? (
              <Button size="sm" variant="ghost" asChild data-testid="button-nav-my-sessions">
                <a href="/me">
                  <User className="w-3.5 h-3.5 mr-1.5" />
                  My Sessions
                </a>
              </Button>
            ) : null}
            <Button size="sm" asChild data-testid="button-play-now">
              <a href="/#play">Register to Play</a>
            </Button>
          </div>

          {/* Mobile toggle */}
          <Button
            size="icon"
            variant="ghost"
            className="lg:hidden"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            data-testid="button-mobile-menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </Button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="lg:hidden bg-background border-b border-border/50 max-h-[calc(100dvh-4rem)] overflow-y-auto" data-testid="mobile-menu">
          <div className="px-4 py-4 flex flex-col gap-2">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                data-testid={`link-mobile-nav-${link.label.toLowerCase()}`}
                className="px-4 py-3 text-sm font-medium tracking-wider uppercase text-muted-foreground border border-border/40 rounded-md"
              >
                {link.label}
              </a>
            ))}
            {loggedIn ? (
              <Button variant="outline" asChild>
                <a href="/me" onClick={() => setMobileOpen(false)}>My Sessions</a>
              </Button>
            ) : null}
            <Button className="mt-1 w-full" asChild data-testid="button-mobile-play">
              <a href="/#play" onClick={() => setMobileOpen(false)}>Register to Play</a>
            </Button>
          </div>
        </div>
      )}
    </nav>
  );
}
