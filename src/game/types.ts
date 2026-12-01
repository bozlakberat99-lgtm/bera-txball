export type GamePhase =
  | 'TITLE_MENU'
  | 'LEVEL_SELECT'
  | 'PLAYING'
  | 'PAUSED'
  | 'LEVEL_COMPLETE'
  | 'GAME_OVER'
  | 'VICTORY';

export type BrickKind =
  | 'STANDARD'
  | 'REINFORCED'
  | 'ARMORED'
  | 'TITANIUM'
  | 'OBSIDIAN'
  | 'CITADEL'
  | 'EXPLOSIVE'
  | 'POWER'
  | 'STEEL';

export type PowerUpType =
  | 'EXPAND'
  | 'MULTIBALL'
  | 'FIREBALL'
  | 'LASER';

export interface PowerUpMeta {
  type: PowerUpType;
  label: string;
  description: string;
  color: string;
  accentColor: string;
  durationSec?: number;
}

export const POWERUP_CATALOG: Record<PowerUpType, PowerUpMeta> = {
  EXPAND: {
    type: 'EXPAND',
    label: 'Geniş Kalkan',
    description: 'Alt savunma barını genişleterek kontrolü artırır.',
    color: '#38BDF8',
    accentColor: '#E0F2FE',
    durationSec: 15,
  },
  MULTIBALL: {
    type: 'MULTIBALL',
    label: 'Çoklu Küre',
    description: 'Aynı anda 3 küreyle duvarlara yoğun saldırı başlatır.',
    color: '#FB7185',
    accentColor: '#FFE4E6',
  },
  FIREBALL: {
    type: 'FIREBALL',
    label: 'Kakuja Alevi',
    description: 'Tuğlaları sekmeden delip geçer, çeliği bile parçalar.',
    color: '#EF4444',
    accentColor: '#FCA5A5',
    durationSec: 10,
  },
  LASER: {
    type: 'LASER',
    label: 'Kızıl Işın',
    description: 'Boşluk veya yukarı tuşuyla ikili lazer ışını ateşler.',
    color: '#F59E0B',
    accentColor: '#FDE68A',
    durationSec: 12,
  },
};

export interface Brick {
  id: number;
  row: number;
  col: number;
  x: number;
  y: number;
  width: number;
  height: number;
  kind: BrickKind;
  hp: number;
  maxHp: number;
  color: string;
  borderColor: string;
  points: number;
  hitFlash: number;
  guaranteedPowerUp?: PowerUpType;
}

export interface Ball {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  speed: number;
  stuckToPaddle: boolean;
  stuckOffset: number;
  trail: Array<{ x: number; y: number }>;
}

export interface Paddle {
  x: number;
  y: number;
  width: number;
  baseWidth: number;
  height: number;
  speed: number;
  vx: number;
  laserCooldown: number;
}

export interface PowerUpCapsule {
  id: number;
  x: number;
  y: number;
  width: number;
  height: number;
  vy: number;
  type: PowerUpType;
  pulse: number;
}

export interface LaserBolt {
  id: number;
  x: number;
  y: number;
  vy: number;
  width: number;
  height: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
}

export interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color: string;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  alpha: number;
  life: number;
}

export interface ActiveEffect {
  type: PowerUpType;
  remaining: number;
  duration: number;
}

export interface LevelDefinition {
  id: number;
  name: string;
  subtitle: string;
  ballSpeed: number;
  paddleWidth: number;
  powerUpChance: number;
  layout: string[];
}

export interface HudSnapshot {
  score: number;
  highScore: number;
  lives: number;
  maxLives: number;
  levelIndex: number;
  totalLevels: number;
  levelName: string;
  bricksRemaining: number;
  bricksTotal: number;
  wallHp: number;
  wallMaxHp: number;
  activeEffects: ActiveEffect[];
  combo: number;
  lastDropNotice: string | null;
}
