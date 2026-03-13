import { Button } from "@/components/ui/button";
import { Bot, Send, Sparkles } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

const SUGGESTED_QUESTIONS = [
  "How does the Pomodoro technique work?",
  "Tips to stay focused while studying?",
  "How to deal with exam stress?",
  "What music helps with studying?",
  "Best memory techniques?",
  "How long should study breaks be?",
];

function getAIResponse(input: string): string {
  const text = input.toLowerCase();

  if (/pomodoro|timer|25.?min/.test(text)) {
    return "🍅 **The Pomodoro Technique** is simple and powerful:\n\n1. Choose a task to work on\n2. Set a timer for **25 minutes** of focused work\n3. Work until the timer rings\n4. Take a **5-minute break**\n5. After 4 pomodoros, take a longer **15-30 minute break**\n\nThis rhythm trains your brain to focus and prevents burnout. The app's timer tab is set up for exactly this!";
  }

  if (/focus|concentrate|distract/.test(text)) {
    return "🎯 **Tips for deep focus:**\n\n• **Single-tasking** — close extra browser tabs and apps\n• **Phone away** — even face-down reduces concentration\n• **Clear workspace** — a tidy desk = a tidy mind\n• **Specific goals** — 'Read chapter 3' beats 'study biology'\n• **Body first** — hydrate and snack before starting\n• **Warm up** — start with a 5-min easy task to get into flow\n\nMost people need 20-25 minutes to reach deep focus — be patient!";
  }

  if (/motiv|tired|procrastinat|lazy|can.?t start/.test(text)) {
    return "💪 **Fighting procrastination:**\n\n• **2-minute rule** — if it takes less than 2 min, do it now\n• **Implementation intentions** — 'I will study at 3pm at my desk'\n• **Shrink the task** — 'just 5 minutes' often becomes an hour\n• **Temptation bundling** — pair studying with something you enjoy (like lofi music 🎵)\n• **Celebrate small wins** — your brain rewards completion\n\nRemember: motivation follows action, not the other way around. Start tiny, build momentum!";
  }

  if (/break|rest|pause/.test(text)) {
    return "☕ **Science-backed break tips:**\n\n• **Short breaks (5-10 min):** step away from the screen, stretch, hydrate\n• **Long breaks (15-30 min):** take a walk, eat a proper snack, nap if needed\n• **No screens** during breaks — let your eyes and brain actually rest\n• **Avoid social media** — it's not restful, it's mentally taxing\n\nThe best breaks involve **physical movement** — a short walk boosts creativity and retention by up to 20%!";
  }

  if (/music|lofi|sound|noise/.test(text)) {
    return "🎵 **Why lofi music helps studying:**\n\n• **Steady tempo** (60-80 BPM) matches relaxed alertness\n• **No lyrics** means no language processing conflict\n• **Familiar but not exciting** — keeps you calm but awake\n• **Masks distracting noises** in your environment\n\nResearch shows **background music at low volume** can improve performance on creative and repetitive tasks. For complex problem-solving, silence might actually be better!\n\nThe Music tab has 3 streams that play in the background even when you switch tabs 🎧";
  }

  if (/schedul|plan|organ|routine/.test(text)) {
    return "📅 **Study scheduling tips:**\n\n• **Time-block** specific subjects to specific times\n• **Study hardest subjects first** when energy is highest\n• **Consistent time slots** — your brain learns to 'switch on'\n• **Plan the week on Sunday** — reduces daily decision fatigue\n• **Buffer time** — add 20% extra for overruns\n\nUse the **Planner tab** to schedule sessions in advance, and the **Calendar tab** to spot consistency gaps!";
  }

  if (/stress|anxi|overwhelm|worry/.test(text)) {
    return "🌿 **Managing study stress:**\n\n• **Brain dump** — write every worry down to clear your head\n• **Box breathing** — inhale 4s, hold 4s, exhale 4s, hold 4s\n• **Reframe** — 'This is hard' → 'This is challenging me to grow'\n• **Progress journal** — note 3 things you learned each day\n• **Sleep is non-negotiable** — 7-9 hours improves retention by 40%\n\nRemember: **feeling stressed about studying means you care**. That's actually a great foundation. You've got this! 🌟";
  }

  if (/memory|remember|memoriz|recall|forget/.test(text)) {
    return "🧠 **Powerful memory techniques:**\n\n• **Spaced repetition** — review material at increasing intervals (1 day, 3 days, 1 week, 1 month)\n• **Active recall** — close notes and test yourself instead of re-reading\n• **The Feynman Technique** — explain the concept as if teaching a child\n• **Interleaving** — mix different subjects in one session\n• **Sleep consolidation** — review material before bed\n\nApps like Anki implement spaced repetition automatically. Active recall is the single most effective study technique according to cognitive science!";
  }

  if (/exam|test|quiz/.test(text)) {
    return "📝 **Exam preparation strategy:**\n\n**1 week out:**\n• Create a topic list and mark confidence levels\n• Focus time on weak areas, not what you already know\n\n**3 days out:**\n• Past papers under timed conditions\n• No new material — consolidate what you know\n\n**Night before:**\n• Light review only, no cramming\n• Prepare everything (bag, clothes, ID)\n• **Sleep 8 hours** — more valuable than all-night studying\n\n**Day of:**\n• Eat a proper breakfast\n• Arrive early to settle nerves\n• Read questions fully before answering\n\nYou've prepared — trust the work you've done! 💪";
  }

  const defaults = [
    "That's a great question! As your study assistant, I'm here to help you learn more effectively. Could you tell me more about what you're working on? I can give more specific advice about focus, memory techniques, scheduling, or managing study stress.",
    "I'd love to help with your studies! Try asking me about study techniques, time management, staying focused, handling exam stress, or how to use the app's features like the Pomodoro timer or music player.",
    "Great topic! Study science has some surprising findings. The most important things for effective learning are: **active recall** over passive re-reading, **spaced repetition** over cramming, **quality sleep** for memory consolidation, and **regular breaks** to prevent fatigue. What specific challenge can I help you with?",
  ];
  return defaults[Math.floor(Math.random() * defaults.length)];
}

