import { motion } from 'framer-motion';

export function Scene5() {
  return (
    <motion.div 
      className="absolute inset-0 flex flex-col items-center justify-center"
      initial={{ opacity: 0, filter: 'blur(20px)' }}
      animate={{ opacity: 1, filter: 'blur(0px)' }}
      exit={{ opacity: 0 }}
      transition={{ duration: 1.5, ease: [0.16, 1, 0.3, 1] }}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 2, ease: "easeOut", delay: 0.5 }}
        className="text-center"
      >
        <h1 className="text-[8vw] font-display font-medium text-white tracking-tight mb-[2vw]">
          KnowThySelf.
        </h1>
        <div className="w-[10vw] h-[1px] bg-[#D4AF37] mx-auto mb-[2vw]" />
        <p className="text-[1.8vw] text-white/60 font-body uppercase tracking-[0.4em]">
          Who are you, actually?
        </p>
      </motion.div>
    </motion.div>
  );
}
