import { Button, Tooltip } from '@blueprintjs/core';
import { IconNames } from '@blueprintjs/icons';
import { useFullscreenElement } from '@mantine/hooks';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useAppDispatch } from 'src/commons/hooks/useAppDispatch';
import { useAppSelector } from 'src/commons/hooks/useAppSelector';
import AchievementActions from 'src/features/achievement/AchievementActions';
import { createSourceAcademyGame } from 'src/features/game/createSourceAcademyGame';
import { saveData } from 'src/features/game/save/GameSaveRequests';
import type { FullSaveState } from 'src/features/game/save/GameSaveTypes';
import type { AccountInfo } from 'src/features/game/SourceAcademyGame';
import SourceAcademyGame from 'src/features/game/SourceAcademyGame';

const GAME_RESIZE_SETTLE_DELAY_MS = 100;

function Game() {
  const session = useAppSelector(state => state.session);
  const dispatch = useAppDispatch();

  const achievements = useAppSelector(state => state.achievement.achievements);
  const goals = useAppSelector(state => state.achievement.goals);

  const isTestStudent = process.env.NODE_ENV === 'development';
  const [isUsingMock, setIsUsingMock] = useState(isTestStudent);
  const isVscode = useAppSelector(state => state.vscode.isVscode);

  useEffect(() => {
    dispatch(AchievementActions.getAchievements());
    dispatch(AchievementActions.getOwnGoals());
  }, [dispatch]);

  useEffect(() => {
    const game = createSourceAcademyGame();
    return () => {
      game.isMounted = false;
      game.stopAllSounds();
      game.destroy(true);
    };
  }, []);

  useEffect(() => {
    SourceAcademyGame.getInstance().setAccountInfo({
      accessToken: session.accessToken,
      refreshToken: session.refreshToken,
      role: session.role,
      name: session.name,
    } as AccountInfo);
    SourceAcademyGame.getInstance().setAchievements(achievements);
    SourceAcademyGame.getInstance().setGoals(goals);

    if (process.env.NODE_ENV === 'development') {
      SourceAcademyGame.getInstance().toggleUsingMock(true);
    }
  }, [session, achievements, goals]);

  // This is a custom hook imported from @mantine/hooks that handles the fullscreen logic
  // It returns a ref to attach to the element that should be fullscreened,
  // a function to toggle fullscreen and a boolean indicating whether the element is fullscreen
  const {
    ref: fullscreenRef,
    toggle: toggleFullscreen,
    fullscreen: isFullscreen,
  } = useFullscreenElement<HTMLDivElement>();

  // This function is a wrapper around toggleFullscreen that also locks the screen orientation
  // to landscape when entering fullscreen and unlocks it when exiting fullscreen
  const enhancedToggleFullscreen = async () => {
    toggleFullscreen();

    if (window.screen.orientation) {
      if (!isFullscreen) {
        window.screen.orientation.lock('landscape');
      } else {
        window.screen.orientation.unlock();
      }
    }
  };

  const gameDisplayRef = useRef<HTMLDivElement | null>(null);
  const [gameDisplay, setGameDisplay] = useState<HTMLDivElement | null>(null);

  // This function sets the gameDisplayRef and also calls the ref callback from useFullscreen
  // to attach the fullscreen logic to the game display element
  const setGameDisplayRefs = useCallback(
    (node: HTMLDivElement | null) => {
      // Refs returned by useRef()
      gameDisplayRef.current = node;
      setGameDisplay(node);

      // Ref callback from useFullscreen
      fullscreenRef(node);
    },
    [fullscreenRef],
  );

  // Logic for the fullscreen button to dynamically adjust its size, position and padding
  // based on the size of the game display.
  const [iconLeft, setIconLeft] = useState('0px');
  const [iconPadding, setIconPadding] = useState('0px');

  const handleResize = useCallback(() => {
    if (gameDisplayRef.current) {
      const aspectRatio = 16 / 9;
      const height = gameDisplayRef.current.offsetHeight;
      const width = gameDisplayRef.current.offsetWidth;
      const padding = height / 50;
      const leftOffset =
        isFullscreen || height * aspectRatio > width ? 0 : (width - height * aspectRatio) / 2;
      setIconPadding(`${padding}px`);
      setIconLeft(`${leftOffset}px`);
    }
  }, [isFullscreen]);

  // When exiting fullscreen, the browser might not have completed the transition
  // at the time handleResize is called, so the height of gameDisplayRef.current
  // is still the fullscreen height.
  // To fix this, we delay handleResize by 100ms.
  const delayedHandleResize = useCallback(() => {
    setTimeout(handleResize, GAME_RESIZE_SETTLE_DELAY_MS);
  }, [handleResize]);

  useEffect(() => {
    window.addEventListener('resize', delayedHandleResize);
    delayedHandleResize();

    return () => window.removeEventListener('resize', delayedHandleResize);
  }, [delayedHandleResize]);

  return (
    <>
      <div id="game-display" ref={setGameDisplayRefs}>
        {!isVscode && (
          <Tooltip
            className="fullscreen-button"
            content={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
            portalContainer={gameDisplay || undefined}
            renderTarget={({ isOpen, ...targetProps }) => (
              <Button
                {...targetProps}
                variant="minimal"
                icon={isFullscreen ? IconNames.MINIMIZE : IconNames.MAXIMIZE}
                onClick={enhancedToggleFullscreen}
                style={{ left: iconLeft, padding: iconPadding }}
              />
            )}
          />
        )}
      </div>
      {isTestStudent && (
        <div className="Horizontal">
          <button
            onClick={async () => {
              await saveData({} as FullSaveState);
              alert('Game cleared! Please refresh');
            }}
          >
            Clear data
          </button>
          <button
            onClick={() => {
              setIsUsingMock(!isUsingMock);
              SourceAcademyGame.getInstance().toggleUsingMock();
            }}
          >
            {isUsingMock ? 'Use Game Chapters' : 'Use Mock Chapters'}
          </button>
        </div>
      )}
    </>
  );
}

export const Component = Game;
