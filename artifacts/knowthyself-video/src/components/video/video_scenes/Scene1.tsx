import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';

export function Scene1() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 500),
      setTimeout(() => setPhase(2), 2000),
      setTimeout(() => setPhase(3), 3500),
    ];
    return () => timers.forEach(t => clearTimeout(t));
  }, []);

  return (
    <motion.div 
      className="absolute inset-0 flex flex-col items-center justify-center text-center px-12"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.1, filter: 'blur(10px)' }}
      transition={{ duration: 1.5, ease: [0.16, 1, 0.3, 1] }}
    >
      <motion.p 
        className="text-[2vw] text-white/50 tracking-[0.2em] uppercase font-body mb-8"
        initial={{ opacity: 0, y: 20 }}
        animate={phase >= 1 ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
        transition={{ duration: 1.2, ease: "easeOut" }}
      >
        An unsettling inquiry
      </motion.p>

      <div className="overflow-hidden">
        <motion.h1 
          className="text-[6vw] leading-none font-display font-medium text-[#F9FAFB]"
          initial={{ y: "100%" }}
          animate={phase >= 2 ? { y: 0 } : { y: "100%" }}
          transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
        >
          Speak your truth.
        </motion.h1>
      </div>
      
      <div className="overflow-hidden mt-4">
        <motion.h1 
          className="text-[6vw] leading-none font-display italic text-[#D4AF37]"
          initial={{ y: "-100%" }}
          animate={phase >= 2 ? { y: 0 } : { y: "-100%" }}
          transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
        >
          Hear what it reveals.
        </motion.h1>
      </div>

    </motion.div>
  );
}
