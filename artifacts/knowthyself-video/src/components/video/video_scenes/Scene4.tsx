import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';

export function Scene4() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 500),   // Session 1
      setTimeout(() => setPhase(2), 1200),  // Session 4
      setTimeout(() => setPhase(3), 1900),  // Session 9
      setTimeout(() => setPhase(4), 3500),  // Capstone reveal
    ];
    return () => timers.forEach(t => clearTimeout(t));
  }, []);

  return (
    <motion.div 
      className="absolute inset-0 flex flex-col items-center justify-center px-[10vw]"
      initial={{ opacity: 0, rotateX: 20 }}
      animate={{ opacity: 1, rotateX: 0 }}
      exit={{ opacity: 0, scale: 1.2 }}
      transition={{ duration: 1.5, ease: [0.16, 1, 0.3, 1] }}
    >
      
      {/* Background stacking cards representing sessions */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-30 perspective-[1000px]">
        <motion.div 
          className="absolute w-[40vw] h-[20vw] border border-white/20 rounded-xl bg-white/5"
          initial={{ z: -500, y: -100, opacity: 0 }}
          animate={phase >= 1 ? { z: -300, y: -60, opacity: 0.2 } : { z: -500, y: -100, opacity: 0 }}
          transition={{ duration: 1, ease: "easeOut" }}
        />
        <motion.div 
          className="absolute w-[45vw] h-[22vw] border border-white/20 rounded-xl bg-white/5"
          initial={{ z: -300, y: -50, opacity: 0 }}
          animate={phase >= 2 ? { z: -150, y: -30, opacity: 0.4 } : { z: -300, y: -50, opacity: 0 }}
          transition={{ duration: 1, ease: "easeOut" }}
        />
        <motion.div 
          className="absolute w-[50vw] h-[25vw] border border-[#D4AF37]/30 rounded-xl bg-[#D4AF37]/5"
          initial={{ z: -150, y: 0, opacity: 0 }}
          animate={phase >= 3 ? { z: 0, y: 0, opacity: 0.8 } : { z: -150, y: 0, opacity: 0 }}
          transition={{ duration: 1, ease: "easeOut" }}
        />
      </div>

      <motion.div 
        className="relative z-10 text-center"
        initial={{ opacity: 0, y: 50 }}
        animate={phase >= 4 ? { opacity: 1, y: 0 } : { opacity: 0, y: 50 }}
        transition={{ duration: 1.5, ease: [0.16, 1, 0.3, 1] }}
      >
        <p className="text-[1.5vw] text-[#D4AF37] uppercase tracking-[0.3em] font-body mb-[2vw]">
          The Capstone
        </p>
        <h2 className="text-[4.5vw] font-display text-white leading-tight">
          You are building an empire <br/>
          <span className="italic text-white/60">to avoid building a home.</span>
        </h2>
      </motion.div>

    </motion.div>
  );
}
