import { HudSnapshot, POWERUP_CATALOG, PowerUpType } from '../game/types';
import { PowerUpIcon } from './PowerUpIcon';

interface SideGuideProps {
  hud: HudSnapshot;
}

const FEATURED_POWERUPS: PowerUpType[] = [
  'EXPAND',
  'MULTIBALL',
  'FIREBALL',
  'LASER',
];

export function SideGuide({ hud }: SideGuideProps) {
  const wallPct =
    hud.wallMaxHp > 0 ? Math.round((hud.wallHp / hud.wallMaxHp) * 100) : 0;

  return (
    <aside className="flex w-full flex-col gap-5 rounded-xl border border-[#24283B] bg-[#10121C] p-5 lg:w-80 shrink-0">
      {/* Level & Live Status */}
      <div>
        <div className="text-xs font-medium text-slate-400">Mevcut Bölge</div>
        <h2 className="mt-1 font-display text-lg font-bold text-slate-100">
          {hud.levelIndex + 1}. {hud.levelName}
        </h2>
        <div className="mt-2 flex items-center justify-between text-xs text-slate-300">
          <span>Toplam Duvar Canı</span>
          <span className="font-mono-tabular font-semibold text-emerald-400">
            {hud.wallHp}/{hud.wallMaxHp} HP (%{wallPct})
          </span>
        </div>
        {hud.combo >= 3 && (
          <div className="mt-1.5 font-mono-tabular text-xs font-semibold text-rose-400">
            Kagune Kombo: ×{hud.combo}
          </div>
        )}
        {hud.lastDropNotice && (
          <p className="mt-2 rounded-lg bg-[#171A29] px-3 py-2 text-xs leading-relaxed text-slate-200">
            {hud.lastDropNotice}
          </p>
        )}
      </div>

      <div className="h-px bg-[#24283B]" />

      {/* Active Power-Up Timers */}
      <div>
        <h3 className="text-xs font-semibold tracking-wide text-slate-300">
          Aktif Özellikler
        </h3>
        {hud.activeEffects.length === 0 ? (
          <p className="mt-2 text-xs text-slate-500">
            Şu an aktif özellik yok. Tuğlalardan düşen kapsülleri yakala.
          </p>
        ) : (
          <div className="mt-2.5 flex flex-col gap-2.5">
            {hud.activeEffects.map((eff) => {
              const meta = POWERUP_CATALOG[eff.type];
              const pct = Math.max(0, Math.min(100, (eff.remaining / eff.duration) * 100));
              return (
                <div key={eff.type} className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 font-medium text-slate-100">
                      <PowerUpIcon type={eff.type} size="sm" />
                      {meta.label}
                    </span>
                    <span className="font-mono-tabular text-slate-400">
                      {eff.remaining.toFixed(1)}s
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#191D2E]">
                    <div
                      className="h-full rounded-full transition-[width] duration-75"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: meta.color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="h-px bg-[#24283B]" />

      {/* Brick Types */}
      <div>
        <h3 className="text-xs font-semibold tracking-wide text-slate-300">
          Duvar & Tuğla Yapısı
        </h3>
        <ul className="mt-2.5 space-y-2 text-xs text-slate-300">
          <li className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <span className="inline-block h-3 w-6 rounded-xs bg-rose-500 border border-rose-300/60" />
              <span>Standart Tuğla</span>
            </span>
            <span className="font-mono-tabular text-slate-400">1 Can</span>
          </li>
          <li className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <span className="inline-block h-3 w-6 rounded-xs bg-blue-500 border border-blue-300/60" />
              <span>Güçlendirilmiş</span>
            </span>
            <span className="font-mono-tabular text-slate-400">2 Can</span>
          </li>
          <li className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <span className="inline-block h-3 w-6 rounded-xs bg-amber-600 border border-amber-300/60" />
              <span>Zırhlı / Hisar</span>
            </span>
            <span className="font-mono-tabular text-slate-400">3–6 Can</span>
          </li>
          <li className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <span className="inline-flex h-3 w-6 items-center justify-center rounded-xs bg-red-600 text-[8px] font-bold text-amber-200 border border-red-300/60">
                TNT
              </span>
              <span>Patlayıcı Blok</span>
            </span>
            <span className="font-mono-tabular text-slate-400">Alan Hasarı</span>
          </li>
          <li className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <span className="inline-flex h-3 w-6 items-center justify-center rounded-xs bg-cyan-500 text-[8px] font-bold text-white border border-cyan-200/60">
                ★
              </span>
              <span>Özellik Kristali</span>
            </span>
            <span className="font-mono-tabular text-slate-400">Kesin Kapsül</span>
          </li>
          <li className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <span className="inline-flex h-3 w-6 items-center justify-center rounded-xs bg-slate-700 text-[9px] font-bold text-slate-200 border border-slate-400/60">
                ∞
              </span>
              <span>Çelik Bariyer</span>
            </span>
            <span className="font-mono-tabular text-slate-400">Ateş/TNT Kırar</span>
          </li>
        </ul>
      </div>

      <div className="h-px bg-[#24283B]" />

      {/* Power-up Legend (Visual Icons Only) */}
      <div>
        <h3 className="text-xs font-semibold tracking-wide text-slate-300">
          Düşen Özellikler
        </h3>
        <div className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-2.5 text-xs">
          {FEATURED_POWERUPS.map((type) => {
            const meta = POWERUP_CATALOG[type];
            return (
              <div key={type} className="flex items-center gap-2">
                <PowerUpIcon type={type} size="sm" />
                <span className="truncate text-slate-300" title={meta.description}>
                  {meta.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="h-px bg-[#24283B]" />

      {/* Controls */}
      <div className="space-y-1.5 text-xs text-slate-400">
        <div className="font-semibold text-slate-300">Kontroller</div>
        <div className="flex justify-between">
          <span>Hareket</span>
          <span className="font-mono-tabular text-slate-200">← → veya A / D</span>
        </div>
        <div className="flex justify-between">
          <span>Fırlat / Işın</span>
          <span className="font-mono-tabular text-slate-200">Boşluk / ↑ / Tık</span>
        </div>
        <div className="flex justify-between">
          <span>Duraklat</span>
          <span className="font-mono-tabular text-slate-200">P veya Esc</span>
        </div>
      </div>
    </aside>
  );
}
