import { LEVELS } from './levels';
import { soundEngine } from './sound';
import {
  ActiveEffect,
  Ball,
  Brick,
  BrickKind,
  FloatingText,
  HudSnapshot,
  LaserBolt,
  Paddle,
  Particle,
  POWERUP_CATALOG,
  PowerUpCapsule,
  PowerUpType,
  Shockwave,
} from './types';

export const CANVAS_WIDTH = 900;
export const CANVAS_HEIGHT = 640;

const ROW_PALETTE = [
  { color: '#F43F5E', border: '#FDA4AF' },
  { color: '#F59E0B', border: '#FDE68A' },
  { color: '#10B981', border: '#A7F3D0' },
  { color: '#0EA5E9', border: '#BAE6FD' },
  { color: '#6366F1', border: '#C7D2FE' },
  { color: '#EC4899', border: '#FBCFE8' },
  { color: '#14B8A6', border: '#99F6E4' },
];

export interface InputState {
  left: boolean;
  right: boolean;
  fire: boolean;
  pointerX: number | null;
}

export interface EngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onLevelComplete: (levelIndex: number, score: number) => void;
  onGameOver: (score: number, levelIndex: number) => void;
  onVictory: (score: number) => void;
}

export class DxBallEngine {
  private callbacks: EngineCallbacks;
  private nextId = 1;

  public score = 0;
  public highScore = 0;
  public lives = 1;
  public maxLives = 1;
  public levelIndex = 0;
  private levelStartScore = 0;

  private bricks: Brick[] = [];
  private balls: Ball[] = [];
  private paddle: Paddle;
  private capsules: PowerUpCapsule[] = [];
  private lasers: LaserBolt[] = [];
  private particles: Particle[] = [];
  private shockwaves: Shockwave[] = [];
  private floatingTexts: FloatingText[] = [];
  private activeEffects: Map<PowerUpType, { remaining: number; duration: number }> = new Map();

  private combo = 0;
  private comboTimer = 0;
  private screenShake = 0;
  private reducedMotion = false;
  private lastDropNotice: string | null = null;
  private dropNoticeTimer = 0;
  private totalDestructibleBricks = 0;
  private totalWallHp = 0;
  private displayedWallHp = 0;
  private wallDamageLagHp = 0;
  private levelFinished = false;
  private hudThrottle = 0;

  private backdropImg: HTMLImageElement | null = null;
  private backdropLoaded = false;
  private rainDrops: Array<{
    x: number;
    y: number;
    vx: number;
    vy: number;
    len: number;
    alpha: number;
  }> = [];
  private embers: Array<{
    x: number;
    y: number;
    vx: number;
    vy: number;
    size: number;
    alpha: number;
  }> = [];

