import { Toaster } from "@/components/ui/sonner";
import {
  BarChart2,
  BookOpen,
  CalendarDays,
  Home,
  MessageSquare,
  Moon,
  Music2,
  Sun,
  Timer,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import AIChatTab from "./components/AIChatTab";
import CalendarTab from "./components/CalendarTab";
import HomeTab from "./components/HomeTab";
import MusicTab from "./components/MusicTab";
import PlannerTab from "./components/PlannerTab";
import ProgressTab from "./components/ProgressTab";
import TimerTab from "./components/TimerTab";
import { useTheme } from "./hooks/useTheme";

type Tab =
  | "home"
  | "timer"
  | "planner"
  | "calendar"
  | "progress"
  | "music"
  | "chat";

const STREAMS = [
  {
    id: "lofi",
    label: "Lofi Hip Hop",
    emoji: "🎵",
    baseUrl: "https://www.youtube.com/embed/jfKfPfyJRdk",
    description: "Chill beats to relax/study to",
  },
  {
    id: "chillhop",
    label: "Chillhop",
    emoji: "☕",
    baseUrl: "https://www.youtube.com/embed/7NOSDKb0HlU",
    description: "Jazzy & mellow instrumentals",
  },
  {
    id: "jazz",
    label: "Jazz Lofi",
    emoji: "🎷",
    baseUrl: "https://www.youtube.com/embed/HuFYqnbVbzY",
    description: "Smooth jazz for deep focus",
  },
  {
    id: "ambient",
    label: "Ambient Study",
    emoji: "🌊",
    baseUrl: "https://www.youtube.com/embed/sjkrrmBnpGE",
    description: "Ambient soundscapes for deep focus",
  },
  {
    id: "deepfocus",
    label: "Deep Focus",
    emoji: "🧘",
    baseUrl: "https://www.youtube.com/embed/WPni755-Krg",
    description: "Minimalist beats for intense study",
  },
];

const NAV_ITEMS: {
  id: Tab;
  label: string;
  Icon: React.FC<{ className?: string }>;
}[] = [
  { id: "home", label: "Home", Icon: Home },
  { id: "timer", label: "Timer", Icon: Timer },
  { id: "planner", label: "Planner", Icon: BookOpen },
  { id: "calendar", label: "Calendar", Icon: CalendarDays },
  { id: "progress", label: "Progress", Icon: BarChart2 },
  { id: "music", label: "Music", Icon: Music2 },
  { id: "chat", label: "AI Chat", Icon: MessageSquare },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>("home");
  const [activeStreamId, setActiveStreamId] = useState(STREAMS[0].id);
  const [isPlaying, setIsPlaying] = useState(false);
  const iframeKey = useRef(0);
  const [iframeSrc, setIframeSrc] = useState("");
  const { theme, toggle } = useTheme();

  const activeStream =
    STREAMS.find((s) => s.id === activeStreamId) ?? STREAMS[0];

  useEffect(() => {
    if (isPlaying) {
      iframeKey.current += 1;
      setIframeSrc(
        `${activeStream.baseUrl}?autoplay=1&enablejsapi=1&origin=${encodeURIComponent(window.location.origin)}`,
      );
    } else {
      setIframeSrc("");
    }
  }, [isPlaying, activeStream.baseUrl]);

  useEffect(() => {
    if (isPlaying && "mediaSession" in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: activeStream.label,
        artist: "StudyFlow Lofi",
        album: "Focus Music",
      });
      navigator.mediaSession.playbackState = "playing";
    } else if (!isPlaying && "mediaSession" in navigator) {
      navigator.mediaSession.playbackState = "paused";
    }
  }, [isPlaying, activeStream]);

  const handleSetActiveStreamId = useCallback((id: string) => {
    setActiveStreamId(id);
  }, []);

  const handleSetIsPlaying = useCallback((v: boolean) => {
    setIsPlaying(v);
  }, []);

  const bgGradient =
    theme === "light"
      ? "radial-gradient(ellipse 80% 60% at 50% -10%, oklch(0.75 0.08 290 / 0.15) 0%, transparent 70%), radial-gradient(ellipse 60% 50% at 80% 80%, oklch(0.78 0.06 260 / 0.1) 0%, transparent 60%), oklch(0.97 0.008 268)"
      : "radial-gradient(ellipse 80% 60% at 50% -10%, oklch(0.25 0.08 290 / 0.35) 0%, transparent 70%), radial-gradient(ellipse 60% 50% at 80% 80%, oklch(0.22 0.06 260 / 0.25) 0%, transparent 60%), oklch(0.12 0.022 268)";

  return (
    <div className="min-h-screen bg-background flex flex-col relative overflow-hidden">
      <div
        className="fixed inset-0 pointer-events-none"
        style={{ background: bgGradient }}
      />
      {iframeSrc && (
        <div
          style={{
            position: "fixed",
            width: "1px",
            height: "1px",
            top: "-100px",
            left: "-100px",
            opacity: 0,
            pointerEvents: "none",
            zIndex: -1,
          }}
        >
          <iframe
            key={iframeKey.current}
            src={iframeSrc}
            title="Background Music"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            style={{ width: "1px", height: "1px", border: 0 }}
          />
        </div>
      )}
      <main className="flex-1 relative z-10 overflow-y-auto pb-28">
        {activeTab === "home" && (
          <HomeTab onNavigateToTimer={() => setActiveTab("timer")} />
        )}
        {activeTab === "timer" && <TimerTab />}
        {activeTab === "planner" && <PlannerTab />}
        {activeTab === "calendar" && <CalendarTab />}
        {activeTab === "progress" && <ProgressTab />}
        {activeTab === "music" && (
          <MusicTab
            activeStreamId={activeStreamId}
            setActiveStreamId={handleSetActiveStreamId}
            isPlaying={isPlaying}
            setIsPlaying={handleSetIsPlaying}
            streams={STREAMS}
          />
        )}
        {activeTab === "chat" && <AIChatTab />}
      </main>
      <nav
        className="fixed bottom-0 left-0 right-0 z-50 glass border-t border-border/50"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="flex items-center px-1 py-1 overflow-x-auto gap-0.5">
          <div className="flex items-center justify-around flex-1 gap-0.5">
            {NAV_ITEMS.map(({ id, label, Icon }) => (
              <button
                type="button"
                key={id}
                data-ocid={`nav.${id}.tab`}
                onClick={() => setActiveTab(id)}
                className={`flex flex-col items-center gap-0.5 px-3 py-2 rounded-xl transition-all duration-200 min-w-[52px] ${
                  activeTab === id
                    ? "text-primary bg-primary/10"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/40"
                }`}
              >
                <Icon
                  className={`h-5 w-5 transition-transform duration-200 ${
                    activeTab === id ? "scale-110" : ""
                  }`}
                />
                <span className="text-[10px] font-medium tracking-wide whitespace-nowrap">
                  {label}
                </span>
              </button>
            ))}
          </div>
          <button
            type="button"
            data-ocid="theme.toggle"
            onClick={toggle}
            className="flex flex-col items-center gap-0.5 px-3 py-2 rounded-xl transition-all duration-200 min-w-[52px] text-muted-foreground hover:text-foreground hover:bg-muted/40"
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
          >
            {theme === "dark" ? (
              <Sun className="h-5 w-5" />
            ) : (
              <Moon className="h-5 w-5" />
            )}
            <span className="text-[10px] font-medium tracking-wide whitespace-nowrap">
              {theme === "dark" ? "Light" : "Dark"}
            </span>
          </button>
        </div>
      </nav>
      <div
        className="fixed bottom-0 left-0 right-0 z-40 pointer-events-none flex justify-center"
        style={{ bottom: "68px" }}
      >
        <span className="text-[10px] text-muted-foreground/40 select-none">
          © {new Date().getFullYear()} Built with ♥ using{" "}
          <a
            href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`}
            className="underline pointer-events-auto"
            target="_blank"
            rel="noopener noreferrer"
          >
            caffeine.ai
          </a>
        </span>
      </div>
      <Toaster position="top-center" richColors />
    </div>
  );
}
