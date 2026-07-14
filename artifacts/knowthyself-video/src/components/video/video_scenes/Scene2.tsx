import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { sceneTransitions } from '@/lib/video/animations';

export function Scene2() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 800),   // Text lines stagger
      setTimeout(() => setPhase(2), 2500),  // Question appears
      setTimeout(() => setPhase(3), 4000),  // Focus on question
      setTimeout(() => setPhase(4), 5500),  // Fade out for exit
    ];
    return () => timers.forEach(t => clearTimeout(t));
  }, []);

  return (
    <motion.div 
      className="absolute inset-0 flex items-center justify-center"
      {...sceneTransitions.fadeBlur}
      transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
    >
      <motion.div 
        className="w-[60vw] max-w-4xl bg-[#111827]/80 backdrop-blur-xl border border-white/5 p-[4vw] rounded-2xl shadow-2xl"
        initial={{ y: 50, opacity: 0, rotateX: 10 }}
        animate={{ y: 0, opacity: 1, rotateX: 0 }}
        transition={{ duration: 1.2, ease: "easeOut" }}
      >
        <motion.div 
          className="text-[1.2vw] text-white/40 uppercase tracking-widest mb-[2vw] font-body"
          initial={{ opacity: 0 }}
          animate={phase >= 1 ? { opacity: 1 } : { opacity: 0 }}
        >
          Unit 1 — The Setup
        </motion.div>

        <div className="space-y-[1.5vw] text-[1.8vw] text-white/80 font-display leading-relaxed">
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={phase >= 1 ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
            transition={{ duration: 0.8, delay: 0.2 }}
          >
            We often build lives around avoiding a central fear.
          </motion.p>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={phase >= 1 ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
            transition={{ duration: 0.8, delay: 0.4 }}
          >
            We call it ambition, or responsibility, or care. But underneath, it is an evasion.
          </motion.p>
        </div>

        <motion.div 
          className="mt-[4vw] pt-[3vw] border-t border-[#D4AF37]/20"
          initial={{ opacity: 0 }}
          animate={phase >= 2 ? { opacity: 1 } : { opacity: 0 }}
          transition={{ duration: 1 }}
        >
          <motion.p 
            className="text-[2.5vw] text-[#D4AF37] font-display italic leading-tight"
            animate={phase >= 3 ? { scale: 1.05, originX: 0 } : { scale: 1, originX: 0 }}
            transition={{ duration: 1.5, ease: "easeOut" }}
          >
            "What is the thing you are most afraid of being found out about yourself?"
          </motion.p>
        </motion.div>

      </motion.div>
    </motion.div>
  );
}
