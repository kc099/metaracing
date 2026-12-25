import Navbar from "@/components/Navbar";
import VideoTeaser from "@/components/VideoTeaser";
import PricingSection from "@/components/PricingSection";
import PlayerSection from "@/components/PlayerSection";
import Footer from "@/components/Footer";
import RigsShowcase from "@/components/RigsShowcase";
import GarageSection, { RaceTicker } from "@/components/GarageSection";
import { LoopVideo, Reveal } from "@/components/fx/motion";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Award, Headphones, Mail, MapPin, Phone, ShieldCheck, Star, ThumbsUp, User, Users } from "lucide-react";

const whyUs = [
  { icon: Award, title: "Pro-Grade Equipment", desc: "Only the best: Fanatec wheels, RTX 4090 rigs, DJI FPV systems." },
  { icon: ShieldCheck, title: "Safety First", desc: "Full safety briefing for every session. Beginner-friendly staff on hand." },
  { icon: Headphones, title: "Expert Coaching", desc: "Our racing coaches help you find your limits and improve lap times." },
  { icon: Users, title: "Community Driven", desc: "Regular tournaments, community nights, and league racing events." },
  { icon: ThumbsUp, title: "Quick Sign-Up", desc: "Register once online, then just walk in and race, 7 days a week." },
  { icon: Star, title: "Loyalty Rewards", desc: "Earn MetaPoints with every session and redeem for free races." },
];

const simRacingHighlights = [
  "4 rigs: one triple-screen and three single-screen, side by side",
  "Real-world track library with weather, tire wear, and strategy depth",
  "Beginner to advanced coaching support for cleaner, faster lap times",
  "Weekly time-attack challenges for regulars chasing faster laps",
];

