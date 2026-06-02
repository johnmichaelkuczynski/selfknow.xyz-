import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';

export function Scene5() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 500),
      setTimeout(() => setPhase(2), 1500),
      setTimeout(() => setPhase(3), 2800),
    ];
    return () => timers.forEach(t => clearTimeout(t));
  }, []);

  return (
    <motion.div 
      className="absolute inset-0 flex flex-col items-center justify-center z-10"
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 1.05, filter: "blur(10px)" }}
      transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
    >
      <motion.p 
        className="text-[var(--color-primary)] uppercase tracking-[0.3em] text-sm mb-8 font-semibold"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: phase >= 1 ? 1 : 0, y: phase >= 1 ? 0 : -20 }}
        transition={{ duration: 0.8 }}
      >
        The Capstone
      </motion.p>

      <div className="relative text-center">
        <motion.div
          className="absolute inset-0 bg-[var(--color-secondary)]/10 blur-[80px] rounded-full"
          animate={{ scale: [1, 1.2, 1], opacity: [0.5, 0.8, 0.5] }}
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
        />
        
        <motion.h2 
          className="text-[4.5vw] font-display font-medium text-[var(--color-text-primary)] leading-tight relative z-10"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: phase >= 2 ? 1 : 0, y: phase >= 2 ? 0 : 20 }}
          transition={{ duration: 1 }}
        >
          Naming Your<br/>
          <span className="italic text-[var(--color-secondary)]">Primary Inner Conflict</span>
        </motion.h2>
      </div>

      <motion.div 
        className="mt-16 max-w-2xl text-center"
        initial={{ opacity: 0 }}
        animate={{ opacity: phase >= 3 ? 1 : 0 }}
        transition={{ duration: 1 }}
      >
        <p className="text-[1.5vw] text-[var(--color-text-secondary)] font-light">
          A final synthesis of your patterns, tensions, and truths. The clarity that only comes from speaking it out loud.
        </p>
      </motion.div>
    </motion.div>
  );
}