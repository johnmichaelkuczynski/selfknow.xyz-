import { motion } from 'framer-motion';
import { useState, useEffect } from 'react';

export function Scene2() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 300),
      setTimeout(() => setPhase(2), 1600),
      setTimeout(() => setPhase(3), 4500),
    ];
    return () => timers.forEach(t => clearTimeout(t));
  }, []);

  return (
    <motion.div 
      className="absolute inset-0 flex flex-row items-center justify-between px-[12vw] z-10"
      initial={{ opacity: 0, x: '5vw' }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: '-5vw', filter: 'blur(10px)' }}
      transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className="w-[45%]">
        <motion.h2 
          className="text-[5.5vw] font-display font-normal text-[var(--color-secondary)] leading-[1.1]"
          initial={{ opacity: 0, x: -30 }}
          animate={phase >= 1 ? { opacity: 1, x: 0 } : { opacity: 0, x: -30 }}
          transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
        >
          Speak your truth<br />
          <span className="italic text-[var(--color-accent)]">out loud.</span>
        </motion.h2>
        
        <motion.p
          className="text-[1.8vw] text-[var(--color-text-secondary)] font-light mt-[4vh] leading-relaxed"
          initial={{ opacity: 0, y: 20 }}
          animate={phase >= 2 ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
          transition={{ duration: 1, delay: 0.2 }}
        >
          Stop typing. Step up to the microphone. Record candid answers to probing prompts and hear yourself think.
        </motion.p>
      </div>

      <div className="w-[45%] flex justify-center items-center relative">
        <motion.div
          className="w-full relative aspect-square flex items-center justify-center"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={phase >= 1 ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.9 }}
          transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
        >
          {/* Abstract elegant sound wave representation */}
          <motion.img 
            src={`${import.meta.env.BASE_URL}images/voice-wave.png`}
            className="w-[80%] h-[80%] object-contain mix-blend-screen opacity-80 z-10"
            animate={{ opacity: [0.6, 0.9, 0.6], scale: [0.95, 1.05, 0.95] }}
            transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
          />
          
          <motion.div 
            className="absolute w-[60%] h-[60%] rounded-full border border-[var(--color-accent)] opacity-20"
            animate={{ scale: [1, 1.3, 1], opacity: [0.1, 0, 0.1] }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
          />
        </motion.div>
      </div>
    </motion.div>
  );
}