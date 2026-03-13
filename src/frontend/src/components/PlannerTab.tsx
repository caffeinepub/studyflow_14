import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock,
  Loader2,
  Plus,
  Trash2,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type { StudySession } from "../backend.d";
import {
  useCreateSession,
  useDeleteSession,
  useGetAllSessions,
  useUpdateSession,
} from "../hooks/useQueries";
import DayTimetablePlanner from "./DayTimetablePlanner";
import StudyCoachPlanner from "./StudyCoachPlanner";

function formatDateTime(nanoseconds: bigint): string {
  const ms = Number(nanoseconds / 1_000_000n);
  const date = new Date(ms);
  return date.toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function isWithinNext5Minutes(nanoseconds: bigint): boolean {
  const ms = Number(nanoseconds / 1_000_000n);
  const now = Date.now();
  const diff = ms - now;
  return diff > 0 && diff <= 5 * 60 * 1000;
}

function SessionsContent() {
  const { data: sessions, isLoading } = useGetAllSessions();
  const createSession = useCreateSession();
  const updateSession = useUpdateSession();
  const deleteSession = useDeleteSession();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    subject: "",
    date: new Date().toISOString().split("T")[0],
    time: "09:00",
    duration: "25",
    notes: "",
  });

  const notifiedIds = useRef<Set<string>>(new Set());

  useEffect(() => {
    const check = () => {
      if (!sessions) return;
      for (const [id, session] of sessions) {
        const key = String(id);
        if (
          !session.completed &&
          isWithinNext5Minutes(session.scheduledDate) &&
          !notifiedIds.current.has(key)
        ) {
          notifiedIds.current.add(key);
          toast(`⏰ Time to study: ${session.subject}!`, {
            description: "Your session starts soon.",
            duration: 8000,
          });
        }
      }
    };
    check();
    const interval = setInterval(check, 60000);
    return () => clearInterval(interval);
  }, [sessions]);

  const sortedSessions = sessions
    ? [...sessions].sort(([, a], [, b]) =>
        Number(a.scheduledDate - b.scheduledDate),
      )
    : [];

  const handleCreate = async () => {
    if (!formData.subject.trim()) {
      toast.error("Please enter a subject.");
      return;
    }
    const scheduledDate =
      BigInt(new Date(`${formData.date}T${formData.time}`).getTime()) *
      1_000_000n;
    createSession.mutate(
      {
        subject: formData.subject.trim(),
        scheduledDate,
        durationMinutes: BigInt(Number(formData.duration) || 25),
        notes: formData.notes.trim() || null,
      },
      {
        onSuccess: () => {
          toast.success("Session added!");
          setDialogOpen(false);
          setFormData({
            subject: "",
            date: new Date().toISOString().split("T")[0],
            time: "09:00",
            duration: "25",
            notes: "",
          });
        },
        onError: () => toast.error("Failed to add session."),
      },
    );
  };

  const handleMarkDone = (id: bigint, session: StudySession) => {
    updateSession.mutate(
      { id, session: { ...session, completed: true } },
      {
        onSuccess: () => toast.success("Session marked complete! 🎉"),
        onError: () => toast.error("Failed to update session."),
      },
    );
  };

  const handleDelete = (id: bigint) => {
    deleteSession.mutate(id, {
      onSuccess: () => toast.success("Session deleted."),
      onError: () => toast.error("Failed to delete session."),
    });
  };

  return (
    <div className="max-w-2xl mx-auto px-4 pt-6 pb-4 space-y-5">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between"
      >
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground">
            Study Sessions
          </h1>
          <p className="text-sm text-muted-foreground">
            {sortedSessions.length} sessions planned
          </p>
        </div>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button
              data-ocid="planner.open_modal_button"
              className="rounded-xl"
              style={{
                background:
                  "linear-gradient(135deg, oklch(0.63 0.19 292) 0%, oklch(0.55 0.22 310) 100%)",
              }}
            >
              <Plus className="h-4 w-4 mr-1.5" />
              Add Session
            </Button>
          </DialogTrigger>

          <DialogContent
            className="glass border-border/50 sm:max-w-md"
            data-ocid="planner.dialog"
          >
            <DialogHeader>
              <DialogTitle className="font-display text-lg">
                New Study Session
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-4 py-2">
              <div>
                <Label className="text-xs uppercase tracking-wider text-muted-foreground">
                  Subject *
                </Label>
                <Input
                  data-ocid="planner.subject.input"
                  placeholder="e.g. Calculus, World History..."
                  value={formData.subject}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, subject: e.target.value }))
                  }
                  className="mt-1.5 bg-secondary/40 border-border/40"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs uppercase tracking-wider text-muted-foreground">
                    Date
                  </Label>
                  <Input
                    data-ocid="planner.date.input"
                    type="date"
                    value={formData.date}
                    onChange={(e) =>
                      setFormData((p) => ({ ...p, date: e.target.value }))
                    }
                    className="mt-1.5 bg-secondary/40 border-border/40"
                  />
                </div>
                <div>
                  <Label className="text-xs uppercase tracking-wider text-muted-foreground">
                    Time
                  </Label>
                  <Input
                    data-ocid="planner.time.input"
                    type="time"
                    value={formData.time}
                    onChange={(e) =>
                      setFormData((p) => ({ ...p, time: e.target.value }))
                    }
                    className="mt-1.5 bg-secondary/40 border-border/40"
                  />
                </div>
              </div>

              <div>
                <Label className="text-xs uppercase tracking-wider text-muted-foreground">
                  Duration (minutes)
                </Label>
                <Input
                  data-ocid="planner.duration.input"
                  type="number"
                  min="5"
                  max="480"
                  placeholder="25"
                  value={formData.duration}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, duration: e.target.value }))
                  }
                  className="mt-1.5 bg-secondary/40 border-border/40"
                />
              </div>

              <div>
                <Label className="text-xs uppercase tracking-wider text-muted-foreground">
                  Notes (optional)
                </Label>
                <Textarea
                  data-ocid="planner.notes.textarea"
                  placeholder="Any notes or goals for this session..."
                  value={formData.notes}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, notes: e.target.value }))
                  }
                  className="mt-1.5 bg-secondary/40 border-border/40 resize-none"
                  rows={2}
                />
              </div>
            </div>

            <DialogFooter className="gap-2">
              <Button
                data-ocid="planner.cancel_button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
                className="border-border/50"
              >
                Cancel
              </Button>
              <Button
                data-ocid="planner.submit_button"
                onClick={handleCreate}
                disabled={createSession.isPending}
                style={{
                  background:
                    "linear-gradient(135deg, oklch(0.63 0.19 292) 0%, oklch(0.55 0.22 310) 100%)",
                }}
              >
                {createSession.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  "Add Session"
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </motion.div>

      {/* Sessions List */}
      {isLoading ? (
        <div className="space-y-3" data-ocid="planner.loading_state">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24 rounded-xl" />
          ))}
        </div>
      ) : sortedSessions.length === 0 ? (
        <Card className="glass border-border/50">
          <CardContent
            className="p-10 text-center"
            data-ocid="planner.empty_state"
          >
            <CalendarDays className="h-10 w-10 text-muted-foreground/40 mx-auto mb-3" />
            <p className="text-muted-foreground font-medium">No sessions yet</p>
            <p className="text-sm text-muted-foreground/60 mt-1">
              Add your first study session to get started
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          <AnimatePresence>
            {sortedSessions.map(([id, session], idx) => (
              <motion.div
                key={String(id)}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ delay: idx * 0.04 }}
                data-ocid={`planner.session.item.${idx + 1}`}
              >
                <Card
                  className={`glass border-border/50 transition-all ${
                    session.completed
                      ? "opacity-60 border-border/30"
                      : "hover:border-primary/30"
                  }`}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p
                            className={`font-semibold text-sm ${
                              session.completed
                                ? "line-through text-muted-foreground"
                                : "text-foreground"
                            }`}
                          >
                            {session.subject}
                          </p>
                          {session.completed && (
                            <Badge
                              variant="outline"
                              className="text-xs border-chart-4/40 text-chart-4"
                            >
                              Done
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-3 mt-1.5 flex-wrap">
                          <span className="flex items-center gap-1 text-xs text-muted-foreground">
                            <CalendarDays className="h-3 w-3" />
                            {formatDateTime(session.scheduledDate)}
                          </span>
                          <span className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Clock className="h-3 w-3" />
                            {Number(session.durationMinutes)} min
                          </span>
                          {session.notes && (
                            <span className="flex items-center gap-1 text-xs text-muted-foreground">
                              <BookOpen className="h-3 w-3" />
                              {session.notes}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {!session.completed && (
                          <Button
                            data-ocid={`planner.session.save_button.${idx + 1}`}
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-chart-4 hover:bg-chart-4/10"
                            onClick={() => handleMarkDone(id, session)}
                            disabled={updateSession.isPending}
                          >
                            <CheckCircle2 className="h-4 w-4" />
                          </Button>
                        )}
                        <Button
                          data-ocid={`planner.session.delete_button.${idx + 1}`}
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive/70 hover:bg-destructive/10 hover:text-destructive"
                          onClick={() => handleDelete(id)}
                          disabled={deleteSession.isPending}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}

export default function PlannerTab() {
  return (
    <div className="h-full overflow-y-auto">
      <Tabs defaultValue="sessions" className="w-full">
        {/* Sub-tab switcher */}
        <div
          className="sticky top-0 z-10 px-4 pt-4 pb-2"
          style={{
            background: "oklch(var(--background) / 0.92)",
            backdropFilter: "blur(12px)",
          }}
        >
          <TabsList
            className="w-full max-w-sm mx-auto grid grid-cols-3 h-10 rounded-xl"
            style={{ background: "oklch(var(--secondary) / 0.5)" }}
          >
            <TabsTrigger
              data-ocid="planner.sessions.tab"
              value="sessions"
              className="rounded-lg text-xs font-medium data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
            >
              📅 Sessions
            </TabsTrigger>
            <TabsTrigger
              data-ocid="planner.dayplanner.tab"
              value="dayplanner"
              className="rounded-lg text-xs font-medium data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
            >
              🧠 Day Planner
            </TabsTrigger>
            <TabsTrigger
              data-ocid="planner.studycoach.tab"
              value="studycoach"
              className="rounded-lg text-xs font-medium data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
            >
              🎯 Study Coach
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="sessions" className="mt-0">
          <SessionsContent />
        </TabsContent>

        <TabsContent value="dayplanner" className="mt-0">
          <DayTimetablePlanner />
        </TabsContent>

        <TabsContent value="studycoach" className="mt-0">
          <StudyCoachPlanner />
        </TabsContent>
      </Tabs>
    </div>
  );
}
