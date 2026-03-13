import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  Sparkles,
  Zap,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import {
  useGetAllSessions,
  useGetDailyStats,
  useGetMotivationalQuotes,
} from "../hooks/useQueries";

const TODAY = new Date().toISOString().split("T")[0];

function formatTime(nanoseconds: bigint): string {
  const ms = Number(nanoseconds / 1_000_000n);
  const date = new Date(ms);
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function isTodaySession(scheduledDate: bigint): boolean {
  const ms = Number(scheduledDate / 1_000_000n);
  const date = new Date(ms);
  const d = date.toISOString().split("T")[0];
  return d === TODAY;
}

const FALLBACK_QUOTES = [
  "The secret of getting ahead is getting started.",
  "Don't watch the clock; do what it does. Keep going.",
  "Focus on being productive instead of busy.",
  "You don't have to be great to start, but you have to start to be great.",
  "Success is the sum of small efforts, repeated day in and day out.",
  "Dream big. Start small. Act now.",
];

interface HomeTabProps {
  onNavigateToTimer: () => void;
}

export default function HomeTab({ onNavigateToTimer }: HomeTabProps) {
  const [quoteIndex, setQuoteIndex] = useState(0);
  const { data: stats, isLoading: statsLoading } = useGetDailyStats(TODAY);
  const { data: quotes } = useGetMotivationalQuotes();
  const { data: sessions, isLoading: sessionsLoading } = useGetAllSessions();

  const allQuotes = quotes && quotes.length > 0 ? quotes : FALLBACK_QUOTES;

  useEffect(() => {
    const interval = setInterval(() => {
      setQuoteIndex((i) => (i + 1) % allQuotes.length);
    }, 30000);
    return () => clearInterval(interval);
  }, [allQuotes.length]);

  const todaySessions =
    sessions?.filter(([, s]) => isTodaySession(s.scheduledDate)) ?? [];
  const completedToday = todaySessions.filter(([, s]) => s.completed).length;
  const upcomingSessions = todaySessions
    .filter(([, s]) => !s.completed)
    .sort(([, a], [, b]) => Number(a.scheduledDate - b.scheduledDate))
    .slice(0, 3);

  const totalMinutes = stats ? Number(stats.totalMinutes) : 0;
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;

  return (
    <div className="max-w-2xl mx-auto px-4 pt-8 pb-4 space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="flex items-center justify-between"
      >
        <div>
          <h1 className="text-3xl font-display font-700 tracking-tight text-foreground">
            StudyFlow
          </h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            {new Date().toLocaleDateString("en-US", {
              weekday: "long",
              month: "long",
              day: "numeric",
            })}
          </p>
        </div>
        <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
          <BookOpen className="h-5 w-5 text-primary" />
        </div>
      </motion.div>

      {/* Stats Row */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="grid grid-cols-2 gap-3"
      >
        <Card className="glass border-border/50 shadow-card">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center">
                <Clock className="h-4 w-4 text-primary" />
              </div>
              <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
                Today
              </span>
            </div>
            {statsLoading ? (
              <Skeleton className="h-8 w-24" data-ocid="home.loading_state" />
            ) : (
              <p className="text-2xl font-display font-600 text-foreground">
                {hours > 0 ? `${hours}h ` : ""}
                {mins}m
              </p>
            )}
            <p className="text-xs text-muted-foreground mt-0.5">studied</p>
          </CardContent>
        </Card>

        <Card className="glass border-border/50 shadow-card">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 rounded-lg bg-accent/20 flex items-center justify-center">
                <CheckCircle2 className="h-4 w-4 text-accent" />
              </div>
              <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
                Sessions
              </span>
            </div>
            {sessionsLoading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <p className="text-2xl font-display font-600 text-foreground">
                {completedToday}
              </p>
            )}
            <p className="text-xs text-muted-foreground mt-0.5">completed</p>
          </CardContent>
        </Card>
      </motion.div>

      {/* Motivational Quote */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
      >
        <Card
          className="border-primary/20 shadow-card overflow-hidden"
          style={{
            background:
              "linear-gradient(135deg, oklch(0.20 0.045 290 / 0.8) 0%, oklch(0.16 0.025 268 / 0.9) 100%)",
          }}
        >
          <CardContent className="p-5">
            <div className="flex items-start gap-3">
              <Sparkles className="h-5 w-5 text-accent mt-0.5 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-xs text-accent font-medium uppercase tracking-wider mb-2">
                  Daily Inspiration
                </p>
                <AnimatePresence mode="wait">
                  <motion.blockquote
                    key={quoteIndex}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.4 }}
                    className="text-base font-medium text-foreground leading-relaxed italic"
                  >
                    &ldquo;{allQuotes[quoteIndex]}&rdquo;
                  </motion.blockquote>
                </AnimatePresence>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Quick Start */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.3 }}
      >
        <Button
          data-ocid="home.primary_button"
          onClick={onNavigateToTimer}
          className="w-full h-14 text-base font-semibold glow-primary rounded-xl"
          style={{
            background:
              "linear-gradient(135deg, oklch(0.63 0.19 292) 0%, oklch(0.55 0.22 310) 100%)",
          }}
        >
          <Zap className="h-5 w-5 mr-2" />
          Start Focus Session
        </Button>
      </motion.div>

      {/* Upcoming Sessions */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.4 }}
      >
        <h2 className="text-lg font-display font-600 text-foreground mb-3 flex items-center gap-2">
          <ChevronRight className="h-4 w-4 text-primary" />
          Today&apos;s Schedule
        </h2>

        {sessionsLoading ? (
          <div className="space-y-2" data-ocid="home.loading_state">
            {[1, 2].map((i) => (
              <Skeleton key={i} className="h-16 rounded-xl" />
            ))}
          </div>
        ) : upcomingSessions.length === 0 ? (
          <Card className="glass border-border/50">
            <CardContent
              className="p-6 text-center"
              data-ocid="home.empty_state"
            >
              <p className="text-muted-foreground text-sm">
                No sessions scheduled for today
              </p>
              <p className="text-xs text-muted-foreground/60 mt-1">
                Head to Planner to add study sessions
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-2">
            {upcomingSessions.map(([id, session], idx) => (
              <motion.div
                key={String(id)}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.1 * idx }}
                data-ocid={`home.session.item.${idx + 1}`}
              >
                <Card className="glass border-border/50 hover:border-primary/30 transition-colors">
                  <CardContent className="p-4 flex items-center justify-between">
                    <div>
                      <p className="font-medium text-foreground text-sm">
                        {session.subject}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {formatTime(session.scheduledDate)} &bull;{" "}
                        {Number(session.durationMinutes)} min
                      </p>
                    </div>
                    <Badge
                      variant="outline"
                      className="text-xs border-primary/30 text-primary"
                    >
                      Upcoming
                    </Badge>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </motion.div>
    </div>
  );
}
