import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';

export function Scene3() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 500),
      setTimeout(() => setPhase(2), 1500),
      setTimeout(() => setPhase(3), 2500),
    ];
    return () => timers.forEach(t => clearTimeout(t));
  }, []);

  return (
    <motion.div 
      className="absolute inset-0 flex items-center justify-center z-10"
      initial={{ opacity: 0, scale: 1.05 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, y: -30, filter: "blur(10px)" }}
      transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className="w-[70vw] max-w-3xl bg-[var(--color-bg-muted)] border border-[var(--color-primary)]/20 p-12 rounded-3xl shadow-2xl relative overflow-hidden flex flex-col items-center text-center">
        
        <motion.div 
          className="absolute inset-0 bg-[var(--color-primary)]/5"
          initial={{ opacity: 0 }}
          animate={{ opacity: phase >= 1 ? 1 : 0 }}
          transition={{ duration: 2 }}
        />

        <div className="relative z-10 flex flex-col items-center">
          <motion.h3 
            className="text-[2.5vw] font-display font-medium text-[var(--color-text-primary)] mb-8"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: phase >= 1 ? 1 : 0, y: phase >= 1 ? 0 : 20 }}
            transition={{ duration: 0.8 }}
          >
            A Candid Interpretation
          </motion.h3>

          <motion.div 
            className="text-[1.5vw] text-[var(--color-text-secondary)] font-light max-w-2xl leading-relaxed space-y-6 text-left"
            initial={{ opacity: 0 }}
            animate={{ opacity: phase >= 2 ? 1 : 0 }}
            transition={{ duration: 1 }}
          >
            <p>
              "You mentioned feeling most yourself when alone, yet your voice tightened on the word 'isolated.' There's a tension here between wanting independence and fearing disconnection."
            </p>
          </motion.div>

          <motion.div 
            className="mt-12 flex gap-4 text-sm text-[var(--color-secondary)] uppercase tracking-widest"
            initial={{ opacity: 0 }}
            animate={{ opacity: phase >= 3 ? 1 : 0 }}
            transition={{ duration: 0.8 }}
          >
            <span>No Grades</span>
            <span>•</span>
            <span>No Flattery</span>
            <span>•</span>
            <span>Just Truth</span>
          </motion.div>
        </div>

      </div>
    </motion.div>
  );
}