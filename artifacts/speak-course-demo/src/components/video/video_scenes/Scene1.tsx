import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';

export function Scene1() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 300),
      setTimeout(() => setPhase(2), 1000),
      setTimeout(() => setPhase(3), 2200),
    ];
    return () => timers.forEach(t => clearTimeout(t));
  }, []);

  return (
    <motion.div 
      className="absolute inset-0 flex items-center justify-center z-10"
      initial={{ opacity: 0, filter: "blur(20px)" }}
      animate={{ opacity: 1, filter: "blur(0px)" }}
      exit={{ opacity: 0, scale: 1.1, filter: "blur(10px)" }}
      transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className="text-center px-12 relative flex flex-col items-center">
        <motion.h1 
          className="text-[7vw] font-medium tracking-tight text-[var(--color-text-primary)] leading-none font-display mb-4"
        >
          {"KnowThySelf".split('').map((char, i) => (
            <motion.span 
              key={i} 
              style={{ display: 'inline-block' }}
              initial={{ opacity: 0, filter: 'blur(10px)', y: 20 }}
              animate={{ opacity: phase >= 1 ? 1 : 0, filter: phase >= 1 ? 'blur(0px)' : 'blur(10px)', y: phase >= 1 ? 0 : 20 }}
              transition={{ duration: 1, delay: i * 0.05, ease: "easeOut" }}
            >
              {char}
            </motion.span>
          ))}
        </motion.h1>
        
        <motion.div
          className="h-[1px] bg-[var(--color-secondary)]/40 mx-auto"
          initial={{ width: 0 }}
          animate={{ width: phase >= 2 ? '80%' : 0 }}
          transition={{ duration: 1.2, ease: "easeInOut" }}
          style={{ maxWidth: '400px' }}
        />

        <motion.p 
          className="text-[2vw] text-[var(--color-text-secondary)] tracking-widest mt-6 font-light uppercase text-sm"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: phase >= 3 ? 1 : 0, y: phase >= 3 ? 0 : 10 }}
          transition={{ duration: 1 }}
        >
          Voice-Powered Self-Knowledge
        </motion.p>
      </div>
    </motion.div>
  );
}