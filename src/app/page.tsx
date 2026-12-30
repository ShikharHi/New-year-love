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
    let start = performance.now();
    let cells: Array<{x:number;y:number;ch:string;color:string;alpha:number;hair:number;lower:number;seed:number}> = [];
    let image: HTMLImageElement | null = null;
    const ramp = "  .,:;irsXA253hMHGS#9B&@";
    const source = new Image();
    source.crossOrigin = "anonymous";
    source.src = "https://images.unsplash.com/photo-1785273751809-f50baa9f6e0c?auto=format&fit=crop&crop=faces&w=900&h=900&q=85";

    const build = () => {
      if (!image) return;
      const cols = 76;
      const rows = 90;
      const off = document.createElement("canvas");
      off.width = cols;
      off.height = rows;
      const octx = off.getContext("2d", {willReadFrequently:true});
      if (!octx) return;
      // Cover-crop to a portrait frame without stretching the source.
      const scale = Math.max(cols / image.width, rows / image.height);
      const sw = cols / scale, sh = rows / scale;
      octx.drawImage(image, (image.width-sw)/2, (image.height-sh)/2, sw, sh, 0, 0, cols, rows);
      const data = octx.getImageData(0,0,cols,rows).data;
      const lum = (x:number,y:number) => {
        const i=(Math.max(0,Math.min(rows-1,y))*cols+Math.max(0,Math.min(cols-1,x)))*4;
        return (data[i]*.299+data[i+1]*.587+data[i+2]*.114)/255;
      };
      const values:number[]=[];
      for(let y=0;y<rows;y++) for(let x=0;x<cols;x++) values.push(lum(x,y));
      values.sort((a,b)=>a-b);
      const lo=values[Math.floor(values.length*.035)]||0;
      const hi=values[Math.floor(values.length*.965]||1;
      cells=[];
      for(let y=0;y<rows;y++) for(let x=0;x<cols;x++){
        const i=(y*cols+x)*4;
        const base=lum(x,y);
        let local=0,n=0;
        for(let yy=-2;yy<=2;yy++) for(let xx=-3;xx<=3;xx++){local+=lum(x+xx,y+yy);n++;}
        const contrast=Math.max(0,Math.min(1,(base+(base-local/n)*1.4-lo)/(hi-lo||1)));
        const idx=Math.max(0,Math.min(ramp.length-1,Math.round(contrast*(ramp.length-1))));
        const edge=Math.min(x,cols-1-x,y,rows-1-y);
        const feather=Math.min(1,edge/7);
        const R=data[i],G=data[i+1],B=data[i+2];
        const shade=.34+.66*contrast;
        const hair=(y<rows*.58 && (x<cols*.2||x>cols*.8))?1:0;
        cells.push({
          x,y,ch:ramp[idx],
          color:`rgb(${Math.round(R*shade)},${Math.round(G*shade)},${Math.round(B*shade)})`,
          alpha:feather*(.58+contrast*.42),hair,
          lower:Math.max(0,(y/rows-.48)/.52),
          seed:Math.sin(x*127.1+y*311.7)*43758.5453%1
        });
      }
    };
    source.onload=()=>{image=source;try{build();}catch{cells=[];}};
    source.onerror=()=>{cells=[];};
    const render=(now:number)=>{
      if(disposed)return;
      const width=Math.min(640,Math.max(290,canvas.clientWidth||480));
      const height=width*1.18;
      const dpr=Math.min(window.devicePixelRatio||1,2);
      if(canvas.width!==Math.round(width*dpr)||canvas.height!==Math.round(height*dpr)){
        canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
      }
      ctx.setTransform(dpr,0,0,dpr,0,0);
      ctx.clearRect(0,0,width,height);
      const t=(now-start)/1000;
      const cols=76,rows=90,cellW=width/cols,cellH=height/rows;
      const reveal=Math.min(1,Math.max(0,(t-.25)/3.4));
      ctx.textAlign="center";ctx.textBaseline="middle";
      ctx.font=`bold ${Math.max(4.8,cellH*.94)}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      const breath=Math.sin(t*1.35)*1.35;
      for(const c of cells){
        const delay=.15+(Math.hypot((c.x-38)/42,(c.y-35)/55))*.65;
        const progress=Math.min(1,Math.max(0,(t-delay)/.72));
        if(progress<=0)continue;
        const scramble="!<>-_\\\\/[]{}=+*^?#%@$&01";
        const ch=progress<1?scramble[Math.floor(t*32+c.seed*100+scramble.length)%scramble.length]:c.ch;
        let x=(c.x+.5)*cellW;
        let y=(c.y+.5)*cellH;
        y-=breath*c.lower;
        // Fine, independent strand movement on the outer hair silhouette.
        if(c.hair){const gust=Math.sin(t*.8+c.x*.17+c.y*.05)*1.15;x+=gust*(c.x<20?-1:1);}
        const alpha=c.alpha*(progress<1?progress:1);
        ctx.globalAlpha=alpha;
        ctx.fillStyle=c.color;
        ctx.fillText(ch,x,y);
      }
      // A natural blink-like eyelid sweep at the approximate eye line.
      const blinkPhase=(t%5.1);
      if(blinkPhase<.16){
        const amount=Math.sin((blinkPhase/.16)*Math.PI);
        ctx.globalAlpha=.55*amount;
        ctx.fillStyle="#17101f";
        ctx.fillRect(width*.36,height*.37,width*.28,Math.max(1,height*.012));
      }
      // Character bloom is rendered at reduced resolution for mobile performance.
      ctx.globalAlpha=1;
      const glow=ctx.getImageData(0,0,canvas.width,canvas.height);
      const bloom=document.createElement("canvas");
      bloom.width=Math.max(1,Math.round(canvas.width/5));
      bloom.height=Math.max(1,Math.round(canvas.height/5));
      const bctx=bloom.getContext("2d");
      if(bctx){
        const temp=document.createElement("canvas");temp.width=canvas.width;temp.height=canvas.height;
        temp.getContext("2d")?.putImageData(glow,0,0);
        bctx.filter="blur(3px)";
        bctx.drawImage(temp,0,0,bloom.width,bloom.height);
        ctx.save();ctx.globalCompositeOperation="screen";ctx.globalAlpha=.28;ctx.filter="blur(5px)";
        ctx.drawImage(bloom,0,0,width,height);ctx.restore();
      }
      // Floating dust and little cursor-independent twinkles.
      for(let i=0;i<32;i++){
        const x=(Math.sin(i*91.7+t*.32)*.5+.5)*width;
        const y=(Math.cos(i*37.1+t*.25)*.5+.5)*height;
        ctx.globalAlpha=.18+.5*(.5+.5*Math.sin(t*2+i));
        ctx.fillStyle="#f4dfff";ctx.fillRect(x,y,1.2,1.2);
      }
      ctx.globalAlpha=1;
      raf=requestAnimationFrame(render);
    };
    raf=requestAnimationFrame(render);
    return ()=>{disposed=true;cancelAnimationFrame(raf);source.onload=null;source.onerror=null;};
  },[]);
  return <canvas ref={canvasRef} className="ascii-canvas" aria-label="Animated, photo-derived ASCII portrait with glowing characters, breathing motion and blinking effect" />;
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