function SimRacingSection() {
  return (
    <section id="sim-racing" className="py-24 relative overflow-hidden" data-testid="section-sim-racing">
      <div className="absolute top-0 left-0 right-0 h-px neon-divider opacity-40" />
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/3 left-1/4 w-64 h-64 rounded-full bg-primary/10 blur-3xl" />
      </div>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid lg:grid-cols-2 gap-8 items-center">
          <div>
            <Badge variant="outline" className="border-primary/40 text-primary font-racing text-xs tracking-widest uppercase mb-4">
              Sim Racing
            </Badge>
            <h2 className="font-racing text-4xl md:text-5xl font-bold uppercase tracking-tight text-foreground mb-4">
              Built For The <span className="text-primary">Perfect Lap</span>
            </h2>
            <p className="text-muted-foreground mb-6 leading-relaxed">
              Our sim racing zone is designed to mirror real motorsport pressure and precision. From first-time drivers to competitive racers,
              every session is tuned for progression, consistency, and speed.
            </p>
            <div className="grid sm:grid-cols-2 gap-3 mb-6">
              {simRacingHighlights.map((highlight) => (
                <Card key={highlight} className="border-border/40">
                  <CardContent className="p-4">
                    <p className="text-sm text-muted-foreground leading-relaxed">{highlight}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
            <a
              href="#play"
              className="inline-flex items-center justify-center rounded-md bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 transition-opacity"
              data-testid="link-sim-racing-book"
            >
              Register to Play
            </a>
          </div>

          <div>
            <Reveal from="right" tilt={2}>
              <div className="relative rounded-lg overflow-hidden aspect-video glow-border-red bg-black">
                <LoopVideo src="/mr-media/clip-side-by-side" label="Two racers side by side on MetaRacing rigs" className="absolute inset-0 w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-background/70 via-transparent to-transparent pointer-events-none" />
                <div className="absolute bottom-4 left-4 flex gap-2">
                  <span className="sticker bg-primary text-primary-foreground -rotate-2">Live at MetaRacing</span>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}

function WhyUsSection() {
  return (
    <section className="py-24 relative overflow-hidden" data-testid="section-why-us">
      <div className="absolute top-0 left-0 right-0 h-px neon-divider opacity-40" />
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 right-1/4 w-72 h-72 rounded-full bg-accent/5 blur-3xl" />
      </div>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="text-center mb-14">
          <Badge variant="outline" className="border-primary/40 text-primary font-racing text-xs tracking-widest uppercase mb-4">
            Why MetaRacing
          </Badge>
          <h2 className="font-racing text-4xl md:text-5xl font-bold uppercase tracking-tight text-foreground mb-4">
            Built For <span className="text-primary">Champions</span>
          </h2>
          <p className="text-muted-foreground max-w-xl mx-auto text-base leading-relaxed">
            We don't just offer a game — we deliver a full racing experience that pushes boundaries every time you visit.
          </p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {whyUs.map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.title} className="border-border/40 hover-elevate group" data-testid={`why-card-${item.title.toLowerCase().replace(/\s/g, "-")}`}>
                <CardContent className="p-6">
                  <div className="w-11 h-11 rounded-md bg-primary/10 border border-primary/20 flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
                    <Icon className="w-5 h-5 text-primary" />
                  </div>
                  <h3 className="font-racing text-base font-bold uppercase tracking-wide text-foreground mb-2">{item.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{item.desc}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function ContactSection() {
  return (
    <section id="contact" className="py-24 relative overflow-hidden" data-testid="section-contact">
      <div className="absolute top-0 left-0 right-0 h-px neon-divider opacity-40" />
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute bottom-0 right-0 w-96 h-96 rounded-full bg-primary/5 blur-3xl" />
        <div className="absolute top-0 left-0 w-80 h-80 rounded-full bg-accent/5 blur-3xl" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="text-center mb-12">
          <Badge variant="outline" className="border-primary/40 text-primary font-racing text-xs tracking-widest uppercase mb-4">
            Get In Touch
          </Badge>
          <h2 className="font-racing text-4xl md:text-5xl font-bold uppercase tracking-tight text-foreground mb-4">
            Contact <span className="text-primary">MetaRacing</span>
          </h2>
          <p className="text-muted-foreground max-w-xl mx-auto text-base leading-relaxed">
            Have questions about sessions, corporate events, or anything else? Reach out to us directly.
          </p>
        </div>

        <div className="max-w-3xl mx-auto grid sm:grid-cols-3 gap-5">
          <Card className="border-border/50 hover-elevate" data-testid="contact-card-person">
            <CardContent className="p-6 flex flex-col items-center text-center gap-3">
              <div className="w-12 h-12 rounded-full bg-primary/15 border border-primary/30 flex items-center justify-center">
                <User className="w-5 h-5 text-primary" />
              </div>
              <div>
                <div className="text-xs uppercase tracking-widest font-racing text-muted-foreground mb-1">Contact Person</div>
                <div className="font-semibold text-foreground">Rajesh A</div>
                <div className="text-xs text-muted-foreground mt-0.5">Founder & Operations</div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/50 hover-elevate" data-testid="contact-card-phone">
            <CardContent className="p-6 flex flex-col items-center text-center gap-3">
              <div className="w-12 h-12 rounded-full bg-accent/15 border border-accent/30 flex items-center justify-center">
                <Phone className="w-5 h-5 text-accent" />
              </div>
              <div>
                <div className="text-xs uppercase tracking-widest font-racing text-muted-foreground mb-1">Phone</div>
                <a
                  href="tel:+918885738512"
                  className="font-semibold text-foreground hover:text-primary transition-colors"
                  data-testid="contact-phone-link"
                >
                  +91 88857 38512
                </a>
                <div className="text-xs text-muted-foreground mt-0.5">Mon – Sun, 9 AM – 10 PM</div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/50 hover-elevate" data-testid="contact-card-email">
            <CardContent className="p-6 flex flex-col items-center text-center gap-3">
              <div className="w-12 h-12 rounded-full bg-amber-500/15 border border-amber-500/30 flex items-center justify-center">
                <Mail className="w-5 h-5 text-amber-400" />
              </div>
              <div>
                <div className="text-xs uppercase tracking-widest font-racing text-muted-foreground mb-1">Email</div>
                <a
                  href="mailto:metaracing007@gmail.com"
                  className="font-semibold text-foreground hover:text-primary transition-colors break-all"
                  data-testid="contact-email-link"
                >
                  metaracing007@gmail.com
                </a>
                <div className="text-xs text-muted-foreground mt-0.5">Replies within 2 hours</div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="max-w-3xl mx-auto mt-5">
          <Card className="border-border/50" data-testid="contact-card-location">
            <CardContent className="p-6 flex items-start gap-4">
              <div className="w-10 h-10 rounded-md bg-primary/10 border border-primary/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                <MapPin className="w-4 h-4 text-primary" />
              </div>
              <div>
                <div className="text-xs uppercase tracking-widest font-racing text-muted-foreground mb-1">Location</div>
                <div className="font-semibold text-foreground">MetaRacing Arena, Vijayawada</div>
                <div className="text-sm text-muted-foreground mt-0.5">
                  3rd Floor, Sai Priya Complex, Above Metros Export Outlet Gayatri nagar, Polyclinic road, Vijayawada – 520008, Andhra Pradesh, India
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <VideoTeaser />
      <SimRacingSection />
      <RaceTicker />
      <RigsShowcase />
      <WhyUsSection />
      <PricingSection />
      <GarageSection />
      <PlayerSection />
      <ContactSection />
      <Footer />
    </div>
  );
}
