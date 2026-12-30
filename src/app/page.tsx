"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Heart, Music2, Music4, RotateCcw, Sparkles, Star, Volume2, VolumeX } from "lucide-react";

type Scene = "opening" | "portrait" | "memories" | "constellation" | "letter" | "wish" | "final";
const scenes: Scene[] = ["opening", "portrait", "memories", "constellation", "letter", "wish", "final"];
const memories = [
  { eyebrow: "A PLACE TO KEEP A FIRST", title: "The beginning of something lovely", note: "Replace this with the story of how you first met, or the first moment that felt different.", symbol: "✧" },
  { eyebrow: "A LITTLE MOMENT", title: "The memory that stayed", note: "Add a tiny moment only the two of you would understand. It doesn't have to be grand to matter.", symbol: "☾" },
  { eyebrow: "SOMETHING I ADMIRE", title: "One of a thousand reasons", note: "A real detail about Vaidehi goes here — a habit, a laugh, a sentence, or something she does.", symbol: "♡" },
];
const reasons = [
  "The way your smile can make an ordinary moment feel brighter.",
  "The little details that make you unmistakably you.",
  "Your own way of seeing the world — something worth celebrating.",
  "Simply because you deserve to feel appreciated, exactly as you are.",
];
const wishes = [
  "A year full of little moments worth remembering.",
  "More laughter, more courage, and beautiful surprises.",
  "Every dream you're quietly working towards coming closer.",
  "A little more magic in the ordinary days.",
];
const transition = { initial: { opacity: 0, y: 18, scale: 0.985 }, animate: { opacity: 1, y: 0, scale: 1 }, exit: { opacity: 0, y: -14, scale: 0.99 } };

