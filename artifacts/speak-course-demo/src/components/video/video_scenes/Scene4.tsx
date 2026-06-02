import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';

export function Scene4() {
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
      initial={{ opacity: 0, x: 50 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -50, filter: "blur(10px)" }}
      transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className="flex gap-16 items-center w-[85vw] max-w-6xl">
        
        <div className="flex-1 space-y-8">
          <motion.h2 
            className="text-[4vw] font-display font-medium leading-tight text-[var(--color-text-primary)]"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: phase >= 1 ? 1 : 0, y: phase >= 1 ? 0 : 20 }}
            transition={{ duration: 0.8 }}
          >
            The Cumulative<br/>Self-Portrait
          </motion.h2>
          <motion.p 
            className="text-[1.5vw] text-[var(--color-text-secondary)] font-light leading-relaxed"
            initial={{ opacity: 0 }}
            animate={{ opacity: phase >= 2 ? 1 : 0 }}
            transition={{ duration: 1 }}
          >
            Across four weeks and nine dimensions, the AI builds a living map of who you are, how you think, and what you hide.
          </motion.p>
        </div>

        <motion.div 
          className="flex-1 h-[60vh] relative"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: phase >= 2 ? 1 : 0, scale: phase >= 2 ? 1 : 0.9 }}
          transition={{ duration: 1, delay: 0.2 }}
        >
          {/* Abstract Portrait Visualization */}
          <div className="absolute inset-0 flex items-center justify-center">
            {Array.from({ length: 9 }).map((_, i) => (
              <motion.div
                key={i}
                className="absolute border border-[var(--color-secondary)]/30 rounded-full"
                style={{
                  width: `${(i + 1) * 10}%`,
                  height: `${(i + 1) * 10}%`,
                }}
                animate={phase >= 3 ? {
                  rotate: [0, 360],
                  scale: [1, 1.05, 1],
                  opacity: [0.3, 0.6, 0.3],
                } : {}}
                transition={{
                  rotate: { duration: 20 + i * 2, repeat: Infinity, ease: "linear" },
                  scale: { duration: 4 + i, repeat: Infinity, ease: "easeInOut" },
                  opacity: { duration: 3 + i, repeat: Infinity, ease: "easeInOut" }
                }}
              />
            ))}
            <div className="w-4 h-4 rounded-full bg-[var(--color-primary)] shadow-[0_0_20px_var(--color-primary)]" />
          </div>
        </motion.div>

      </div>
    </motion.div>
  );
}