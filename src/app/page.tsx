"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Heart, Music2, Music4, RotateCcw, Sparkles, Star, Volume2, VolumeX } from "lucide-react";

type Scene = "opening" | "portrait" | "constellation" | "letter" | "final";
const scenes: Scene[] = ["opening", "portrait", "constellation", "letter", "final"];
const reasons = [
  "The way your smile can make an ordinary moment feel brighter.",
  "The little details that make you unmistakably you.",
  "Your own way of seeing the world — something worth celebrating.",
  "Simply because you deserve to feel appreciated, exactly as you are.",
];
const transition = { initial: { opacity: 0, y: 18, scale: 0.985 }, animate: { opacity: 1, y: 0, scale: 1 }, exit: { opacity: 0, y: -14, scale: 0.99 } };

function AsciiPortrait({ onComplete }: { onComplete: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let raf = 0;
    let disposed = false;
    let startedAt = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let ready = false;
    let finished = false;
    let didComplete = false;
    let particles: Array<{
      sx: number; sy: number; tx: number; ty: number;
      glyph: string; color: string; delay: number; duration: number; seed: number;
    }> = [];

    const ramp = ".,:;irsXA253hMHGS#9B&@";
    const starGlyphs = ["·", "•", "·", "✧"];
    const source = new Image();
    source.crossOrigin = "anonymous";
    source.decoding = "async";
    source.src = "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&crop=faces&w=1100&h=1400&q=95";

    const portraitLayer = document.createElement("canvas");
    const portraitCtx = portraitLayer.getContext("2d");

    const clamp = (value: number) => Math.max(0, Math.min(1, value));

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(280, Math.min(660, rect.width || 420));
      height = width * 1.28;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.height = height + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      portraitLayer.width = canvas.width;
      portraitLayer.height = canvas.height;
      portraitCtx?.setTransform(dpr, 0, 0, dpr, 0, 0);
      finished = false;
    };

    const makeParticles = () => {
      if (!portraitCtx || !source.naturalWidth) return;

      // Match the real proportions of monospace glyph cells. A character is
      // roughly 0.6em wide, so the sample grid intentionally has more columns
      // than rows; this prevents the portrait from becoming sparse vertical bars.
      const fontSize = width < 390 ? 6.1 : 7.2;
      const font = fontSize + 'px "Courier New", monospace';
      ctx.font = font;
      const cellW = Math.max(3.2, ctx.measureText("M").width);
      const cellH = fontSize * 1.15;
      const cols = Math.ceil(width / cellW);
      const rows = Math.ceil(height / cellH);
      const offsetX = (width - cols * cellW) / 2;
      const offsetY = (height - rows * cellH) / 2;

      const sample = document.createElement("canvas");
      sample.width = cols;
      sample.height = rows;
      const sampleCtx = sample.getContext("2d", { willReadFrequently: true });
      if (!sampleCtx) return;

      // Crop to the frame's portrait aspect ratio, then compensate for the
      // narrow shape of characters when sampling the image into character cells.
      const frameAspect = width / height;
      const sourceAspect = source.naturalWidth / source.naturalHeight;
      let sx = 0, sy = 0, sw = source.naturalWidth, sh = source.naturalHeight;
      if (sourceAspect > frameAspect) {
        sw = source.naturalHeight * frameAspect;
        sx = (source.naturalWidth - sw) / 2;
      } else {
        sh = source.naturalWidth / frameAspect;
        sy = (source.naturalHeight - sh) / 2;
      }
      sampleCtx.drawImage(source, sx, sy, sw, sh, 0, 0, cols, rows);

      let pixels: ImageData;
      try {
        pixels = sampleCtx.getImageData(0, 0, cols, rows);
      } catch {
        ready = false;
        return;
      }

      const total = cols * rows;
      const gray = new Float32Array(total);
      const histogram = new Uint32Array(256);
      for (let i = 0; i < total; i++) {
        const p = i * 4;
        const value = Math.round(pixels.data[p] * 0.299 + pixels.data[p + 1] * 0.587 + pixels.data[p + 2] * 0.114);
        gray[i] = value;
        histogram[value]++;
      }

      const percentile = (fraction: number) => {
        const target = Math.floor(total * fraction);
        let sum = 0;
        for (let i = 0; i < histogram.length; i++) {
          sum += histogram[i];
          if (sum > target) return i;
        }
        return 255;
      };
      const low = percentile(0.025);
      const high = Math.max(low + 1, percentile(0.975));

      // Stretch the tonal range, then apply a gentle local-contrast boost.
      // Floyd–Steinberg dithering preserves eyes, hair and other fine features
      // that would otherwise vanish when an image is reduced to text.
      const work = new Float32Array(total);
      for (let i = 0; i < total; i++) {
        const normalized = clamp((gray[i] - low) / (high - low));
        work[i] = 0.035 + 0.965 * Math.pow(normalized, 0.78);
      }

      const levels = ramp.length - 1;
      const glyphIndexes = new Uint8Array(total);
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const i = y * cols + x;
          const value = clamp(work[i]);
          const quantized = Math.round(value * levels) / levels;
          const error = value - quantized;
          glyphIndexes[i] = Math.round(quantized * levels);
          if (x + 1 < cols) work[i + 1] += error * (7 / 16);
          if (y + 1 < rows) {
            if (x > 0) work[i + cols - 1] += error * (3 / 16);
            work[i + cols] += error * (5 / 16);
            if (x + 1 < cols) work[i + cols + 1] += error * (1 / 16);
          }
        }
      }

      particles = [];
      const durationMax = 5.1;
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const i = y * cols + x;
          const p = i * 4;
          const R = pixels.data[p];
          const G = pixels.data[p + 1];
          const B = pixels.data[p + 2];
          const tone = glyphIndexes[i] / levels;
          const brightness = 0.40 + 0.60 * Math.pow(tone, 0.72);

          // Give even deep shadows a visible violet ink tone; highlights move
          // toward warm white while retaining the colours of the source photo.
          const rr = Math.min(255, Math.round(66 + R * 0.44 * brightness + tone * 58));
          const gg = Math.min(255, Math.round(59 + G * 0.43 * brightness + tone * 66));
          const bb = Math.min(255, Math.round(91 + B * 0.46 * brightness + tone * 76));

          const angle = Math.random() * Math.PI * 2;
          const radius = Math.max(width, height) * (0.68 + Math.random() * 0.76);
          const tx = offsetX + (x + 0.5) * cellW;
          const ty = offsetY + (y + 0.5) * cellH;
          const seed = Math.random();
          particles.push({
            sx: tx + Math.cos(angle) * radius,
            sy: ty + Math.sin(angle) * radius,
            tx,
            ty,
            glyph: ramp[glyphIndexes[i]],
            color: "rgb(" + rr + "," + gg + "," + bb + ")",
            delay: Math.random() * 0.82,
            duration: durationMax - Math.random() * 0.48,
            seed,
          });
        }
      }

      ctx.font = font;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      portraitCtx.font = font;
      portraitCtx.textAlign = "center";
      portraitCtx.textBaseline = "middle";
      ready = true;
      finished = false;
      startedAt = performance.now();

      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        startedAt -= 7000;
      }
    };

    const cacheFinalPortrait = () => {
      if (!portraitCtx) return;
      portraitCtx.clearRect(0, 0, width, height);
      portraitCtx.font = fontForWidth(width);
      portraitCtx.textAlign = "center";
      portraitCtx.textBaseline = "middle";
      for (const p of particles) {
        portraitCtx.globalAlpha = 0.98;
        portraitCtx.fillStyle = p.color;
        portraitCtx.fillText(p.glyph, p.tx, p.ty);
      }
      portraitCtx.globalAlpha = 1;
      finished = true;
    };

    const fontForWidth = (w: number) => (w < 390 ? 6.1 : 7.2) + 'px "Courier New", monospace';

    const drawAmbientStars = (now: number) => {
      for (let i = 0; i < 30; i++) {
        const angle = i * 2.399;
        const travel = (now * 0.008 + i * 37) % (Math.max(width, height) * 1.35);
        const x = (Math.cos(angle) * travel + width * 0.5 + width * 2) % width;
        const y = (Math.sin(angle) * travel + height * 0.5 + height * 2) % height;
        ctx.globalAlpha = 0.16 + 0.38 * (0.5 + 0.5 * Math.sin(now * 0.003 + i));
        ctx.fillStyle = "#f6eaff";
        ctx.beginPath();
        ctx.arc(x, y, 0.55 + (i % 3) * 0.25, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    const draw = (now: number) => {
      if (disposed) return;
      ctx.clearRect(0, 0, width, height);
      const elapsed = (now - startedAt) / 1000;

      if (ready && !finished && elapsed >= 5.95) {
        cacheFinalPortrait();
        if (!didComplete) { didComplete = true; onComplete(); }
      }

      if (finished) {
        ctx.drawImage(portraitLayer, 0, 0, width, height);
        // The completed portrait stays crisp; only a faint light sweep and
        // tiny stars animate over it instead of redrawing thousands of glyphs.
        const sweepY = (now * 0.035) % (height + 60) - 30;
        const sweep = ctx.createLinearGradient(0, sweepY - 18, 0, sweepY + 18);
        sweep.addColorStop(0, "rgba(225,210,255,0)");
        sweep.addColorStop(0.5, "rgba(245,231,255,0.10)");
        sweep.addColorStop(1, "rgba(225,210,255,0)");
        ctx.fillStyle = sweep;
        ctx.fillRect(0, sweepY - 18, width, 36);
        ctx.globalAlpha = 0.075;
        ctx.fillStyle = "#e6dcff";
        for (let y = 1; y < height; y += 4) ctx.fillRect(0, y, width, 0.45);
        ctx.globalAlpha = 1;
      } else if (ready) {
        for (const p of particles) {
          const local = clamp((elapsed - p.delay) / p.duration);
          const eased = 1 - Math.pow(1 - local, 3);
          const dx = p.tx - p.sx;
          const dy = p.ty - p.sy;
          const distance = Math.hypot(dx, dy) || 1;
          const swirl = (1 - eased) * Math.sin(elapsed * 2.7 + p.seed * 16) * Math.min(width, height) * 0.075;
          const x = p.sx + dx * eased - (dy / distance) * swirl;
          const y = p.sy + dy * eased + (dx / distance) * swirl;
          const landed = local >= 0.93;
          const star = starGlyphs[Math.floor((p.seed * starGlyphs.length + now * 0.0017) % starGlyphs.length)];
          ctx.globalAlpha = landed ? 0.98 : 0.95;
          ctx.fillStyle = landed ? p.color : "#fff8ff";
          if (landed) {
            ctx.shadowBlur = 0;
            ctx.fillText(p.glyph, x, y);
          } else {
            ctx.shadowColor = "#fffaff";
            ctx.shadowBlur = 5;
            ctx.beginPath();\n            ctx.arc(x, y, 0.55 + p.seed * 1.05, 0, Math.PI * 2);\n            ctx.fill();\n            if (p.seed > 0.72) { ctx.globalAlpha *= 0.35; ctx.fillText(star, x + 2, y - 2); }
          }
        }
        ctx.shadowBlur = 0;
      } else {
        for (let i = 0; i < 100; i++) {
          const x = (i * 83 + now * (0.025 + (i % 5) * 0.009)) % (width + 40) - 20;
          const y = (i * 47 + now * (0.035 + (i % 7) * 0.012)) % (height + 40) - 20;
          ctx.globalAlpha = 0.25 + 0.7 * (0.5 + 0.5 * Math.sin(now * 0.004 + i));
          ctx.fillStyle = "#fff3ff";
          ctx.font = "10px monospace";
          ctx.fillText(starGlyphs[i % starGlyphs.length], x, y);
        }
        ctx.globalAlpha = 1;
      }

      drawAmbientStars(now);
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(draw);
    };

    resize();
    source.onload = () => {
      if (disposed) return;
      try {
        makeParticles();
      } catch {
        ready = false;
      }
    };
    source.onerror = () => {
      ready = false;
    };

    const handleResize = () => {
      resize();
      if (source.complete && source.naturalWidth) {
        try { makeParticles(); } catch { ready = false; }
      }
    };
    window.addEventListener("resize", handleResize);
    raf = requestAnimationFrame(draw);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      source.onload = null;
      source.onerror = null;
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  return <canvas ref={canvasRef} className="ascii-canvas" aria-label="A detailed glowing ASCII portrait assembled from stars and characters" />;
}
function useAmbientMusic() {
  const [enabled, setEnabled] = useState(true);
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef<{ context: AudioContext; oscillators: OscillatorNode[]; gains: GainNode[] } | null>(null);
  const start = useCallback(async () => {
    try {
      const AudioContextClass = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioContextClass) return;
      if (!audioRef.current) {
        const context = new AudioContextClass();
        const master = context.createGain();
        master.gain.value = 0.0001;
        master.connect(context.destination);
        const oscillators: OscillatorNode[] = [];
        const gains: GainNode[] = [];
        [174.61, 220, 261.63].forEach((frequency, index) => {
          const oscillator = context.createOscillator();
          const gain = context.createGain();
          oscillator.type = index === 1 ? "sine" : "triangle";
          oscillator.frequency.value = frequency;
          gain.gain.value = index === 0 ? 0.025 : 0.012;
          oscillator.connect(gain);
          gain.connect(master);
          oscillator.start();
          oscillators.push(oscillator);
          gains.push(gain);
        });
        audioRef.current = { context, oscillators, gains };
        (audioRef.current as typeof audioRef.current & { master?: GainNode }).master = master;
      }
      await audioRef.current.context.resume();
      const master = (audioRef.current as typeof audioRef.current & { master?: GainNode }).master;
      if (master) master.gain.setTargetAtTime(enabled ? 0.13 : 0.0001, audioRef.current.context.currentTime, 1.1);
      setPlaying(enabled);
    } catch { setPlaying(false); }
  }, [enabled]);
  const toggle = useCallback(async () => {
    if (!audioRef.current) { setEnabled(true); await start(); return; }
    const next = !enabled;
    setEnabled(next);
    const master = (audioRef.current as typeof audioRef.current & { master?: GainNode }).master;
    if (master) master.gain.setTargetAtTime(next ? 0.13 : 0.0001, audioRef.current.context.currentTime, 0.6);
    setPlaying(next);
    if (next) await audioRef.current.context.resume();
  }, [enabled, start]);
  useEffect(() => () => { audioRef.current?.oscillators.forEach(o => o.stop()); void audioRef.current?.context.close(); }, []);
  return { playing, toggle, start };
}

export default function Home() {
  const [scene, setScene] = useState<Scene>("opening");
  const [portraitPhase, setPortraitPhase] = useState<"quote" | "assembling" | "complete">("quote");
  const [revealed, setRevealed] = useState<number[]>([]);
  const [letterOpen, setLetterOpen] = useState(false);
  const [fireworks, setFireworks] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const music = useAmbientMusic();

  const sceneIndex = scenes.indexOf(scene);
  const progress = sceneIndex / (scenes.length - 1);
  const next = () => setScene(scenes[Math.min(sceneIndex + 1, scenes.length - 1)]);
  const back = () => setScene(scenes[Math.max(sceneIndex - 1, 0)]);
  const reset = () => {
    setScene("opening");
    setPortraitPhase("quote");
    setRevealed([]);
    setLetterOpen(false);
    setFireworks(false);
    setCountdown(null);
  };
  const finishPortrait = useCallback(() => setPortraitPhase("complete"), []);

  const stars = useMemo(
    () => Array.from({ length: 86 }, (_, i) => ({
      left: ((i * 47 + 9) % 100) + "%",
      top: ((i * 71 + 7) % 100) + "%",
      delay: ((i % 13) * -0.31) + "s",
      size: i % 9 === 0 ? "large" : i % 4 === 0 ? "medium" : "small",
    })),
    []
  );
  const constellation = useMemo(
    () => Array.from({ length: 42 }, (_, i) => ({
      left: (6 + ((i * 37) % 88)) + "%",
      top: (7 + ((i * 53) % 84)) + "%",
      delay: ((i % 9) * 0.23) + "s",
    })),
    []
  );

  useEffect(() => {
    if (scene !== "portrait") return;
    setPortraitPhase("quote");
    const timer = window.setTimeout(() => setPortraitPhase("assembling"), 3200);
    return () => window.clearTimeout(timer);
  }, [scene]);

  useEffect(() => {
    if (scene !== "final") return;
    setCountdown(3);
    setFireworks(false);
    const timers = [
      window.setTimeout(() => setCountdown(2), 900),
      window.setTimeout(() => setCountdown(1), 1800),
      window.setTimeout(() => { setCountdown(0); setFireworks(true); }, 2700),
      window.setTimeout(() => setFireworks(false), 13200),
    ];
    return () => timers.forEach(window.clearTimeout);
  }, [scene]);

  return (
    <main className="experience">
      <div className="sky" aria-hidden="true" />
      <div className="nebula" aria-hidden="true" />
      <div className="grain" aria-hidden="true" />
      <header className="topbar">
        <span className="brand"><Sparkles size={15} /> A LITTLE UNIVERSE FOR VAIDEHI</span>
        <span className="chapter-label">{sceneIndex === 0 ? "A NEW YEAR SURPRISE" : "CHAPTER " + sceneIndex + " OF 4"}</span>
        <button className="music-toggle" onClick={music.toggle} aria-label={music.playing ? "Mute ambient music" : "Play ambient music"}>
          {music.playing ? <Volume2 size={15} /> : <VolumeX size={15} />}
          <span>{music.playing ? "SOUND ON" : "SOUND OFF"}</span>
        </button>
      </header>
      <div className="progress"><span style={{ width: (progress * 100) + "%" }} /></div>

      <AnimatePresence mode="wait">
        <motion.section
          key={scene}
          className="screen"
          variants={transition}
          initial="initial"
          animate="animate"
          exit="exit"
          transition={{ duration: 0.65, ease: "easeInOut" }}
        >
          {scene === "opening" && (
            <div className="center opening-scene">
              <div className="opening-orbit">
                <span className="orbit-ring ring-one" />
                <span className="orbit-ring ring-two" />
                <span className="orbit-moon">☾</span>
                <Heart className="orbit-heart" size={28} />
              </div>
              <p className="kicker">A LITTLE SURPRISE · MADE JUST FOR YOU</p>
              <h1>Hey Vaidehi,<br /><em>this is for you.</em></h1>
              <p className="copy">I made a tiny universe. Take a breath, look up, and let me show you something.</p>
              <button className="primary" onClick={() => { void music.start(); next(); }}>
                Open your surprise <ArrowRight size={17} />
              </button>
              <p className="tiny">A little something for the girl who makes my world brighter ♡</p>
            </div>
          )}

          {scene === "portrait" && (
            <div className="center portrait-scene moon-scene">
              <div className="moon-starfield" aria-hidden="true">
                {stars.map((star, i) => (
                  <i key={i} className={"moon-star " + star.size} style={{ left: star.left, top: star.top, animationDelay: star.delay }} />
                ))}
                <span className="shooting-star shooting-one" />
                <span className="shooting-star shooting-two" />
                <span className="moon-glow" />
              </div>
              {portraitPhase === "quote" && (
                <motion.div
                  className="moon-quote"
                  initial={{ opacity: 0, y: 18, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -24, scale: 0.96, filter: "blur(8px)" }}
                  transition={{ duration: 1.15, ease: "easeOut" }}
                >
                  <p className="kicker">LOOK UP, VAIDEHI</p>
                  <h2>There are lots of stars in the sky…</h2>
                  <p className="moon-line">but none of them compare to <em>my moon.</em></p>
                  <div className="quote-moon">☾</div>
                </motion.div>
              )}
              {portraitPhase !== "quote" && (
                <motion.div
                  className="portrait-build"
                  key="portrait-build"
                  initial={{ opacity: 0, scale: 0.94, filter: "blur(10px)" }}
                  animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                  transition={{ duration: 1.1 }}
                >
                  <p className="kicker">AND THERE SHE IS…</p>
                  <h2 className="portrait-heading">My favourite light in the universe.</h2>
                  <div className="portrait-frame">
                    <div className="portrait-aura" />
                    <AsciiPortrait onComplete={finishPortrait} />
                    <span className="portrait-caption">A PORTRAIT WRITTEN IN LIGHT</span>
                  </div>
                  {portraitPhase === "complete" && (
                    <motion.div
                      className="portrait-finished"
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 1 }}
                    >
                      <h3 className="vaidehi-name">MY MOON · VAIDEHI</h3>
                      <p className="portrait-quote">“The whole sky can sparkle, but you will always be my brightest light.”</p>
                      <button className="primary" onClick={next}>
                        The sky has more to tell you <ArrowRight size={17} />
                      </button>
                      <p className="tiny">Demo portrait for now — replace with Vaidehi's photo before sharing.</p>
                    </motion.div>
                  )}
                </motion.div>
              )}
            </div>
          )}

          {scene === "constellation" && (
            <div className="center reasons-scene">
              <p className="kicker">A SKY FULL OF LITTLE REMINDERS</p>
              <h2>Some reasons<br /><em>you are my favourite.</em></h2>
              <p className="copy">Find the glowing stars. Each one is holding a little message for you.</p>
              <div className="constellation-map reasons-map">
                {constellation.map((p, i) => (
                  <i key={i} style={{ left: p.left, top: p.top, animationDelay: p.delay }} />
                ))}
                <svg className="constellation-lines" viewBox="0 0 560 300" aria-hidden="true">
                  <path d="M115 78 L280 44 L445 78 L405 220 L280 258 L155 220 Z" />
                  <path d="M115 78 L280 258 L445 78 M280 44 L280 258" />
                </svg>
                {reasons.map((reason, i) => (
                  <button
                    key={i}
                    className={"star-point point-" + i + (revealed.includes(i) ? " lit" : "")}
                    onClick={() => setRevealed(current => current.includes(i) ? current : [...current, i])}
                    aria-label={revealed.includes(i) ? reason : "Reveal reason " + (i + 1)}
                  >
                    <Star size={25} fill={revealed.includes(i) ? "currentColor" : "none"} />
                    <span>{revealed.includes(i) ? reason : "tap to discover"}</span>
                  </button>
                ))}
                <div className={"constellation-heart " + (revealed.length === reasons.length ? "formed" : "")}>♡</div>
              </div>
              <p className="tiny">{revealed.length} of {reasons.length} stars discovered</p>
              <button className="primary" disabled={revealed.length < reasons.length} onClick={next}>
                One last thing for you <Heart size={16} />
              </button>
            </div>
          )}

          {scene === "letter" && (
            <div className="center letter-scene">
              <p className="kicker">A LITTLE SOMETHING FROM MY HEART</p>
              <h2>A letter,<br /><em>just for you.</em></h2>
              <p className="copy">There are things that deserve more than a passing message.</p>
              <button className={"envelope " + (letterOpen ? "open" : "")} onClick={() => setLetterOpen(value => !value)} aria-label="Open the letter">
                <span className="envelope-flap" />
                <span className="letter-paper"><Heart size={19} fill="currentColor" /><b>{letterOpen ? "For Vaidehi" : "A letter, sealed with love"}</b></span>
                <span className="seal">♡</span>
              </button>
              <AnimatePresence>
                {letterOpen && (
                  <motion.article
                    className="letter-text"
                    initial={{ opacity: 0, y: 22, height: 0 }}
                    animate={{ opacity: 1, y: 0, height: "auto" }}
                    exit={{ opacity: 0, y: 10, height: 0 }}
                    transition={{ duration: 0.8 }}
                  >
                    <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.25 }}>Dear Vaidehi,</motion.p>
                    <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8 }}>There are a million stars in the sky, but somehow my eyes always search for the moon. And in my little universe, that moon is you.</motion.p>
                    <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.45 }}>I hope you never forget how special you are. I hope you keep smiling, keep dreaming, and keep becoming everything you want to be. You deserve days that feel soft, bright, and full of magic.</motion.p>
                    <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2.1 }}>Thank you for being you. This little universe is just one small way of reminding you that you matter.</motion.p>
                    <motion.p className="signature" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2.7 }}>With lots of love, always. ♡</motion.p>
                  </motion.article>
                )}
              </AnimatePresence>
              <button className="primary" disabled={!letterOpen} onClick={next}>
                Let's welcome 2027 <Sparkles size={17} />
              </button>
            </div>
          )}

          {scene === "final" && (
            <div className="center finale">
              <div className="firework-field" aria-hidden="true">
                {fireworks && Array.from({ length: 12 }, (_, i) => (
                  <i key={i} style={{ left: (6 + (i * 31) % 88) + "%", top: (6 + (i * 19) % 70) + "%", animationDelay: (i * 0.2) + "s" }} />
                ))}
              </div>
              {countdown !== null && countdown > 0 ? (
                <motion.div
                  key={countdown}
                  className="new-year-count"
                  initial={{ opacity: 0, scale: 1.8, filter: "blur(12px)" }}
                  animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                  exit={{ opacity: 0, scale: 0.5 }}
                  transition={{ duration: 0.75 }}
                >
                  <p className="kicker">A NEW CHAPTER IS ALMOST HERE</p>
                  <span>{countdown}</span>
                </motion.div>
              ) : (
                <motion.div
                  className="new-year-reveal"
                  initial={{ opacity: 0, y: 28, scale: 0.94 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 1.2, ease: "easeOut" }}
                >
                  <div className="final-sparkles">✦　✧　✷　♡　✧　✦</div>
                  <p className="kicker">A BRAND NEW CHAPTER</p>
                  <h1>Happy New Year,<br /><em>Vaidehi.</em></h1>
                  <div className="year-glow">2027</div>
                  <div className="final-heart"><Heart fill="currentColor" /></div>
                  <p className="copy">May this year bring you beautiful surprises, the courage to chase every dream, endless reasons to smile, and a little magic in every ordinary day.</p>
                  <p className="final-line">Lots of stars in the sky, but only one moon in my world. ♡</p>
                  <button className="secondary" onClick={reset}><RotateCcw size={16} /> Experience it again</button>
                </motion.div>
              )}
            </div>
          )}
        </motion.section>
      </AnimatePresence>

      <footer className="controls">
        {scene !== "opening" && scene !== "final" ? (
          <button className="back" onClick={back}><ArrowLeft size={16} /> Back</button>
        ) : <span className="footer-mark">✧</span>}
        <span className="made-with">made with a little extra love <Heart size={12} fill="currentColor" /></span>
        <span className="hint">take your time</span>
      </footer>
    </main>
  );
}
