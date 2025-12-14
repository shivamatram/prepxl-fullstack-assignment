'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import type { AudioError, UseMediaStreamReturn } from '@/types/audio.types';

const getAudioError = (error: unknown): AudioError => {
  if (error instanceof DOMException) {
    switch (error.name) {
      case 'NotAllowedError':
      case 'PermissionDeniedError':
        return {
          type: 'permission_denied',
          message: 'Microphone access was denied. Please allow microphone access to use this feature.',
        };
      case 'NotFoundError':
      case 'DevicesNotFoundError':
        return {
          type: 'device_not_found',
          message: 'No microphone was found. Please connect a microphone and try again.',
        };
      case 'NotSupportedError':
        return {
          type: 'not_supported',
          message: 'Your browser does not support audio recording.',
        };
      default:
        return {
          type: 'unknown',
          message: error.message || 'An unknown error occurred while accessing the microphone.',
        };
    }
  }
  
  return {
    type: 'unknown',
    message: 'An unexpected error occurred while accessing the microphone.',
  };
};

export const useMediaStream = (): UseMediaStreamReturn => {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [isActive, setIsActive] = useState(false);
  const [error, setError] = useState<AudioError | null>(null);
  
  const streamRef = useRef<MediaStream | null>(null);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        track.stop();
      });
      streamRef.current = null;
    }
    setStream(null);
    setIsActive(false);
  }, []);

  const requestPermission = useCallback(async (): Promise<MediaStream | null> => {
    setError(null);

    if (typeof window === 'undefined') {
      setError({
        type: 'not_supported',
        message: 'Audio recording is not available in this environment.',
      });
      return null;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setError({
        type: 'not_supported',
        message: 'Your browser does not support audio recording.',
      });
      return null;
    }

    try {
      stopStream();

      const mediaStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: 44100,
        },
        video: false,
      });

      streamRef.current = mediaStream;
      setStream(mediaStream);
      setIsActive(true);
      return mediaStream;
    } catch (err) {
      const audioError = getAudioError(err);
      setError(audioError);
      setIsActive(false);
      return null;
    }
  }, [stopStream]);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => {
          track.stop();
        });
      }
    };
  }, []);

  return {
    stream,
    isActive,
    error,
    requestPermission,
    stopStream,
  };
};
