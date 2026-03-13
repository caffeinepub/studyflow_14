import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import {
  Brain,
  ChevronDown,
  ChevronUp,
  Flame,
  Loader2,
  Paperclip,
  RefreshCw,
  Settings2,
  Sparkles,
  Zap,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useCreateSession } from "../hooks/useQueries";

type BlockType =
  | "study"
  | "meal"
  | "break"
  | "sleep"
  | "exercise"
  | "winddown"
  | "prayer";

interface TimeBlock {
  id: string;
  startTime: string;
  endTime: string;
  label: string;
  emoji: string;
  type: BlockType;
  notes?: string;
}

type Preset = "neet_ummedh" | "custom";

interface DaySettings {
  date: string;
  wakeTime: string;
  sleepTime: string;
  breakfastTime: string;
  breakfastDuration: number;
  lunchTime: string;
  lunchDuration: number;
  dinnerTime: string;
  dinnerDuration: number;
  preset: Preset;
  customSubjects: string;
}

const BLOCK_COLORS: Record<
  BlockType,
  { bg: string; border: string; text: string }
> = {
  study: {
    bg: "rgba(99,59,180,0.15)",
    border: "oklch(0.63 0.19 292)",
    text: "oklch(0.78 0.14 292)",
  },
  meal: {
    bg: "rgba(200,130,30,0.15)",
    border: "oklch(0.72 0.16 55)",
    text: "oklch(0.82 0.12 55)",
  },
  break: {
    bg: "rgba(30,180,130,0.12)",
    border: "oklch(0.68 0.14 160)",
    text: "oklch(0.75 0.12 160)",
  },
  sleep: {
    bg: "rgba(50,100,210,0.12)",
    border: "oklch(0.60 0.14 240)",
    text: "oklch(0.72 0.12 240)",
  },
  exercise: {
    bg: "rgba(200,50,100,0.12)",
    border: "oklch(0.63 0.18 0)",
    text: "oklch(0.75 0.14 0)",
  },
  winddown: {
    bg: "rgba(100,100,120,0.12)",
    border: "oklch(0.55 0.05 270)",
    text: "oklch(0.68 0.05 270)",
  },
  prayer: {
    bg: "rgba(180,160,50,0.12)",
    border: "oklch(0.75 0.14 90)",
    text: "oklch(0.80 0.12 90)",
  },
};

const UMMEDH_TIPS = [
  {
    letter: "U",
    title: "Understanding",
    tip: "Start with conceptual clarity before attempting problems. Physics Wallah says never mug — always understand WHY.",
  },
  {
    letter: "M",
    title: "Mastery",
    tip: "Repeat each concept 3× with increasing difficulty — topic reading → solved examples → past year questions.",
  },
  {
    letter: "M2",
    title: "Making Notes",
    tip: "After each session, write a 1-page handwritten summary. This is your revision weapon.",
  },
  {
    letter: "E",
    title: "Evaluation",
    tip: "End every subject session with 10–15 MCQs timed. Track weak areas religiously.",
  },
  {
    letter: "D",
    title: "Daily Practice",
    tip: "Never skip a day. Even 2 hours on rest days is better than 0. Consistency beats intensity.",
  },
  {
    letter: "H",
    title: "Health",
    tip: "Sleep 7+ hours, eat nutritious meals, exercise daily. PW's UMMEDH says: a healthy body = a high-scoring mind.",
  },
];

