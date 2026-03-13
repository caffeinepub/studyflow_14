import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { Brain, Info, Music2, Pause, Play, Radio, Volume2 } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";

interface Stream {
  id: string;
  label: string;
  emoji: string;
  baseUrl: string;
  description: string;
}

interface MusicTabProps {
  activeStreamId: string;
  setActiveStreamId: (id: string) => void;
  isPlaying: boolean;
  setIsPlaying: (v: boolean) => void;
  streams: Stream[];
}

const TIPS = [
  "Keep volume low — music should be background, not distraction",
  "Lofi works best for reading and writing tasks",
  "Use headphones to minimize external distractions",
  "Music continues playing when you switch tabs or lock your screen",
];

function BinauralBeatSection() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(50);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const leftOscRef = useRef<OscillatorNode | null>(null);
  const rightOscRef = useRef<OscillatorNode | null>(null);
  const gainRef = useRef<GainNode | null>(null);

  const startBinaural = () => {
    const ctx = new AudioContext();
    audioCtxRef.current = ctx;
    const merger = ctx.createChannelMerger(2);
    const gainNode = ctx.createGain();
    gainNode.gain.value = volume / 100;
    gainRef.current = gainNode;

    const leftOsc = ctx.createOscillator();
    leftOsc.type = "sine";
    leftOsc.frequency.value = 200;
    const leftGain = ctx.createGain();
    leftGain.gain.value = 1;
    leftOsc.connect(leftGain);
    leftGain.connect(merger, 0, 0);
    leftOscRef.current = leftOsc;

    const rightOsc = ctx.createOscillator();
    rightOsc.type = "sine";
    rightOsc.frequency.value = 240;
    const rightGain = ctx.createGain();
    rightGain.gain.value = 1;
    rightOsc.connect(rightGain);
    rightGain.connect(merger, 0, 1);
    rightOscRef.current = rightOsc;

    merger.connect(gainNode);
    gainNode.connect(ctx.destination);

    leftOsc.start();
    rightOsc.start();
    setIsPlaying(true);
  };

  const stopBinaural = () => {
    leftOscRef.current?.stop();
    rightOscRef.current?.stop();
    audioCtxRef.current?.close();
    audioCtxRef.current = null;
    leftOscRef.current = null;
    rightOscRef.current = null;
    gainRef.current = null;
    setIsPlaying(false);
  };

  const toggleBinaural = () => {
    if (isPlaying) stopBinaural();
    else startBinaural();
  };

  useEffect(() => {
    if (gainRef.current) {
      gainRef.current.gain.value = volume / 100;
    }
  }, [volume]);

  useEffect(() => {
    return () => {
      leftOscRef.current?.stop();
      rightOscRef.current?.stop();
      audioCtxRef.current?.close();
    };
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.25 }}
    >
      <Card
        className="border-primary/20 overflow-hidden"
        style={{
          background:
            "linear-gradient(135deg, oklch(0.17 0.05 220 / 0.95) 0%, oklch(0.14 0.04 270 / 0.95) 100%)",
        }}
      >
        <CardContent className="p-5 space-y-4">
          <div className="flex items-start gap-3">
            <div
              className="w-11 h-11 rounded-full flex items-center justify-center shrink-0 transition-all duration-500"
              style={{
                background: isPlaying
                  ? "oklch(0.63 0.19 200 / 0.35)"
                  : "oklch(0.63 0.19 200 / 0.12)",
                boxShadow: isPlaying
                  ? "0 0 20px oklch(0.63 0.19 200 / 0.4)"
                  : "none",
                animation: isPlaying ? "pulse 2s infinite" : "none",
              }}
            >
              <Brain
                className="h-5 w-5"
                style={{ color: "oklch(0.75 0.16 200)" }}
              />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <p
                  className="font-semibold text-base"
                  style={{ color: "oklch(0.88 0.10 200)" }}
                >
                  40Hz Binaural Beat
                </p>
                <Badge
                  variant="outline"
                  className="text-xs"
                  style={{
                    borderColor: "oklch(0.63 0.19 200 / 0.4)",
                    color: "oklch(0.75 0.16 200)",
                  }}
                >
                  Gamma Wave
                </Badge>
                {isPlaying && (
                  <Badge
                    className="text-xs"
                    style={{
                      background: "oklch(0.63 0.19 200 / 0.25)",
                      color: "oklch(0.88 0.10 200)",
                    }}
                  >
                    <Radio className="h-2.5 w-2.5 mr-1 animate-pulse" />
                    Active
                  </Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                40Hz gamma waves may enhance focus and neural activity.
              </p>
            </div>
          </div>

          <div
            className="rounded-lg px-3 py-2 flex items-center gap-2"
            style={{
              background: "oklch(0.72 0.16 55 / 0.1)",
              border: "1px solid oklch(0.72 0.16 55 / 0.3)",
            }}
          >
            <span className="text-sm">🎧</span>
            <p className="text-xs" style={{ color: "oklch(0.82 0.12 55)" }}>
              Use stereo headphones for the binaural effect to work
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Volume2 className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="text-xs text-muted-foreground">Volume</span>
              </div>
              <span
                className="text-xs font-mono"
                style={{ color: "oklch(0.75 0.16 200)" }}
              >
                {volume}%
              </span>
            </div>
            <Slider
              data-ocid="music.binaural.volume.input"
              value={[volume]}
              min={0}
              max={100}
              step={1}
              onValueChange={([v]) => setVolume(v)}
              className="w-full"
            />
          </div>

          <Button
            data-ocid="music.binaural.toggle"
            onClick={toggleBinaural}
            className="w-full gap-2 font-semibold transition-all duration-300"
            style={{
              background: isPlaying
                ? "oklch(0.45 0.16 0 / 0.3)"
                : "linear-gradient(135deg, oklch(0.55 0.18 200) 0%, oklch(0.48 0.20 220) 100%)",
              border: isPlaying ? "1px solid oklch(0.63 0.18 0 / 0.5)" : "none",
              color: isPlaying ? "oklch(0.80 0.14 0)" : "white",
            }}
          >
            {isPlaying ? (
              <>
                <Pause className="h-4 w-4" /> Stop Binaural Beat
              </>
            ) : (
              <>
                <Play className="h-4 w-4" /> Start 40Hz Session
              </>
            )}
          </Button>

          <p className="text-[11px] text-muted-foreground/70 leading-relaxed text-center">
            Left ear: 200Hz · Right ear: 240Hz · Brain perceives 40Hz gamma
            frequency
          </p>
        </CardContent>
      </Card>
    </motion.div>
  );
}

