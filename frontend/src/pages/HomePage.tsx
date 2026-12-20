import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  ArrowUpRight,
  CalendarCheck,
  MapPin,
  Search,
  Zap,
} from 'lucide-react';
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { VenueCard } from '@/components/VenueCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { venuesApi } from '@/lib/api';
import { cn } from '@/lib/utils';

const U = (id: string) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1400&q=70`;

const HERO_IMG = U('1505666287802-931dc83948e9');

const SPORT_IMG: Record<string, string> = {
  Basketball: U('1546519638-68e109498ffc'),
  Football: U('1459865264687-595d652de67e'),
  Tennis: U('1554068865-24cecd4e34b8'),
  Badminton: U('1626224583764-f87db24ac4ea'),
};
const sportImg = (s: string) => SPORT_IMG[s] ?? HERO_IMG;

function CardSkeleton() {
  return <div className="h-72 animate-pulse rounded-lg border bg-muted" />;
}

export default function HomePage() {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [sport, setSport] = useState('');

  const options = useQuery({
    queryKey: ['venue-filters'],
    queryFn: venuesApi.filterOptions,
  });
  const venues = useQuery({
    queryKey: ['venues', { page: 1, limit: 3 }],
    queryFn: () => venuesApi.list({ limit: 3 }),
  });

  const sports = options.data?.sports ?? [];
  const cities = options.data?.cities ?? [];
  const featured = sports[0];
  const rest = sports.slice(1, 4);

  const onSearch = (e: FormEvent) => {
    e.preventDefault();
    const p = new URLSearchParams();
    if (q.trim()) p.set('q', q.trim());
    if (sport) p.set('sport', sport);
    navigate(`/venues${p.toString() ? `?${p}` : ''}`);
  };

  return (
    <div>
      {/* Hero */}
      <section className="container pt-4">
        <div className="relative overflow-hidden rounded-lg duration-700 animate-in fade-in">
          <img
            src={HERO_IMG}
            alt=""
            aria-hidden="true"
            width={1600}
            height={900}
            className="absolute inset-0 h-full w-full object-cover animate-kenburns"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-slate-950/95 via-slate-950/80 to-slate-950/45"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent"
          />
          <div className="relative flex flex-col gap-6 px-6 py-16 text-white [text-shadow:0_1px_14px_rgb(2_6_23/0.5)] sm:px-10 sm:py-20 lg:px-14 lg:py-24">
            <Reveal className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-white/80">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-amber-300/90" aria-hidden="true" />
                {venues.data?.total ?? 4} venues
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Zap className="h-4 w-4 text-amber-300/90" aria-hidden="true" />
                Live availability
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CalendarCheck className="h-4 w-4 text-amber-300/90" aria-hidden="true" />
                Book in seconds
              </span>
            </Reveal>

            <Reveal delay={120}>
              <h1 className="font-display max-w-3xl text-4xl font-medium leading-[1.06] sm:text-6xl">
                Book your next game at the{' '}
                <span className="italic text-amber-200">best local venues</span>
              </h1>
            </Reveal>
            <Reveal delay={220}>
              <p className="max-w-xl text-white/85 sm:text-lg">
                Discover courts and pitches near you, check real-time
                availability, and reserve a slot in seconds — no app needed.
              </p>
            </Reveal>

            <Reveal delay={320}>
            <form
              onSubmit={onSearch}
              className="mt-2 flex w-full max-w-2xl flex-col gap-2 rounded-lg bg-background p-2 text-foreground shadow-2xl [text-shadow:none] sm:flex-row sm:items-center"
            >
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  aria-label="Search venues"
                  placeholder="Search venues…"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  className="border-0 pl-9 shadow-none focus-visible:ring-0"
                />
              </div>
              <select
                aria-label="Sport"
                value={sport}
                onChange={(e) => setSport(e.target.value)}
                className="h-10 rounded-md bg-transparent px-3 text-sm focus-visible:outline-none sm:border-l sm:border-border"
              >
                <option value="">All sports</option>
                {sports.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <Button type="submit">
                <Search className="h-4 w-4" aria-hidden="true" />
                Find venues
              </Button>
            </form>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Sports */}
      <section>
        <div className="container py-14">
          <div className="mb-6 flex items-end justify-between">
            <div>
              <h2 className="font-display text-3xl font-normal">
                Play the sport you love
              </h2>
              <p className="text-muted-foreground">
                Jump straight to venues for your sport.
              </p>
            </div>
            <Link
              to="/venues"
              className="hidden items-center gap-1 text-sm font-medium text-primary hover:underline sm:inline-flex"
            >
              All venues <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <Reveal className="grid gap-4">
            {featured && <SportTile sport={featured} large />}
            {rest.length > 0 && (
              <div className="grid gap-4 sm:grid-cols-3">
                {rest.map((s) => (
                  <SportTile key={s} sport={s} />
                ))}
              </div>
            )}
          </Reveal>
        </div>
      </section>

      {/* Cities */}
      {cities.length > 0 && (
        <section className="container pb-4">
          <div className="mb-5">
            <h2 className="font-display text-3xl font-normal">
              Browse by city
            </h2>
            <p className="text-muted-foreground">Find venues in your city.</p>
          </div>
          <Reveal className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {cities.map((c) => (
              <Link
                key={c}
                to={`/venues?city=${encodeURIComponent(c)}`}
                className="group flex items-center justify-between gap-3 rounded-lg border bg-card p-4 transition-all hover:-translate-y-0.5 hover:shadow-md"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <MapPin className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="truncate font-medium">{c}</span>
                </span>
                <ArrowRight
                  className="h-4 w-4 shrink-0 text-muted-foreground transition-colors group-hover:text-primary"
                  aria-hidden="true"
                />
              </Link>
            ))}
          </Reveal>
        </section>
      )}

      {/* Popular venues */}
      <section className="container py-14">
        <div className="mb-5 flex items-end justify-between">
          <h2 className="font-display text-3xl font-normal">Popular venues</h2>
          <Link
            to="/venues"
            className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
          >
            View all <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <Reveal>
          {venues.isLoading ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <CardSkeleton key={i} />
              ))}
            </div>
          ) : venues.data && venues.data.items.length > 0 ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {venues.data.items.map((venue) => (
                <VenueCard key={venue.id} venue={venue} />
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No venues yet.</p>
          )}
        </Reveal>
      </section>
    </div>
  );
}

/** Fades + lifts its children into view the first time they're scrolled near. */
function Reveal({
  children,
  className,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setShown(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.15, rootMargin: '0px 0px -8% 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={cn(
        'transition-all duration-700 ease-out motion-reduce:transition-none',
        shown ? 'translate-y-0 opacity-100' : 'translate-y-5 opacity-0',
        className,
      )}
    >
      {children}
    </div>
  );
}

function SportTile({ sport, large }: { sport: string; large?: boolean }) {
  return (
    <Link
      to={`/venues?sport=${encodeURIComponent(sport)}`}
      className="group relative block overflow-hidden rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
    >
      <img
        src={sportImg(sport)}
        alt=""
        aria-hidden="true"
        loading="lazy"
        className={cn(
          'w-full object-cover transition-transform duration-500 group-hover:scale-105',
          large ? 'h-56 sm:h-72' : 'h-44',
        )}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent"
      />
      <span className="absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-full bg-background/90 text-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
        <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
      </span>
      <span
        className={cn(
          'font-display absolute bottom-4 left-4 font-medium text-white',
          large ? 'text-3xl' : 'text-xl',
        )}
      >
        {sport}
      </span>
    </Link>
  );
}
