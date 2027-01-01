import React, { useState, useEffect, Suspense } from 'react';
import type { Pokemon } from '../types';
import { X, ChevronRight, MapPin, Trash2, Check } from 'lucide-react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ObtainabilityBadge } from './Compendium/ObtainabilityBadge';

const EncounterModal = React.lazy(() => import('./Compendium/EncounterModal'));

interface TeamDockProps {
  team: Pokemon[];
  onRemove: (id: number) => void;
  onAnalyze?: () => void;
  onClear?: () => void;
}

const TeamDock: React.FC<TeamDockProps> = ({ team, onRemove, onClear }) => {
  const [encounterPokemon, setEncounterPokemon] = useState<Pokemon | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const armed = confirmClear && team.length > 0;

  useEffect(() => {
    if (!confirmClear) return;
    const timer = window.setTimeout(() => setConfirmClear(false), 3000);
    return () => window.clearTimeout(timer);
  }, [confirmClear]);

  return (
    <motion.div
      initial={{ y: 100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className="fixed right-2 top-20 z-40 sm:right-auto sm:top-auto sm:bottom-4 sm:left-[calc(var(--sidebar-w,0px)+(100vw-var(--sidebar-w,0px))/2)] sm:-translate-x-1/2 sm:w-[90%] sm:max-w-[480px] lg:max-w-[760px]"
    >
      <div className="bg-white/[0.03] backdrop-blur-3xl border border-white/10 shadow-[0_24px_48px_-12px_rgba(0,0,0,0.5)] rounded-[28px] p-2 sm:rounded-[36px] sm:p-4 lg:p-6 overflow-visible relative">
        {/* Subtle Inner Glow */}
        <div className="absolute inset-0 bg-gradient-to-t from-indigo-500/5 to-transparent pointer-events-none rounded-[28px] sm:rounded-[36px]" />

        <div className="relative z-10 flex flex-col lg:flex-row gap-2 sm:gap-4 items-center">
          {/* Slots Container */}
          <div className="flex-grow flex flex-col items-center gap-2 sm:flex-row sm:justify-between sm:gap-2.5 w-full lg:w-auto sm:px-1">
            {Array.from({ length: 6 }).map((_, index) => {
              const member = team[index];
              return (
                <div
                  key={index}
                  className={`flex-shrink-0 w-11 h-11 sm:w-16 sm:h-16 lg:w-18 lg:h-18 rounded-2xl border transition-all duration-500 relative flex items-center justify-center group ${
                    member
                      ? 'border-indigo-500/30 bg-indigo-500/5 shadow-[0_0_20px_rgba(99,102,241,0.1)]'
                      : 'border-white/5 bg-white/5 border-dashed'
                  }`}
                >
                  <AnimatePresence mode="wait">
                    {member ? (
                      <motion.div
                        key={member.id}
                        initial={{ scale: 0.5, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.5, opacity: 0 }}
                        className="relative w-full h-full flex items-center justify-center"
                      >
                        <img
                          src={member.sprite_url}
                          alt={member.name}
                          className="w-9 h-9 sm:w-14 sm:h-14 lg:w-16 lg:h-16 object-contain drop-shadow-[0_0_12px_rgba(99,102,241,0.4)] group-hover:scale-110 transition-transform"
                        />

                        {/* Map Pin Button on Team Slot */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEncounterPokemon(member);
                          }}
                          title="Where to catch"
                          aria-label={`Where to catch ${member.name}`}
                          className="absolute -top-1.5 -left-1.5 bg-indigo-500/20 hover:bg-indigo-600 backdrop-blur-md text-white rounded-lg p-1 border border-indigo-500/30 transition-all opacity-0 group-hover:opacity-100 z-10"
                        >
                          <MapPin size={10} />
                        </button>

                        {/* Remove from team button */}
                        <button
                          type="button"
                          onClick={() => onRemove(member.id)}
                          aria-label={`Remove ${member.name} from team`}
                          className="absolute -top-1.5 -right-1.5 bg-red-500/20 hover:bg-red-500 backdrop-blur-md text-white rounded-lg p-1 border border-red-500/30 transition-all opacity-0 group-hover:opacity-100 z-10"
                        >
                          <X size={10} />
                        </button>

                        {/* Obtainability badge for active version */}
                        <div className="hidden sm:block absolute -bottom-2 z-10 scale-75 origin-bottom">
                          <ObtainabilityBadge
                            pokemonId={member.id}
                            onClick={() => setEncounterPokemon(member)}
                          />
                        </div>
                      </motion.div>
                    ) : (
                      <motion.span
                        initial={{ opacity: 0.1 }}
                        animate={{ opacity: 0.05 }}
                        className="text-white font-black text-xl select-none"
                      >
                        {index + 1}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>

          {/* Action Area */}
          <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-3 w-full lg:w-auto">
            <Link aria-label="Analyze team"
              to={team.length > 0 ? '/analysis' : '#'}
              className={`group flex items-center justify-center gap-2 w-11 h-11 sm:w-auto sm:h-auto sm:py-3 sm:px-6 rounded-2xl font-black text-[10px] tracking-[0.2em] transition-all shadow-xl overflow-hidden relative ${
                team.length > 0
                  ? 'bg-indigo-600 text-white hover:bg-indigo-500 active:scale-95'
                  : 'bg-white/5 text-white/20 cursor-not-allowed pointer-events-none border border-white/5'
              }`}
            >
              {team.length > 0 && (
                <motion.div
                  initial={{ x: '-100%' }}
                  animate={{ x: '200%' }}
                  transition={{ repeat: Infinity, duration: 2, ease: 'linear' }}
                  className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent w-1/2 -skew-x-12"
                />
              )}
              <span className="hidden sm:inline">ANALYZE</span>
              <ChevronRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
            </Link>
            {onClear && (
              <button
                type="button"
                disabled={team.length === 0}
                onClick={() => {
                  if (!armed) {
                    setConfirmClear(true);
                    return;
                  }
                  onClear();
                  setConfirmClear(false);
                }}
                aria-label={armed ? 'Confirm clear team' : 'Clear team'}
                className={`flex items-center justify-center gap-2 w-11 h-11 sm:w-auto sm:h-auto sm:py-3 sm:px-4 rounded-2xl font-black text-[10px] tracking-[0.2em] transition-all border active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed disabled:pointer-events-none ${
                  armed
                    ? 'bg-red-500 text-white border-red-400 hover:bg-red-600'
                    : 'bg-white/5 text-white/70 border-white/10 hover:bg-white/10'
                }`}
              >
                {armed ? <Check size={14} /> : <Trash2 size={14} />}
                <span className="hidden sm:inline">{armed ? 'SURE?' : 'CLEAR'}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Lazy Encounter Modal */}
      {encounterPokemon && (
        <Suspense fallback={null}>
          <EncounterModal
            isOpen={Boolean(encounterPokemon)}
            onClose={() => setEncounterPokemon(null)}
            pokemonId={encounterPokemon.id}
            pokemonName={encounterPokemon.name}
            pokemonSprite={encounterPokemon.sprite_url}
          />
        </Suspense>
      )}
    </motion.div>
  );
};

export default TeamDock;
