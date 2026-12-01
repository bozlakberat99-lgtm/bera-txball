/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useRef, useState } from 'react';
import { GameCanvas } from './components/GameCanvas';
import { HudBar } from './components/HudBar';
import { LevelSelectScreen } from './components/LevelSelectScreen';
import { OverlayModal } from './components/OverlayModal';
import { AndroidAutoInstallToast, OfflineIndicator } from './components/PWAInstallUI';
import { SideGuide } from './components/SideGuide';
import { TitleScreen } from './components/TitleScreen';
import { DxBallEngine } from './game/engine';
import { LEVELS } from './game/levels';
import { soundEngine } from './game/sound';
import { GamePhase, HudSnapshot } from './game/types';

const HIGH_SCORE_KEY = 'dxball_high_score_v1';
const CLEARED_LEVELS_KEY = 'dxball_cleared_levels_v1';

function readStoredHighScore(): number {
  try {
    const raw = localStorage.getItem(HIGH_SCORE_KEY);
    const parsed = raw ? Number.parseInt(raw, 10) : 0;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function writeStoredHighScore(score: number) {
  try {
    localStorage.setItem(HIGH_SCORE_KEY, String(score));
  } catch {
    // ignore storage quota errors
  }
}

function readStoredClearedLevels(): number[] {
  try {
    const raw = localStorage.getItem(CLEARED_LEVELS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is number => typeof item === 'number' && item >= 1);
  } catch {
    return [];
  }
}

function writeStoredClearedLevels(levels: number[]) {
  try {
    localStorage.setItem(CLEARED_LEVELS_KEY, JSON.stringify(levels));
  } catch {
    // ignore storage quota errors
  }
}

export default function App() {
  const [phase, setPhase] = useState<GamePhase>('TITLE_MENU');
  const [clearedLevels, setClearedLevels] = useState<number[]>(() => readStoredClearedLevels());
  const [muted, setMuted] = useState(false);

  const callbacksRef = useRef({
    onHudUpdate: (_snapshot: HudSnapshot) => {},
    onLevelComplete: (_levelIdx: number, _currentScore: number) => {},
    onGameOver: (_finalScore: number) => {},
    onVictory: (_finalScore: number) => {},
  });

  const engineRef = useRef<DxBallEngine | null>(null);
  if (!engineRef.current) {
    const initialHighScore = readStoredHighScore();
    engineRef.current = new DxBallEngine(
      {
        onHudUpdate: (snapshot) => callbacksRef.current.onHudUpdate(snapshot),
        onLevelComplete: (levelIdx, currentScore) =>
          callbacksRef.current.onLevelComplete(levelIdx, currentScore),
        onGameOver: (finalScore) => callbacksRef.current.onGameOver(finalScore),
        onVictory: (finalScore) => callbacksRef.current.onVictory(finalScore),
      },
      initialHighScore
    );
  }

  const engine = engineRef.current;
  const [hud, setHud] = useState<HudSnapshot>(() => engine.getHudSnapshot());

  const markLevelCleared = useCallback((levelIdx: number) => {
    const levelDef = LEVELS[levelIdx];
    if (!levelDef) return;
    setClearedLevels((prev) => {
      if (prev.includes(levelDef.id)) return prev;
      const next = [...prev, levelDef.id].sort((a, b) => a - b);
      writeStoredClearedLevels(next);
      return next;
    });
  }, []);

  callbacksRef.current = {
    onHudUpdate: (snapshot) => {
      setHud(snapshot);
      if (snapshot.highScore > readStoredHighScore()) {
        writeStoredHighScore(snapshot.highScore);
      }
    },
    onLevelComplete: (levelIdx, currentScore) => {
      const best = Math.max(readStoredHighScore(), currentScore);
      writeStoredHighScore(best);
      markLevelCleared(levelIdx);
      setPhase('LEVEL_COMPLETE');
    },
    onGameOver: (finalScore) => {
      const best = Math.max(readStoredHighScore(), finalScore);
      writeStoredHighScore(best);
      setPhase('GAME_OVER');
    },
    onVictory: (finalScore) => {
      const best = Math.max(readStoredHighScore(), finalScore);
      writeStoredHighScore(best);
      markLevelCleared(LEVELS.length - 1);
      setPhase('VICTORY');
    },
  };

  const handleStartGame = useCallback(() => {
    engine.startNewGame(0);
    setHud(engine.getHudSnapshot());
    setPhase('PLAYING');
  }, [engine]);

  const handleSelectLevel = useCallback(
    (levelIndex: number) => {
      engine.startNewGame(levelIndex);
      setHud(engine.getHudSnapshot());
      setPhase('PLAYING');
    },
    [engine]
  );

  const handleRetryLevel = useCallback(() => {
    engine.retryCurrentLevel();
    setHud(engine.getHudSnapshot());
    setPhase('PLAYING');
  }, [engine]);

  const handleNextLevel = useCallback(() => {
    engine.loadLevel(hud.levelIndex + 1);
    setHud(engine.getHudSnapshot());
    setPhase('PLAYING');
  }, [engine, hud.levelIndex]);

  const handleTogglePause = useCallback(() => {
    setPhase((prev) => {
      if (prev === 'PLAYING') return 'PAUSED';
      if (prev === 'PAUSED') return 'PLAYING';
      return prev;
    });
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  }, []);

  const handleOpenLevelSelect = useCallback(() => {
    setPhase('LEVEL_SELECT');
  }, []);

  const handleBackToMenu = useCallback(() => {
    engine.startNewGame(0);
    setHud(engine.getHudSnapshot());
    setPhase('TITLE_MENU');
  }, [engine]);

  if (phase === 'TITLE_MENU') {
    return (
      <>
        <TitleScreen
          highScore={hud.highScore}
          clearedCount={clearedLevels.length}
          muted={muted}
          onToggleMute={handleToggleMute}
          onStartGame={handleStartGame}
          onOpenLevelSelect={handleOpenLevelSelect}
        />
        <AndroidAutoInstallToast />
        <OfflineIndicator />
      </>
    );
  }

  if (phase === 'LEVEL_SELECT') {
    return (
      <>
        <LevelSelectScreen
          clearedLevels={clearedLevels}
          onSelectLevel={handleSelectLevel}
          onBack={handleBackToMenu}
        />
        <AndroidAutoInstallToast />
        <OfflineIndicator />
      </>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#07080D] text-slate-100">
      <HudBar
        hud={hud}
        phase={phase}
        muted={muted}
        onTogglePause={handleTogglePause}
        onToggleMute={handleToggleMute}
        onOpenLevelSelect={handleOpenLevelSelect}
        onRestart={handleRetryLevel}
      />

      <main className="mx-auto flex w-full max-w-[1320px] flex-1 flex-col gap-4 px-2.5 py-2.5 sm:gap-6 sm:px-6 sm:py-5 lg:flex-row lg:items-start">
        <div className="relative flex-1 min-w-0">
          <GameCanvas
            engine={engine}
            phase={phase}
            onTogglePause={handleTogglePause}
          />
          <OverlayModal
            phase={phase}
            score={hud.score}
            highScore={hud.highScore}
            levelIndex={hud.levelIndex}
            onResume={handleTogglePause}
            onNextLevel={handleNextLevel}
            onRetryLevel={handleRetryLevel}
            onRestartGame={handleStartGame}
            onOpenLevelSelect={handleOpenLevelSelect}
            onBackToMenu={handleBackToMenu}
          />
        </div>

        <SideGuide hud={hud} />
      </main>
      <AndroidAutoInstallToast />
      <OfflineIndicator />
    </div>
  );
}
