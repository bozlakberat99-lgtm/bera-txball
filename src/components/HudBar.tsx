import { Heart, LayoutGrid, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { GamePhase, HudSnapshot } from '../game/types';
import { PWAInstallButton } from './PWAInstallUI';

interface HudBarProps {
  hud: HudSnapshot;
  phase: GamePhase;
  muted: boolean;
  onTogglePause: () => void;
  onToggleMute: () => void;
  onOpenLevelSelect: () => void;
  onRestart: () => void;
}

export function HudBar({
  hud,
  phase,
  muted,
  onTogglePause,
  onToggleMute,
  onOpenLevelSelect,
  onRestart,
}: HudBarProps) {
  const canPause = phase === 'PLAYING' || phase === 'PAUSED';

  return (
    <header className="w-full border-b border-[#24283B] bg-[#10121C]/95 px-3 py-2 sm:px-6 sm:py-3">
      <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-2 sm:gap-4 lg:gap-6">
        {/* Zone 1: Brand Title + Mobile Quick Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <span className="font-display text-lg font-bold tracking-tight text-white sm:text-xl whitespace-nowrap">
            DX-Ball
          </span>
          <span className="hidden text-xs font-medium text-rose-400 sm:inline whitespace-nowrap">
            Tokyo Ghoul
          </span>
        </div>

        {/* Zone 2: Clean Unboxed Tabular Stats */}
        <div className="order-3 flex w-full items-center justify-between gap-x-3 border-t border-[#1D2133] pt-1.5 text-xs text-slate-300 sm:order-2 sm:w-auto sm:justify-start sm:border-t-0 sm:pt-0 sm:gap-x-4 sm:text-sm">
          <div className="flex items-center gap-1 whitespace-nowrap">
            <span className="text-slate-400">Bölüm</span>
            <span className="font-mono-tabular font-bold text-rose-400">
              {hud.levelIndex + 1}/{hud.totalLevels}
            </span>
          </div>

          <span className="text-slate-600" aria-hidden="true">
            ·
          </span>

          <div className="flex items-center gap-1 whitespace-nowrap">
            <span className="text-slate-400">Tuğla</span>
            <span className="font-mono-tabular font-semibold text-slate-100">
              {hud.bricksRemaining}/{hud.bricksTotal}
            </span>
          </div>

          <span className="text-slate-600" aria-hidden="true">
            ·
          </span>

          <div className="flex items-center gap-1 whitespace-nowrap">
            <span className="text-slate-400">Skor</span>
            <span className="font-mono-tabular font-bold text-slate-100">
              {hud.score.toLocaleString('tr-TR')}
            </span>
          </div>

          <span className="hidden text-slate-600 md:inline" aria-hidden="true">
            ·
          </span>

          <div className="hidden items-center gap-1.5 whitespace-nowrap md:flex">
            <span className="text-slate-400">Rekor</span>
            <span className="font-mono-tabular font-semibold text-slate-200">
              {hud.highScore.toLocaleString('tr-TR')}
            </span>
          </div>

          <span className="text-slate-600" aria-hidden="true">
            ·
          </span>

          <div
            className="flex items-center gap-1 whitespace-nowrap"
            aria-label={`Tur Canı: ${hud.lives}`}
          >
            <Heart
              className={`h-3.5 w-3.5 sm:h-4 sm:w-4 transition-colors ${
                hud.lives > 0
                  ? 'fill-red-500 text-red-500'
                  : 'fill-transparent text-slate-600'
              }`}
            />
            <span className="font-mono-tabular font-semibold text-slate-200">
              {hud.lives} Can
            </span>
          </div>
        </div>

        {/* Zone 3: Functional Action Controls (Compact icon buttons on narrow phones) */}
        <div className="order-2 flex items-center gap-1.5 sm:order-3 sm:gap-2 shrink-0">
          <div className="hidden sm:block">
            <PWAInstallButton compact />
          </div>

          {canPause && (
            <button
              type="button"
              onClick={onTogglePause}
              aria-label={phase === 'PAUSED' ? 'Devam Et' : 'Duraklat'}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#24283B] bg-[#161928] px-2.5 py-1.5 text-xs font-medium text-slate-100 transition-colors hover:bg-[#1E2236] focus-visible:outline-2 focus-visible:outline-rose-400 whitespace-nowrap shrink-0 cursor-pointer sm:px-3"
            >
              {phase === 'PAUSED' ? (
                <>
                  <Play className="h-3.5 w-3.5 text-rose-400" />
                  <span className="hidden sm:inline">Devam Et</span>
                </>
              ) : (
                <>
                  <Pause className="h-3.5 w-3.5 text-slate-300" />
                  <span className="hidden sm:inline">Duraklat</span>
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onOpenLevelSelect}
            aria-label="Bölümler"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#24283B] bg-[#161928] px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-[#1E2236] focus-visible:outline-2 focus-visible:outline-rose-400 whitespace-nowrap shrink-0 cursor-pointer sm:px-3"
          >
            <LayoutGrid className="h-3.5 w-3.5 text-rose-400" />
            <span className="hidden sm:inline">Bölümler</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Sesi Aç' : 'Sesi Kapat'}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#24283B] bg-[#161928] px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-[#1E2236] focus-visible:outline-2 focus-visible:outline-rose-400 whitespace-nowrap shrink-0 cursor-pointer sm:px-3"
          >
            {muted ? (
              <>
                <VolumeX className="h-3.5 w-3.5 text-slate-400" />
                <span className="hidden sm:inline">Sessiz</span>
              </>
            ) : (
              <>
                <Volume2 className="h-3.5 w-3.5 text-emerald-400" />
                <span className="hidden sm:inline">Ses Açık</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onRestart}
            aria-label="Turu Yenile"
            className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-2.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-red-500 focus-visible:outline-2 focus-visible:outline-red-400 whitespace-nowrap shrink-0 cursor-pointer sm:px-3.5"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Turu Yenile</span>
          </button>
        </div>
      </div>
    </header>
  );
}
