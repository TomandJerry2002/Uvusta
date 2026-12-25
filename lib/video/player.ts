"use client";

// One small interface over the three ways an edit plays: a native <video> (local file,
// or HLS where the browser supports it), hls.js for adaptive HLS elsewhere, and the
// YouTube / Vimeo embedded players (driven through their postMessage APIs).

export interface MediaController {
  play(): void;
  pause(): void;
  seek(sec: number): void;
  setMuted(muted: boolean): void;
  currentTime(): number;
  /** Seconds; 0 until known. */
  duration(): number;
  paused(): boolean;
  destroy(): void;
}

type HlsLike = { loadSource(u: string): void; attachMedia(v: HTMLVideoElement): void; destroy(): void };

/** A <video> element playing a file URL or an HLS stream (adaptive via hls.js when needed). */
export function videoController(video: HTMLVideoElement, src: { kind: "file" | "hls"; url: string }): MediaController {
  let hls: HlsLike | null = null;
  let destroyed = false;
  const nativeHls = video.canPlayType("application/vnd.apple.mpegurl") !== "";
  if (src.kind === "file" || nativeHls) {
    if (video.getAttribute("src") !== src.url) video.src = src.url;
  } else {
    import("hls.js").then(({ default: Hls }) => {
      if (destroyed) return;
      if (Hls.isSupported()) {
        hls = new Hls({ capLevelToPlayerSize: true, startLevel: -1 }) as unknown as HlsLike;
        hls.loadSource(src.url);
        hls.attachMedia(video);
      } else video.src = src.url;
    });
  }
  return {
    play: () => void video.play()?.catch(() => {}),
    pause: () => video.pause(),
    seek: (s) => {
      try {
        video.currentTime = Math.max(0, s);
      } catch {}
    },
    setMuted: (m) => {
      video.muted = m;
    },
    currentTime: () => video.currentTime || 0,
    duration: () => (Number.isFinite(video.duration) ? video.duration : 0),
    paused: () => video.paused,
    destroy: () => {
      destroyed = true;
      hls?.destroy();
    },
  };
}

/** A YouTube or Vimeo iframe. Time and duration arrive as player events. */
export function embedController(iframe: HTMLIFrameElement, kind: "youtube" | "vimeo"): MediaController {
  let time = 0;
  let dur = 0;
  let playing = false;
  const send = (msg: unknown) => iframe.contentWindow?.postMessage(JSON.stringify(msg), "*");
  const origin = kind === "youtube" ? /youtube(-nocookie)?\.com$/ : /vimeo\.com$/;
  const onMessage = (ev: MessageEvent) => {
    if (ev.source !== iframe.contentWindow) return;
    try {
      if (!origin.test(new URL(ev.origin).hostname)) return;
    } catch {
      return;
    }
    let d: Record<string, unknown>;
    try {
      d = typeof ev.data === "string" ? JSON.parse(ev.data) : ev.data;
    } catch {
      return;
    }
    if (kind === "youtube") {
      const info = d.info as Record<string, unknown> | undefined;
      if (d.event === "infoDelivery" && info) {
        if (typeof info.currentTime === "number") time = info.currentTime;
        if (typeof info.duration === "number" && info.duration > 0) dur = info.duration;
        if (typeof info.playerState === "number") playing = info.playerState === 1;
      }
    } else {
      const data = d.data as Record<string, unknown> | undefined;
      if (d.event === "ready") ["timeupdate", "play", "pause", "ended"].forEach((e) => send({ method: "addEventListener", value: e }));
      if (d.event === "timeupdate" && data) {
        time = Number(data.seconds) || 0;
        dur = Number(data.duration) || dur;
      }
      if (d.event === "play") playing = true;
      if (d.event === "pause" || d.event === "ended") playing = false;
    }
  };
  window.addEventListener("message", onMessage);
  const hello = () => {
    if (kind === "youtube") send({ event: "listening", id: 1, channel: "widget" });
    else send({ method: "addEventListener", value: "timeupdate" });
  };
  iframe.addEventListener("load", hello);
  hello();
  const yt = (func: string, args: unknown[] = []) => send({ event: "command", func, args });
  return {
    play: () => (kind === "youtube" ? yt("playVideo") : send({ method: "play" })),
    pause: () => (kind === "youtube" ? yt("pauseVideo") : send({ method: "pause" })),
    seek: (s) => {
      time = Math.max(0, s);
      if (kind === "youtube") yt("seekTo", [time, true]);
      else send({ method: "setCurrentTime", value: time });
    },
    setMuted: (m) => (kind === "youtube" ? yt(m ? "mute" : "unMute") : send({ method: "setVolume", value: m ? 0 : 1 })),
    currentTime: () => time,
    duration: () => dur,
    paused: () => !playing,
    destroy: () => {
      window.removeEventListener("message", onMessage);
      iframe.removeEventListener("load", hello);
    },
  };
}
