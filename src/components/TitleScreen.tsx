import { LayoutGrid, Play, Trophy, Volume2, VolumeX } from 'lucide-react';
import { motion, MotionConfig } from 'motion/react';
import { useState } from 'react';
import { LEVELS } from '../game/levels';
import { POWERUP_CATALOG, PowerUpType } from '../game/types';
import { PowerUpIcon } from './PowerUpIcon';
import { PWAInstallButton, PWAInstallGuideSection } from './PWAInstallUI';

interface TitleScreenProps {
  highScore: number;
  clearedCount: number;
  muted: boolean;
  onToggleMute: () => void;
  onStartGame: () => void;
  onOpenLevelSelect: () => void;
}

const ACTIVE_POWERUPS: PowerUpType[] = [
  'EXPAND',
  'MULTIBALL',
  'FIREBALL',
  'LASER',
];

const SIMPLE_COVER_SRC = '/src/assets/images/tokyo_ghoul_simple_cover_1796135772764.jpg';

export function TitleScreen({
  highScore,
  clearedCount,
  muted,
  onToggleMute,
  onStartGame,
  onOpenLevelSelect,
}: TitleScreenProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-screen flex-col justify-center bg-[#07080D] px-4 py-6 text-slate-100 sm:px-6 lg:px-8">
        <div className="mx-auto w-full max-w-[1200px]">
          {/* Clean Top Strip */}
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="mb-6 flex flex-wrap items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3 text-sm text-slate-400">
              <span className="font-display text-xl font-bold tracking-tight text-white">
                DX-Ball
              </span>
              <span aria-hidden="true">·</span>
              <span className="whitespace-nowrap text-rose-400">Tokyo Ghoul Arenası</span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <PWAInstallButton />
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={muted ? 'Sesi Aç' : 'Sesi Kapat'}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#24283B] bg-[#10121C] px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-[#191D2D] cursor-pointer whitespace-nowrap shrink-0"
              >
                {muted ? (
                  <>
                    <VolumeX className="h-3.5 w-3.5 text-slate-400" />
                    Sessiz
                  </>
                ) : (
                  <>
                    <Volume2 className="h-3.5 w-3.5 text-emerald-400" />
                    Ses Açık
                  </>
                )}
              </button>
            </div>
          </motion.div>

          {/* 2-Column Balanced Hero Split */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
            {/* Left Minimalist Tokyo Ghoul Photo Panel */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="relative overflow-hidden rounded-2xl border border-[#24283B] bg-[#10121C] lg:col-span-7"
            >
              {!imgFailed ? (
                <img
                  src={SIMPLE_COVER_SRC}
                  alt="DX-Ball Tokyo Ghoul gece manzarası"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="h-64 w-full object-cover sm:h-80 lg:h-full"
                />
              ) : (
                <div className="flex h-64 w-full items-center justify-center bg-gradient-to-br from-[#07080D] via-[#131624] to-red-950/50 sm:h-80 lg:h-full">
                  <div className="text-center">
                    <div className="font-display text-3xl font-bold text-rose-400">
                      DX-Ball: Tokyo Ghoul
                    </div>
                    <div className="mt-1 text-sm text-slate-300">20. Bölge Arenası</div>
                  </div>
                </div>
              )}

              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#07080D] via-[#07080D]/40 to-transparent" />

              <div className="absolute inset-x-0 bottom-0 p-6 sm:p-7">
                <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-rose-300">
                  <span>{LEVELS.length} Tokyo Bölgesi</span>
                  <span className="text-slate-500" aria-hidden="true">
                    ·
                  </span>
                  <span>Her Tur 1 Can</span>
                  <span className="text-slate-500" aria-hidden="true">
                    ·
                  </span>
                  <span>Kaybedince Aynı Turu Tekrar Oyna</span>
                </div>

                <h1 className="mt-2 max-w-xl font-display text-3xl font-bold tracking-tight text-white [text-wrap:balance] sm:text-4xl">
                  Kagune Küresini Ateşle, Tüm Barikatları Yık
                </h1>

                <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-slate-200">
                  {highScore > 0 && (
                    <div className="inline-flex items-center gap-2">
                      <Trophy className="h-4 w-4 text-amber-400" />
                      <span>En Yüksek Skor:</span>
                      <span className="font-mono-tabular font-bold text-amber-300">
                        {highScore.toLocaleString('tr-TR')}
                      </span>
                    </div>
                  )}
                  {clearedCount > 0 && (
                    <span className="font-mono-tabular text-xs text-emerald-400">
                      {clearedCount}/{LEVELS.length} Bölüm Geçildi
                    </span>
                  )}
                </div>
              </div>
            </motion.div>

            {/* Right Launch & Controls Panel */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col justify-between gap-6 rounded-2xl border border-[#24283B] bg-[#10121C] p-6 sm:p-7 lg:col-span-5"
            >
              <div className="space-y-5">
                <div>
                  <h2 className="font-display text-2xl font-bold text-white">
                    20. Bölgeye Giriş Yap
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
                    Her turda tek can hakkın vardır. Top boşluğa düşerse o bölümü hemen yeniden
                    oynayabilir veya istediğin bölümü seçebilirsin.
                  </p>
                </div>

                {/* Active Power-Up Overview (Visual Icons Only, Zero Letters) */}
                <div className="space-y-2.5">
                  <div className="text-xs font-medium text-slate-400">
                    Kagune Güçlendirmeleri
                  </div>
                  <div className="space-y-2.5">
                    {ACTIVE_POWERUPS.map((type) => {
                      const meta = POWERUP_CATALOG[type];
                      return (
                        <div
                          key={type}
                          className="flex items-center justify-between gap-3 text-xs"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <PowerUpIcon type={type} size="sm" />
                            <span className="font-semibold text-slate-100 whitespace-nowrap">
                              {meta.label}
                            </span>
                          </div>
                          <span className="truncate text-slate-400">
                            {meta.description}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Controls */}
                <div className="space-y-1.5 border-t border-[#24283B] pt-4 text-xs text-slate-300">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Alt Kalkanı Hareket Ettir</span>
                    <span className="font-mono-tabular font-semibold text-slate-100">
                      ← → veya A / D
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Küre Fırlat / Kızıl Işın</span>
                    <span className="font-mono-tabular font-semibold text-slate-100">
                      Boşluk · ↑ · W
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={onStartGame}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3.5 text-sm font-bold text-white transition-colors hover:bg-red-500 focus-visible:outline-2 focus-visible:outline-red-400 cursor-pointer"
                >
                  <Play className="h-4 w-4 fill-current" />
                  Oyuna Başla
                </button>

                <button
                  type="button"
                  onClick={onOpenLevelSelect}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#24283B] bg-[#161928] px-5 py-3 text-sm font-semibold text-slate-100 transition-colors hover:bg-[#1E2236] focus-visible:outline-2 focus-visible:outline-slate-400 cursor-pointer"
                >
                  <LayoutGrid className="h-4 w-4 text-rose-400" />
                  Bölüm Seç (1–{LEVELS.length})
                </button>
              </div>
            </motion.div>
          </div>

          {/* On-Screen Android & Apple Auto-Install Guide */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.16 }}
          >
            <PWAInstallGuideSection />
          </motion.div>
        </div>
      </div>
    </MotionConfig>
  );
}
