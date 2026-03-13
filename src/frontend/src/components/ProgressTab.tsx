import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import {
  useAddSubject,
  useGetMCQStats,
  useGetSubjectProgress,
  useGetSubjects,
  useLogMCQ,
  useLogSubjectProgress,
} from "../hooks/useQueries";

const SUBJECT_COLORS = [
  "oklch(0.55 0.18 260)",
  "oklch(0.58 0.18 155)",
  "oklch(0.60 0.20 30)",
  "oklch(0.55 0.20 320)",
  "oklch(0.55 0.18 200)",
  "oklch(0.60 0.16 75)",
];

export default function ProgressTab() {
  const { data: subjects = [] } = useGetSubjects();
  const { data: subjectProgress = [], isLoading: progressLoading } =
    useGetSubjectProgress();
  const { data: mcqStats = [], isLoading: mcqLoading } = useGetMCQStats();

  const addSubjectMutation = useAddSubject();
  const logProgressMutation = useLogSubjectProgress();
  const logMCQMutation = useLogMCQ();

  const [newSubjectName, setNewSubjectName] = useState("");
  const [logSubject, setLogSubject] = useState("");
  const [logMinutes, setLogMinutes] = useState("");
  const [mcqSubject, setMcqSubject] = useState("");
  const [mcqAttempted, setMcqAttempted] = useState("");
  const [mcqCorrect, setMcqCorrect] = useState("");

  const chartData = subjectProgress.map((sp) => ({
    subject: sp.subject.length > 10 ? `${sp.subject.slice(0, 9)}…` : sp.subject,
    minutes: Number(sp.totalMinutes),
    hours: Math.round((Number(sp.totalMinutes) / 60) * 10) / 10,
  }));

  const totalMinutes = subjectProgress.reduce(
    (acc, sp) => acc + Number(sp.totalMinutes),
    0,
  );

  const handleAddSubject = async () => {
    if (!newSubjectName.trim()) return;
    try {
      await addSubjectMutation.mutateAsync(newSubjectName.trim());
      setNewSubjectName("");
      toast.success(`Subject "${newSubjectName.trim()}" added!`);
    } catch {
      toast.error("Failed to add subject");
    }
  };

  const handleLogProgress = async () => {
    if (!logSubject || !logMinutes || Number(logMinutes) <= 0) {
      toast.error("Select a subject and enter valid minutes");
      return;
    }
    try {
      await logProgressMutation.mutateAsync({
        subject: logSubject,
        minutes: Number(logMinutes),
      });
      setLogMinutes("");
      setLogSubject("");
      toast.success(`Logged ${logMinutes} min for ${logSubject}`);
    } catch {
      toast.error("Failed to log progress");
    }
  };

  const handleLogMCQ = async () => {
    const att = Number(mcqAttempted);
    const cor = Number(mcqCorrect);
    if (!mcqSubject || att <= 0 || cor < 0 || cor > att) {
      toast.error("Check subject, attempted and correct counts");
      return;
    }
    try {
      await logMCQMutation.mutateAsync({
        subject: mcqSubject,
        attempted: att,
        correct: cor,
      });
      setMcqAttempted("");
      setMcqCorrect("");
      setMcqSubject("");
      toast.success(`MCQ logged: ${cor}/${att} correct for ${mcqSubject}`);
    } catch {
      toast.error("Failed to log MCQ");
    }
  };

  return (
    <div className="min-h-screen px-4 pt-6 pb-4 max-w-2xl mx-auto">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <div className="mb-6">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Progress Tracker
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Track your study time and MCQ practice by subject
          </p>
        </div>

        <Tabs defaultValue="study">
          <TabsList className="w-full mb-6 grid grid-cols-2">
            <TabsTrigger value="study" data-ocid="progress.study_time.tab">
              📚 Study Time
            </TabsTrigger>
            <TabsTrigger value="mcq" data-ocid="progress.mcq.tab">
              🎯 MCQ Practice
            </TabsTrigger>
          </TabsList>

          {/* STUDY TIME TAB */}
          <TabsContent value="study">
            <AnimatePresence mode="wait">
              <motion.div
                key="study"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.25 }}
                className="space-y-4"
              >
                {/* Summary */}
                <div className="grid grid-cols-2 gap-3">
                  <Card className="glass border-border/50">
                    <CardContent className="p-4">
                      <p className="text-xs text-muted-foreground mb-1">
                        Total Studied
                      </p>
                      <p className="text-2xl font-bold text-primary">
                        {Math.floor(totalMinutes / 60)}
                        <span className="text-sm font-normal text-muted-foreground">
                          h{" "}
                        </span>
                        {totalMinutes % 60}
                        <span className="text-sm font-normal text-muted-foreground">
                          m
                        </span>
                      </p>
                    </CardContent>
                  </Card>
                  <Card className="glass border-border/50">
                    <CardContent className="p-4">
                      <p className="text-xs text-muted-foreground mb-1">
                        Subjects
                      </p>
                      <p className="text-2xl font-bold text-primary">
                        {subjects.length}
                        <span className="text-sm font-normal text-muted-foreground">
                          {" "}
                          tracked
                        </span>
                      </p>
                    </CardContent>
                  </Card>
                </div>

                {/* Bar chart */}
                {chartData.length > 0 && (
                  <Card className="glass border-border/50">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-semibold">
                        Minutes by Subject
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="pr-2">
                      <ResponsiveContainer width="100%" height={180}>
                        <BarChart
                          data={chartData}
                          margin={{ top: 4, right: 8, bottom: 4, left: -10 }}
                        >
                          <CartesianGrid
                            strokeDasharray="3 3"
                            stroke="currentColor"
                            strokeOpacity={0.1}
                          />
                          <XAxis
                            dataKey="subject"
                            tick={{ fontSize: 11, fill: "currentColor" }}
                          />
                          <YAxis
                            tick={{ fontSize: 10, fill: "currentColor" }}
                          />
                          <Tooltip
                            contentStyle={{
                              background: "var(--card)",
                              border: "1px solid var(--border)",
                              borderRadius: "8px",
                              fontSize: "12px",
                            }}
                            formatter={(v: number) => [
                              `${v} min`,
                              "Study time",
                            ]}
                          />
                          <Bar
                            dataKey="minutes"
                            fill="oklch(0.55 0.18 260)"
                            radius={[4, 4, 0, 0]}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </CardContent>
                  </Card>
                )}

                {/* Subject cards */}
                {progressLoading ? (
                  <div
                    data-ocid="progress.loading_state"
                    className="text-center py-8 text-muted-foreground text-sm"
                  >
                    Loading progress…
                  </div>
                ) : subjectProgress.length === 0 ? (
                  <Card
                    data-ocid="progress.empty_state"
                    className="glass border-border/50"
                  >
                    <CardContent className="p-8 text-center">
                      <p className="text-3xl mb-2">📊</p>
                      <p className="text-sm text-muted-foreground">
                        No progress logged yet. Add a subject and start
                        tracking!
                      </p>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="space-y-2">
                    {subjectProgress.map((sp, i) => {
                      const mins = Number(sp.totalMinutes);
                      const color = SUBJECT_COLORS[i % SUBJECT_COLORS.length];
                      const pct =
                        totalMinutes > 0
                          ? Math.round((mins / totalMinutes) * 100)
                          : 0;
                      return (
                        <motion.div
                          key={sp.subject}
                          data-ocid={`progress.subject.item.${i + 1}`}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: i * 0.07 }}
                        >
                          <Card className="glass border-border/50">
                            <CardContent className="p-4">
                              <div className="flex items-center justify-between mb-2">
                                <div className="flex items-center gap-2">
                                  <span
                                    className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                                    style={{ background: color }}
                                  />
                                  <span className="font-medium text-sm">
                                    {sp.subject}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <Badge
                                    variant="secondary"
                                    className="text-xs"
                                  >
                                    {pct}%
                                  </Badge>
                                  <span className="text-xs text-muted-foreground">
                                    {Math.floor(mins / 60)}h {mins % 60}m
                                  </span>
                                </div>
                              </div>
                              <Progress value={pct} className="h-1.5" />
                            </CardContent>
                          </Card>
                        </motion.div>
                      );
                    })}
                  </div>
                )}

                {/* Log study time form */}
                <Card className="glass border-border/50">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-semibold">
                      Log Study Time
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div>
                      <Label className="text-xs mb-1 block">Subject</Label>
                      <Select value={logSubject} onValueChange={setLogSubject}>
                        <SelectTrigger
                          data-ocid="progress.subject.select"
                          className="h-9"
                        >
                          <SelectValue placeholder="Select subject" />
                        </SelectTrigger>
                        <SelectContent>
                          {subjects.map((s) => (
                            <SelectItem key={s} value={s}>
                              {s}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className="text-xs mb-1 block">
                        Minutes studied
                      </Label>
                      <Input
                        data-ocid="progress.minutes.input"
                        type="number"
                        min={1}
                        placeholder="e.g. 45"
                        value={logMinutes}
                        onChange={(e) => setLogMinutes(e.target.value)}
                        className="h-9"
                      />
                    </div>
                    <Button
                      data-ocid="progress.log.submit_button"
                      onClick={handleLogProgress}
                      disabled={logProgressMutation.isPending}
                      className="w-full h-9"
                    >
                      {logProgressMutation.isPending
                        ? "Logging…"
                        : "Log Study Time"}
                    </Button>
                  </CardContent>
                </Card>

                {/* Add subject form */}
                <Card className="glass border-border/50">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-semibold">
                      Add Subject
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="flex gap-2">
                    <Input
                      data-ocid="progress.add_subject.input"
                      placeholder="e.g. Physics, Chemistry"
                      value={newSubjectName}
                      onChange={(e) => setNewSubjectName(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleAddSubject()}
                      className="h-9 flex-1"
                    />
                    <Button
                      data-ocid="progress.add_subject.button"
                      onClick={handleAddSubject}
                      disabled={
                        addSubjectMutation.isPending || !newSubjectName.trim()
                      }
                      className="h-9 px-4"
                    >
                      {addSubjectMutation.isPending ? "…" : "Add"}
                    </Button>
                  </CardContent>
                </Card>
              </motion.div>
            </AnimatePresence>
          </TabsContent>

          {/* MCQ PRACTICE TAB */}
          <TabsContent value="mcq">
            <AnimatePresence mode="wait">
              <motion.div
                key="mcq"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.25 }}
                className="space-y-4"
              >
                {/* MCQ Summary cards */}
                {mcqLoading ? (
                  <div
                    data-ocid="progress.mcq.loading_state"
                    className="text-center py-8 text-muted-foreground text-sm"
                  >
                    Loading MCQ stats…
                  </div>
                ) : mcqStats.length === 0 ? (
                  <Card
                    data-ocid="progress.mcq.empty_state"
                    className="glass border-border/50"
                  >
                    <CardContent className="p-8 text-center">
                      <p className="text-3xl mb-2">🎯</p>
                      <p className="text-sm text-muted-foreground">
                        No MCQ sessions logged yet. Start practicing!
                      </p>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="space-y-2">
                    {mcqStats.map((stat, i) => {
                      const attempted = Number(stat.attempted);
                      const correct = Number(stat.correct);
                      const accuracy =
                        attempted > 0
                          ? Math.round((correct / attempted) * 100)
                          : 0;
                      const color =
                        accuracy >= 80
                          ? "text-green-500"
                          : accuracy >= 60
                            ? "text-yellow-500"
                            : "text-red-400";
                      return (
                        <motion.div
                          key={stat.subject}
                          data-ocid={`progress.mcq.item.${i + 1}`}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: i * 0.07 }}
                        >
                          <Card className="glass border-border/50">
                            <CardContent className="p-4">
                              <div className="flex items-center justify-between mb-2">
                                <span className="font-medium text-sm">
                                  {stat.subject}
                                </span>
                                <div className="flex items-center gap-2">
                                  <span
                                    className={`text-sm font-bold ${color}`}
                                  >
                                    {accuracy}%
                                  </span>
                                  <Badge variant="outline" className="text-xs">
                                    {correct}/{attempted}
                                  </Badge>
                                </div>
                              </div>
                              <Progress value={accuracy} className="h-1.5" />
                              <div className="flex justify-between mt-1.5">
                                <span className="text-[11px] text-muted-foreground">
                                  {attempted} attempted
                                </span>
                                <span className="text-[11px] text-muted-foreground">
                                  {correct} correct
                                </span>
                              </div>
                            </CardContent>
                          </Card>
                        </motion.div>
                      );
                    })}
                  </div>
                )}

                {/* Aggregate stats */}
                {mcqStats.length > 0 &&
                  (() => {
                    const totalAttempted = mcqStats.reduce(
                      (a, s) => a + Number(s.attempted),
                      0,
                    );
                    const totalCorrect = mcqStats.reduce(
                      (a, s) => a + Number(s.correct),
                      0,
                    );
                    const overallAccuracy =
                      totalAttempted > 0
                        ? Math.round((totalCorrect / totalAttempted) * 100)
                        : 0;
                    return (
                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { label: "Total Attempted", value: totalAttempted },
                          { label: "Total Correct", value: totalCorrect },
                          {
                            label: "Overall Accuracy",
                            value: `${overallAccuracy}%`,
                          },
                        ].map(({ label, value }) => (
                          <Card key={label} className="glass border-border/50">
                            <CardContent className="p-3 text-center">
                              <p className="text-lg font-bold text-primary">
                                {value}
                              </p>
                              <p className="text-[10px] text-muted-foreground leading-tight mt-0.5">
                                {label}
                              </p>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    );
                  })()}

                {/* Log MCQ form */}
                <Card className="glass border-border/50">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-semibold">
                      Log MCQ Session
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div>
                      <Label className="text-xs mb-1 block">Subject</Label>
                      <Select value={mcqSubject} onValueChange={setMcqSubject}>
                        <SelectTrigger
                          data-ocid="progress.mcq.subject.select"
                          className="h-9"
                        >
                          <SelectValue placeholder="Select subject" />
                        </SelectTrigger>
                        <SelectContent>
                          {subjects.map((s) => (
                            <SelectItem key={s} value={s}>
                              {s}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <Label className="text-xs mb-1 block">
                          Questions Attempted
                        </Label>
                        <Input
                          data-ocid="progress.mcq.attempted.input"
                          type="number"
                          min={1}
                          placeholder="e.g. 50"
                          value={mcqAttempted}
                          onChange={(e) => setMcqAttempted(e.target.value)}
                          className="h-9"
                        />
                      </div>
                      <div>
                        <Label className="text-xs mb-1 block">
                          Correct Answers
                        </Label>
                        <Input
                          data-ocid="progress.mcq.correct.input"
                          type="number"
                          min={0}
                          placeholder="e.g. 38"
                          value={mcqCorrect}
                          onChange={(e) => setMcqCorrect(e.target.value)}
                          className="h-9"
                        />
                      </div>
                    </div>
                    <Button
                      data-ocid="progress.mcq.submit_button"
                      onClick={handleLogMCQ}
                      disabled={logMCQMutation.isPending}
                      className="w-full h-9"
                    >
                      {logMCQMutation.isPending
                        ? "Logging…"
                        : "Log MCQ Session"}
                    </Button>
                  </CardContent>
                </Card>
              </motion.div>
            </AnimatePresence>
          </TabsContent>
        </Tabs>
      </motion.div>
    </div>
  );
}
