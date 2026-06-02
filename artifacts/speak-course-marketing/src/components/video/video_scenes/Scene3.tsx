import { motion } from 'framer-motion';
import { useState, useEffect } from 'react';

export function Scene3() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 400),
      setTimeout(() => setPhase(2), 1400),
      setTimeout(() => setPhase(3), 2600),
      setTimeout(() => setPhase(4), 5000),
    ];
    return () => timers.forEach(t => clearTimeout(t));
  }, []);

  return (
    <motion.div 
      className="absolute inset-0 flex flex-col items-center justify-center z-10"
      initial={{ opacity: 0, scale: 1.05 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95, filter: 'blur(12px)' }}
      transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className="relative z-10 w-full flex flex-col items-center px-[10vw]">
        <motion.h2 
          className="text-[4.5vw] font-display font-normal text-center mb-[2vh] text-[var(--color-secondary)]"
          initial={{ opacity: 0, y: -20 }}
          animate={phase >= 1 ? { opacity: 1, y: 0 } : { opacity: 0, y: -20 }}
          transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
        >
          An honest interpretation.
        </motion.h2>
        
        <motion.p
          className="text-[2vw] text-[var(--color-text-secondary)] font-light text-center mb-[8vh] max-w-[60vw]"
          initial={{ opacity: 0 }}
          animate={phase >= 1 ? { opacity: 1 } : { opacity: 0 }}
          transition={{ duration: 1, delay: 0.3 }}
        >
          Not a grade. Not flattery. A perceptive reading of what you said—and how you said it.
        </motion.p>

        <div className="flex gap-[4vw] justify-center w-[75vw]">
          <motion.div 
            className="w-[32vw] bg-[var(--color-bg-muted)]/40 border border-white/5 rounded-2xl p-[3vw] backdrop-blur-sm"
            initial={{ opacity: 0, y: 30 }}
            animate={phase >= 2 ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
            transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
          >
            <h3 className="text-[1.8vw] font-body tracking-widest uppercase text-[var(--color-text-secondary)] mb-[2vh]">The Content</h3>
            <p className="text-[1.8vw] font-display italic text-[var(--color-secondary)] leading-relaxed">
              "You describe your career as a 'series of accidents,' yet your voice tightens when discussing your current role."
            </p>
          </motion.div>

          <motion.div 
            className="w-[32vw] bg-[var(--color-bg-muted)]/40 border border-[var(--color-accent)]/20 rounded-2xl p-[3vw] backdrop-blur-sm"
            initial={{ opacity: 0, y: 30 }}
            animate={phase >= 3 ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
            transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
          >
            <h3 className="text-[1.8vw] font-body tracking-widest uppercase text-[var(--color-accent)] mb-[2vh]">The Tells</h3>
            <div className="space-y-[1.5vh]">
              <div className="flex justify-between text-[1.4vw] font-light text-[var(--color-secondary)] border-b border-white/10 pb-[1vh]">
                <span>Pacing shift</span>
                <span className="text-[var(--color-text-muted)]">At minute 2:14</span>
              </div>
              <div className="flex justify-between text-[1.4vw] font-light text-[var(--color-secondary)] border-b border-white/10 pb-[1vh]">
                <span>Hesitation</span>
                <span className="text-[var(--color-text-muted)]">When naming goals</span>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
}