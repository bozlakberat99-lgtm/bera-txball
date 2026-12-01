import { POWERUP_CATALOG, PowerUpType } from '../game/types';

interface PowerUpIconProps {
  type: PowerUpType;
  size?: 'sm' | 'md';
}

export function PowerUpIcon({ type, size = 'md' }: PowerUpIconProps) {
  const meta = POWERUP_CATALOG[type];
  const boxCls = size === 'sm' ? 'h-6 w-8 rounded' : 'h-7 w-9 rounded-md';

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center border border-black/60 shadow-xs ${boxCls}`}
      style={{ backgroundColor: meta.color }}
      aria-hidden="true"
    >
      {type === 'EXPAND' && (
        <svg viewBox="0 0 28 16" className="h-3.5 w-5" fill="none">
          <path
            d="M7 4L2 8L7 12M21 4L26 8L21 12M3 8H25"
            stroke="#07080D"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}

      {type === 'MULTIBALL' && (
        <svg viewBox="0 0 28 16" className="h-3.5 w-5" fill="none">
          <circle cx="8" cy="11" r="3.4" fill="#07080D" />
          <circle cx="20" cy="11" r="3.4" fill="#07080D" />
          <circle cx="14" cy="4.8" r="3.4" fill="#07080D" />
        </svg>
      )}

      {type === 'FIREBALL' && (
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
          <path
            d="M12.8 2.5C13.6 6.2 10.6 8.4 9.7 10.8C9 12.6 9.8 14.3 11.4 14.8C10.9 13.4 11.7 11.8 13.3 10.7C14.7 12.1 16.5 14 16.5 16.2C16.5 19.3 14.2 21.5 11.5 21.5C8.1 21.5 5.8 18.8 5.8 15.3C5.8 10.6 9.6 7.3 12.8 2.5Z"
            fill="#07080D"
          />
        </svg>
      )}

      {type === 'LASER' && (
        <svg viewBox="0 0 24 18" className="h-3.5 w-4" fill="none">
          <path
            d="M7 2V11M17 2V11"
            stroke="#07080D"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <rect x="3" y="13" width="18" height="3.2" rx="1.2" fill="#07080D" />
        </svg>
      )}
    </span>
  );
}
