import { LayoutGrid, Play, RotateCcw, Trophy } from 'lucide-react';
import { LEVELS } from '../game/levels';
import { GamePhase } from '../game/types';

interface OverlayModalProps {
  phase: GamePhase;
  score: number;
  highScore: number;
  levelIndex: number;
  onResume: () => void;
  onNextLevel: () => void;
  onRetryLevel: () => void;
  onRestartGame: () => void;
  onOpenLevelSelect: () => void;
  onBackToMenu: () => void;
}

export function OverlayModal({
  phase,
  score,
  highScore,
  levelIndex,
  onResume,
  onNextLevel,
  onRetryLevel,
  onRestartGame,
  onOpenLevelSelect,
  onBackToMenu,
}: OverlayModalProps) {
  if (phase === 'PLAYING' || phase === 'TITLE_MENU' || phase === 'LEVEL_SELECT') {
    return null;
  }

  const currentLevel = LEVELS[levelIndex];
  const nextLevel = LEVELS[levelIndex + 1];

  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center overflow-y-auto bg-[#07080D]/80 p-4 backdrop-blur-xs">
      <div className="my-auto w-full max-w-md rounded-xl border border-[#24283B] bg-[#10121C] p-6 shadow-2xl sm:p-7">
        {phase === 'PAUSED' && (
          <div className="space-y-5 text-center">
            <div>
              <div className="text-xs font-medium text-slate-400">
                Bölüm {levelIndex + 1} · {currentLevel.name}
              </div>
              <h2 className="mt-1 font-display text-2xl font-bold text-white">
                Oyun Duraklatıldı
              </h2>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onResume}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-red-500 cursor-pointer whitespace-nowrap"
              >
                <Play className="h-4 w-4 fill-current" />
                Devam Et
              </button>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onOpenLevelSelect}
                  className="flex items-center justify-center gap-1.5 rounded-lg border border-[#24283B] bg-[#161928] px-3 py-2.5 text-xs font-semibold text-slate-200 transition-colors hover:bg-[#1E2236] cursor-pointer whitespace-nowrap"
                >
                  <LayoutGrid className="h-3.5 w-3.5 text-rose-400" />
                  Bölüm Seç
                </button>
                <button
                  type="button"
                  onClick={onBackToMenu}
                  className="flex items-center justify-center gap-1.5 rounded-lg border border-[#24283B] bg-[#161928] px-3 py-2.5 text-xs font-semibold text-slate-200 transition-colors hover:bg-[#1E2236] cursor-pointer whitespace-nowrap"
                >
                  Ana Menü
                </button>
              </div>
            </div>
          </div>
        )}

        {phase === 'LEVEL_COMPLETE' && (
          <div className="space-y-5">
            <div>
              <div className="text-xs font-semibold text-emerald-400">
                Bölüm {levelIndex + 1} Temizlendi
              </div>
              <h2 className="mt-1 font-display text-2xl font-bold text-white">
                {currentLevel.name} Yıkıldı
              </h2>
              {nextLevel && (
                <p className="mt-2 text-sm text-slate-300">
                  Sıradaki:{' '}
                  <strong className="text-slate-100">
                    Bölüm {nextLevel.id} — {nextLevel.name}
                  </strong>
                  . {nextLevel.subtitle}
                </p>
              )}
            </div>

            <div className="flex items-center justify-between rounded-lg bg-[#07080D] px-4 py-3 text-sm">
              <span className="text-slate-400">Mevcut Skor</span>
              <span className="font-mono-tabular font-bold text-amber-400">
                {score.toLocaleString('tr-TR')}
              </span>
            </div>

            <button
              type="button"
              onClick={onNextLevel}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 px-5 py-3 text-sm font-bold text-slate-950 transition-colors hover:bg-emerald-400 cursor-pointer"
            >
              <Play className="h-4 w-4 fill-current" />
              Sonraki Bölüme Geç
            </button>
          </div>
        )}

        {phase === 'GAME_OVER' && (
          <div className="space-y-5 text-center">
            <div>
              <div className="text-xs font-semibold text-rose-400">
                Top Boşluğa Düştü
              </div>
              <h2 className="mt-1 font-display text-3xl font-extrabold text-white">
                Kaybettin
              </h2>
              <p className="mt-2 text-sm text-slate-300">
                Bölüm {levelIndex + 1} ({currentLevel.name}) turunda tek can hakkını kaybettin.
                Bu bölümü hemen yeniden oynayabilirsin.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-lg bg-[#07080D] p-4 text-sm">
              <div>
                <div className="text-xs text-slate-400">Skorun</div>
                <div className="mt-0.5 font-mono-tabular text-lg font-bold text-white">
                  {score.toLocaleString('tr-TR')}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">En Yüksek</div>
                <div className="mt-0.5 font-mono-tabular text-lg font-bold text-amber-400">
                  {highScore.toLocaleString('tr-TR')}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onRetryLevel}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-red-500 cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="h-4 w-4" />
                Bu Bölümü Tekrar Oyna
              </button>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onOpenLevelSelect}
                  className="flex items-center justify-center gap-1.5 rounded-lg border border-[#24283B] bg-[#161928] px-3 py-2.5 text-xs font-semibold text-slate-200 transition-colors hover:bg-[#1E2236] cursor-pointer whitespace-nowrap"
                >
                  <LayoutGrid className="h-3.5 w-3.5 text-rose-400" />
                  Bölüm Seç
                </button>
                <button
                  type="button"
                  onClick={onBackToMenu}
                  className="flex items-center justify-center gap-1.5 rounded-lg border border-[#24283B] bg-[#161928] px-3 py-2.5 text-xs font-semibold text-slate-200 transition-colors hover:bg-[#1E2236] cursor-pointer whitespace-nowrap"
                >
                  Ana Menü
                </button>
              </div>
            </div>
          </div>
        )}

        {phase === 'VICTORY' && (
          <div className="space-y-5 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-500/15 text-amber-400">
              <Trophy className="h-6 w-6" />
            </div>
            <div>
              <div className="text-xs font-semibold text-emerald-400">
                {LEVELS.length}/{LEVELS.length} Bölüm Tamamlandı
              </div>
              <h2 className="mt-1 font-display text-3xl font-extrabold text-white">
                Tebrikler! Oyunu Bitirdin
              </h2>
              <p className="mt-2 text-sm text-slate-300">
                Tüm Tokyo bölgelerindeki barikatların canını tükettin ve arenayı fethettin.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-lg bg-[#07080D] p-4 text-sm">
              <div>
                <div className="text-xs text-slate-400">Final Skoru</div>
                <div className="mt-0.5 font-mono-tabular text-lg font-bold text-white">
                  {score.toLocaleString('tr-TR')}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">En Yüksek</div>
                <div className="mt-0.5 font-mono-tabular text-lg font-bold text-amber-400">
                  {highScore.toLocaleString('tr-TR')}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onRestartGame}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-red-500 cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="h-4 w-4" />
                Baştan Oyna
              </button>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onOpenLevelSelect}
                  className="flex items-center justify-center gap-1.5 rounded-lg border border-[#24283B] bg-[#161928] px-3 py-2.5 text-xs font-semibold text-slate-200 transition-colors hover:bg-[#1E2236] cursor-pointer whitespace-nowrap"
                >
                  <LayoutGrid className="h-3.5 w-3.5 text-rose-400" />
                  Bölüm Seç
                </button>
                <button
                  type="button"
                  onClick={onBackToMenu}
                  className="flex items-center justify-center gap-1.5 rounded-lg border border-[#24283B] bg-[#161928] px-3 py-2.5 text-xs font-semibold text-slate-200 transition-colors hover:bg-[#1E2236] cursor-pointer whitespace-nowrap"
                >
                  Ana Menü
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
