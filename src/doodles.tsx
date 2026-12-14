import { motion } from 'motion/react';

// Hand-drawn wobble for one-off sketches outside the floor plan
export const RoughFilter = ({ id, scale = 3 }: { id: string; scale?: number }) => (
  <filter id={id}>
    <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="3" result="noise" />
    <feDisplacementMap in="SourceGraphic" in2="noise" scale={scale} />
  </filter>
);

const SCRIBBLE_PATH = 'M 6 18 C 50 8, 95 24, 140 15 S 230 6, 280 16 S 330 22, 344 12';

export const ScribbleUnderline = ({ id, draw = false, delay = 0, className = '' }: { id: string; draw?: boolean; delay?: number; className?: string }) => (
  <svg viewBox="0 0 350 30" preserveAspectRatio="none" className={className} aria-hidden="true">
    <defs><RoughFilter id={id} scale={4} /></defs>
    <motion.path
      d={SCRIBBLE_PATH}
      fill="none"
      stroke="#000000"
      strokeWidth={7}
      strokeLinecap="round"
      filter={`url(#${id})`}
      initial={draw ? { pathLength: 0 } : false}
      animate={{ pathLength: 1 }}
      transition={{ delay, duration: 0.7, ease: 'easeInOut' }}
    />
  </svg>
);
