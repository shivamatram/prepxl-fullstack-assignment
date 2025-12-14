'use client';

import { useRef, useEffect, useCallback } from 'react';

type AnimationCallback = (deltaTime: number) => void;

interface UseAnimationFrameOptions {
  fps?: number;
  enabled?: boolean;
}

export const useAnimationFrame = (
  callback: AnimationCallback,
  options: UseAnimationFrameOptions = {}
): void => {
  const { fps = 60, enabled = true } = options;

  const requestRef = useRef<number | null>(null);
  const previousTimeRef = useRef<number>(0);
  const callbackRef = useRef<AnimationCallback>(callback);
  const frameInterval = 1000 / fps;

  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  const animate = useCallback(
    (currentTime: number) => {
      if (previousTimeRef.current === 0) {
        previousTimeRef.current = currentTime;
      }

      const deltaTime = currentTime - previousTimeRef.current;

      if (deltaTime >= frameInterval) {
        callbackRef.current(deltaTime);
        previousTimeRef.current = currentTime - (deltaTime % frameInterval);
      }

      requestRef.current = requestAnimationFrame(animate);
    },
    [frameInterval]
  );

  useEffect(() => {
    if (enabled) {
      previousTimeRef.current = 0;
      requestRef.current = requestAnimationFrame(animate);
    }

    return () => {
      if (requestRef.current !== null) {
        cancelAnimationFrame(requestRef.current);
        requestRef.current = null;
      }
    };
  }, [enabled, animate]);
};