const WELCOME_MSG: Message = {
  id: "welcome",
  role: "assistant",
  content:
    "👋 Hi! I'm **StudyBot**, your AI study assistant!\n\nI can help you with:\n• Study techniques & memory strategies\n• Focus & productivity tips\n• Managing exam stress\n• Planning your study schedule\n• Understanding the Pomodoro method\n\nWhat would you like to explore today? Try one of the suggested questions below, or just ask me anything! 📚",
  timestamp: new Date(),
};

function formatContent(text: string) {
  return text.split("\n").map((line, i) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/);
    const key = `line-${i}-${line.slice(0, 20)}`;
    return (
      <span key={key}>
        {parts.map((part, j) => {
          const pKey = `part-${i}-${j}`;
          return part.startsWith("**") && part.endsWith("**") ? (
            <strong key={pKey}>{part.slice(2, -2)}</strong>
          ) : (
            <span key={pKey}>{part}</span>
          );
        })}
        {i < text.split("\n").length - 1 && <br />}
      </span>
    );
  });
}

function MessageBubble({ msg }: { msg: Message }) {
  const isUser = msg.role === "user";

  return (
    <motion.div
      initial={{ opacity: 0, y: 8, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.2 }}
      className={`flex items-end gap-2 ${isUser ? "flex-row-reverse" : "flex-row"}`}
    >
      {!isUser && (
        <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center shrink-0 mb-1">
          <Bot className="h-4 w-4 text-primary" />
        </div>
      )}
      <div
        className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
          isUser
            ? "bg-primary text-primary-foreground rounded-br-sm"
            : "glass border-border/50 text-foreground rounded-bl-sm"
        }`}
      >
        {formatContent(msg.content)}
        <p
          className={`text-[10px] mt-1 ${isUser ? "text-primary-foreground/60 text-right" : "text-muted-foreground"}`}
        >
          {msg.timestamp.toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </p>
      </div>
    </motion.div>
  );
}

function TypingIndicator() {
  return (
    <div className="flex items-end gap-2">
      <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center shrink-0">
        <Bot className="h-4 w-4 text-primary" />
      </div>
      <div className="glass border-border/50 rounded-2xl rounded-bl-sm px-4 py-3">
        <div className="flex gap-1 items-center h-4">
          {[0, 1, 2].map((i) => (
            <motion.div
              key={i}
              className="w-1.5 h-1.5 rounded-full bg-primary/60"
              animate={{ y: [0, -4, 0] }}
              transition={{
                duration: 0.6,
                delay: i * 0.15,
                repeat: Number.POSITIVE_INFINITY,
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function AIChatTab() {
  const [messages, setMessages] = useState<Message[]>([WELCOME_MSG]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const msgCount = messages.length;

  // biome-ignore lint/correctness/useExhaustiveDependencies: scrollRef is stable ref, deps drive when to scroll
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [msgCount, isTyping]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isTyping) return;

    const userMsg: Message = {
      id: `u-${Date.now()}`,
      role: "user",
      content: trimmed,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsTyping(true);

    const delay = 900 + Math.random() * 600;
    await new Promise((resolve) => setTimeout(resolve, delay));

    const aiMsg: Message = {
      id: `a-${Date.now()}`,
      role: "assistant",
      content: getAIResponse(trimmed),
      timestamp: new Date(),
    };

    setIsTyping(false);
    setMessages((prev) => [...prev, aiMsg]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const showSuggestions = messages.length <= 1;

  return (
    <div className="flex flex-col h-[calc(100vh-72px)] max-w-2xl mx-auto">
      {/* Header */}
      <div
        className="px-4 pt-8 pb-4 shrink-0"
        style={{
          background:
            "linear-gradient(180deg, oklch(0.12 0.022 268) 0%, transparent 100%)",
        }}
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center glow-primary">
            <Sparkles className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 className="text-xl font-display font-bold text-foreground">
              StudyBot
            </h1>
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" />
              AI Study Assistant · Always here to help
            </p>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto px-4 space-y-4 pb-4"
      >
        <AnimatePresence>
          {messages.map((msg) => (
            <MessageBubble key={msg.id} msg={msg} />
          ))}
          {isTyping && (
            <motion.div
              key="typing"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <TypingIndicator />
            </motion.div>
          )}
        </AnimatePresence>

        {showSuggestions && !isTyping && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="mt-4"
          >
            <p className="text-xs text-muted-foreground mb-2 font-medium">
              Try asking:
            </p>
            <div className="flex flex-wrap gap-2">
              {SUGGESTED_QUESTIONS.map((q) => (
                <button
                  type="button"
                  key={q}
                  data-ocid="chat.secondary_button"
                  onClick={() => sendMessage(q)}
                  className="text-xs px-3 py-1.5 rounded-full border border-primary/30 bg-primary/10 text-primary hover:bg-primary/20 transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </div>

      {/* Input */}
      <div className="px-4 pb-4 shrink-0">
        <form
          onSubmit={handleSubmit}
          className="flex gap-2 items-end"
          data-ocid="chat.panel"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask StudyBot anything..."
            data-ocid="chat.input"
            disabled={isTyping}
            className="flex-1 bg-secondary/60 border border-border/50 rounded-2xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 disabled:opacity-50 transition-all"
          />
          <Button
            type="submit"
            disabled={!input.trim() || isTyping}
            data-ocid="chat.submit_button"
            className="rounded-2xl w-11 h-11 p-0 bg-primary hover:bg-primary/90 shrink-0"
          >
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </div>
    </div>
  );
}
