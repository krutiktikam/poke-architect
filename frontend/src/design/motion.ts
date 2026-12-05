import { useMemo } from 'react';
import { useReducedMotion, type Variants } from 'framer-motion';

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const popIn: Variants = {
  hidden: { opacity: 0, scale: 0.96, y: 8 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: 0.25, ease: EASE_OUT },
  },
  exit: {
    opacity: 0,
    scale: 0.96,
    y: 8,
    transition: { duration: 0.15, ease: EASE_OUT },
  },
};

export const selectPop: Variants = {
  rest: { scale: 1 },
  hover: {
    scale: 1.02,
    transition: { type: 'spring', stiffness: 400, damping: 25 },
  },
  tap: {
    scale: 0.97,
    transition: { type: 'spring', stiffness: 500, damping: 30 },
  },
};

export const listStagger: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.03,
    },
  },
};

const reducedPopIn: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.15 } },
  exit: { opacity: 0, transition: { duration: 0.1 } },
};

const reducedSelectPop: Variants = {
  rest: {},
  hover: {},
  tap: {},
};

const reducedListStagger: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.15 } },
};

export function useMotionSafe() {
  const reducedMotion = Boolean(useReducedMotion());

  return useMemo(
    () => ({
      reducedMotion,
      popIn: reducedMotion ? reducedPopIn : popIn,
      selectPop: reducedMotion ? reducedSelectPop : selectPop,
      listStagger: reducedMotion ? reducedListStagger : listStagger,
    }),
    [reducedMotion]
  );
}
