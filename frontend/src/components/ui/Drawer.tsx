import React from 'react';
import type { ReactNode } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Shield } from 'lucide-react';
import { useBackToClose } from '../../hooks/useBackToClose';
import { useMotionSafe } from '../../design/motion';

export interface DrawerProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  id?: string;
  children: ReactNode;
}

export const Drawer: React.FC<DrawerProps> = ({
  isOpen,
  onClose,
  title = 'Navigation',
  id,
  children,
}) => {
  const { reducedMotion } = useMotionSafe();
  useBackToClose({ isOpen, onClose, id });

  return (
    <Dialog.Root open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <AnimatePresence>
        {isOpen && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reducedMotion ? 0.1 : 0.2 }}
                className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm [html[data-quality='low']_&]:backdrop-blur-none [html[data-quality='low']_&]:bg-black/80"
              />
            </Dialog.Overlay>

            <Dialog.Content asChild>
              <motion.div
                id={id}
                initial={reducedMotion ? { opacity: 0 } : { x: '-100%', opacity: 0 }}
                animate={reducedMotion ? { opacity: 1 } : { x: 0, opacity: 1 }}
                exit={reducedMotion ? { opacity: 0 } : { x: '-100%', opacity: 0 }}
                transition={
                  reducedMotion
                    ? { duration: 0.1 }
                    : { duration: 0.25, ease: [0.22, 1, 0.36, 1] }
                }
                className="fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] bg-surface text-ink border-r border-line shadow-[var(--shadow-elevated)] flex flex-col p-4 overflow-y-auto custom-scrollbar"
              >
                <Dialog.Title className="sr-only">{title}</Dialog.Title>
                <Dialog.Description className="sr-only">
                  Application navigation, game version selector, display settings, and trainer account
                </Dialog.Description>

                <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-line shrink-0">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-8 h-8 rounded-full bg-accent text-accent-ink flex items-center justify-center shrink-0">
                      <Shield size={16} aria-hidden="true" />
                    </span>
                    <span className="font-bold text-base tracking-tight text-ink truncate">
                      PokéArchitect
                    </span>
                  </div>

                  <Dialog.Close asChild>
                    <button
                      type="button"
                      aria-label="Close navigation menu"
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-[var(--radius-control)] bg-panel hover:bg-card border border-line text-ink-muted hover:text-ink transition-colors duration-[var(--duration-fast)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-surface shrink-0"
                    >
                      <X size={18} aria-hidden="true" />
                    </button>
                  </Dialog.Close>
                </div>

                <div className="flex-1 flex flex-col min-h-0">{children}</div>
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
};

export default Drawer;
