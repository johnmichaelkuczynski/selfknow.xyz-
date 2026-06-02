import { motion } from 'framer-motion';
import { useState, useEffect } from 'react';

export function Scene5() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 600),
      setTimeout(() => setPhase(2), 1800),
      setTimeout(() => setPhase(3), 4000),
    ];
    return () => timers.forEach(t => clearTimeout(t));
  }, []);

  return (
    <motion.div 
      className="absolute inset-0 flex flex-col items-center justify-center bg-[var(--color-bg-dark)] z-10"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 1.5 }}
    >
      <motion.div 
        className="absolute inset-0 z-0"
        initial={{ opacity: 0 }}
        animate={phase >= 1 ? { opacity: 1 } : { opacity: 0 }}
        transition={{ duration: 2 }}
        style={{ background: 'radial-gradient(circle at center, rgba(212, 163, 115, 0.08) 0%, transparent 50%)' }}
      />

      <motion.div
        className="relative z-10 flex flex-col items-center"
        initial={{ scale: 0.9, opacity: 0 }}
        animate={phase >= 1 ? { scale: 1, opacity: 1 } : { scale: 0.9, opacity: 0 }}
        transition={{ duration: 1.5, ease: [0.16, 1, 0.3, 1] }}
      >
        <h1 className="text-[8vw] font-display font-normal text-[var(--color-secondary)] tracking-wide">
          Know<span className="italic text-[var(--color-accent)]">Thy</span>Self
        </h1>
        
        <motion.div 
          className="h-[1px] bg-gradient-to-r from-transparent via-[var(--color-accent)] to-transparent mt-[2vh] mb-[4vh]"
          initial={{ width: 0, opacity: 0 }}
          animate={phase >= 2 ? { width: '80%', opacity: 0.5 } : { width: 0, opacity: 0 }}
          transition={{ duration: 1.2, ease: "easeInOut" }}
        />
        
        <motion.p 
          className="text-[2.2vw] text-[var(--color-text-secondary)] font-body font-light tracking-[0.2em] uppercase"
          initial={{ opacity: 0, y: 15 }}
          animate={phase >= 2 ? { opacity: 1, y: 0 } : { opacity: 0, y: 15 }}
          transition={{ duration: 1, delay: 0.4 }}
        >
          Voice-Powered Self-Knowledge
        </motion.p>
      </motion.div>
    </motion.div>
  );
}