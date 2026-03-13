import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Bell, Brain, Coffee, Pause, Play, RotateCcw } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useUpdateDailyStats } from "../hooks/useQueries";
import {
  playAlarm,
  requestNotificationPermission,
  sendNotification,
} from "../utils/alarm";

type Mode = "focus" | "break";

const MODE_DURATIONS: Record<Mode, number> = {
  focus: 25 * 60,
  break: 5 * 60,
};

const RADIUS = 110;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

const TODAY = new Date().toISOString().split("T")[0];

export default function TimerTab() {
  const [mode, setMode] = useState<Mode>("focus");
  const [timeLeft, setTimeLeft] = useState(MODE_DURATIONS.focus);
  const [isRunning, setIsRunning] = useState(false);
  const [subject, setSubject] = useState("");
  const [sessionEnded, setSessionEnded] = useState(false);
  const [alarmEnabled, setAlarmEnabled] = useState(true);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startedAtRef = useRef<number>(MODE_DURATIONS.focus);

  const updateStats = useUpdateDailyStats();

  const totalTime = MODE_DURATIONS[mode];
  const progress = timeLeft / totalTime;
  const dashOffset = CIRCUMFERENCE * (1 - progress);

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;

  const stopTimer = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setIsRunning(false);
  }, []);

  const handleSessionComplete = useCallback(() => {
    stopTimer();

    if (alarmEnabled) {
      playAlarm();
      sendNotification(
        "⏰ Timer Complete!",
        "Your focus session is done. Time for a break!",
      );
    }

    if (mode === "focus") {
      setSessionEnded(true);
      const studiedMinutes = Math.round(startedAtRef.current / 60);
      updateStats.mutate(
        { date: TODAY, minutes: BigInt(studiedMinutes) },
        {
          onSuccess: () =>
            toast.success(`Great work! Logged ${studiedMinutes} minutes.`),
          onError: () => toast.error("Could not save session stats."),
        },
      );
    }
  }, [mode, stopTimer, updateStats, alarmEnabled]);

  useEffect(() => {
    if (isRunning) {
      intervalRef.current = setInterval(() => {
        setTimeLeft((t) => {
          if (t <= 1) {
            handleSessionComplete();
            return 0;
          }
          return t - 1;
        });
      }, 1000);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isRunning, handleSessionComplete]);

  const handleStart = () => {
    startedAtRef.current = timeLeft;
    setIsRunning(true);
    setSessionEnded(false);
    requestNotificationPermission();
  };

  const handleReset = () => {
    stopTimer();
    setTimeLeft(totalTime);
    setSessionEnded(false);
  };

  const handleModeSwitch = (newMode: Mode) => {
    stopTimer();
    setMode(newMode);
    setTimeLeft(MODE_DURATIONS[newMode]);
    setSessionEnded(false);
  };

  const handleDismissEnded = () => {
    setSessionEnded(false);
    handleModeSwitch("break");
  };

  const arcColor =
    mode === "focus" ? "oklch(0.63 0.19 292)" : "oklch(0.72 0.14 185)";
  const trackColor = "oklch(0.22 0.03 268)";

  return (
    <div className="max-w-2xl mx-auto px-4 pt-8 pb-4 space-y-6">
      {/* Mode Toggle */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-center"
      >
        <div className="flex p-1 bg-secondary rounded-xl gap-1">
          <button
            type="button"
            data-ocid="timer.focus.toggle"
            onClick={() => handleModeSwitch("focus")}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
              mode === "focus"
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Brain className="h-4 w-4" />
            Focus
          </button>
          <button
            type="button"
            data-ocid="timer.break.toggle"
            onClick={() => handleModeSwitch("break")}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
              mode === "break"
                ? "bg-chart-3 text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Coffee className="h-4 w-4" />
            Break
          </button>
        </div>
      </motion.div>

      {/* Timer Ring */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="flex flex-col items-center"
      >
        <div className="relative float-animation">
          <svg
            width="280"
            height="280"
            viewBox="0 0 280 280"
            className="-rotate-90"
            role="img"
            aria-label="Timer progress ring"
          >
            <title>Timer progress ring</title>
            {/* Track */}
            <circle
              cx="140"
              cy="140"
              r={RADIUS}
              fill="none"
              stroke={trackColor}
              strokeWidth="10"
            />
            {/* Progress */}
            <circle
              cx="140"
              cy="140"
              r={RADIUS}
              fill="none"
              stroke={arcColor}
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={CIRCUMFERENCE}
              strokeDashoffset={dashOffset}
              className="timer-ring-progress transition-all duration-1000"
              style={{ filter: `drop-shadow(0 0 10px ${arcColor})` }}
            />
          </svg>

          {/* Center Display */}
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span
              className="font-mono-time text-6xl font-600 tracking-tighter select-none"
              style={{ color: arcColor }}
            >
              {String(minutes).padStart(2, "0")}:
              {String(seconds).padStart(2, "0")}
            </span>
            <span className="text-sm text-muted-foreground mt-1 font-medium capitalize">
              {mode === "focus" ? "Focus Time" : "Break Time"}
            </span>
            {/* Alarm indicator */}
            <button
              type="button"
              data-ocid="timer.alarm.toggle"
              onClick={() => setAlarmEnabled((v) => !v)}
              title={
                alarmEnabled
                  ? "Alarm on — click to mute"
                  : "Alarm off — click to enable"
              }
              className={`mt-2 flex items-center gap-1 text-xs px-2 py-1 rounded-full transition-all ${
                alarmEnabled
                  ? "text-yellow-400 bg-yellow-400/10 hover:bg-yellow-400/20"
                  : "text-muted-foreground bg-secondary hover:bg-secondary/80"
              }`}
            >
              <Bell
                className={`h-3 w-3 ${alarmEnabled ? "fill-yellow-400" : ""}`}
              />
              {alarmEnabled ? "Alarm on" : "Alarm off"}
            </button>
          </div>
        </div>
      </motion.div>

      {/* Session Ended Banner */}
      <AnimatePresence>
        {sessionEnded && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            data-ocid="timer.success_state"
          >
            <Card
              className="border-accent/40"
              style={{
                background:
                  "linear-gradient(135deg, oklch(0.22 0.06 55 / 0.6) 0%, oklch(0.16 0.025 268 / 0.9) 100%)",
              }}
            >
              <CardContent className="p-4 text-center">
                <p className="text-accent font-semibold">
                  🎉 Session Complete!
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  Your focus session was logged. Take a break!
                </p>
                <Button
                  data-ocid="timer.break.button"
                  variant="outline"
                  size="sm"
                  className="mt-3 border-accent/40 text-accent hover:bg-accent/10"
                  onClick={handleDismissEnded}
                >
                  Start Break
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Subject Input */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        <Card className="glass border-border/50">
          <CardContent className="p-4">
            <Label
              htmlFor="subject"
              className="text-xs text-muted-foreground uppercase tracking-wider font-medium"
            >
              What are you studying?
            </Label>
            <Input
              id="subject"
              data-ocid="timer.subject.input"
              placeholder="e.g. Mathematics, History..."
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="mt-2 bg-secondary/40 border-border/40 focus:border-primary/50"
              disabled={isRunning}
            />
          </CardContent>
        </Card>
      </motion.div>

      {/* Controls */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="flex items-center justify-center gap-4"
      >
        <Button
          data-ocid="timer.reset.button"
          variant="outline"
          size="icon"
          className="h-12 w-12 rounded-full border-border/50 hover:border-border"
          onClick={handleReset}
        >
          <RotateCcw className="h-5 w-5" />
        </Button>

        <Button
          data-ocid="timer.primary_button"
          size="lg"
          className="h-16 w-16 rounded-full text-xl glow-primary"
          style={{
            background: isRunning
              ? "oklch(0.55 0.22 25)"
              : "linear-gradient(135deg, oklch(0.63 0.19 292) 0%, oklch(0.55 0.22 310) 100%)",
          }}
          onClick={isRunning ? stopTimer : handleStart}
        >
          {isRunning ? (
            <Pause className="h-7 w-7" />
          ) : (
            <Play className="h-7 w-7 ml-0.5" />
          )}
        </Button>

        <div className="h-12 w-12" />
      </motion.div>

      {/* Duration hints */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4 }}
        className="flex justify-center gap-3"
      >
        {[15, 25, 45, 60].map((min) => (
          <button
            type="button"
            key={min}
            data-ocid="timer.duration.button"
            onClick={() => {
              if (!isRunning) {
                const secs = min * 60;
                setTimeLeft(secs);
                startedAtRef.current = secs;
              }
            }}
            disabled={isRunning || mode !== "focus"}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              isRunning || mode !== "focus"
                ? "opacity-30 cursor-not-allowed"
                : "bg-secondary hover:bg-secondary/80 text-muted-foreground hover:text-foreground"
            }`}
          >
            {min}m
          </button>
        ))}
      </motion.div>
    </div>
  );
}
