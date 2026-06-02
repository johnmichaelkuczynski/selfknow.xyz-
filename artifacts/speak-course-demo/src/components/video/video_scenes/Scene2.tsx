import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';

export function Scene2() {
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
      className="absolute inset-0 flex items-center justify-center z-10"
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, y: -30, filter: "blur(10px)" }}
      transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className="w-[85vw] max-w-5xl bg-[var(--color-bg-muted)] border border-[var(--color-primary)]/20 p-16 rounded-3xl shadow-2xl relative overflow-hidden flex flex-col items-center">
        
        <motion.div 
          className="absolute inset-0 bg-[var(--color-primary)]/5"
          initial={{ opacity: 0 }}
          animate={{ opacity: phase >= 1 ? 1 : 0 }}
          transition={{ duration: 2 }}
        />

        <div className="relative z-10 flex flex-col items-center w-full">
          <motion.div 
            className="w-16 h-16 rounded-full bg-[var(--color-secondary)]/10 flex items-center justify-center mb-8"
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: phase >= 1 ? 1 : 0, opacity: phase >= 1 ? 1 : 0 }}
            transition={{ type: "spring", stiffness: 200, damping: 20 }}
          >
            <div className="w-6 h-6 rounded-full bg-[var(--color-secondary)] animate-pulse" />
          </motion.div>

          <motion.p 
            className="text-[var(--color-secondary)] uppercase tracking-widest text-sm mb-6 font-semibold"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: phase >= 1 ? 1 : 0, y: phase >= 1 ? 0 : 10 }}
            transition={{ duration: 0.8 }}
          >
            Session 01 • The Surface
          </motion.p>
          
          <motion.h2 
            className="text-[4vw] font-display font-medium text-[var(--color-text-primary)] text-center leading-tight max-w-4xl"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: phase >= 2 ? 1 : 0, y: phase >= 2 ? 0 : 20 }}
            transition={{ duration: 1 }}
          >
            "When do you feel most like yourself?"
          </motion.h2>

          <motion.div 
            className="mt-16 flex items-center justify-center w-full gap-2"
            initial={{ opacity: 0 }}
            animate={{ opacity: phase >= 3 ? 1 : 0 }}
            transition={{ duration: 1 }}
          >
            <div className="text-[var(--color-text-secondary)] mr-4 text-sm font-light uppercase tracking-widest">
              Recording
            </div>
            <div className="flex items-center gap-1 h-12 w-64 justify-center">
              {Array.from({ length: 30 }).map((_, i) => (
                <motion.div
                  key={i}
                  className="w-1.5 bg-[var(--color-secondary)]/60 rounded-full"
                  animate={phase >= 3 ? {
                    height: ['10%', `${Math.random() * 90 + 10}%`, '10%']
                  } : { height: '10%' }}
                  transition={{
                    duration: 0.5 + Math.random() * 0.8,
                    repeat: Infinity,
                    delay: i * 0.05,
                    ease: "easeInOut"
                  }}
                />
              ))}
            </div>
          </motion.div>

        </div>
      </div>
    </motion.div>
  );
}