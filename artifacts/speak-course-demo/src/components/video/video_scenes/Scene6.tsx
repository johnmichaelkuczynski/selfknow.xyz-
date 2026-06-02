import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';

export function Scene6() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 500),
      setTimeout(() => setPhase(2), 1500),
    ];
    return () => timers.forEach(t => clearTimeout(t));
  }, []);

  return (
    <motion.div 
      className="absolute inset-0 flex flex-col items-center justify-center z-10"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 1 }}
    >
      <div className="relative z-20 flex flex-col items-center">
        <motion.h2 
          className="text-[6vw] font-medium tracking-tight text-[var(--color-text-primary)] leading-tight font-display mb-6"
          initial={{ opacity: 0, y: 30, filter: "blur(10px)" }}
          animate={{ opacity: phase >= 1 ? 1 : 0, y: phase >= 1 ? 0 : 30, filter: phase >= 1 ? "blur(0px)" : "blur(10px)" }}
          transition={{ duration: 1.2, ease: "easeOut" }}
        >
          KnowThySelf
        </motion.h2>

        <motion.div
          className="h-[1px] bg-[var(--color-secondary)]/30 w-[30vw] my-6"
          initial={{ width: 0 }}
          animate={{ width: phase >= 1 ? '30vw' : 0 }}
          transition={{ duration: 1, delay: 0.5 }}
        />

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: phase >= 2 ? 1 : 0, y: phase >= 2 ? 0 : 20 }}
          transition={{ duration: 0.8 }}
          className="text-center"
        >
          <p className="text-[1.5vw] text-[var(--color-text-secondary)] tracking-[0.2em] uppercase font-light">
            Understand yourself by speaking out loud
          </p>
        </motion.div>
      </div>
    </motion.div>
  );
}