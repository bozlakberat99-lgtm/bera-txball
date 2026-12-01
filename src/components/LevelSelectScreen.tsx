import { ArrowLeft, CheckCircle2, Play } from 'lucide-react';
import { computeLevelWallHp, LEVELS } from '../game/levels';

interface LevelSelectScreenProps {
  clearedLevels: number[];
  onSelectLevel: (levelIndex: number) => void;
  onBack: () => void;
}

const BRICK_CELL_COLORS: Record<string, string> = {
  '1': '#F43F5E',
  '2': '#3B82F6',
  '3': '#D97706',
  '4': '#64748B',
  '5': '#7C3AED',
  '6': '#FBBF24',
  B: '#DC2626',
  P: '#06B6D4',
  S: '#475569',
};

export function LevelSelectScreen({
  clearedLevels,
  onSelectLevel,
  onBack,
}: LevelSelectScreenProps) {
  return (
    <div className="min-h-screen bg-[#07080D] px-4 py-6 text-slate-100 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-[1260px]">
        {/* Header Bar */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-[#24283B] pb-4">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-2 rounded-lg border border-[#24283B] bg-[#10121C] px-3.5 py-2 text-xs font-semibold text-slate-200 transition-colors hover:bg-[#191D2D] cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="h-4 w-4 text-rose-400" />
              Ana Menü
            </button>
            <div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-white">
                Bölüm Seç
              </h1>
              <p className="text-xs text-slate-400">
                Her turda 1 can hakkın vardır · İstediğin Tokyo bölgesinden hemen başla
              </p>
            </div>
          </div>

          <div className="font-mono-tabular text-xs font-semibold text-slate-300">
            <span className="text-emerald-400">{clearedLevels.length}</span>
            <span className="text-slate-500"> / {LEVELS.length} Bölüm Tamamlandı</span>
          </div>
        </div>

        {/* Levels Grid */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {LEVELS.map((level, idx) => {
            const wallHp = computeLevelWallHp(idx);
            const isCleared = clearedLevels.includes(level.id);

            return (
              <button
                key={level.id}
                type="button"
                onClick={() => onSelectLevel(idx)}
                className="group flex flex-col justify-between gap-4 rounded-xl border border-[#24283B] bg-[#10121C] p-4 text-left transition-colors hover:border-rose-500/70 hover:bg-[#151826] focus-visible:outline-2 focus-visible:outline-rose-500 cursor-pointer"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-mono-tabular text-xs font-semibold text-rose-400">
                        BÖLÜM {level.id}
                      </div>
                      <h2 className="mt-0.5 font-display text-lg font-bold text-white group-hover:text-rose-200">
                        {level.name}
                      </h2>
                    </div>

                    {isCleared && (
                      <span
                        className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 shrink-0"
                        title="Bu bölüm tamamlandı"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Geçildi
                      </span>
                    )}
                  </div>

                  <p className="text-xs leading-relaxed text-slate-400">
                    {level.subtitle}
                  </p>

                  {/* Mini Wall Layout Preview */}
                  <div className="rounded-lg border border-[#1B1E2E] bg-[#07080D] p-2.5">
                    <div className="flex flex-col gap-1">
                      {level.layout.map((rowStr, rIdx) => (
                        <div key={rIdx} className="grid grid-cols-11 gap-0.5">
                          {Array.from({ length: 11 }).map((_, cIdx) => {
                            const ch = rowStr[cIdx] ?? '.';
                            const color = BRICK_CELL_COLORS[ch];
                            return (
                              <span
                                key={cIdx}
                                className="h-1.5 rounded-[1px]"
                                style={{
                                  backgroundColor: color ?? 'transparent',
                                  opacity: color ? 0.92 : 0,
                                }}
                              />
                            );
                          })}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Unboxed Stats & Launch Strip */}
                <div className="flex items-center justify-between border-t border-[#1D2133] pt-3 text-xs">
                  <div className="flex items-center gap-2 font-mono-tabular text-slate-300">
                    <span>{wallHp} HP</span>
                    <span className="text-slate-600" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-slate-400">Hız {level.ballSpeed}</span>
                  </div>

                  <span className="inline-flex items-center gap-1 font-semibold text-rose-400 group-hover:text-rose-300">
                    <Play className="h-3.5 w-3.5 fill-current" />
                    Başla
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