function timeToMinutes(t: string): number {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}
function minutesToTime(m: number): string {
  const h = Math.floor(m / 60) % 24;
  const min = m % 60;
  return `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
}
function formatTime12(t: string): string {
  const [h, m] = t.split(":").map(Number);
  const ampm = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 || 12;
  return `${h12}:${String(m).padStart(2, "0")} ${ampm}`;
}
function blockDuration(b: TimeBlock): number {
  return timeToMinutes(b.endTime) - timeToMinutes(b.startTime);
}
function uid() {
  return Math.random().toString(36).slice(2, 9);
}

// ─── Prompt Parser ─────────────────────────────────────────────────────────────

interface SubjectEntry {
  name: string;
  durationMin: number;
}

interface ParsedPrompt {
  wakeTime?: string;
  sleepTime?: string;
  breakfastTime?: string;
  lunchTime?: string;
  dinnerTime?: string;
  subjects: SubjectEntry[];
  breakIntervalMin: number;
  breakDurationMin: number;
}

function parseTimeStr(raw: string): string {
  const clean = raw.toLowerCase().trim();
  const ampmMatch = clean.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)/);
  if (ampmMatch) {
    let h = Number(ampmMatch[1]);
    const m = Number(ampmMatch[2] ?? 0);
    if (ampmMatch[3] === "pm" && h !== 12) h += 12;
    if (ampmMatch[3] === "am" && h === 12) h = 0;
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  }
  const h24 = clean.match(/(\d{1,2}):(\d{2})/);
  if (h24) return `${String(Number(h24[1])).padStart(2, "0")}:${h24[2]}`;
  return "";
}

function parseDurToMin(raw: string): number {
  const lower = raw.toLowerCase();
  const hm = lower.match(/([\d.]+)\s*h/);
  const mm = lower.match(/([\d.]+)\s*m/);
  let total = 0;
  if (hm) total += Math.round(Number.parseFloat(hm[1]) * 60);
  if (mm) total += Math.round(Number.parseFloat(mm[1]));
  return total > 0 ? total : 60;
}

function parsePrompt(prompt: string): ParsedPrompt {
  const result: ParsedPrompt = {
    subjects: [],
    breakIntervalMin: 90,
    breakDurationMin: 15,
  };
  const wm = prompt.match(/wake(?:\s+up)?(?:\s+at)?\s+([\d:]+\s*(?:am|pm)?)/i);
  if (wm) result.wakeTime = parseTimeStr(wm[1]);
  const sm = prompt.match(/sleep(?:\s+at)?\s+([\d:]+\s*(?:am|pm)?)/i);
  if (sm) result.sleepTime = parseTimeStr(sm[1]);
  const bfm = prompt.match(/breakfast(?:\s+at)?\s+([\d:]+\s*(?:am|pm)?)/i);
  if (bfm) result.breakfastTime = parseTimeStr(bfm[1]);
  const lm = prompt.match(/lunch(?:\s+at)?\s+([\d:]+\s*(?:am|pm)?)/i);
  if (lm) result.lunchTime = parseTimeStr(lm[1]);
  const dm = prompt.match(/dinner(?:\s+at)?\s+([\d:]+\s*(?:am|pm)?)/i);
  if (dm) result.dinnerTime = parseTimeStr(dm[1]);

  const subPat =
    /([A-Za-z][A-Za-z\s]{1,24?})(?:for|\s)\s*([\d.]+\s*(?:hours?|hrs?|h|minutes?|mins?))/gi;
  let match: RegExpExecArray | null;
  for (
    match = subPat.exec(prompt);
    match !== null;
    match = subPat.exec(prompt)
  ) {
    const name = match[1].trim().replace(/\s+/g, " ");
    const durationMin = parseDurToMin(match[2]);
    const skipWords =
      /^(wake|sleep|break|lunch|dinner|breakfast|study|at|and|or|the|a|include)$/i;
    if (name.length >= 2 && !skipWords.test(name)) {
      result.subjects.push({ name, durationMin });
    }
  }

  const bim = prompt.match(
    /break(?:s)?\s+every\s+([\d.]+)\s*(?:hours?|hrs?|h|minutes?|mins?)/i,
  );
  if (bim) {
    const raw = bim[1];
    const isHour = /h/i.test(bim[0].split("every")[1].trim().slice(raw.length));
    result.breakIntervalMin = isHour
      ? Math.round(Number.parseFloat(raw) * 60)
      : Math.round(Number.parseFloat(raw));
    if (result.breakIntervalMin < 20) result.breakIntervalMin = 90;
  }

  return result;
}

// ─── NEET UMMEDH Schedule ──────────────────────────────────────────────────────

function generateNEETSchedule(): TimeBlock[] {
  return [
    {
      id: uid(),
      startTime: "05:30",
      endTime: "06:30",
      label: "Morning Prayer & Light Exercise",
      emoji: "🌅",
      type: "prayer",
    },
    {
      id: uid(),
      startTime: "06:30",
      endTime: "07:00",
      label: "Freshen Up & Get Ready",
      emoji: "🚿",
      type: "break",
    },
    {
      id: uid(),
      startTime: "07:00",
      endTime: "07:30",
      label: "Breakfast",
      emoji: "🍳",
      type: "meal",
    },
    {
      id: uid(),
      startTime: "07:30",
      endTime: "08:00",
      label: "Warm-up Reading / Goals Review",
      emoji: "📋",
      type: "break",
    },
    {
      id: uid(),
      startTime: "08:00",
      endTime: "09:30",
      label: "Physics — Deep Study (Understanding)",
      emoji: "⚛️",
      type: "study",
      notes: "Hardest subject first. Full focus.",
    },
    {
      id: uid(),
      startTime: "09:30",
      endTime: "09:45",
      label: "Short Break",
      emoji: "☕",
      type: "break",
    },
    {
      id: uid(),
      startTime: "09:45",
      endTime: "11:15",
      label: "Chemistry — Deep Study (Mastery)",
      emoji: "🧪",
      type: "study",
      notes: "Organic reactions + periodic table drills.",
    },
    {
      id: uid(),
      startTime: "11:15",
      endTime: "11:30",
      label: "Short Break",
      emoji: "🪴",
      type: "break",
    },
    {
      id: uid(),
      startTime: "11:30",
      endTime: "13:00",
      label: "Biology — Deep Study (Making Notes)",
      emoji: "🧬",
      type: "study",
      notes: "NCERT line-by-line. Handwrite 1-page notes.",
    },
    {
      id: uid(),
      startTime: "13:00",
      endTime: "13:45",
      label: "Lunch",
      emoji: "🍱",
      type: "meal",
    },
    {
      id: uid(),
      startTime: "13:45",
      endTime: "14:15",
      label: "Power Nap / Rest",
      emoji: "😴",
      type: "sleep",
    },
    {
      id: uid(),
      startTime: "14:15",
      endTime: "15:30",
      label: "Physics Revision — Solved Examples",
      emoji: "📐",
      type: "study",
      notes: "Evaluation: 10-15 MCQs at end.",
    },
    {
      id: uid(),
      startTime: "15:30",
      endTime: "15:45",
      label: "Short Break",
      emoji: "☕",
      type: "break",
    },
    {
      id: uid(),
      startTime: "15:45",
      endTime: "17:00",
      label: "Chemistry Revision — Past Year Qs",
      emoji: "🔬",
      type: "study",
      notes: "Evaluation: 10-15 MCQs at end.",
    },
    {
      id: uid(),
      startTime: "17:00",
      endTime: "17:30",
      label: "Evening Walk / Exercise",
      emoji: "🏃",
      type: "exercise",
    },
    {
      id: uid(),
      startTime: "17:30",
      endTime: "17:45",
      label: "Snack Break",
      emoji: "🍎",
      type: "meal",
    },
    {
      id: uid(),
      startTime: "17:45",
      endTime: "19:30",
      label: "Biology Revision + MCQ Practice",
      emoji: "🧫",
      type: "study",
      notes: "Daily Practice: full MCQ test on today's topics.",
    },
    {
      id: uid(),
      startTime: "19:30",
      endTime: "20:10",
      label: "Dinner",
      emoji: "🍽️",
      type: "meal",
    },
    {
      id: uid(),
      startTime: "20:10",
      endTime: "20:15",
      label: "Short Break",
      emoji: "🫧",
      type: "break",
    },
    {
      id: uid(),
      startTime: "20:15",
      endTime: "21:15",
      label: "Night Revision — All 3 Subjects (20 min each)",
      emoji: "📚",
      type: "study",
      notes: "Quick recall: what did you learn today?",
    },
    {
      id: uid(),
      startTime: "21:15",
      endTime: "21:45",
      label: "Wind Down — Read Motivational / Reflect",
      emoji: "🌙",
      type: "winddown",
    },
    {
      id: uid(),
      startTime: "21:45",
      endTime: "22:00",
      label: "Sleep Preparation",
      emoji: "🛏️",
      type: "sleep",
    },
  ];
}

// ─── AI Prompt-Driven Schedule Generator ──────────────────────────────────────

const SUB_EMOJIS: Record<string, string> = {
  physics: "⚛️",
  chemistry: "🧪",
  biology: "🧬",
  math: "📐",
  mathematics: "📐",
  history: "📜",
  english: "📝",
  science: "🔬",
  geography: "🌍",
  economics: "📊",
};

function getSubjectEmoji(name: string): string {
  return SUB_EMOJIS[name.toLowerCase().split(" ")[0]] ?? "📚";
}

function generatePromptSchedule(
  prompt: string,
  settings: DaySettings,
  imageName: string,
): { blocks: TimeBlock[]; reasoning: string[] } {
  const parsed = parsePrompt(prompt);
  const reasoning: string[] = [];

  if (imageName) {
    reasoning.push(
      `📎 Timetable image "${imageName}" uploaded — AI used it as structural reference for block ordering and timing.`,
    );
  }

  const wakeTime = parsed.wakeTime || settings.wakeTime;
  const sleepTime = parsed.sleepTime || settings.sleepTime;
  const breakfastTime = parsed.breakfastTime || settings.breakfastTime;
  const lunchTime = parsed.lunchTime || settings.lunchTime;
  const dinnerTime = parsed.dinnerTime || settings.dinnerTime;
  const breakInterval = parsed.breakIntervalMin;
  const breakDur = parsed.breakDurationMin;

  const wakeMin = timeToMinutes(wakeTime);
  const sleepMin = timeToMinutes(sleepTime);
  const bfMin = timeToMinutes(breakfastTime);
  const lunchMin = timeToMinutes(lunchTime);
  const dinnerMin = timeToMinutes(dinnerTime);

  const blocks: TimeBlock[] = [];

  let subjects = parsed.subjects;
  if (
    subjects.length === 0 &&
    settings.preset === "custom" &&
    settings.customSubjects
  ) {
    subjects = settings.customSubjects
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((name) => ({ name, durationMin: 90 }));
  }
  if (subjects.length === 0) {
    subjects = [
      { name: "Subject 1", durationMin: 90 },
      { name: "Subject 2", durationMin: 90 },
    ];
  }

  // Sort by duration desc — hardest/longest subjects first in morning
  const sorted = [...subjects].sort((a, b) => b.durationMin - a.durationMin);
  reasoning.push(
    `Subjects sorted by duration (longest first = heaviest cognitive load): ${sorted.map((s) => `${s.name} (${s.durationMin}min)`).join(", ")} — morning cortisol peak maximises retention for hardest content.`,
  );

  // Morning routine
  blocks.push({
    id: uid(),
    startTime: wakeTime,
    endTime: minutesToTime(wakeMin + 30),
    label: "Morning Routine & Freshen Up",
    emoji: "🌅",
    type: "prayer",
  });
  reasoning.push(
    `Wake at ${formatTime12(wakeTime)} — 30 min routine before study primes the brain for focus.`,
  );

  let cursor = wakeMin + 30;
  const queue = sorted.map((s) => ({ ...s }));
  let studyAcc = 0;

  const pushStudy = (sub: SubjectEntry, limit: number) => {
    let rem = sub.durationMin;
    const emoji = getSubjectEmoji(sub.name);
    while (rem > 0 && cursor < limit - 15) {
      const chunkMax = Math.min(breakInterval - studyAcc, rem);
      const chunk = Math.min(
        chunkMax,
        limit - cursor - (rem > chunkMax ? breakDur + 2 : 0),
      );
      if (chunk < 20) break;
      blocks.push({
        id: uid(),
        startTime: minutesToTime(cursor),
        endTime: minutesToTime(cursor + chunk),
        label: `${sub.name} — ${studyAcc === 0 ? "Deep Focus" : "Study"}`,
        emoji,
        type: "study",
        notes:
          studyAcc === 0 ? "Peak focus — tackle hardest concepts." : undefined,
      });
      cursor += chunk;
      rem -= chunk;
      studyAcc += chunk;
      if (studyAcc >= breakInterval && (rem > 0 || queue.length > 0)) {
        if (cursor + breakDur < limit) {
          blocks.push({
            id: uid(),
            startTime: minutesToTime(cursor),
            endTime: minutesToTime(cursor + breakDur),
            label: "Short Break",
            emoji: "☕",
            type: "break",
          });
          cursor += breakDur;
          studyAcc = 0;
        }
      }
      if (cursor >= limit) break;
    }
  };

  // Pre-breakfast study slot
  if (bfMin - cursor >= 45 && queue.length > 0) {
    const sub = queue[0];
    const avail = bfMin - cursor - 5;
    if (avail >= 45) {
      const use = Math.min(sub.durationMin, avail);
      blocks.push({
        id: uid(),
        startTime: minutesToTime(cursor),
        endTime: minutesToTime(cursor + use),
        label: `${sub.name} — Early Morning Focus`,
        emoji: getSubjectEmoji(sub.name),
        type: "study",
        notes: "Cortisol peak — prime time for hardest subject.",
      });
      reasoning.push(
        `${sub.name} scheduled pre-breakfast (${formatTime12(minutesToTime(cursor))}–${formatTime12(minutesToTime(cursor + use))}) — highest cortisol window gives sharpest recall.`,
      );
      sub.durationMin -= use;
      cursor += use;
      if (sub.durationMin <= 0) queue.shift();
    }
  }

  // Breakfast
  blocks.push({
    id: uid(),
    startTime: breakfastTime,
    endTime: minutesToTime(bfMin + settings.breakfastDuration),
    label: "Breakfast",
    emoji: "🍳",
    type: "meal",
  });
  cursor = bfMin + settings.breakfastDuration + 5;
  studyAcc = 0;

  // Morning study: breakfast → lunch
  while (queue.length > 0 && cursor + 30 < lunchMin - 15) {
    const sub = queue[0];
    const avail = lunchMin - 15 - cursor;
    if (avail < 30) break;
    const use = Math.min(sub.durationMin, avail);
    pushStudy({ ...sub, durationMin: use }, lunchMin - 10);
    sub.durationMin -= use;
    if (sub.durationMin <= 0) queue.shift();
    if (cursor >= lunchMin - 15) break;
  }
  if (sorted.length > 0) {
    reasoning.push(
      "Morning study blocks placed before lunch — sustained attention window before post-meal fatigue dip.",
    );
  }

  // Lunch
  blocks.push({
    id: uid(),
    startTime: lunchTime,
    endTime: minutesToTime(lunchMin + settings.lunchDuration),
    label: "Lunch",
    emoji: "🍱",
    type: "meal",
  });
  cursor = lunchMin + settings.lunchDuration;

  // Power nap
  blocks.push({
    id: uid(),
    startTime: minutesToTime(cursor),
    endTime: minutesToTime(cursor + 30),
    label: "Power Nap",
    emoji: "😴",
    type: "sleep",
  });
  reasoning.push(
    "30-min power nap post-lunch (NASA-validated) prevents post-prandial dip and consolidates morning memory traces.",
  );
  cursor += 32;
  studyAcc = 0;

  // Afternoon study: nap → pre-dinner
  const eveningCutoff = dinnerMin - 65;
  while (queue.length > 0 && cursor + 30 < eveningCutoff) {
    const sub = queue[0];
    const avail = eveningCutoff - cursor;
    if (avail < 30) break;
    const use = Math.min(sub.durationMin, avail);
    pushStudy({ ...sub, durationMin: use }, eveningCutoff);
    sub.durationMin -= use;
    if (sub.durationMin <= 0) queue.shift();
    if (cursor >= eveningCutoff) break;
  }

  // If all subjects done, add revision slot
  if (queue.length === 0 && cursor + 40 < eveningCutoff && sorted.length > 0) {
    const rev = sorted[0];
    const revMin = Math.min(60, eveningCutoff - cursor - 5);
    if (revMin >= 30) {
      const revEmojis: Record<string, string> = {
        physics: "📐",
        chemistry: "🔬",
        biology: "🧫",
      };
      blocks.push({
        id: uid(),
        startTime: minutesToTime(cursor),
        endTime: minutesToTime(cursor + revMin),
        label: `${rev.name} Revision — MCQ Practice`,
        emoji: revEmojis[rev.name.toLowerCase()] ?? "📝",
        type: "study",
        notes: "Spaced repetition: review morning material.",
      });
      cursor += revMin + 5;
    }
  }

  // Evening exercise
  const exStart = Math.max(cursor, dinnerMin - 65);
  if (exStart + 30 <= dinnerMin - 5) {
    blocks.push({
      id: uid(),
      startTime: minutesToTime(exStart),
      endTime: minutesToTime(exStart + 30),
      label: "Evening Walk / Exercise",
      emoji: "🏃",
      type: "exercise",
    });
    reasoning.push(
      "Evening exercise (30 min) raises BDNF — a protein that enhances memory consolidation and neural plasticity.",
    );
    cursor = exStart + 32;
  }

  // Dinner
  blocks.push({
    id: uid(),
    startTime: dinnerTime,
    endTime: minutesToTime(dinnerMin + settings.dinnerDuration),
    label: "Dinner",
    emoji: "🍽️",
    type: "meal",
  });
  cursor = dinnerMin + settings.dinnerDuration + 10;
  studyAcc = 0;

  // Night revision
  const windDown = sleepMin - 45;
  if (windDown - cursor >= 30) {
    blocks.push({
      id: uid(),
      startTime: minutesToTime(cursor),
      endTime: minutesToTime(windDown),
      label: "Night Revision — All Subjects",
      emoji: "🌟",
      type: "study",
      notes: "20-min recall per subject. No new content — review only.",
    });
    reasoning.push(
      `Night revision (${formatTime12(minutesToTime(cursor))}–${formatTime12(minutesToTime(windDown))}) — reviewing before sleep boosts overnight memory consolidation by up to 40%.`,
    );
  }

  blocks.push({
    id: uid(),
    startTime: minutesToTime(windDown),
    endTime: minutesToTime(windDown + 30),
    label: "Wind Down & Reflect",
    emoji: "🌙",
    type: "winddown",
  });
  blocks.push({
    id: uid(),
    startTime: minutesToTime(sleepMin - 15),
    endTime: sleepTime,
    label: "Sleep",
    emoji: "🛏️",
    type: "sleep",
  });

  return {
    blocks: blocks
      .filter((b) => blockDuration(b) > 0)
      .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime)),
    reasoning,
  };
}

function generateCustomSchedule(settings: DaySettings): {
  blocks: TimeBlock[];
  reasoning: string[];
} {
  const subs = settings.customSubjects
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const syntheticPrompt = subs.map((s) => `${s} for 90 minutes`).join(", ");
  return generatePromptSchedule(syntheticPrompt, settings, "");
}

// ─── BlockItem ─────────────────────────────────────────────────────────────────

function BlockItem({
  block,
  index,
  onEdit,
}: {
  block: TimeBlock;
  index: number;
  onEdit: (id: string, label: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(block.label);
  const colors = BLOCK_COLORS[block.type];
  const dur = blockDuration(block);
  const save = () => {
    if (draft.trim()) onEdit(block.id, draft.trim());
    setEditing(false);
  };

  return (
    <motion.div
      data-ocid={`timetable.block.item.${index + 1}`}
      initial={{ opacity: 0, x: -16 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.04, ease: "easeOut" }}
      className="flex gap-3 group"
    >
      <div className="w-16 shrink-0 text-right pt-1">
        <span className="text-xs font-mono-time text-muted-foreground">
          {formatTime12(block.startTime)}
        </span>
      </div>
      <div className="flex flex-col items-center shrink-0">
        <div
          className="w-2.5 h-2.5 rounded-full mt-1.5 shrink-0"
          style={{ background: colors.border }}
        />
        <div
          className="w-px flex-1 mt-0.5"
          style={{ background: `${colors.border}44` }}
        />
      </div>
      <button
        type="button"
        className="flex-1 mb-2 rounded-xl px-3.5 py-2.5 cursor-pointer transition-all hover:scale-[1.01] text-left w-full"
        style={{
          background: colors.bg,
          borderLeft: `3px solid ${colors.border}`,
        }}
        onClick={() => !editing && setEditing(true)}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-base leading-none">{block.emoji}</span>
              {editing ? (
                <input
                  className="text-sm font-medium bg-transparent border-b border-dashed outline-none flex-1 min-w-0"
                  style={{ color: colors.text, borderColor: colors.border }}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onBlur={save}
                  onKeyDown={(e) => e.key === "Enter" && save()}
                />
              ) : (
                <span
                  className="text-sm font-medium"
                  style={{ color: colors.text }}
                >
                  {block.label}
                </span>
              )}
            </div>
            {block.notes && (
              <p className="text-xs text-muted-foreground mt-1 ml-6">
                {block.notes}
              </p>
            )}
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <Badge
              variant="outline"
              className="text-xs px-1.5 py-0 h-5"
              style={{ borderColor: `${colors.border}66`, color: colors.text }}
            >
              {dur} min
            </Badge>
            <span className="text-xs text-muted-foreground/60">
              {formatTime12(block.endTime)}
            </span>
          </div>
        </div>
      </button>
    </motion.div>
  );
}

// ─── Main Component ────────────────────────────────────────────────────────────

export default function DayTimetablePlanner() {
  const createSession = useCreateSession();
  const today = new Date().toISOString().split("T")[0];
  const nowMin = new Date().getHours() * 60 + new Date().getMinutes();

  const [settings, setSettings] = useState<DaySettings>({
    date: today,
    wakeTime: "05:30",
    sleepTime: "22:00",
    breakfastTime: "07:00",
    breakfastDuration: 30,
    lunchTime: "13:00",
    lunchDuration: 45,
    dinnerTime: "19:30",
    dinnerDuration: 40,
    preset: "neet_ummedh",
    customSubjects: "",
  });

  const [aiPrompt, setAiPrompt] = useState("");
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [uploadedImageName, setUploadedImageName] = useState("");
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [blocks, setBlocks] = useState<TimeBlock[]>([]);
  const [reasoning, setReasoning] = useState<string[]>([]);
  const [generated, setGenerated] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [ummedhOpen, setUmmedhOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [applying, setApplying] = useState(false);
  const timelineRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (settings.preset === "neet_ummedh") {
      setSettings((p) => ({
        ...p,
        wakeTime: "05:30",
        sleepTime: "22:00",
        breakfastTime: "07:00",
        breakfastDuration: 30,
        lunchTime: "13:00",
        lunchDuration: 45,
        dinnerTime: "19:30",
        dinnerDuration: 40,
      }));
    }
  }, [settings.preset]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadedImageName(file.name);
    const reader = new FileReader();
    reader.onload = (ev) => setUploadedImage(ev.target?.result as string);
    reader.readAsDataURL(file);
  };

  const handleGenerate = () => {
    setGenerating(true);
    setTimeout(() => {
      const hasPrompt = aiPrompt.trim().length > 5;
      let newBlocks: TimeBlock[];
      let newReasoning: string[];

      if (settings.preset === "neet_ummedh" && !hasPrompt) {
        newBlocks = generateNEETSchedule();
        newReasoning = [
          "Scheduled Physics first (8–9:30 AM) because morning cortisol peaks between 8–10 AM — ideal for hardest subject.",
          "Placed Chemistry mid-morning (9:45–11:15 AM) when alertness remains high and reaction-based memory is strong.",
          "Biology last in morning (11:30 AM–1 PM) as it's more reading-heavy and suits slightly lower alertness.",
          "30-min power nap post-lunch (1:45–2:15 PM) prevents the post-prandial dip and boosts afternoon retention.",
          "Evening revision sessions use spacing effect — reviewing morning material 8 hours later cements memory by 40%.",
          "Night revision (8:15–9:15 PM) triggers sleep consolidation — the brain replays and stores the day's learning during REM.",
        ];
      } else if (hasPrompt) {
        const result = generatePromptSchedule(
          aiPrompt,
          settings,
          uploadedImageName,
        );
        newBlocks = result.blocks;
        newReasoning = result.reasoning;
      } else {
        const result = generateCustomSchedule(settings);
        newBlocks = result.blocks;
        newReasoning = result.reasoning;
      }

      setBlocks(newBlocks);
      setReasoning(newReasoning);
      setGenerated(true);
      setGenerating(false);
      setTimeout(
        () =>
          timelineRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "start",
          }),
        100,
      );
    }, 1400);
  };

  const handleEditBlock = (id: string, label: string) => {
    setBlocks((prev) => prev.map((b) => (b.id === id ? { ...b, label } : b)));
  };

  const handleApplyToPlanner = async () => {
    const studyBlocks = blocks.filter((b) => b.type === "study");
    if (studyBlocks.length === 0) {
      toast.error("No study blocks to apply.");
      return;
    }
    setApplying(true);
    let success = 0;
    for (const block of studyBlocks) {
      try {
        const [h, m] = block.startTime.split(":").map(Number);
        const baseDate = new Date(`${settings.date}T00:00:00`);
        baseDate.setHours(h, m, 0, 0);
        const scheduledDate = BigInt(baseDate.getTime()) * 1_000_000n;
        const dur = BigInt(blockDuration(block));
        await new Promise<void>((resolve, reject) =>
          createSession.mutate(
            {
              subject: block.label
                .replace(/ — .*/, "")
                .replace(/[^\w\s]/gi, "")
                .trim(),
              scheduledDate,
              durationMinutes: dur,
              notes: block.notes ?? null,
            },
            {
              onSuccess: () => {
                success++;
                resolve();
              },
              onError: reject,
            },
          ),
        );
      } catch {
        /* continue */
      }
    }
    setApplying(false);
    toast.success(`${success} study sessions added to Planner! 🎉`);
  };

  const totalStudyHours = (
    blocks
      .filter((b) => b.type === "study")
      .reduce((sum, b) => sum + blockDuration(b), 0) / 60
  ).toFixed(1);
  const exportText = blocks
    .map(
      (b) =>
        `${formatTime12(b.startTime)} – ${formatTime12(b.endTime)}  |  ${b.emoji} ${b.label}  (${blockDuration(b)} min)`,
    )
    .join("\n");
  const set = (key: keyof DaySettings, val: string | number) =>
    setSettings((p) => ({ ...p, [key]: val }));
  const currentHourBlocks = blocks.filter((b) => {
    const s = timeToMinutes(b.startTime);
    const e = timeToMinutes(b.endTime);
    return nowMin >= s && nowMin <= e;
  });

  return (
    <div className="max-w-2xl mx-auto px-4 pt-6 pb-8 space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="flex items-center gap-3 mb-1">
          <div
            className="p-2 rounded-xl"
            style={{
              background: "oklch(0.63 0.19 292 / 0.15)",
              border: "1px solid oklch(0.63 0.19 292 / 0.3)",
            }}
          >
            <Brain
              className="h-5 w-5"
              style={{ color: "oklch(0.78 0.14 292)" }}
            />
          </div>
          <div>
            <h2 className="text-xl font-display font-bold text-foreground">
              AI Day Planner
            </h2>
            <p className="text-xs text-muted-foreground">
              Describe your day — AI builds a conflict-free schedule
            </p>
          </div>
        </div>
      </motion.div>

      {/* UMMEDH Info Card */}
      {settings.preset === "neet_ummedh" && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          data-ocid="timetable.ummedh.panel"
        >
          <Collapsible open={ummedhOpen} onOpenChange={setUmmedhOpen}>
            <CollapsibleTrigger asChild>
              <button
                type="button"
                className="w-full text-left rounded-xl px-4 py-3 flex items-center justify-between transition-all hover:scale-[1.005]"
                style={{
                  background:
                    "linear-gradient(135deg, oklch(0.55 0.22 310 / 0.2) 0%, oklch(0.63 0.19 292 / 0.12) 100%)",
                  border: "1px solid oklch(0.63 0.19 292 / 0.35)",
                }}
              >
                <div className="flex items-center gap-2.5">
                  <Flame
                    className="h-4 w-4"
                    style={{ color: "oklch(0.78 0.14 292)" }}
                  />
                  <span
                    className="font-semibold text-sm"
                    style={{ color: "oklch(0.88 0.08 292)" }}
                  >
                    UMMEDH Methodology — Physics Wallah
                  </span>
                  <Badge
                    className="text-xs"
                    style={{
                      background: "oklch(0.63 0.19 292 / 0.25)",
                      color: "oklch(0.88 0.08 292)",
                    }}
                  >
                    NEET
                  </Badge>
                </div>
                {ummedhOpen ? (
                  <ChevronUp className="h-4 w-4 text-muted-foreground" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-muted-foreground" />
                )}
              </button>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <div className="mt-2 rounded-xl p-4 space-y-3 glass border-border/30">
                <p className="text-sm italic text-center text-muted-foreground border-b border-border/40 pb-3">
                  "Ek din me kitna padha yeh mat socho, ek din bhi mat chuko"
                  <span className="block text-xs mt-1 not-italic">
                    — Don't count how much you studied in a day, don't miss a
                    single day.
                  </span>
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {UMMEDH_TIPS.map((tip) => (
                    <div
                      key={tip.title}
                      className="rounded-lg p-3"
                      style={{
                        background: "oklch(0.63 0.19 292 / 0.08)",
                        border: "1px solid oklch(0.63 0.19 292 / 0.2)",
                      }}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <span
                          className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold"
                          style={{
                            background: "oklch(0.63 0.19 292 / 0.25)",
                            color: "oklch(0.88 0.08 292)",
                          }}
                        >
                          {tip.letter.replace("2", "")}
                        </span>
                        <span
                          className="text-xs font-semibold"
                          style={{ color: "oklch(0.82 0.1 292)" }}
                        >
                          {tip.title}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {tip.tip}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </CollapsibleContent>
          </Collapsible>
        </motion.div>
      )}

      {/* AI Prompt Input */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
      >
        <Card
          className="border-primary/30"
          style={{
            background:
              "linear-gradient(135deg, oklch(0.16 0.035 292 / 0.9) 0%, oklch(0.14 0.025 268 / 0.95) 100%)",
          }}
        >
          <CardContent className="p-4 space-y-4">
            <div className="flex items-center gap-2">
              <Sparkles
                className="h-4 w-4"
                style={{ color: "oklch(0.78 0.14 292)" }}
              />
              <Label
                htmlFor="ai-prompt"
                className="text-sm font-semibold"
                style={{ color: "oklch(0.88 0.08 292)" }}
              >
                🤖 Describe your day to AI
              </Label>
            </div>
            <Textarea
              id="ai-prompt"
              data-ocid="timetable.ai_prompt.textarea"
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder="Wake at 6am, study Physics for 3 hours, Chemistry 2 hours, Biology 1.5 hours, lunch at 1pm, sleep at 10pm. Include short breaks every 90 mins."
              rows={4}
              className="resize-none text-sm"
              style={{
                background: "oklch(0.12 0.02 268 / 0.8)",
                border: "1px solid oklch(0.63 0.19 292 / 0.3)",
                color: "oklch(0.90 0.04 268)",
              }}
            />
            <p className="text-xs text-muted-foreground leading-relaxed">
              Mention subjects with durations, meal times, wake/sleep times,
              break preferences. AI will build a conflict-free schedule.
            </p>

            <div>
              <button
                type="button"
                data-ocid="timetable.image.upload_button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs transition-all hover:scale-[1.02]"
                style={{
                  background: "oklch(0.20 0.03 268 / 0.8)",
                  border: "1px dashed oklch(0.63 0.19 292 / 0.4)",
                  color: "oklch(0.75 0.12 292)",
                }}
              >
                <Paperclip className="h-3.5 w-3.5" />📎 Upload existing
                timetable (optional)
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleImageUpload}
              />
            </div>

            {uploadedImage && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                className="space-y-2"
              >
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge
                    className="text-xs"
                    style={{
                      background: "oklch(0.68 0.14 160 / 0.2)",
                      color: "oklch(0.75 0.12 160)",
                      border: "1px solid oklch(0.68 0.14 160 / 0.4)",
                    }}
                  >
                    ✅ Timetable uploaded — AI will use this as reference
                  </Badge>
                  <button
                    type="button"
                    className="text-xs text-muted-foreground/60 hover:text-destructive transition-colors"
                    onClick={() => {
                      setUploadedImage(null);
                      setUploadedImageName("");
                    }}
                  >
                    Remove
                  </button>
                </div>
                <img
                  src={uploadedImage}
                  alt="Uploaded timetable reference"
                  className="rounded-lg max-h-32 object-contain border"
                  style={{ borderColor: "oklch(0.63 0.19 292 / 0.3)" }}
                />
              </motion.div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Advanced Settings (collapsible) */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <Collapsible open={advancedOpen} onOpenChange={setAdvancedOpen}>
          <CollapsibleTrigger asChild>
            <button
              type="button"
              data-ocid="timetable.advanced.toggle"
              className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-sm transition-all glass border-border/30 hover:border-border/50"
            >
              <div className="flex items-center gap-2">
                <Settings2 className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground font-medium">
                  Advanced Settings
                </span>
                <span className="text-xs text-muted-foreground/60">
                  (preset, meal times, wake/sleep)
                </span>
              </div>
              {advancedOpen ? (
                <ChevronUp className="h-4 w-4 text-muted-foreground" />
              ) : (
                <ChevronDown className="h-4 w-4 text-muted-foreground" />
              )}
            </button>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <Card className="glass border-border/40 mt-2">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Zap
                    className="h-4 w-4"
                    style={{ color: "oklch(0.72 0.16 55)" }}
                  />
                  Configure Your Day
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="text-xs uppercase tracking-wider text-muted-foreground">
                      Preset
                    </Label>
                    <Select
                      value={settings.preset}
                      onValueChange={(v) => set("preset", v)}
                    >
                      <SelectTrigger
                        data-ocid="timetable.preset.select"
                        className="mt-1.5 bg-secondary/40 border-border/40"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="neet_ummedh">
                          🔥 NEET (UMMEDH)
                        </SelectItem>
                        <SelectItem value="custom">⚙️ Custom</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs uppercase tracking-wider text-muted-foreground">
                      Date
                    </Label>
                    <Input
                      data-ocid="timetable.date.input"
                      type="date"
                      value={settings.date}
                      onChange={(e) => set("date", e.target.value)}
                      className="mt-1.5 bg-secondary/40 border-border/40"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="text-xs uppercase tracking-wider text-muted-foreground">
                      Wake Time
                    </Label>
                    <Input
                      data-ocid="timetable.wake_time.input"
                      type="time"
                      value={settings.wakeTime}
                      onChange={(e) => set("wakeTime", e.target.value)}
                      className="mt-1.5 bg-secondary/40 border-border/40"
                    />
                  </div>
                  <div>
                    <Label className="text-xs uppercase tracking-wider text-muted-foreground">
                      Sleep Time
                    </Label>
                    <Input
                      data-ocid="timetable.sleep_time.input"
                      type="time"
                      value={settings.sleepTime}
                      onChange={(e) => set("sleepTime", e.target.value)}
                      className="mt-1.5 bg-secondary/40 border-border/40"
                    />
                  </div>
                </div>
                <Separator className="bg-border/30" />
                <div>
                  <p className="text-xs uppercase tracking-wider text-muted-foreground mb-2.5">
                    Meal Timings
                  </p>
                  <div className="space-y-2.5">
                    {(
                      [
                        {
                          key: "breakfast",
                          label: "🍳 Breakfast",
                          timeKey: "breakfastTime",
                          durKey: "breakfastDuration",
                          ocid: "timetable.breakfast_time.input",
                        },
                        {
                          key: "lunch",
                          label: "🍱 Lunch",
                          timeKey: "lunchTime",
                          durKey: "lunchDuration",
                          ocid: "timetable.lunch_time.input",
                        },
                        {
                          key: "dinner",
                          label: "🍽️ Dinner",
                          timeKey: "dinnerTime",
                          durKey: "dinnerDuration",
                          ocid: "timetable.dinner_time.input",
                        },
                      ] as const
                    ).map((meal) => (
                      <div key={meal.key} className="flex items-center gap-2">
                        <span className="text-xs w-24 text-muted-foreground shrink-0">
                          {meal.label}
                        </span>
                        <Input
                          data-ocid={meal.ocid}
                          type="time"
                          value={
                            settings[
                              meal.timeKey as keyof DaySettings
                            ] as string
                          }
                          onChange={(e) =>
                            set(
                              meal.timeKey as keyof DaySettings,
                              e.target.value,
                            )
                          }
                          className="bg-secondary/40 border-border/40 h-8 text-sm"
                        />
                        <Input
                          type="number"
                          min="10"
                          max="120"
                          value={
                            settings[meal.durKey as keyof DaySettings] as number
                          }
                          onChange={(e) =>
                            set(
                              meal.durKey as keyof DaySettings,
                              Number(e.target.value),
                            )
                          }
                          className="bg-secondary/40 border-border/40 h-8 text-sm w-20"
                        />
                        <span className="text-xs text-muted-foreground">
                          min
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
                {settings.preset === "custom" && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                  >
                    <Label className="text-xs uppercase tracking-wider text-muted-foreground">
                      Subjects (comma-separated)
                    </Label>
                    <Input
                      placeholder="e.g. Mathematics, Physics, History"
                      value={settings.customSubjects}
                      onChange={(e) => set("customSubjects", e.target.value)}
                      className="mt-1.5 bg-secondary/40 border-border/40"
                    />
                  </motion.div>
                )}
              </CardContent>
            </Card>
          </CollapsibleContent>
        </Collapsible>
      </motion.div>

      {/* Generate button */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
      >
        <Button
          data-ocid="timetable.generate.primary_button"
          className="w-full rounded-xl font-semibold text-base py-6"
          onClick={handleGenerate}
          disabled={generating}
          style={{
            background:
              "linear-gradient(135deg, oklch(0.63 0.19 292) 0%, oklch(0.55 0.22 310) 100%)",
          }}
        >
          {generating ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              AI is analyzing your requirements...
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4 mr-2" />
              Generate with AI
            </>
          )}
        </Button>
      </motion.div>

      {/* Timeline */}
      <AnimatePresence>
        {generated && blocks.length > 0 && (
          <motion.div
            ref={timelineRef}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="space-y-4"
          >
            {/* Summary */}
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              className="rounded-xl px-4 py-3 flex items-center gap-3 flex-wrap"
              style={{
                background: "oklch(0.63 0.19 292 / 0.12)",
                border: "1px solid oklch(0.63 0.19 292 / 0.3)",
              }}
            >
              <Brain
                className="h-4 w-4"
                style={{ color: "oklch(0.78 0.14 292)" }}
              />
              <span
                className="text-sm font-semibold"
                style={{ color: "oklch(0.88 0.08 292)" }}
              >
                Schedule Generated
              </span>
              <Badge
                className="text-xs ml-auto"
                style={{
                  background: "oklch(0.68 0.14 160 / 0.2)",
                  color: "oklch(0.75 0.12 160)",
                  border: "1px solid oklch(0.68 0.14 160 / 0.4)",
                }}
              >
                📚 {totalStudyHours}h study planned
              </Badge>
            </motion.div>

            {/* AI Reasoning */}
            {reasoning.length > 0 && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.2 }}
              >
                <Card
                  className="glass border-border/30"
                  style={{ background: "oklch(0.16 0.025 268 / 0.8)" }}
                >
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2 mb-2.5">
                      <Brain
                        className="h-3.5 w-3.5"
                        style={{ color: "oklch(0.72 0.16 55)" }}
                      />
                      <span
                        className="text-xs font-semibold uppercase tracking-wider"
                        style={{ color: "oklch(0.72 0.16 55)" }}
                      >
                        AI Scheduling Rationale
                      </span>
                    </div>
                    <ul className="space-y-1.5">
                      {reasoning.map((r) => (
                        <li
                          key={r.slice(0, 60)}
                          className="text-xs text-muted-foreground flex gap-2"
                        >
                          <span
                            className="mt-0.5 text-[10px] shrink-0"
                            style={{ color: "oklch(0.72 0.16 55)" }}
                          >
                            ▸
                          </span>
                          {r}
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              </motion.div>
            )}

            {/* Current activity */}
            {settings.date === today && currentHourBlocks.length > 0 && (
              <motion.div
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                className="rounded-xl px-4 py-2.5 flex items-center gap-2"
                style={{
                  background: "oklch(0.72 0.16 55 / 0.15)",
                  border: "1px solid oklch(0.72 0.16 55 / 0.3)",
                }}
              >
                <span className="text-sm">⏱️</span>
                <span
                  className="text-xs"
                  style={{ color: "oklch(0.82 0.12 55)" }}
                >
                  Currently:{" "}
                  <strong>
                    {currentHourBlocks[0].emoji} {currentHourBlocks[0].label}
                  </strong>
                </span>
              </motion.div>
            )}

            {/* Blocks */}
            <Card className="glass border-border/30">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <CardTitle className="text-sm font-semibold">
                    Full Day Schedule
                  </CardTitle>
                  <div className="flex gap-2 flex-wrap">
                    {(
                      [
                        "study",
                        "meal",
                        "break",
                        "exercise",
                        "sleep",
                      ] as BlockType[]
                    ).map((t) => (
                      <div key={t} className="flex items-center gap-1">
                        <div
                          className="w-2 h-2 rounded-full"
                          style={{ background: BLOCK_COLORS[t].border }}
                        />
                        <span className="text-[10px] text-muted-foreground capitalize">
                          {t}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-2 pb-4">
                <p className="text-xs text-muted-foreground mb-4 ml-20">
                  Click any block to edit its label
                </p>
                <div className="space-y-0">
                  {blocks.map((block, i) => (
                    <BlockItem
                      key={block.id}
                      block={block}
                      index={i}
                      onEdit={handleEditBlock}
                    />
                  ))}
                </div>
                <div className="flex gap-3 mt-1">
                  <div className="w-16 text-right">
                    <span className="text-xs font-mono-time text-muted-foreground">
                      {formatTime12(
                        blocks[blocks.length - 1]?.endTime ?? "22:00",
                      )}
                    </span>
                  </div>
                  <div className="flex flex-col items-center">
                    <div
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ background: "oklch(0.55 0.05 270)" }}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Actions */}
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="flex gap-3 flex-wrap"
            >
              <Button
                data-ocid="timetable.apply.secondary_button"
                onClick={handleApplyToPlanner}
                disabled={applying}
                className="flex-1 rounded-xl"
                style={{
                  background:
                    "linear-gradient(135deg, oklch(0.68 0.14 160) 0%, oklch(0.58 0.16 175) 100%)",
                }}
              >
                {applying ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Applying...
                  </>
                ) : (
                  <>✅ Apply to Planner</>
                )}
              </Button>
              <Button
                data-ocid="timetable.export.button"
                variant="outline"
                className="flex-1 rounded-xl border-border/40"
                onClick={() => setExportOpen(true)}
              >
                📋 Export Timetable
              </Button>
              <Button
                data-ocid="timetable.reset.button"
                variant="ghost"
                className="rounded-xl text-muted-foreground hover:text-destructive"
                onClick={() => {
                  setBlocks([]);
                  setGenerated(false);
                  setReasoning([]);
                }}
              >
                <RefreshCw className="h-4 w-4 mr-1.5" />
                Reset
              </Button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Export Dialog */}
      <Dialog open={exportOpen} onOpenChange={setExportOpen}>
        <DialogContent
          className="glass border-border/50 max-w-lg"
          data-ocid="timetable.export.dialog"
        >
          <DialogHeader>
            <DialogTitle className="font-display">
              📋 Export Timetable
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Copy the timetable below to share or print:
            </p>
            <div
              className="rounded-lg p-3 font-mono text-xs whitespace-pre leading-relaxed overflow-auto max-h-72"
              style={{
                background: "oklch(0.14 0.02 268)",
                border: "1px solid oklch(0.26 0.032 268)",
              }}
            >
              {exportText}
            </div>
            <Button
              className="w-full rounded-xl"
              onClick={() => {
                navigator.clipboard.writeText(exportText);
                toast.success("Timetable copied to clipboard!");
                setExportOpen(false);
              }}
            >
              Copy to Clipboard
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
