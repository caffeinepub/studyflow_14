export function playAlarm() {
  try {
    const ctx = new AudioContext();
    const beepCount = 3;
    const beepDuration = 0.2;
    const gapDuration = 0.15;

    for (let i = 0; i < beepCount; i++) {
      const startTime = ctx.currentTime + i * (beepDuration + gapDuration);

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.type = "sine";
      osc.frequency.setValueAtTime(880, startTime);

      gain.gain.setValueAtTime(0, startTime);
      gain.gain.linearRampToValueAtTime(0.6, startTime + 0.01);
      gain.gain.setValueAtTime(0.6, startTime + beepDuration - 0.04);
      gain.gain.linearRampToValueAtTime(0, startTime + beepDuration);

      osc.start(startTime);
      osc.stop(startTime + beepDuration);

      const capturedI = i;
      osc.onended = () => {
        gain.disconnect();
        osc.disconnect();
        if (capturedI === beepCount - 1) {
          setTimeout(() => ctx.close(), 100);
        }
      };
    }
  } catch (_e) {
    // Web Audio API not available
  }
}

export async function requestNotificationPermission() {
  if ("Notification" in window && Notification.permission === "default") {
    await Notification.requestPermission();
  }
}

export function sendNotification(title: string, body: string) {
  if ("Notification" in window && Notification.permission === "granted") {
    new Notification(title, {
      body,
      icon: "/icon-192.png",
    });
  }
}
