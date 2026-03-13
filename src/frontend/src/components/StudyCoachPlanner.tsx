import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  playAlarm,
  requestNotificationPermission,
  sendNotification,
} from "../utils/alarm";

interface DayPlan {
  date: Date;
  chapter: string;
  mood: "normal" | "tired";
}

interface MealTimes {
  breakfast: string;
  lunch: string;
  dinner: string;
}

interface ScheduleBlock {
  time: string;
  sortKey: number;
  label: string;
  type: "meal" | "study" | "mock" | "review";
}

function timeToSortKey(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

function formatTime12(time: string): string {
  const [hStr, mStr] = time.split(":");
  let h = Number.parseInt(hStr ?? "0");
  const m = mStr ?? "00";
  const suffix = h >= 12 ? "PM" : "AM";
  if (h === 0) h = 12;
  else if (h > 12) h -= 12;
  return `${h}:${m} ${suffix}`;
}

function formatDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

function isToday(date: Date): boolean {
  const today = new Date();
  return (
    date.getFullYear() === today.getFullYear() &&
    date.getMonth() === today.getMonth() &&
    date.getDate() === today.getDate()
  );
}

function buildSchedule(
  meals: MealTimes,
  chapter: string,
  mood: "normal" | "tired",
): ScheduleBlock[] {
  const blocks: ScheduleBlock[] = [
    {
      time: meals.breakfast,
      sortKey: timeToSortKey(meals.breakfast),
      label: "🍳 Breakfast",
      type: "meal",
    },
    {
      time: meals.lunch,
      sortKey: timeToSortKey(meals.lunch),
      label: "🍽️ Lunch",
      type: "meal",
    },
    {
      time: meals.dinner,
      sortKey: timeToSortKey(meals.dinner),
      label: "🍴 Dinner",
      type: "meal",
    },
    {
      time: "09:00",
      sortKey: 9 * 60,
      label:
        mood === "tired"
          ? `📖 Easy Review: ${chapter}`
          : `📖 Study: ${chapter}`,
      type: "study",
    },
    {
      time: "11:00",
      sortKey: 11 * 60,
      label: "(End morning study block)",
      type: "study",
    },
    {
      time: "14:00",
      sortKey: 14 * 60,
      label: "🧪 MOCK TEST TIME ⚡",
      type: "mock",
    },
    {
      time: "17:00",
      sortKey: 17 * 60,
      label: "(End mock test)",
      type: "mock",
    },
    {
      time: "18:00",
      sortKey: 18 * 60,
      label:
        mood === "tired"
          ? `📖 Easy Review: ${chapter} (short)`
          : `📖 Review: ${chapter}`,
      type: "review",
    },
    {
      time: "19:30",
      sortKey: 19 * 60 + 30,
      label: "(End evening review)",
      type: "review",
    },
  ];

  return blocks
    .filter((b) => !b.label.startsWith("(End"))
    .sort((a, b) => a.sortKey - b.sortKey);
}

function getBlockRange(block: ScheduleBlock): string {
  if (block.type === "study" && block.time === "09:00")
    return "9:00 AM – 11:00 AM";
  if (block.type === "mock") return "2:00 PM – 5:00 PM";
  if (block.type === "review") return "6:00 PM – 7:30 PM";
  return formatTime12(block.time);
}

export default function StudyCoachPlanner() {
  const [step, setStep] = useState<"setup" | "plan">("setup");
  const [chaptersText, setChaptersText] = useState("");
  const [examDate, setExamDate] = useState("");
  const [meals, setMeals] = useState<MealTimes>({
    breakfast: "07:30",
    lunch: "12:30",
    dinner: "19:00",
  });
  const [plan, setPlan] = useState<DayPlan[]>([]);
  const alarmFiredTodayRef = useRef<string>("");

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayStr = today.toISOString().split("T")[0];

  // 2 PM mock test alarm
  useEffect(() => {
    if (step !== "plan" || plan.length === 0) return;

    const intervalId = setInterval(() => {
      const now = new Date();
      const dateKey = now.toISOString().split("T")[0];

      if (
        now.getHours() === 14 &&
        now.getMinutes() === 0 &&
        now.getSeconds() < 30 &&
        alarmFiredTodayRef.current !== dateKey
      ) {
        alarmFiredTodayRef.current = dateKey;
        playAlarm();
        sendNotification(
          "⚡ MOCK TEST TIME!",
          "It's 2:00 PM — your Mock Test starts NOW! 🧪",
        );
        toast.warning(
          "⚡ MOCK TEST TIME! It's 2:00 PM — start your mock test now!",
          { duration: 10000 },
        );
      }
    }, 30000);

    return () => clearInterval(intervalId);
  }, [step, plan.length]);

  const handleGenerate = () => {
    const chapters = chaptersText
      .split("\n")
      .map((c) => c.trim())
      .filter(Boolean);

    if (chapters.length === 0) {
      toast.error("Please enter at least one chapter name.");
      return;
    }
    if (!examDate) {
      toast.error("Please set your exam date.");
      return;
    }

    const exam = new Date(examDate);
    exam.setHours(0, 0, 0, 0);

    if (exam <= today) {
      toast.error("Exam date must be in the future.");
      return;
    }

    // Build day list from today to exam date (inclusive)
    const days: DayPlan[] = [];
    const cursor = new Date(today);
    let chapterIdx = 0;

    while (cursor <= exam) {
      days.push({
        date: new Date(cursor),
        chapter: chapters[chapterIdx % chapters.length] ?? "",
        mood: "normal",
      });
      chapterIdx++;
      cursor.setDate(cursor.getDate() + 1);
    }

    setPlan(days);
    setStep("plan");
    requestNotificationPermission();
    toast.success(
      `📅 Plan generated for ${days.length} days with ${chapters.length} chapters!`,
    );
  };

  const toggleMood = (idx: number) => {
    setPlan((prev) =>
      prev.map((day, i) =>
        i === idx
          ? { ...day, mood: day.mood === "normal" ? "tired" : "normal" }
          : day,
      ),
    );
  };

  return (
    <div className="max-w-2xl mx-auto px-4 pt-6 pb-8 space-y-6">
      <AnimatePresence mode="wait">
        {step === "setup" ? (
          <motion.div
            key="setup"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.3 }}
            className="space-y-6"
          >
            {/* Header */}
            <div className="text-center space-y-2">
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.1, type: "spring" }}
                className="text-4xl mb-2"
              >
                🎓
              </motion.div>
              <h2 className="text-2xl font-display font-bold text-foreground">
                Let&apos;s build your study plan!{" "}
                <span className="text-2xl">📚</span>
              </h2>
              <p className="text-muted-foreground text-sm">
                I&apos;m your friendly Study Coach. Tell me about your chapters
                and exam, and I&apos;ll create a day-by-day schedule just for
                you.
              </p>
            </div>

            {/* Chapters */}
            <Card
              className="border-border/50"
              style={{ background: "oklch(var(--card) / 0.8)" }}
            >
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <span>📋</span> Your Chapters
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  Type each chapter name on a new line. You can also paste from
                  your notes!
                </p>
                <Textarea
                  data-ocid="studycoach.chapters.textarea"
                  placeholder={
                    "Chapter 1: Cell Biology\nChapter 2: Genetics\nChapter 3: Evolution\n..."
                  }
                  value={chaptersText}
                  onChange={(e) => setChaptersText(e.target.value)}
                  className="min-h-[140px] resize-none bg-secondary/30 border-border/40 font-mono text-sm"
                  rows={7}
                />
                {chaptersText.trim() && (
                  <p className="text-xs text-muted-foreground">
                    ✅ {chaptersText.split("\n").filter((c) => c.trim()).length}{" "}
                    chapters detected
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Exam Date */}
            <Card
              className="border-border/50"
              style={{ background: "oklch(var(--card) / 0.8)" }}
            >
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <span>🗓️</span> Exam Date
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <Label className="text-xs uppercase tracking-wider text-muted-foreground">
                    When is your exam?
                  </Label>
                  <Input
                    data-ocid="studycoach.examdate.input"
                    type="date"
                    value={examDate}
                    min={todayStr}
                    onChange={(e) => setExamDate(e.target.value)}
                    className="bg-secondary/30 border-border/40 max-w-xs"
                  />
                  {examDate &&
                    (() => {
                      const exam = new Date(examDate);
                      exam.setHours(0, 0, 0, 0);
                      const diff = Math.ceil(
                        (exam.getTime() - today.getTime()) /
                          (1000 * 60 * 60 * 24),
                      );
                      return diff > 0 ? (
                        <p className="text-xs text-muted-foreground">
                          ⏳ {diff} days until your exam
                        </p>
                      ) : null;
                    })()}
                </div>
              </CardContent>
            </Card>

            {/* Meal Times */}
            <Card
              className="border-border/50"
              style={{ background: "oklch(var(--card) / 0.8)" }}
            >
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <span>🍽️</span> When do you eat?
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  I&apos;ll make sure your study schedule never clashes with
                  meal times!
                </p>
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label className="text-xs uppercase tracking-wider text-muted-foreground">
                      🍳 Breakfast
                    </Label>
                    <Input
                      data-ocid="studycoach.breakfast.input"
                      type="time"
                      value={meals.breakfast}
                      onChange={(e) =>
                        setMeals((p) => ({ ...p, breakfast: e.target.value }))
                      }
                      className="bg-secondary/30 border-border/40"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs uppercase tracking-wider text-muted-foreground">
                      🍽️ Lunch
                    </Label>
                    <Input
                      data-ocid="studycoach.lunch.input"
                      type="time"
                      value={meals.lunch}
                      onChange={(e) =>
                        setMeals((p) => ({ ...p, lunch: e.target.value }))
                      }
                      className="bg-secondary/30 border-border/40"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs uppercase tracking-wider text-muted-foreground">
                      🍴 Dinner
                    </Label>
                    <Input
                      data-ocid="studycoach.dinner.input"
                      type="time"
                      value={meals.dinner}
                      onChange={(e) =>
                        setMeals((p) => ({ ...p, dinner: e.target.value }))
                      }
                      className="bg-secondary/30 border-border/40"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Mock Test Note */}
            <Card
              className="border-amber-500/40"
              style={{
                background:
                  "linear-gradient(135deg, oklch(0.45 0.12 65 / 0.3), oklch(0.5 0.15 55 / 0.2))",
              }}
            >
              <CardContent className="p-4 flex items-start gap-3">
                <span className="text-2xl">⚡</span>
                <div>
                  <p className="font-semibold text-sm text-amber-400">
                    2:00 PM – 5:00 PM: MOCK TEST TIME
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    This block is fixed in every single day — no matter what
                    mood you&apos;re in! An alarm will fire at 2:00 PM daily.
                  </p>
                </div>
              </CardContent>
            </Card>

            <Button
              data-ocid="studycoach.generate.primary_button"
              onClick={handleGenerate}
              className="w-full h-12 text-base font-semibold rounded-xl"
              style={{
                background:
                  "linear-gradient(135deg, oklch(0.63 0.19 292) 0%, oklch(0.55 0.22 310) 100%)",
              }}
            >
              ✨ Generate My Plan
            </Button>
          </motion.div>
        ) : (
          <motion.div
            key="plan"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.3 }}
            className="space-y-4"
          >
            {/* Plan Header */}
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-display font-bold text-foreground">
                  Your Study Plan 🎯
                </h2>
                <p className="text-sm text-muted-foreground">
                  {plan.length} days ·{" "}
                  {chaptersText.split("\n").filter((c) => c.trim()).length}{" "}
                  chapters
                </p>
              </div>
              <Button
                data-ocid="studycoach.edit.secondary_button"
                variant="outline"
                size="sm"
                onClick={() => setStep("setup")}
                className="border-border/50"
              >
                ✏️ Edit Plan
              </Button>
            </div>

            {/* Mood Legend */}
            <div className="flex items-center gap-3 text-xs text-muted-foreground bg-secondary/20 rounded-lg px-3 py-2">
              <span>
                💡 Tap the mood toggle on any day if you&apos;re feeling tired —
                morning &amp; evening blocks will switch to Easy Review, but
                Mock Test stays!
              </span>
            </div>

            {/* 2PM Alarm notice */}
            <div className="flex items-center gap-2 text-xs text-amber-400 bg-amber-500/10 border border-amber-500/30 rounded-lg px-3 py-2">
              <span>⚡</span>
              <span>
                <strong>2:00 PM alarm active</strong> — you&apos;ll hear a beep
                and get a notification when Mock Test time starts each day.
              </span>
            </div>

            {/* Day Cards */}
            <ScrollArea className="h-[calc(100vh-320px)] pr-2">
              <div className="space-y-4 pb-4">
                {plan.map((day, idx) => {
                  const schedule = buildSchedule(meals, day.chapter, day.mood);
                  const todayHighlight = isToday(day.date);

                  return (
                    <motion.div
                      key={day.date.toISOString()}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: Math.min(idx * 0.02, 0.5) }}
                      data-ocid={`studycoach.day.item.${idx + 1}`}
                    >
                      <Card
                        className={`border transition-all ${
                          todayHighlight
                            ? "border-primary/60 shadow-lg shadow-primary/10"
                            : "border-border/40"
                        }`}
                        style={{
                          background: todayHighlight
                            ? "linear-gradient(135deg, oklch(var(--card) / 0.95), oklch(0.4 0.08 292 / 0.3))"
                            : "oklch(var(--card) / 0.75)",
                        }}
                      >
                        <CardContent className="p-4 space-y-3">
                          {/* Day Header */}
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-display font-bold text-sm text-foreground">
                                {formatDate(day.date)}
                              </span>
                              {todayHighlight && (
                                <Badge
                                  className="text-xs px-2 py-0"
                                  style={{
                                    background: "oklch(0.63 0.19 292 / 0.25)",
                                    color: "oklch(0.78 0.15 292)",
                                    border:
                                      "1px solid oklch(0.63 0.19 292 / 0.4)",
                                  }}
                                >
                                  Today
                                </Badge>
                              )}
                              <span className="text-xs text-muted-foreground">
                                📖 {day.chapter}
                              </span>
                            </div>

                            {/* Mood Toggle */}
                            <button
                              type="button"
                              data-ocid={`studycoach.mood.toggle.${idx + 1}`}
                              onClick={() => toggleMood(idx)}
                              className={`shrink-0 flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border transition-all ${
                                day.mood === "tired"
                                  ? "border-amber-500/50 text-amber-400 bg-amber-500/10"
                                  : "border-border/40 text-muted-foreground hover:border-primary/30"
                              }`}
                            >
                              {day.mood === "tired" ? "😴 Tired" : "😊 Normal"}
                            </button>
                          </div>

                          {/* Schedule Blocks */}
                          <div className="space-y-1.5">
                            {schedule.map((block) => (
                              <div
                                key={`${block.type}-${block.time}`}
                                className={`flex items-center gap-3 rounded-lg px-3 py-2 ${
                                  block.type === "mock"
                                    ? "border border-amber-500/40"
                                    : block.type === "meal"
                                      ? "bg-secondary/20"
                                      : "bg-secondary/10"
                                }`}
                                style={
                                  block.type === "mock"
                                    ? {
                                        background:
                                          "linear-gradient(90deg, oklch(0.45 0.12 65 / 0.35), oklch(0.5 0.15 55 / 0.2))",
                                      }
                                    : undefined
                                }
                              >
                                <span
                                  className={`text-xs font-mono shrink-0 ${
                                    block.type === "mock"
                                      ? "text-amber-400 font-bold"
                                      : "text-muted-foreground"
                                  }`}
                                >
                                  {getBlockRange(block)}
                                </span>
                                <span
                                  className={`text-xs flex-1 ${
                                    block.type === "mock"
                                      ? "font-bold text-amber-300"
                                      : block.type === "meal"
                                        ? "text-foreground/80"
                                        : "text-foreground"
                                  }`}
                                >
                                  {block.label}
                                </span>
                                {block.type === "mock" && (
                                  <span className="text-amber-400 text-xs font-bold shrink-0">
                                    MUST ✅
                                  </span>
                                )}
                              </div>
                            ))}
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  );
                })}
              </div>
            </ScrollArea>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
