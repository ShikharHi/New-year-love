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
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let frame = 0;
    let raf = 0;
    const glyphs = " .,:;i1tfLCG08@";
    const draw = () => {
      const width = Math.min(620, Math.max(280, canvas.clientWidth));
      const height = Math.round(width * 0.72);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      const cellW = width / 66;
      const cellH = height / 29;
      ctx.font = `${Math.max(7, cellH * 0.92)}px monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (let y = 0; y < 29; y++) {
        for (let x = 0; x < 66; x++) {
          const nx = (x - 32.5) / 23;
          const ny = (y - 13.5) / 14;
          const head = (nx * nx) / 0.72 + ((ny + 0.05) * (ny + 0.05)) / 0.9 < 1;
          const hair = ((nx * nx) / 0.94 + ((ny + 0.28) * (ny + 0.28)) / 1.15 < 1) && ny < 0.58;
          const shoulders = ny > 0.48 && ny < 1.35 && Math.abs(nx) < (0.2 + (ny - 0.48) * 0.78);
          const eyeLine = ny > -0.12 && ny < 0.02 && (Math.abs(nx - 0.29) < 0.1 || Math.abs(nx + 0.29) < 0.1);
          const faceShade = head || hair || shoulders;
          if (!faceShade) continue;
          let shade = 0.35 + 0.3 * Math.sin(x * 0.31 + y * 0.17) + 0.2 * Math.cos(y * 0.45);
          if (eyeLine) shade *= 0.25;
          if (ny > 0.2 && ny < 0.34 && Math.abs(nx) < 0.23) shade *= 0.45;
          const twinkle = 0.5 + 0.5 * Math.sin(frame * 0.035 + x * 0.7 + y * 0.42);
          const char = glyphs[Math.max(0, Math.min(glyphs.length - 1, Math.floor(shade * (glyphs.length - 1))))];
          ctx.fillStyle = `rgba(${210 + Math.floor(twinkle * 35)}, ${178 + Math.floor(twinkle * 35)}, 238, ${0.28 + twinkle * 0.65})`;
          ctx.fillText(char, x * cellW + cellW / 2, y * cellH + cellH / 2);
        }
      }
      // A few drifting stars gather around the character portrait.
      for (let i = 0; i < 42; i++) {
        const x = (Math.sin(i * 91.7 + frame * 0.008) * 0.5 + 0.5) * width;
        const y = (Math.cos(i * 37.1 + frame * 0.01) * 0.5 + 0.5) * height;
        const a = 0.18 + (0.5 + 0.5 * Math.sin(frame * 0.05 + i)) * 0.55;
        ctx.fillStyle = `rgba(255, 226, 250, ${a})`;
        ctx.fillRect(x, y, 1.3, 1.3);
      }
      frame++;
      raf = requestAnimationFrame(draw);
    };
    draw();
    const resize = () => { if (canvas) { canvas.style.height = "auto"; } };
    window.addEventListener("resize", resize);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); };
  }, []);
  return <canvas ref={canvasRef} className="ascii-canvas" aria-label="A shimmering placeholder ASCII portrait for Vaidehi" />;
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
            <p className="tiny">This is a temporary illustrated ASCII placeholder. We'll replace it with an ASCII conversion of her actual photo.</p>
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
