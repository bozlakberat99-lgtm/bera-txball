import { ChevronLeft, ChevronRight, Crosshair, MoveHorizontal } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { CANVAS_HEIGHT, CANVAS_WIDTH, DxBallEngine, InputState } from '../game/engine';
import { GamePhase } from '../game/types';

interface GameCanvasProps {
  engine: DxBallEngine;
  phase: GamePhase;
  onTogglePause: () => void;
}

export function GameCanvas({ engine, phase, onTogglePause }: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const trackpadRef = useRef<HTMLDivElement | null>(null);
  const touchTapRef = useRef<{ x: number; y: number; time: number } | null>(null);

  const inputRef = useRef<InputState>({
    left: false,
    right: false,
    fire: false,
    pointerX: null,
  });

  // Keyboard listeners
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        inputRef.current.left = true;
        inputRef.current.pointerX = null;
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        inputRef.current.right = true;
        inputRef.current.pointerX = null;
      } else if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        if (phase === 'PLAYING') {
          e.preventDefault();
          inputRef.current.fire = true;
        }
      } else if (e.code === 'KeyP' || e.code === 'Escape') {
        if (phase === 'PLAYING' || phase === 'PAUSED') {
          e.preventDefault();
          onTogglePause();
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        inputRef.current.left = false;
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        inputRef.current.right = false;
      } else if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        inputRef.current.fire = false;
      }
    };

    const handleBlur = () => {
      inputRef.current.left = false;
      inputRef.current.right = false;
      inputRef.current.fire = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, [phase, onTogglePause]);

  // Animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = CANVAS_WIDTH * dpr;
    canvas.height = CANVAS_HEIGHT * dpr;

    let rafId = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      if (phase === 'PLAYING') {
        engine.update(dt, inputRef.current);
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      engine.render(ctx);
      ctx.restore();

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [engine, phase]);

  const updatePointerFromRect = (clientX: number, el: HTMLElement | null) => {
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    inputRef.current.pointerX = ratio * CANVAS_WIDTH;
  };

  return (
    <div className="flex flex-col gap-2.5 sm:gap-3">
      <div className="relative overflow-hidden rounded-xl border border-[#24283B] bg-[#07080D] shadow-2xl">
        <canvas
          ref={canvasRef}
          onMouseMove={(e) => {
            if (phase === 'PLAYING') updatePointerFromRect(e.clientX, canvasRef.current);
          }}
          onMouseLeave={() => {
            inputRef.current.pointerX = null;
          }}
          onClick={() => {
            if (phase === 'PLAYING') {
              engine.launchStuckBalls();
              inputRef.current.fire = true;
              setTimeout(() => {
                inputRef.current.fire = false;
              }, 80);
            }
          }}
          onTouchStart={(e) => {
            if (phase === 'PLAYING' && e.touches[0]) {
              const t = e.touches[0];
              touchTapRef.current = { x: t.clientX, y: t.clientY, time: performance.now() };
              inputRef.current.left = false;
              inputRef.current.right = false;
              updatePointerFromRect(t.clientX, canvasRef.current);
            }
          }}
          onTouchMove={(e) => {
            if (phase === 'PLAYING' && e.touches[0]) {
              updatePointerFromRect(e.touches[0].clientX, canvasRef.current);
            }
          }}
          onTouchEnd={(e) => {
            if (phase === 'PLAYING' && touchTapRef.current && e.changedTouches[0]) {
              const t = e.changedTouches[0];
              const dx = Math.abs(t.clientX - touchTapRef.current.x);
              const dy = Math.abs(t.clientY - touchTapRef.current.y);
              const dt = performance.now() - touchTapRef.current.time;
              if (dx < 14 && dy < 14 && dt < 280) {
                engine.launchStuckBalls();
                inputRef.current.fire = true;
                setTimeout(() => {
                  inputRef.current.fire = false;
                }, 90);
              }
            }
            touchTapRef.current = null;
          }}
          className="block w-full aspect-[900/640] cursor-crosshair touch-none select-none"
        />
      </div>

      {/* Dedicated Mobile / Tablet Arcade Touch Control Deck */}
      <div className="flex flex-col gap-2 lg:hidden select-none touch-none">
        {/* Ergonomic Thumb Slide Trackpad (controls paddle without finger blocking the arena) */}
        <div
          ref={trackpadRef}
          onPointerDown={(e) => {
            if (phase !== 'PLAYING') return;
            e.currentTarget.setPointerCapture(e.pointerId);
            inputRef.current.left = false;
            inputRef.current.right = false;
            updatePointerFromRect(e.clientX, trackpadRef.current);
          }}
          onPointerMove={(e) => {
            if (phase !== 'PLAYING') return;
            if (e.buttons > 0 || e.pointerType === 'touch') {
              updatePointerFromRect(e.clientX, trackpadRef.current);
            }
          }}
          onPointerUp={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.releasePointerCapture(e.pointerId);
            }
          }}
          onPointerCancel={() => {
            inputRef.current.pointerX = null;
          }}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-[#24283B] bg-[#10121C] px-4 text-xs font-medium text-slate-300 active:border-rose-500/60 active:bg-[#161928] touch-none select-none"
        >
          <MoveHorizontal className="h-4 w-4 text-rose-400 shrink-0" />
          <span>Parmağını Burada Kaydırarak Kalkanı Yönet</span>
        </div>

        {/* Large Multi-Touch Directional Pads + Launch/Laser Trigger */}
        <div className="grid grid-cols-12 gap-2">
          <button
            type="button"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              inputRef.current.left = true;
              inputRef.current.pointerX = null;
            }}
            onPointerUp={() => {
              inputRef.current.left = false;
            }}
            onPointerCancel={() => {
              inputRef.current.left = false;
            }}
            aria-label="Sola Git"
            className="col-span-3 flex h-14 items-center justify-center rounded-xl border border-[#24283B] bg-[#10121C] text-slate-100 active:bg-[#191D2D] touch-none select-none"
          >
            <ChevronLeft className="h-7 w-7" />
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              inputRef.current.right = true;
              inputRef.current.pointerX = null;
            }}
            onPointerUp={() => {
              inputRef.current.right = false;
            }}
            onPointerCancel={() => {
              inputRef.current.right = false;
            }}
            aria-label="Sağa Git"
            className="col-span-3 flex h-14 items-center justify-center rounded-xl border border-[#24283B] bg-[#10121C] text-slate-100 active:bg-[#191D2D] touch-none select-none"
          >
            <ChevronRight className="h-7 w-7" />
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              if (phase === 'PLAYING') {
                engine.launchStuckBalls();
                inputRef.current.fire = true;
              }
            }}
            onPointerUp={() => {
              inputRef.current.fire = false;
            }}
            onPointerCancel={() => {
              inputRef.current.fire = false;
            }}
            className="col-span-6 flex h-14 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 text-sm font-bold text-white active:bg-red-500 touch-none select-none"
          >
            <Crosshair className="h-4 w-4 shrink-0" />
            <span>Fırlat / Işın</span>
          </button>
        </div>
      </div>
    </div>
  );
}
