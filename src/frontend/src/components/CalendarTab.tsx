import { Badge } from "@/components/ui/badge";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useGetAllSessions } from "@/hooks/useQueries";
import {
  addDays,
  differenceInDays,
  format,
  isSameDay,
  parseISO,
  startOfDay,
  subDays,
} from "date-fns";
import { CalendarDays, Flame, TrendingUp, Zap } from "lucide-react";
import { motion } from "motion/react";
import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

function nsToDate(ns: bigint): Date {
  return new Date(Number(ns / 1_000_000n));
}

export default function CalendarTab() {
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(
    new Date(),
  );
  const { data: sessions = [] } = useGetAllSessions();

  const sessionsByDate = useMemo(() => {
    const map: Record<
      string,
      { completed: number; upcoming: number; minutes: number }
    > = {};
    for (const [, session] of sessions) {
      const d = nsToDate(session.scheduledDate);
      const key = format(d, "yyyy-MM-dd");
      if (!map[key]) map[key] = { completed: 0, upcoming: 0, minutes: 0 };
      if (session.completed) {
        map[key].completed += 1;
        map[key].minutes += Number(session.durationMinutes);
      } else {
        map[key].upcoming += 1;
      }
    }
    return map;
  }, [sessions]);

  const { currentStreak, longestStreak, studyDaysThisMonth } = useMemo(() => {
    const today = startOfDay(new Date());
    const studiedDays = new Set(
      Object.keys(sessionsByDate).filter(
        (d) => sessionsByDate[d].completed > 0,
      ),
    );

    let current = 0;
    let d = today;
    while (studiedDays.has(format(d, "yyyy-MM-dd"))) {
      current++;
      d = subDays(d, 1);
    }

    let longest = 0;
    let run = 0;
    const allDays = Array.from(studiedDays).sort();
    for (let i = 0; i < allDays.length; i++) {
      if (i === 0) {
        run = 1;
      } else {
        const prev = parseISO(allDays[i - 1]);
        const curr = parseISO(allDays[i]);
        if (differenceInDays(curr, prev) === 1) {
          run++;
        } else {
          run = 1;
        }
      }
      longest = Math.max(longest, run);
    }

    const thisMonth = format(today, "yyyy-MM");
    const monthDays = Array.from(studiedDays).filter((day) =>
      day.startsWith(thisMonth),
    ).length;

    return {
      currentStreak: current,
      longestStreak: longest,
      studyDaysThisMonth: monthDays,
    };
  }, [sessionsByDate]);

  const gaps = useMemo(() => {
    const studiedDays = Object.keys(sessionsByDate)
      .filter((d) => sessionsByDate[d].completed > 0)
      .sort();
    if (studiedDays.length < 2) return [];
    const result: { from: string; to: string; days: number }[] = [];
    for (let i = 0; i < studiedDays.length - 1; i++) {
      const a = parseISO(studiedDays[i]);
      const b = parseISO(studiedDays[i + 1]);
      const gap = differenceInDays(b, a) - 1;
      if (gap > 2) {
        result.push({
          from: format(addDays(a, 1), "MMM d"),
          to: format(subDays(b, 1), "MMM d"),
          days: gap,
        });
      }
    }
    return result.slice(-5).reverse();
  }, [sessionsByDate]);

  const weeklyData = useMemo(() => {
    const today = startOfDay(new Date());
    return Array.from({ length: 7 }, (_, i) => {
      const d = subDays(today, 6 - i);
      const key = format(d, "yyyy-MM-dd");
      const info = sessionsByDate[key];
      return {
        day: format(d, "EEE"),
        dateKey: key,
        minutes: info?.minutes ?? 0,
        isToday: isSameDay(d, today),
      };
    });
  }, [sessionsByDate]);

  const selectedDateSessions = useMemo(() => {
    if (!selectedDate) return [];
    return sessions.filter(([, s]) =>
      isSameDay(nsToDate(s.scheduledDate), selectedDate),
    );
  }, [selectedDate, sessions]);

  const modifiers = useMemo(() => {
    const completed: Date[] = [];
    const upcoming: Date[] = [];
    for (const [key, info] of Object.entries(sessionsByDate)) {
      const d = parseISO(key);
      if (info.completed > 0) completed.push(d);
      else if (info.upcoming > 0) upcoming.push(d);
    }
    return { completed, upcoming };
  }, [sessionsByDate]);

  return (
    <div className="max-w-2xl mx-auto px-4 pt-8 pb-4 space-y-5">
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="text-2xl font-display font-700 text-foreground">
          Study Calendar
        </h1>
        <p className="text-sm text-muted-foreground">
          Track your study consistency and gaps
        </p>
      </motion.div>

      {/* Stats Row */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="grid grid-cols-3 gap-3"
      >
        {[
          {
            icon: <Flame className="h-5 w-5" />,
            label: "Current Streak",
            value: `${currentStreak}d`,
            color: "oklch(0.75 0.18 35)",
            bg: "linear-gradient(135deg, oklch(0.22 0.06 35 / 0.6) 0%, oklch(0.16 0.025 268 / 0.8) 100%)",
          },
          {
            icon: <TrendingUp className="h-5 w-5" />,
            label: "Longest Streak",
            value: `${longestStreak}d`,
            color: "oklch(0.72 0.16 160)",
            bg: "linear-gradient(135deg, oklch(0.20 0.05 160 / 0.6) 0%, oklch(0.16 0.025 268 / 0.8) 100%)",
          },
          {
            icon: <CalendarDays className="h-5 w-5" />,
            label: "Days This Month",
            value: `${studyDaysThisMonth}d`,
            color: "oklch(0.63 0.19 292)",
            bg: "linear-gradient(135deg, oklch(0.20 0.05 290 / 0.6) 0%, oklch(0.16 0.025 268 / 0.8) 100%)",
          },
        ].map((stat) => (
          <Card
            key={stat.label}
            className="border-border/30 overflow-hidden"
            style={{ background: stat.bg }}
          >
            <CardContent className="p-3 text-center">
              <div
                className="flex justify-center mb-1"
                style={{ color: stat.color }}
              >
                {stat.icon}
              </div>
              <p
                className="text-xl font-display font-bold"
                style={{ color: stat.color }}
              >
                {stat.value}
              </p>
              <p className="text-[10px] text-muted-foreground leading-tight mt-0.5">
                {stat.label}
              </p>
            </CardContent>
          </Card>
        ))}
      </motion.div>

      {/* Calendar */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
      >
        <Card
          className="border-border/30 overflow-hidden"
          style={{
            background:
              "linear-gradient(145deg, oklch(0.17 0.03 268 / 0.9) 0%, oklch(0.14 0.02 290 / 0.9) 100%)",
          }}
        >
          <CardContent className="p-4">
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={setSelectedDate}
              modifiers={modifiers}
              modifiersClassNames={{
                completed:
                  "bg-emerald-500/20 text-emerald-400 font-bold rounded-full",
                upcoming:
                  "bg-violet-500/20 text-violet-400 font-semibold rounded-full",
              }}
              className="w-full"
              data-ocid="calendar.canvas_target"
            />
            <div className="flex items-center gap-4 mt-2 justify-center">
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-emerald-500/40 border border-emerald-500/60" />
                <span className="text-xs text-muted-foreground">Completed</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-violet-500/40 border border-violet-500/60" />
                <span className="text-xs text-muted-foreground">Upcoming</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Selected date details */}
      {selectedDate && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
        >
          <Card className="glass border-border/50">
            <CardHeader className="pb-2 pt-4 px-4">
              <CardTitle className="text-sm text-foreground flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-primary" />
                {format(selectedDate, "EEEE, MMMM d")}
              </CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-4">
              {selectedDateSessions.length === 0 ? (
                <p
                  className="text-xs text-muted-foreground"
                  data-ocid="calendar.empty_state"
                >
                  No sessions scheduled for this day.
                </p>
              ) : (
                <div className="space-y-2">
                  {selectedDateSessions.map(([id, session], idx) => (
                    <div
                      key={String(id)}
                      data-ocid={`calendar.item.${idx + 1}`}
                      className={`flex items-center justify-between p-2 rounded-lg border ${
                        session.completed
                          ? "bg-emerald-500/10 border-emerald-500/20"
                          : "bg-violet-500/10 border-violet-500/20"
                      }`}
                    >
                      <div>
                        <p className="text-sm font-medium text-foreground">
                          {session.subject}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {Number(session.durationMinutes)} min
                        </p>
                      </div>
                      <Badge
                        variant="outline"
                        className={
                          session.completed
                            ? "border-emerald-500/40 text-emerald-400"
                            : "border-violet-500/40 text-violet-400"
                        }
                      >
                        {session.completed ? "Done" : "Upcoming"}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Weekly Bar Chart */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        <Card
          className="border-border/30 overflow-hidden"
          style={{
            background:
              "linear-gradient(135deg, oklch(0.18 0.04 260 / 0.7) 0%, oklch(0.15 0.025 290 / 0.8) 100%)",
          }}
        >
          <CardHeader className="pb-2 pt-4 px-4">
            <CardTitle className="text-sm text-foreground flex items-center gap-2">
              <Zap className="h-4 w-4 text-accent" />
              Weekly Study Time
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <ResponsiveContainer width="100%" height={160}>
              <BarChart data={weeklyData} barSize={28}>
                <XAxis
                  dataKey="day"
                  tick={{ fill: "oklch(0.58 0.045 272)", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis hide />
                <Tooltip
                  cursor={{ fill: "oklch(0.25 0.04 268 / 0.4)" }}
                  contentStyle={{
                    background: "oklch(0.16 0.025 268)",
                    border: "1px solid oklch(0.26 0.032 268)",
                    borderRadius: "8px",
                    fontSize: "12px",
                    color: "oklch(0.93 0.012 270)",
                  }}
                  formatter={(value: number) => [`${value} min`, "Study Time"]}
                />
                <Bar dataKey="minutes" radius={[6, 6, 0, 0]}>
                  {weeklyData.map((entry) => (
                    <Cell
                      key={`cell-${entry.dateKey}`}
                      fill={
                        entry.isToday
                          ? "oklch(0.77 0.16 55)"
                          : "oklch(0.63 0.19 292 / 0.7)"
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
            <p className="text-[10px] text-muted-foreground text-center mt-1">
              Last 7 days (today highlighted in amber)
            </p>
          </CardContent>
        </Card>
      </motion.div>

      {/* Gap Analysis */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.25 }}
      >
        <Card className="glass border-border/50">
          <CardHeader className="pb-2 pt-4 px-4">
            <CardTitle className="text-sm text-foreground">
              Study Gaps &gt; 2 Days
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            {gaps.length === 0 ? (
              <div
                data-ocid="calendar.gap.empty_state"
                className="text-center py-3"
              >
                <p className="text-2xl mb-1">🎉</p>
                <p className="text-xs text-muted-foreground">
                  No significant gaps found — great consistency!
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {gaps.map((gap, idx) => (
                  <div
                    key={`${gap.from}-${gap.to}`}
                    data-ocid={`calendar.gap.item.${idx + 1}`}
                    className="flex items-center justify-between p-2.5 rounded-lg bg-destructive/10 border border-destructive/20"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-sm">⚠️</span>
                      <p className="text-xs text-foreground">
                        {gap.from} — {gap.to}
                      </p>
                    </div>
                    <Badge
                      variant="outline"
                      className="border-destructive/40 text-destructive text-[10px]"
                    >
                      {gap.days} days off
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