function AsciiPortrait() {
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
    let particles: Array<{
      sx: number; sy: number; tx: number; ty: number;
      glyph: string; color: string; delay: number; duration: number; seed: number;
    }> = [];

    const ramp = ".,:;irsXA253hMHGS#9B&@";
    const starGlyphs = ["✦", "✧", "⋆", "✶", "·", "*"];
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

      if (ready && !finished && elapsed >= 5.95) cacheFinalPortrait();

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
            ctx.fillText(star, x, y);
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
  const [memory, setMemory] = useState(0);
  const [revealed, setRevealed] = useState<number[]>([]);
  const [letterOpen, setLetterOpen] = useState(false);
  const [wish, setWish] = useState<number | null>(null);
  const [fireworks, setFireworks] = useState(false);
  const music = useAmbientMusic();
  const sceneIndex = scenes.indexOf(scene);
  const progress = sceneIndex / (scenes.length - 1);
  const next = () => setScene(scenes[Math.min(sceneIndex + 1, scenes.length - 1)]);
  const back = () => setScene(scenes[Math.max(sceneIndex - 1, 0)]);
  const reset = () => { setScene("opening"); setMemory(0); setRevealed([]); setLetterOpen(false); setWish(null); setFireworks(false); };
  useEffect(() => { if (scene === "final") { setFireworks(true); const timer = window.setTimeout(() => setFireworks(false), 9000); return () => window.clearTimeout(timer); } }, [scene]);
  const constellation = useMemo(() => Array.from({ length: 32 }, (_, i) => ({ left: `${8 + ((i * 37) % 84)}%`, top: `${9 + ((i * 53) % 78)}%`, delay: `${(i % 9) * 0.23}s` })), []);
  return (
    <main className="experience">
      <div className="sky" aria-hidden="true" /><div className="nebula" aria-hidden="true" /><div className="grain" aria-hidden="true" />
      <header className="topbar">
        <span className="brand"><Sparkles size={15} /> A LITTLE UNIVERSE FOR VAIDEHI</span>
        <span className="chapter-label">{sceneIndex === 0 ? "A NEW YEAR SURPRISE" : `CHAPTER ${sceneIndex} OF 6`}</span>
        <button className="music-toggle" onClick={music.toggle} aria-label={music.playing ? "Mute ambient music" : "Play ambient music"}>{music.playing ? <Volume2 size={15} /> : <VolumeX size={15} />}<span>{music.playing ? "SOUND ON" : "SOUND OFF"}</span></button>
      </header>
      <div className="progress"><span style={{ width: `${progress * 100}%` }} /></div>
      <AnimatePresence mode="wait">
        <motion.section key={scene} className="screen" variants={transition} initial="initial" animate="animate" exit="exit" transition={{ duration: 0.55, ease: "easeInOut" }}>
          {scene === "opening" && <div className="center opening-scene">
            <div className="opening-orbit"><span className="orbit-ring ring-one" /><span className="orbit-ring ring-two" /><span className="orbit-star">✦</span><Heart className="orbit-heart" size={28} /></div>
            <p className="kicker">DECEMBER 31, 2026 · MADE JUST FOR YOU</p>
            <h1>Somewhere in this universe,<br /><em>there is you.</em></h1>
            <p className="copy">And tonight, I wanted to make a little universe just for you, Vaidehi.</p>
            <button className="primary" onClick={() => { void music.start(); next(); }}>Open your surprise <ArrowRight size={17} /></button>
            <p className="tiny">A little something for the girl who makes the stars feel closer ♡</p>
          </div>}
          {scene === "portrait" && <div className="center portrait-scene">
            <p className="kicker">A UNIVERSE, JUST FOR ONE PERSON</p>
            <h2>Every star found<br /><em>its place in you.</em></h2>
            <p className="copy">Watch the little lights gather. They have someone special to spell out.</p>
            <div className="portrait-frame"><div className="portrait-aura" /><AsciiPortrait /><span className="portrait-caption">A PORTRAIT WRITTEN IN LIGHT</span></div>
            <h3 className="vaidehi-name">V A I D E H I</h3>
            <p className="portrait-quote">“In a universe full of stars, you are my favourite.”</p>
            <button className="primary" onClick={next}>There's more for you <ArrowRight size={17} /></button>
            <p className="tiny">A living portrait, written in light. Demo photo only — replace with Vaidehi's photo before sharing.</p>
          </div>}
          {scene === "memories" && <div className="center">
            <p className="kicker">CHAPTER ONE · LITTLE TIME CAPSULE</p><h2>Little things can become<br /><em>the biggest memories.</em></h2>
            <p className="copy">Three little spaces, waiting for moments that belong to your story.</p>
            <div className="memory-stage">
              <div className="memory-art"><span>{memories[memory].symbol}</span><small>MEMORY NO. 0{memory + 1}</small><div className="memory-stars">✦　·　✧　·　✦</div></div>
              <p className="kicker">{memories[memory].eyebrow}</p><h3>{memories[memory].title}</h3><p className="memory-note">{memories[memory].note}</p>
              <div className="memory-nav"><button onClick={() => setMemory((memory + memories.length - 1) % memories.length)} aria-label="Previous memory"><ArrowLeft size={16} /></button><span>{memory + 1} / {memories.length}</span><button onClick={() => setMemory((memory + 1) % memories.length)} aria-label="Next memory"><ArrowRight size={16} /></button></div>
            </div>
            <button className="primary" onClick={next}>Follow the stars <ArrowRight size={17} /></button>
          </div>}
          {scene === "constellation" && <div className="center">
            <p className="kicker">CHAPTER TWO · A CONSTELLATION OF LITTLE THINGS</p><h2>Tap each star.<br /><em>Let it tell you something.</em></h2><p className="copy">Four little reminders, scattered across your sky.</p>
            <div className="constellation-map">{constellation.map((p, i) => <i key={i} style={{ left: p.left, top: p.top, animationDelay: p.delay }} />)}
              {reasons.map((reason, i) => <button key={i} className={`star-point point-${i} ${revealed.includes(i) ? "lit" : ""}`} onClick={() => setRevealed(current => current.includes(i) ? current : [...current, i])}><Star size={25} fill={revealed.includes(i) ? "currentColor" : "none"} /><span>{revealed.includes(i) ? reason : "tap to discover"}</span></button>)}
            </div>
            <p className="tiny">{revealed.length} of 4 stars discovered</p><button className="primary" disabled={revealed.length < 4} onClick={next}>A letter for you <ArrowRight size={17} /></button>
          </div>}
          {scene === "letter" && <div className="center letter-scene">
            <p className="kicker">CHAPTER THREE · SOMETHING FROM MY HEART</p><h2>A little letter,<br /><em>from me to you.</em></h2>
            <button className={`envelope ${letterOpen ? "open" : ""}`} onClick={() => setLetterOpen(value => !value)} aria-label="Open the letter"><span className="envelope-flap" /><span className="letter-paper"><Heart size={19} fill="currentColor" /><b>{letterOpen ? "For Vaidehi" : "A letter, sealed with love"}</b></span><span className="seal">♡</span></button>
            {letterOpen && <motion.article className="letter-text" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
              <p>Dear Vaidehi,</p><p>I wanted to end this year by making you something small, but full of thought. Not because a website can say everything, but because sometimes the little things are a lovely way to say: you matter to me.</p><p>I hope the year ahead brings you reasons to smile, the courage to chase what makes you happy, and moments that remind you how wonderful you are. Keep being your own kind of magic.</p><p>And maybe, when you look back on this little corner of the internet, you'll remember that someone was thinking of you and hoping your year would be beautiful.</p><p className="signature">Happy New Year, Vaidehi. ♡</p>
            </motion.article>}
            <button className="primary" disabled={!letterOpen} onClick={next}>Make a wish for 2027 <Sparkles size={17} /></button>
          </div>}
          {scene === "wish" && <div className="center">
            <p className="kicker">CHAPTER FOUR · A FRESH BEGINNING</p><h2>Choose a wish<br /><em>for the year ahead.</em></h2><p className="copy">Pick the one you'd most like the universe to send your way.</p>
            <div className="wish-list">{wishes.map((item, i) => <button className={wish === i ? "selected" : ""} key={item} onClick={() => setWish(i)}><span>0{i + 1}</span>{item}<Heart size={16} /></button>)}</div>
            <button className="primary" disabled={wish === null} onClick={next}>Send this wish to the stars <Sparkles size={17} /></button>
          </div>}
          {scene === "final" && <div className="center finale">
            <div className="firework-field" aria-hidden="true">{fireworks && Array.from({ length: 9 }, (_, i) => <i key={i} style={{ left: `${8 + (i * 31) % 84}%`, top: `${8 + (i * 19) % 64}%`, animationDelay: `${i * 0.28}s` }} />)}</div>
            <div className="final-sparkles">✦　✧　✷　♡　✧　✦</div><p className="kicker">THE NEXT CHAPTER STARTS NOW</p><h1>Happy New Year,<br /><em>Vaidehi.</em></h1>
            <div className="final-heart"><Heart fill="currentColor" /></div><p className="copy">May 2027 be kind to you. May it surprise you in the loveliest ways, bring your dreams a little closer, and give you a thousand reasons to smile.</p>
            <p className="final-wish">{wish === null ? "Here's to a beautiful year." : wishes[wish]}</p><p className="final-line">You deserve all the magic. ♡</p>
            <button className="secondary" onClick={reset}><RotateCcw size={16} /> Experience it again</button>
          </div>}
        </motion.section>
      </AnimatePresence>
      <footer className="controls">{scene !== "opening" ? <button className="back" onClick={back}><ArrowLeft size={16} /> Back</button> : <span className="footer-mark">✧</span>}<span className="made-with">made with a little extra love <Heart size={12} fill="currentColor" /></span><span className="hint">take your time</span></footer>
    </main>
  );
}