export default function MusicTab({
  activeStreamId,
  setActiveStreamId,
  isPlaying,
  setIsPlaying,
  streams,
}: MusicTabProps) {
  const activeStream =
    streams.find((s) => s.id === activeStreamId) ?? streams[0];

  return (
    <div className="max-w-2xl mx-auto px-4 pt-8 pb-4 space-y-5">
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="text-2xl font-display font-700 text-foreground">
          Focus Music
        </h1>
        <p className="text-sm text-muted-foreground">
          Lofi streams + 40Hz binaural beats for deep focus
        </p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <Card
          className="border-primary/20 overflow-hidden"
          style={{
            background:
              "linear-gradient(135deg, oklch(0.20 0.045 290 / 0.9) 0%, oklch(0.16 0.04 220 / 0.9) 100%)",
          }}
        >
          <CardContent className="p-5">
            <div className="flex items-center gap-3 mb-4">
              <div
                className={`w-12 h-12 rounded-full flex items-center justify-center transition-all duration-300 ${
                  isPlaying ? "bg-primary/30" : "bg-primary/10"
                }`}
              >
                <Music2
                  className={`h-6 w-6 text-primary ${isPlaying ? "animate-pulse" : ""}`}
                />
              </div>
              <div className="flex-1">
                <p className="text-xs text-primary font-medium uppercase tracking-wider">
                  Now Playing
                </p>
                <p className="font-semibold text-foreground text-lg">
                  {activeStream.emoji} {activeStream.label}
                </p>
                <p className="text-xs text-muted-foreground">
                  {activeStream.description}
                </p>
              </div>
              {isPlaying && (
                <Badge
                  variant="outline"
                  className="border-primary/30 text-primary text-xs"
                >
                  <Radio className="h-3 w-3 mr-1 animate-pulse" />
                  Live
                </Badge>
              )}
            </div>
            <Button
              data-ocid="music.toggle"
              onClick={() => setIsPlaying(!isPlaying)}
              className={`w-full gap-2 text-sm font-semibold transition-all duration-300 ${
                isPlaying
                  ? "bg-destructive/20 border border-destructive/40 text-destructive hover:bg-destructive/30"
                  : "bg-primary text-primary-foreground hover:bg-primary/90"
              }`}
            >
              {isPlaying ? (
                <>
                  <Pause className="h-4 w-4" /> Stop Music
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" /> Play Music
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
      >
        <p className="text-xs uppercase tracking-wider text-muted-foreground mb-2">
          🎵 Lofi Streams
        </p>
        <div className="grid grid-cols-3 gap-2">
          {streams.map((stream) => (
            <button
              type="button"
              key={stream.id}
              data-ocid={`music.${stream.id}.button`}
              onClick={() => setActiveStreamId(stream.id)}
              className={`flex flex-col items-center gap-2 p-3 rounded-xl text-sm font-medium transition-all duration-200 border ${
                activeStreamId === stream.id
                  ? "bg-primary/20 border-primary/40 text-primary scale-105"
                  : "bg-secondary/40 border-border/30 text-muted-foreground hover:border-border hover:text-foreground"
              }`}
            >
              <span className="text-2xl">{stream.emoji}</span>
              <span className="text-xs text-center leading-tight">
                {stream.label}
              </span>
            </button>
          ))}
        </div>
      </motion.div>

      <div className="flex items-center gap-3">
        <div className="flex-1 h-px bg-border/30" />
        <span className="text-xs text-muted-foreground/60 uppercase tracking-wider">
          Brain Entrainment
        </span>
        <div className="flex-1 h-px bg-border/30" />
      </div>

      <BinauralBeatSection />

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <Card
          className="border-primary/10"
          style={{
            background:
              "linear-gradient(135deg, oklch(0.18 0.04 160 / 0.5) 0%, oklch(0.15 0.02 268 / 0.6) 100%)",
          }}
        >
          <CardContent className="p-4 flex items-start gap-3">
            <span className="text-xl mt-0.5">🎧</span>
            <div>
              <p className="text-sm font-medium text-foreground mb-1">
                Background Playback Active
              </p>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Lofi music keeps playing when you switch to other tabs. On
                mobile, it continues when your screen locks too.
              </p>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.35 }}
      >
        <Card className="glass border-border/50">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">
              🎵 Tips for focus music
            </p>
            <ul className="space-y-1.5">
              {TIPS.map((tip) => (
                <li
                  key={tip}
                  className="text-xs text-muted-foreground flex items-start gap-2"
                >
                  <span className="text-primary mt-0.5">•</span>
                  {tip}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </motion.div>

      <div className="flex items-start gap-2 px-1">
        <Info className="h-4 w-4 text-muted-foreground/60 shrink-0 mt-0.5" />
        <p className="text-xs text-muted-foreground/70 leading-relaxed">
          Uses YouTube embed — browser may require interaction before autoplay.
          If music doesn't start, tap Play again.
        </p>
      </div>
    </div>
  );
}