  constructor(callbacks: EngineCallbacks, initialHighScore = 0) {
    this.callbacks = callbacks;
    this.highScore = initialHighScore;
    if (typeof window !== 'undefined' && window.matchMedia) {
      this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    if (typeof Image !== 'undefined') {
      const img = new Image();
      img.onload = () => {
        this.backdropLoaded = true;
      };
      img.src = '/src/assets/images/tokyo_ghoul_arena_1796134201001.jpg';
      this.backdropImg = img;
    }
    this.initAtmosphere();
    this.paddle = this.createDefaultPaddle(132);
    this.loadLevel(0);
  }

  private initAtmosphere() {
    this.rainDrops = Array.from({ length: 38 }, () => ({
      x: Math.random() * CANVAS_WIDTH,
      y: Math.random() * CANVAS_HEIGHT,
      vx: -65 - Math.random() * 25,
      vy: 420 + Math.random() * 180,
      len: 12 + Math.random() * 16,
      alpha: 0.12 + Math.random() * 0.16,
    }));
    this.embers = Array.from({ length: 18 }, () => ({
      x: Math.random() * CANVAS_WIDTH,
      y: Math.random() * CANVAS_HEIGHT,
      vx: (Math.random() - 0.5) * 26,
      vy: -24 - Math.random() * 34,
      size: 1.6 + Math.random() * 2.4,
      alpha: 0.25 + Math.random() * 0.45,
    }));
  }

  private createDefaultPaddle(baseWidth: number): Paddle {
    return {
      x: CANVAS_WIDTH / 2 - baseWidth / 2,
      y: CANVAS_HEIGHT - 42,
      width: baseWidth,
      baseWidth,
      height: 16,
      speed: 860,
      vx: 0,
      laserCooldown: 0,
    };
  }

  public startNewGame(startLevelIndex = 0) {
    this.score = 0;
    this.levelStartScore = 0;
    this.maxLives = 1;
    this.lives = 1;
    this.combo = 0;
    this.comboTimer = 0;
    this.lastDropNotice = null;
    this.loadLevel(startLevelIndex);
    this.emitHud();
  }

  public retryCurrentLevel() {
    this.score = this.levelStartScore;
    this.maxLives = 1;
    this.lives = 1;
    this.combo = 0;
    this.comboTimer = 0;
    this.lastDropNotice = null;
    this.loadLevel(this.levelIndex);
    this.emitHud();
  }

  public loadLevel(index: number) {
    const safeIndex = Math.max(0, Math.min(LEVELS.length - 1, index));
    this.levelIndex = safeIndex;
    this.maxLives = 1;
    this.lives = 1;
    this.levelStartScore = this.score;
    const def = LEVELS[safeIndex];

    this.levelFinished = false;
    this.bricks = [];
    this.capsules = [];
    this.lasers = [];
    this.particles = [];
    this.shockwaves = [];
    this.floatingTexts = [];
    this.activeEffects.clear();
    this.combo = 0;
    this.comboTimer = 0;

    const cols = 11;
    const padX = 28;
    const gap = 6;
    const topY = 58;
    const brickW = (CANVAS_WIDTH - padX * 2 - gap * (cols - 1)) / cols;
    const brickH = 28;

    let destructibleCount = 0;
    let wallHpSum = 0;

    def.layout.forEach((rowStr, r) => {
      for (let c = 0; c < Math.min(cols, rowStr.length); c++) {
        const ch = rowStr[c];
        if (ch === '.') continue;

        const x = padX + c * (brickW + gap);
        const y = topY + r * (brickH + gap);
        const brick = this.createBrickFromChar(ch, r, c, x, y, brickW, brickH);
        this.bricks.push(brick);
        if (brick.kind !== 'STEEL') {
          destructibleCount++;
          wallHpSum += brick.maxHp;
        }
      }
    });

    this.totalDestructibleBricks = destructibleCount;
    this.totalWallHp = wallHpSum;
    this.displayedWallHp = wallHpSum;
    this.wallDamageLagHp = wallHpSum;
    this.paddle = this.createDefaultPaddle(def.paddleWidth);
    this.spawnRestingBall();
    this.emitHud();
  }

  private createBrickFromChar(
    ch: string,
    row: number,
    col: number,
    x: number,
    y: number,
    width: number,
    height: number
  ): Brick {
    const id = this.nextId++;
    const palette = ROW_PALETTE[row % ROW_PALETTE.length];

    let kind: BrickKind = 'STANDARD';
    let hp = 1;
    let color = palette.color;
    let borderColor = palette.border;
    let points = 50;
    let guaranteedPowerUp: PowerUpType | undefined;

    switch (ch) {
      case '2':
        kind = 'REINFORCED';
        hp = 2;
        color = '#3B82F6';
        borderColor = '#93C5FD';
        points = 100;
        break;
      case '3':
        kind = 'ARMORED';
        hp = 3;
        color = '#D97706';
        borderColor = '#FDE68A';
        points = 160;
        break;
      case '4':
        kind = 'TITANIUM';
        hp = 4;
        color = '#475569';
        borderColor = '#CBD5E1';
        points = 240;
        break;
      case '5':
        kind = 'OBSIDIAN';
        hp = 5;
        color = '#7C3AED';
        borderColor = '#DDD6FE';
        points = 320;
        break;
      case '6':
        kind = 'CITADEL';
        hp = 6;
        color = '#1E293B';
        borderColor = '#FBBF24';
        points = 420;
        break;
      case 'B':
        kind = 'EXPLOSIVE';
        hp = 1;
        color = '#DC2626';
        borderColor = '#FCA5A5';
        points = 150;
        break;
      case 'P':
        kind = 'POWER';
        hp = 1;
        color = '#06B6D4';
        borderColor = '#A5F3FC';
        points = 120;
        guaranteedPowerUp = this.rollPowerUp(true);
        break;
      case 'S':
        kind = 'STEEL';
        hp = 999;
        color = '#334155';
        borderColor = '#94A3B8';
        points = 200;
        break;
      default:
        break;
    }

    return {
      id,
      row,
      col,
      x,
      y,
      width,
      height,
      kind,
      hp,
      maxHp: hp,
      color,
      borderColor,
      points,
      hitFlash: 0,
      guaranteedPowerUp,
    };
  }

  private spawnRestingBall() {
    const def = LEVELS[this.levelIndex];
    const baseSpeed = def.ballSpeed;
    const radius = 8;
    this.balls = [
      {
        id: this.nextId++,
        x: this.paddle.x + this.paddle.width / 2,
        y: this.paddle.y - radius - 1,
        vx: 0,
        vy: 0,
        radius,
        speed: baseSpeed,
        stuckToPaddle: true,
        stuckOffset: 0,
        trail: [],
      },
    ];
  }

  public launchStuckBalls() {
    let launchedAny = false;
    for (const ball of this.balls) {
      if (ball.stuckToPaddle) {
        ball.stuckToPaddle = false;
        const speed = ball.speed;
        // Angle slightly influenced by where it sits on paddle + mild randomness
        const norm = Math.max(-0.75, Math.min(0.75, ball.stuckOffset / (this.paddle.width / 2)));
        const angle = -Math.PI / 2 + norm * 0.55 + (Math.random() - 0.5) * 0.14;
        ball.vx = Math.cos(angle) * speed;
        ball.vy = Math.sin(angle) * speed;
        launchedAny = true;
      }
    }
    if (launchedAny) {
      soundEngine.paddleBounce();
    }
  }

  private recalculatePaddleWidth() {
    const factor = this.activeEffects.has('EXPAND') ? 1.44 : 1;
    const newWidth = Math.max(80, Math.min(230, Math.round(this.paddle.baseWidth * factor)));
    const center = this.paddle.x + this.paddle.width / 2;
    this.paddle.width = newWidth;
    this.paddle.x = Math.max(8, Math.min(CANVAS_WIDTH - newWidth - 8, center - newWidth / 2));
  }

  public update(dt: number, input: InputState) {
    if (this.levelFinished) return;

    const clampedDt = Math.min(dt, 0.035);

    // Update timers
    if (this.comboTimer > 0) {
      this.comboTimer -= clampedDt;
      if (this.comboTimer <= 0) this.combo = 0;
    }

    if (this.dropNoticeTimer > 0) {
      this.dropNoticeTimer -= clampedDt;
      if (this.dropNoticeTimer <= 0) {
        this.lastDropNotice = null;
      }
    }

    if (this.screenShake > 0) {
      this.screenShake = Math.max(0, this.screenShake - clampedDt * 28);
    }

    // Update active effects
    let effectsChanged = false;
    for (const [type, eff] of this.activeEffects.entries()) {
      eff.remaining -= clampedDt;
      if (eff.remaining <= 0) {
        this.activeEffects.delete(type);
        effectsChanged = true;
      }
    }
    if (effectsChanged) {
      this.recalculatePaddleWidth();
    }

    // Move paddle (keyboard takes precedence if pressed; otherwise pointerX)
    const prevPaddleX = this.paddle.x;
    if (input.left && !input.right) {
      this.paddle.x -= this.paddle.speed * clampedDt;
    } else if (input.right && !input.left) {
      this.paddle.x += this.paddle.speed * clampedDt;
    } else if (input.pointerX !== null) {
      const targetX = input.pointerX - this.paddle.width / 2;
      this.paddle.x += (targetX - this.paddle.x) * Math.min(1, clampedDt * 32);
    }

    this.paddle.x = Math.max(8, Math.min(CANVAS_WIDTH - this.paddle.width - 8, this.paddle.x));
    this.paddle.vx = (this.paddle.x - prevPaddleX) / Math.max(clampedDt, 0.001);

    // Laser firing
    if (this.paddle.laserCooldown > 0) {
      this.paddle.laserCooldown -= clampedDt;
    }
    if (input.fire) {
      const hasStuck = this.balls.some((b) => b.stuckToPaddle);
      if (hasStuck) {
        this.launchStuckBalls();
      } else if (this.activeEffects.has('LASER') && this.paddle.laserCooldown <= 0) {
        this.fireLasers();
      }
    }

    // Update balls with sub-stepping
    this.updateBalls(clampedDt);

    // Update lasers
    this.updateLasers(clampedDt);

    // Update falling power-up capsules
    this.updateCapsules(clampedDt);

    // Update visual effects
    this.updateVisualEffects(clampedDt);

    // Check level completion
    if (!this.levelFinished && this.getDestructibleCount() === 0) {
      this.levelFinished = true;
      this.emitHud();
      if (this.levelIndex >= LEVELS.length - 1) {
        soundEngine.victory();
        this.callbacks.onVictory(this.score);
      } else {
        soundEngine.levelComplete();
        this.callbacks.onLevelComplete(this.levelIndex, this.score);
      }
      return;
    }

    this.hudThrottle += clampedDt;
    if (this.hudThrottle >= 0.08) {
      this.hudThrottle = 0;
      this.emitHud();
    }
  }

  private fireLasers() {
    this.paddle.laserCooldown = 0.18;
    const leftX = this.paddle.x + 12;
    const rightX = this.paddle.x + this.paddle.width - 16;
    this.lasers.push(
      { id: this.nextId++, x: leftX, y: this.paddle.y - 12, vy: -960, width: 4, height: 14 },
      { id: this.nextId++, x: rightX, y: this.paddle.y - 12, vy: -960, width: 4, height: 14 }
    );
    soundEngine.laser();
  }

  private updateBalls(dt: number) {
    const ballsToRemove = new Set<number>();

    for (const ball of this.balls) {
      if (ball.stuckToPaddle) {
        ball.x = Math.max(
          this.paddle.x + ball.radius + 4,
          Math.min(this.paddle.x + this.paddle.width - ball.radius - 4, this.paddle.x + this.paddle.width / 2 + ball.stuckOffset)
        );
        ball.y = this.paddle.y - ball.radius - 1;
        ball.trail = [];
        continue;
      }

      // Record trail
      ball.trail.push({ x: ball.x, y: ball.y });
      if (ball.trail.length > 9) {
        ball.trail.shift();
      }

      const targetSpeed = ball.speed;
      const currentMag = Math.hypot(ball.vx, ball.vy) || targetSpeed;
      ball.vx = (ball.vx / currentMag) * targetSpeed;
      ball.vy = (ball.vy / currentMag) * targetSpeed;

      const dist = targetSpeed * dt;
      const steps = Math.max(1, Math.ceil(dist / 4));
      const stepDt = dt / steps;

      for (let s = 0; s < steps; s++) {
        ball.x += ball.vx * stepDt;
        ball.y += ball.vy * stepDt;

        // Left & Right walls
        if (ball.x - ball.radius < 6) {
          ball.x = 6 + ball.radius;
          ball.vx = Math.abs(ball.vx);
          soundEngine.wallBounce();
        } else if (ball.x + ball.radius > CANVAS_WIDTH - 6) {
          ball.x = CANVAS_WIDTH - 6 - ball.radius;
          ball.vx = -Math.abs(ball.vx);
          soundEngine.wallBounce();
        }

        // Ceiling
        if (ball.y - ball.radius < 6) {
          ball.y = 6 + ball.radius;
          ball.vy = Math.abs(ball.vy);
          this.enforceMinVerticalVelocity(ball);
          soundEngine.wallBounce();
        }

        // Paddle collision (only when moving downward)
        if (
          ball.vy > 0 &&
          ball.y + ball.radius >= this.paddle.y &&
          ball.y - ball.radius <= this.paddle.y + this.paddle.height &&
          ball.x + ball.radius >= this.paddle.x &&
          ball.x - ball.radius <= this.paddle.x + this.paddle.width
        ) {
          const hitPos =
            (ball.x - (this.paddle.x + this.paddle.width / 2)) / (this.paddle.width / 2);
          const clampedHit = Math.max(-0.95, Math.min(0.95, hitPos));
          // Classic DX-Ball angle mapping: center = straight up (-PI/2), edges = steep angle
          const maxBounceAngle = (64 * Math.PI) / 180;
          const angle = -Math.PI / 2 + clampedHit * maxBounceAngle;

          const speed = ball.speed;
          ball.vx = Math.cos(angle) * speed + Math.max(-60, Math.min(60, this.paddle.vx * 0.08));
          ball.vy = Math.sin(angle) * speed;

          // Re-normalize to exact target speed
          const nm = Math.hypot(ball.vx, ball.vy);
          ball.vx = (ball.vx / nm) * speed;
          ball.vy = (ball.vy / nm) * speed;
          this.enforceMinVerticalVelocity(ball);

          ball.y = this.paddle.y - ball.radius - 0.5;
          this.spawnParticles(ball.x, this.paddle.y, '#F59E0B', 6, 110);
          soundEngine.paddleBounce();
        }

        // Brick collisions
        const isFireball = this.activeEffects.has('FIREBALL');
        for (let i = this.bricks.length - 1; i >= 0; i--) {
          const brick = this.bricks[i];
          const closestX = Math.max(brick.x, Math.min(ball.x, brick.x + brick.width));
          const closestY = Math.max(brick.y, Math.min(ball.y, brick.y + brick.height));
          const dx = ball.x - closestX;
          const dy = ball.y - closestY;

          if (dx * dx + dy * dy <= ball.radius * ball.radius) {
            if (isFireball) {
              // Fireball tears straight through any brick (including steel)
              this.damageBrick(brick, 999, true);
              continue;
            }

            // Determine minimum penetration axis
            const overlapLeft = ball.x + ball.radius - brick.x;
            const overlapRight = brick.x + brick.width - (ball.x - ball.radius);
            const overlapTop = ball.y + ball.radius - brick.y;
            const overlapBottom = brick.y + brick.height - (ball.y - ball.radius);

            const minOverlapX = Math.min(overlapLeft, overlapRight);
            const minOverlapY = Math.min(overlapTop, overlapBottom);

            if (minOverlapX < minOverlapY) {
              ball.vx = overlapLeft < overlapRight ? -Math.abs(ball.vx) : Math.abs(ball.vx);
              ball.x += overlapLeft < overlapRight ? -minOverlapX : minOverlapX;
            } else {
              ball.vy = overlapTop < overlapBottom ? -Math.abs(ball.vy) : Math.abs(ball.vy);
              ball.y += overlapTop < overlapBottom ? -minOverlapY : minOverlapY;
            }

            this.enforceMinVerticalVelocity(ball);
            this.damageBrick(brick, 1, false);
            break; // one brick collision per sub-step for crisp physics
          }
        }

        // Bottom abyss check
        if (ball.y - ball.radius > CANVAS_HEIGHT + 6) {
          ballsToRemove.add(ball.id);
          break;
        }
      }
    }

    if (ballsToRemove.size > 0) {
      this.balls = this.balls.filter((b) => !ballsToRemove.has(b.id));
      if (this.balls.length === 0) {
        this.handleBallLost();
      }
    }
  }

  private enforceMinVerticalVelocity(ball: Ball) {
    const speed = Math.hypot(ball.vx, ball.vy);
    if (speed < 1) return;
    const minVy = speed * 0.28;
    if (Math.abs(ball.vy) < minVy) {
      const signY = ball.vy >= 0 ? 1 : -1;
      const signX = ball.vx >= 0 ? 1 : -1;
      ball.vy = signY * minVy;
      ball.vx = signX * Math.sqrt(Math.max(1, speed * speed - ball.vy * ball.vy));
    }
  }

  private handleBallLost() {
    this.lives -= 1;
    this.combo = 0;
    this.activeEffects.clear();
    this.lasers = [];
    this.capsules = [];
    this.recalculatePaddleWidth();

    if (this.lives <= 0) {
      this.lives = 0;
      soundEngine.gameOver();
      this.emitHud();
      this.callbacks.onGameOver(this.score, this.levelIndex);
      return;
    }

    soundEngine.loseLife();
    this.lastDropNotice = `Top boşluğa düştü · Kalan can: ${this.lives}`;
    this.dropNoticeTimer = 3.0;
    this.spawnRestingBall();
    this.emitHud();
  }

  private updateLasers(dt: number) {
    for (let i = this.lasers.length - 1; i >= 0; i--) {
      const bolt = this.lasers[i];
      bolt.y += bolt.vy * dt;

      if (bolt.y + bolt.height < 0) {
        this.lasers.splice(i, 1);
        continue;
      }

      let hit = false;
      for (let b = this.bricks.length - 1; b >= 0; b--) {
        const brick = this.bricks[b];
        if (
          bolt.x + bolt.width >= brick.x &&
          bolt.x <= brick.x + brick.width &&
          bolt.y <= brick.y + brick.height &&
          bolt.y + bolt.height >= brick.y
        ) {
          this.damageBrick(brick, 1, false);
          this.spawnParticles(bolt.x, bolt.y, '#F59E0B', 5, 130);
          hit = true;
          break;
        }
      }

      if (hit) {
        this.lasers.splice(i, 1);
      }
    }
  }

  private updateCapsules(dt: number) {
    for (let i = this.capsules.length - 1; i >= 0; i--) {
      const cap = this.capsules[i];
      cap.y += cap.vy * dt;
      cap.pulse += dt * 5;

      // Check paddle catch
      if (
        cap.x + cap.width / 2 >= this.paddle.x &&
        cap.x - cap.width / 2 <= this.paddle.x + this.paddle.width &&
        cap.y + cap.height / 2 >= this.paddle.y &&
        cap.y - cap.height / 2 <= this.paddle.y + this.paddle.height
      ) {
        this.applyPowerUp(cap.type, cap.x, this.paddle.y);
        this.capsules.splice(i, 1);
        continue;
      }

      if (cap.y - cap.height > CANVAS_HEIGHT) {
        this.capsules.splice(i, 1);
      }
    }
  }

  private damageBrick(brick: Brick, damage: number, bypassSteel: boolean) {
    // Check if brick still exists in array
    const idx = this.bricks.findIndex((b) => b.id === brick.id);
    if (idx === -1) return;

    if (brick.kind === 'STEEL' && !bypassSteel) {
      brick.hitFlash = 0.14;
      this.spawnParticles(
        brick.x + brick.width / 2,
        brick.y + brick.height / 2,
        '#CBD5E1',
        5,
        140
      );
      soundEngine.steelClang();
      return;
    }

    brick.hp -= damage;
    brick.hitFlash = 0.18;

    if (brick.hp > 0) {
      this.spawnParticles(
        brick.x + brick.width / 2,
        brick.y + brick.height / 2,
        brick.borderColor,
        5,
        140
      );
      soundEngine.brickHit(brick.hp);
      return;
    }

    // Brick destroyed!
    this.bricks.splice(idx, 1);
    this.combo += 1;
    this.comboTimer = 2.4;

    const multiplier = Math.min(3, 1 + Math.floor((this.combo - 1) / 3) * 0.25);
    const earned = Math.round(brick.points * multiplier);
    this.addScore(earned);

    const cx = brick.x + brick.width / 2;
    const cy = brick.y + brick.height / 2;

    this.spawnParticles(cx, cy, brick.color, 14, 210);
    this.floatingTexts.push({
      x: cx,
      y: cy,
      vy: -44,
      text:
        this.combo >= 5
          ? `KAGUNE ×${this.combo} · +${earned}`
          : this.combo >= 3
            ? `+${earned} ×${this.combo}`
            : `+${earned}`,
      color: this.combo >= 5 ? '#F43F5E' : brick.borderColor,
      alpha: 1,
      life: 0.8,
    });

    if (brick.kind === 'EXPLOSIVE') {
      this.triggerExplosion(cx, cy);
    } else {
      soundEngine.brickBreak(this.combo);
    }

    // Power-up drop chance
    if (brick.guaranteedPowerUp) {
      this.spawnCapsule(cx, cy, brick.guaranteedPowerUp);
    } else if (brick.kind !== 'STEEL') {
      const def = LEVELS[this.levelIndex];
      if (Math.random() < def.powerUpChance) {
        this.spawnCapsule(cx, cy, this.rollPowerUp(false));
      }
    }
  }

  private triggerExplosion(cx: number, cy: number) {
    soundEngine.explosion();
    if (!this.reducedMotion) {
      this.screenShake = Math.min(10, this.screenShake + 6.5);
    }
    this.shockwaves.push({
      x: cx,
      y: cy,
      radius: 12,
      maxRadius: 112,
      alpha: 0.9,
      color: '#F97316',
    });
    this.spawnParticles(cx, cy, '#F97316', 22, 280);

    // Collect neighbors within blast radius before mutating
    const blastRadius = 96;
    const neighbors = this.bricks.filter((b) => {
      const bx = b.x + b.width / 2;
      const by = b.y + b.height / 2;
      return Math.hypot(bx - cx, by - cy) <= blastRadius;
    });

    for (const target of neighbors) {
      this.damageBrick(target, 2, true);
    }
  }

  private rollPowerUp(_positiveOnly: boolean): PowerUpType {
    const pool: Array<{ type: PowerUpType; weight: number }> = [
      { type: 'EXPAND', weight: 32 },
      { type: 'MULTIBALL', weight: 28 },
      { type: 'FIREBALL', weight: 20 },
      { type: 'LASER', weight: 20 },
    ];
    const total = pool.reduce((acc, item) => acc + item.weight, 0);
    let roll = Math.random() * total;
    for (const item of pool) {
      roll -= item.weight;
      if (roll <= 0) return item.type;
    }
    return 'EXPAND';
  }

  private spawnCapsule(x: number, y: number, type: PowerUpType) {
    this.capsules.push({
      id: this.nextId++,
      x,
      y,
      width: 44,
      height: 22,
      vy: 215,
      type,
      pulse: 0,
    });
  }

  private applyPowerUp(type: PowerUpType, x: number, y: number) {
    const meta = POWERUP_CATALOG[type];
    soundEngine.powerUp(false);
    this.addScore(75);

    this.lastDropNotice = `${meta.label}: ${meta.description}`;
    this.dropNoticeTimer = 3.2;

    this.floatingTexts.push({
      x,
      y: y - 16,
      vy: -50,
      text: meta.label,
      color: meta.accentColor,
      alpha: 1,
      life: 1.05,
    });
    this.spawnParticles(x, y, meta.color, 12, 160);

    if (type === 'MULTIBALL') {
      this.spawnExtraBalls();
      this.emitHud();
      return;
    }

    const duration = meta.durationSec ?? 12;
    this.activeEffects.set(type, { remaining: duration, duration });

    if (type === 'EXPAND') {
      this.recalculatePaddleWidth();
    }

    this.emitHud();
  }

  private spawnExtraBalls() {
    const maxBalls = 6;
    if (this.balls.length >= maxBalls) return;

    const source = this.balls[0];
    if (!source) return;

    // If source ball was stuck, launch it too
    if (source.stuckToPaddle) {
      this.launchStuckBalls();
    }

    const speed = source.speed;
    const angles = [-0.45, 0.45];

    for (const offsetAngle of angles) {
      if (this.balls.length >= maxBalls) break;
      const baseAngle = Math.atan2(source.vy || -speed, source.vx || 80);
      const nextAngle = baseAngle + offsetAngle;
      this.balls.push({
        id: this.nextId++,
        x: source.x,
        y: source.y,
        vx: Math.cos(nextAngle) * speed,
        vy: Math.sin(nextAngle) * speed,
        radius: source.radius,
        speed: source.speed,
        stuckToPaddle: false,
        stuckOffset: 0,
        trail: [],
      });
    }
  }

  private addScore(points: number) {
    this.score += points;
    if (this.score > this.highScore) {
      this.highScore = this.score;
    }
  }

  private spawnParticles(x: number, y: number, color: string, count: number, maxSpeed: number) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 40 + Math.random() * maxSpeed;
      const maxLife = 0.32 + Math.random() * 0.35;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 35,
        size: 2.5 + Math.random() * 3.5,
        color,
        alpha: 1,
        life: maxLife,
        maxLife,
        gravity: 340,
      });
    }
  }

  private updateVisualEffects(dt: number) {
    for (const brick of this.bricks) {
      if (brick.hitFlash > 0) {
        brick.hitFlash = Math.max(0, brick.hitFlash - dt);
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.alpha = p.life / p.maxLife;
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.radius += 340 * dt;
      sw.alpha = Math.max(0, 1 - sw.radius / sw.maxRadius);
      if (sw.radius >= sw.maxRadius) {
        this.shockwaves.splice(i, 1);
      }
    }

    const currentWallHp = this.getCurrentWallHp();
    this.displayedWallHp += (currentWallHp - this.displayedWallHp) * Math.min(1, dt * 14);
    if (this.wallDamageLagHp > currentWallHp) {
      this.wallDamageLagHp = Math.max(
        currentWallHp,
        this.wallDamageLagHp - Math.max(4, this.totalWallHp * 0.28) * dt
      );
    } else {
      this.wallDamageLagHp = currentWallHp;
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      ft.y += ft.vy * dt;
      ft.alpha = Math.min(1, ft.life * 1.5);
      if (ft.life <= 0) {
        this.floatingTexts.splice(i, 1);
      }
    }
  }

  public getDestructibleCount(): number {
    let count = 0;
    for (const b of this.bricks) {
      if (b.kind !== 'STEEL') count++;
    }
    return count;
  }

  public getCurrentWallHp(): number {
    let hp = 0;
    for (const b of this.bricks) {
      if (b.kind !== 'STEEL') hp += Math.max(0, b.hp);
    }
    return hp;
  }

  public getHudSnapshot(): HudSnapshot {
    const activeEffects: ActiveEffect[] = [];
    for (const [type, data] of this.activeEffects.entries()) {
      activeEffects.push({
        type,
        remaining: data.remaining,
        duration: data.duration,
      });
    }
    const def = LEVELS[this.levelIndex];
    return {
      score: this.score,
      highScore: this.highScore,
      lives: this.lives,
      maxLives: this.maxLives,
      levelIndex: this.levelIndex,
      totalLevels: LEVELS.length,
      levelName: def.name,
      bricksRemaining: this.getDestructibleCount(),
      bricksTotal: this.totalDestructibleBricks,
      wallHp: this.getCurrentWallHp(),
      wallMaxHp: this.totalWallHp,
      activeEffects,
      combo: this.combo,
      lastDropNotice: this.lastDropNotice,
    };
  }

  private emitHud() {
    this.callbacks.onHudUpdate(this.getHudSnapshot());
  }

  public render(ctx: CanvasRenderingContext2D) {
    ctx.save();

    if (this.screenShake > 0.2) {
      const sx = (Math.random() - 0.5) * this.screenShake;
      const sy = (Math.random() - 0.5) * this.screenShake;
      ctx.translate(sx, sy);
    }

    // Tokyo Ghoul obsidian night sky base
    const bgGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
    bgGrad.addColorStop(0, '#07080D');
    bgGrad.addColorStop(1, '#10121C');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Rainy Tokyo skyline backdrop
    if (this.backdropLoaded && this.backdropImg) {
      ctx.save();
      ctx.globalAlpha = 0.42;
      ctx.drawImage(this.backdropImg, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      ctx.restore();
    }

    // Dark obsidian vignette for high contrast brick/ball readability
    const vignette = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
    vignette.addColorStop(0, 'rgba(7, 8, 13, 0.58)');
    vignette.addColorStop(0.55, 'rgba(7, 8, 13, 0.36)');
    vignette.addColorStop(1, 'rgba(7, 8, 13, 0.72)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Tokyo night diagonal rain streaks
    for (const drop of this.rainDrops) {
      if (!this.reducedMotion) {
        drop.x += drop.vx * 0.016;
        drop.y += drop.vy * 0.016;
        if (drop.y > CANVAS_HEIGHT + 20) {
          drop.y = -20;
          drop.x = Math.random() * (CANVAS_WIDTH + 80);
        }
        if (drop.x < -20) {
          drop.x = CANVAS_WIDTH + 20;
        }
      }
      ctx.save();
      ctx.strokeStyle = `rgba(148, 163, 184, ${drop.alpha})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(drop.x, drop.y);
      ctx.lineTo(drop.x - 2.5, drop.y + drop.len);
      ctx.stroke();
      ctx.restore();
    }

    // Rising crimson Kagune embers
    for (const ember of this.embers) {
      if (!this.reducedMotion) {
        ember.x += ember.vx * 0.016;
        ember.y += ember.vy * 0.016;
        if (ember.y < -10) {
          ember.y = CANVAS_HEIGHT + 10;
          ember.x = Math.random() * CANVAS_WIDTH;
        }
      }
      ctx.save();
      ctx.globalAlpha = ember.alpha;
      ctx.fillStyle = '#F43F5E';
      ctx.beginPath();
      ctx.arc(ember.x, ember.y, ember.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Arena boundary frame (obsidian steel & crimson trim)
    ctx.strokeStyle = '#24283B';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(4, CANVAS_HEIGHT);
    ctx.lineTo(4, 4);
    ctx.lineTo(CANVAS_WIDTH - 4, 4);
    ctx.lineTo(CANVAS_WIDTH - 4, CANVAS_HEIGHT);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(220, 38, 38, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(6, CANVAS_HEIGHT);
    ctx.lineTo(6, 6);
    ctx.lineTo(CANVAS_WIDTH - 6, 6);
    ctx.lineTo(CANVAS_WIDTH - 6, CANVAS_HEIGHT);
    ctx.stroke();

    // Subtle bottom void hazard line
    const voidGrad = ctx.createLinearGradient(0, CANVAS_HEIGHT - 16, 0, CANVAS_HEIGHT);
    voidGrad.addColorStop(0, 'rgba(220, 38, 38, 0)');
    voidGrad.addColorStop(1, 'rgba(220, 38, 38, 0.38)');
    ctx.fillStyle = voidGrad;
    ctx.fillRect(6, CANVAS_HEIGHT - 16, CANVAS_WIDTH - 12, 16);

    // Arena-integrated Wall Integrity Bar & Player Life Node
    this.drawWallStatusHeader(ctx);

    // Render bricks
    for (const brick of this.bricks) {
      this.drawBrick(ctx, brick);
    }

    // Render shockwaves
    for (const sw of this.shockwaves) {
      ctx.save();
      ctx.globalAlpha = sw.alpha;
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Render lasers (Kagune crimson-gold beams)
    for (const bolt of this.lasers) {
      ctx.fillStyle = '#F43F5E';
      ctx.fillRect(bolt.x, bolt.y, bolt.width, bolt.height);
      ctx.fillStyle = '#FDE047';
      ctx.fillRect(bolt.x + 1, bolt.y + 2, bolt.width - 2, bolt.height - 4);
    }

    // Render falling capsules
    for (const cap of this.capsules) {
      this.drawCapsule(ctx, cap);
    }

    // Render paddle
    this.drawPaddle(ctx);

    // Render balls
    const isFireball = this.activeEffects.has('FIREBALL');
    for (const ball of this.balls) {
      this.drawBall(ctx, ball, isFireball);
    }

    // Render particles
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      ctx.restore();
    }

    // Render floating score/effect texts
    for (const ft of this.floatingTexts) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, ft.alpha);
      ctx.font = '700 13px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    ctx.restore();
  }

  private drawBrick(ctx: CanvasRenderingContext2D, brick: Brick) {
    const { x, y, width, height, kind, hp, maxHp } = brick;
    const r = 4;

    ctx.save();

    // Base cel-shaded fill
    ctx.fillStyle = brick.hitFlash > 0 ? '#FFFFFF' : brick.color;
    this.roundRectPath(ctx, x, y, width, height, r);
    ctx.fill();

    // Anime cel-shaded diagonal highlight & crisp bottom ink shadow
    if (brick.hitFlash <= 0) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.26)';
      ctx.fillRect(x + 2, y + 2, width - 4, 5);
      ctx.fillStyle = 'rgba(9, 13, 26, 0.34)';
      ctx.fillRect(x + 2, y + height - 5, width - 4, 3);
    }

    // Crisp outer anime ink contour + colored inner rim
    ctx.strokeStyle = '#090D1A';
    ctx.lineWidth = 2;
    this.roundRectPath(ctx, x, y, width, height, r);
    ctx.stroke();

    ctx.strokeStyle = brick.borderColor;
    ctx.lineWidth =
      kind === 'STEEL' || kind === 'TITANIUM' || kind === 'OBSIDIAN' || kind === 'CITADEL'
        ? 1.4
        : 0.9;
    this.roundRectPath(ctx, x + 1, y + 1, width - 2, height - 2, r - 1);
    ctx.stroke();

    // Special kind details (never hue-only)
    if (kind === 'STEEL') {
      // Corner rivets
      ctx.fillStyle = '#CBD5E1';
      const offset = 5;
      for (const [rx, ry] of [
        [x + offset, y + offset],
        [x + width - offset, y + offset],
        [x + offset, y + height - offset],
        [x + width - offset, y + height - offset],
      ]) {
        ctx.beginPath();
        ctx.arc(rx, ry, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#E2E8F0';
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('∞', x + width / 2, y + height / 2 + 0.5);
    } else if (kind === 'EXPLOSIVE') {
      // Warning stripes + TNT label
      ctx.fillStyle = 'rgba(254, 240, 138, 0.92)';
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('TNT', x + width / 2, y + height / 2 + 0.5);
    } else if (kind === 'POWER') {
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 12px "Outfit", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('★', x + width / 2, y + height / 2 + 0.5);
    }

    // Multi-HP visual cracks and HP pips
    if (maxHp > 1 && kind !== 'STEEL') {
      const damageRatio = (maxHp - hp) / maxHp;
      if (damageRatio > 0) {
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x + width * 0.28, y + 3);
        ctx.lineTo(x + width * 0.42, y + height * 0.48);
        ctx.lineTo(x + width * 0.34, y + height - 4);
        if (damageRatio >= 0.5) {
          ctx.moveTo(x + width * 0.42, y + height * 0.48);
          ctx.lineTo(x + width * 0.68, y + height * 0.32);
          ctx.lineTo(x + width * 0.78, y + height - 5);
        }
        ctx.stroke();
      }

      // Numeric remaining HP readout for quick tactical targeting
      ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(hp), x + width / 2 + 1, y + height / 2 - 1);
      ctx.fillStyle = hp === 1 ? '#FEF08A' : '#F8FAFC';
      ctx.fillText(String(hp), x + width / 2, y + height / 2 - 2);

      // Segmented mini HP bar along bottom edge of multi-HP bricks
      const barPad = 6;
      const barW = width - barPad * 2;
      const barH = 4;
      const barY = y + height - 7;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.65)';
      ctx.fillRect(x + barPad, barY, barW, barH);

      const segGap = 2;
      const segW = (barW - segGap * (maxHp - 1)) / maxHp;
      for (let p = 0; p < maxHp; p++) {
        if (p < hp) {
          ctx.fillStyle = hp === 1 ? '#FCA5A5' : '#F8FAFC';
        } else {
          ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
        }
        ctx.fillRect(x + barPad + p * (segW + segGap), barY, segW, barH);
      }
    }

    ctx.restore();
  }

  private drawWallStatusHeader(ctx: CanvasRenderingContext2D) {
    const headerY = 14;
    const headerH = 26;
    const wallBarX = 28;
    const wallBarW = 684;

    ctx.save();

    // Wall Integrity Bar container
    ctx.fillStyle = 'rgba(10, 12, 20, 0.92)';
    this.roundRectPath(ctx, wallBarX, headerY, wallBarW, headerH, 5);
    ctx.fill();
    ctx.strokeStyle = '#24283B';
    ctx.lineWidth = 1;
    this.roundRectPath(ctx, wallBarX + 0.5, headerY + 0.5, wallBarW - 1, headerH - 1, 5);
    ctx.stroke();

    // Wall HP fill & damage lag trail
    const maxHp = Math.max(1, this.totalWallHp);
    const currentHp = this.getCurrentWallHp();
    const fillRatio = Math.max(0, Math.min(1, this.displayedWallHp / maxHp));
    const lagRatio = Math.max(fillRatio, Math.min(1, this.wallDamageLagHp / maxHp));

    const trackX = wallBarX + 116;
    const trackY = headerY + 7;
    const trackW = wallBarW - 216;
    const trackH = 12;

    ctx.fillStyle = '#171A29';
    this.roundRectPath(ctx, trackX, trackY, trackW, trackH, 3);
    ctx.fill();

    if (lagRatio > 0) {
      ctx.fillStyle = 'rgba(248, 250, 252, 0.45)';
      this.roundRectPath(ctx, trackX, trackY, Math.max(4, trackW * lagRatio), trackH, 3);
      ctx.fill();
    }

    if (fillRatio > 0) {
      const hpColor =
        fillRatio > 0.6 ? '#DC2626' : fillRatio > 0.28 ? '#F59E0B' : '#10B981';
      ctx.fillStyle = hpColor;
      this.roundRectPath(ctx, trackX, trackY, Math.max(4, trackW * fillRatio), trackH, 3);
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.fillRect(trackX + 2, trackY + 1, Math.max(0, trackW * fillRatio - 4), 3);
    }

    // Left label inside header
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('DUVAR CANI', wallBarX + 12, headerY + headerH / 2 + 0.5);

    // Right numeric HP readout
    ctx.fillStyle = '#F8FAFC';
    ctx.font = '700 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(
      `${currentHp}/${this.totalWallHp} HP`,
      wallBarX + wallBarW - 12,
      headerY + headerH / 2 + 0.5
    );

    // Right-hand integrated Single-Life Tur Cell
    const lifeBoxX = 724;
    const lifeBoxW = 148;
    ctx.fillStyle = 'rgba(10, 12, 20, 0.92)';
    this.roundRectPath(ctx, lifeBoxX, headerY, lifeBoxW, headerH, 5);
    ctx.fill();
    ctx.strokeStyle = '#24283B';
    ctx.lineWidth = 1;
    this.roundRectPath(ctx, lifeBoxX + 0.5, headerY + 0.5, lifeBoxW - 1, headerH - 1, 5);
    ctx.stroke();

    ctx.fillStyle = '#CBD5E1';
    ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('TUR CANI', lifeBoxX + 12, headerY + headerH / 2 + 0.5);

    const active = this.lives > 0;
    const nodeX = lifeBoxX + lifeBoxW - 36;
    const nodeY = headerY + 7;
    ctx.fillStyle = active ? '#DC2626' : '#171A29';
    this.roundRectPath(ctx, nodeX, nodeY, 24, 12, 3);
    ctx.fill();
    if (active) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
      ctx.fillRect(nodeX + 3, nodeY + 2, 18, 3);
    }

    ctx.restore();
  }

  private drawCapsule(ctx: CanvasRenderingContext2D, cap: PowerUpCapsule) {
    const meta = POWERUP_CATALOG[cap.type];
    const x = cap.x - cap.width / 2;
    const y = cap.y - cap.height / 2;

    ctx.save();
    // Outer glow aura
    ctx.fillStyle = meta.color;
    this.roundRectPath(ctx, x, y, cap.width, cap.height, 7);
    ctx.fill();

    // Inner dark emblem backdrop for crisp visual icon contrast
    ctx.fillStyle = '#090B12';
    this.roundRectPath(ctx, x + 2.5, y + 2.5, cap.width - 5, cap.height - 5, 5);
    ctx.fill();

    ctx.strokeStyle = meta.accentColor;
    ctx.lineWidth = 1.4;
    this.roundRectPath(ctx, x + 0.5, y + 0.5, cap.width - 1, cap.height - 1, 7);
    ctx.stroke();

    // Draw custom vector icon (no letters)
    this.drawCapsuleIcon(ctx, cap.type, cap.x, cap.y, meta.accentColor);
    ctx.restore();
  }

  private drawCapsuleIcon(
    ctx: CanvasRenderingContext2D,
    type: PowerUpType,
    cx: number,
    cy: number,
    color: string
  ) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2;

    if (type === 'EXPAND') {
      // Outward expansion arrows with center bar
      ctx.beginPath();
      ctx.moveTo(cx - 12, cy);
      ctx.lineTo(cx + 12, cy);
      // Left arrowhead
      ctx.moveTo(cx - 8, cy - 4);
      ctx.lineTo(cx - 12, cy);
      ctx.lineTo(cx - 8, cy + 4);
      // Right arrowhead
      ctx.moveTo(cx + 8, cy - 4);
      ctx.lineTo(cx + 12, cy);
      ctx.lineTo(cx + 8, cy + 4);
      ctx.stroke();
    } else if (type === 'MULTIBALL') {
      // Three distinct spheres arranged in triangle
      const orbs = [
        [cx, cy - 4],
        [cx - 6, cy + 3.5],
        [cx + 6, cy + 3.5],
      ];
      for (const [ox, oy] of orbs) {
        ctx.beginPath();
        ctx.arc(ox, oy, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (type === 'FIREBALL') {
      // Crisp flame silhouette
      ctx.beginPath();
      ctx.moveTo(cx, cy - 7);
      ctx.bezierCurveTo(cx + 5, cy - 3, cx + 6, cy + 2, cx + 3.5, cy + 5.5);
      ctx.bezierCurveTo(cx + 1.5, cy + 7.5, cx - 2, cy + 7.5, cx - 4, cy + 5.5);
      ctx.bezierCurveTo(cx - 6.5, cy + 2.5, cx - 5, cy - 2, cx - 1.5, cy - 4);
      ctx.bezierCurveTo(cx - 1.5, cy - 1.5, cx + 0.5, cy - 3.5, cx, cy - 7);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(cx, cy + 2.5, 2.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (type === 'LASER') {
      // Twin vertical laser beams + emitter base bar
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(cx - 5, cy - 6);
      ctx.lineTo(cx - 5, cy + 2);
      ctx.moveTo(cx + 5, cy - 6);
      ctx.lineTo(cx + 5, cy + 2);
      ctx.stroke();

      ctx.fillRect(cx - 9, cy + 4, 18, 2.5);
    }

    ctx.restore();
  }

  private drawPaddle(ctx: CanvasRenderingContext2D) {
    const { x, y, width, height } = this.paddle;
    const hasLaser = this.activeEffects.has('LASER');
    const hasExpand = this.activeEffects.has('EXPAND');

    ctx.save();

    // Twin Kagune laser emitters when Laser is active
    if (hasLaser) {
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(x + 10, y - 8, 6, 8);
      ctx.fillRect(x + width - 16, y - 8, 6, 8);
      ctx.strokeStyle = '#07080D';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(x + 10, y - 8, 6, 8);
      ctx.strokeRect(x + width - 16, y - 8, 6, 8);
    }

    // Obsidian Kagune blade guard
    const bodyGrad = ctx.createLinearGradient(x, y, x, y + height);
    bodyGrad.addColorStop(0, '#475569');
    bodyGrad.addColorStop(0.45, '#1E2436');
    bodyGrad.addColorStop(1, '#0B0D16');
    ctx.fillStyle = bodyGrad;
    this.roundRectPath(ctx, x, y, width, height, 6);
    ctx.fill();

    // Top steel sheen
    ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.fillRect(x + 14, y + 2, width - 28, 3);

    // Wing tips (Ghoul Crimson or Cyan when expanded)
    const capColor = hasExpand ? '#38BDF8' : '#DC2626';
    ctx.fillStyle = capColor;
    this.roundRectPath(ctx, x, y, 14, height, 5);
    ctx.fill();
    this.roundRectPath(ctx, x + width - 14, y, 14, height, 5);
    ctx.fill();

    // Crisp outer ink outline
    ctx.strokeStyle = '#07080D';
    ctx.lineWidth = 2;
    this.roundRectPath(ctx, x, y, width, height, 6);
    ctx.stroke();

    // Glowing central Ghoul Kakugan eye core
    ctx.fillStyle = '#F43F5E';
    this.roundRectPath(ctx, x + width / 2 - 14, y + 4, 28, 7, 3);
    ctx.fill();
    ctx.fillStyle = '#FECDD3';
    this.roundRectPath(ctx, x + width / 2 - 6, y + 5.5, 12, 4, 2);
    ctx.fill();

    ctx.restore();
  }

  private drawBall(ctx: CanvasRenderingContext2D, ball: Ball, isFireball: boolean) {
    ctx.save();

    // Kagune scarlet ribbon trail
    for (let i = 0; i < ball.trail.length; i++) {
      const pt = ball.trail[i];
      const t = (i + 1) / ball.trail.length;
      ctx.globalAlpha = t * 0.45;
      ctx.fillStyle = isFireball ? '#F97316' : '#F43F5E';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, ball.radius * t * 0.9, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 1;

    // Aim guide when ball is resting on paddle
    if (ball.stuckToPaddle) {
      const norm = Math.max(-0.75, Math.min(0.75, ball.stuckOffset / (this.paddle.width / 2)));
      const angle = -Math.PI / 2 + norm * 0.55;
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.72)';
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(ball.x, ball.y);
      ctx.lineTo(ball.x + Math.cos(angle) * 56, ball.y + Math.sin(angle) * 56);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Outer Kagune aura
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.radius + 3, 0, Math.PI * 2);
    ctx.fillStyle = isFireball ? 'rgba(249, 115, 22, 0.3)' : 'rgba(244, 63, 94, 0.28)';
    ctx.fill();

    // Kakugan-inspired orb core
    const grad = ctx.createRadialGradient(
      ball.x - 2,
      ball.y - 2,
      1,
      ball.x,
      ball.y,
      ball.radius
    );
    if (isFireball) {
      grad.addColorStop(0, '#FEF08A');
      grad.addColorStop(0.5, '#F97316');
      grad.addColorStop(1, '#DC2626');
    } else {
      grad.addColorStop(0, '#FFFFFF');
      grad.addColorStop(0.45, '#FDA4AF');
      grad.addColorStop(1, '#E11D48');
    }

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#07080D';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.restore();
  }

  private roundRectPath(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }
}
