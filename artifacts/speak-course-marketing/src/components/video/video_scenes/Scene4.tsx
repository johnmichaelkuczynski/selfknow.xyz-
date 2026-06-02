import { motion } from 'framer-motion';
import { useState, useEffect } from 'react';

export function Scene4() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 400),
      setTimeout(() => setPhase(2), 1500),
      setTimeout(() => setPhase(3), 2800),
      setTimeout(() => setPhase(4), 4500),
    ];
    return () => timers.forEach(t => clearTimeout(t));
  }, []);

  return (
    <motion.div 
      className="absolute inset-0 flex flex-col items-center justify-center px-[10vw] z-10"
      initial={{ opacity: 0, filter: 'blur(10px)' }}
      animate={{ opacity: 1, filter: 'blur(0px)' }}
      exit={{ opacity: 0, y: '-10vh', filter: 'blur(15px)' }}
      transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
    >
      <motion.img 
        src={`${import.meta.env.BASE_URL}images/mind-map.png`}
        className="absolute inset-0 w-full h-full object-cover mix-blend-screen opacity-10 z-0"
        initial={{ opacity: 0, scale: 1.1 }}
        animate={phase >= 1 ? { opacity: 0.15, scale: 1 } : { opacity: 0, scale: 1.1 }}
        transition={{ duration: 2, ease: "easeOut" }}
      />

      <div className="relative z-10 text-center w-full">
        <motion.h2 
          className="text-[2.2vw] font-body font-light text-[var(--color-text-secondary)] mb-[4vh] tracking-widest uppercase"
          initial={{ opacity: 0, y: 10 }}
          animate={phase >= 1 ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
          transition={{ duration: 1 }}
        >
          Across Four Weeks
        </motion.h2>

        <motion.div 
          className="text-[6vw] font-display text-[var(--color-secondary)] leading-tight mb-[4vh]"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={phase >= 2 ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.95 }}
          transition={{ duration: 1.5, ease: [0.16, 1, 0.3, 1] }}
        >
          A cumulative <span className="italic text-[var(--color-accent)]">self-portrait.</span>
        </motion.div>

        <motion.div
          className="bg-[var(--color-bg-muted)]/50 border border-white/10 rounded-2xl p-[3vw] backdrop-blur-md max-w-[60vw] mx-auto mt-[4vh]"
          initial={{ opacity: 0, y: 30 }}
          animate={phase >= 3 ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
          transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="text-[1.4vw] text-[var(--color-text-muted)] font-body tracking-widest uppercase mb-[2vh]">
            Capstone Revelation
          </div>
          <div className="text-[2.8vw] font-display font-normal text-[var(--color-text-primary)] leading-snug">
            Your primary inner conflict is between <span className="text-[var(--color-accent)]">Autonomy</span> and <span className="text-[var(--color-accent)]">Belonging</span>.
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}