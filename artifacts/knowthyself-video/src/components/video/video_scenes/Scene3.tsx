import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';

export function Scene3() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 500),   // Waveform starts
      setTimeout(() => setPhase(2), 2500),  // AI Reflection starts typing
      setTimeout(() => setPhase(3), 4500),  // Full reflection revealed
      setTimeout(() => setPhase(4), 6500),  // Exit prep
    ];
    return () => timers.forEach(t => clearTimeout(t));
  }, []);

  return (
    <motion.div 
      className="absolute inset-0 flex items-center justify-center"
      initial={{ opacity: 0, scale: 1.1 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, y: -50, filter: 'blur(10px)' }}
      transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className="w-[80vw] flex flex-col md:flex-row gap-[4vw] items-center">
        
        {/* Left: Recording UI */}
        <motion.div 
          className="flex-1 flex flex-col items-center justify-center bg-[#111827]/60 border border-white/5 rounded-3xl p-[4vw] backdrop-blur-lg"
          initial={{ x: -50, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ duration: 1 }}
        >
          <motion.div 
            className="w-[10vw] h-[10vw] rounded-full bg-[#D4AF37]/10 border border-[#D4AF37]/30 flex items-center justify-center relative mb-[3vw]"
            animate={{ scale: [1, 1.1, 1] }}
            transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
          >
            <div className="w-[4vw] h-[4vw] rounded-full bg-[#D4AF37]" />
            {/* Waveform representation */}
            <div className="absolute inset-0 flex items-center justify-center gap-2 overflow-hidden px-8">
              {[...Array(5)].map((_, i) => (
                <motion.div 
                  key={i}
                  className="w-1 bg-[#D4AF37] rounded-full opacity-50"
                  animate={{ height: ['20%', '80%', '40%', '90%', '20%'] }}
                  transition={{ 
                    duration: 1.5, 
                    repeat: Infinity, 
                    delay: i * 0.2,
                    ease: "easeInOut" 
                  }}
                />
              ))}
            </div>
          </motion.div>
          <p className="text-[1.5vw] text-white/50 font-body animate-pulse">Recording answer...</p>
        </motion.div>

        {/* Right: AI Reflection */}
        <motion.div 
          className="flex-1"
          initial={{ opacity: 0, x: 50 }}
          animate={phase >= 2 ? { opacity: 1, x: 0 } : { opacity: 0, x: 50 }}
          transition={{ duration: 1, ease: "easeOut" }}
        >
          <div className="text-[1.2vw] text-[#D4AF37] uppercase tracking-widest mb-[2vw] font-body flex items-center gap-4">
            <div className="w-2 h-2 rounded-full bg-[#D4AF37] animate-pulse" />
            Reflection Processing
          </div>
          
          <div className="text-[2.2vw] text-white font-display leading-tight space-y-[1vw]">
            <motion.p
              initial={{ opacity: 0, filter: 'blur(5px)' }}
              animate={phase >= 2 ? { opacity: 1, filter: 'blur(0px)' } : { opacity: 0, filter: 'blur(5px)' }}
              transition={{ duration: 1 }}
            >
              You paused for 4 seconds before answering.
            </motion.p>
            <motion.p
              className="text-white/60"
              initial={{ opacity: 0, filter: 'blur(5px)' }}
              animate={phase >= 3 ? { opacity: 1, filter: 'blur(0px)' } : { opacity: 0, filter: 'blur(5px)' }}
              transition={{ duration: 1 }}
            >
              Your pace quickened when discussing your career, but your voice dropped an octave when mentioning your family's expectations.
            </motion.p>
          </div>
        </motion.div>

      </div>
    </motion.div>
  );
}
