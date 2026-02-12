"use client";

import React, {
  createContext,
  useContext,
  useRef,
  useState,
  useCallback,
  useEffect,
} from "react";

export interface EpisodePlayData {
  episodeId: string;
  audioUrl: string;
  title: string;
  seriesTitle: string;
  seriesSlug: string;
  episodeSlug: string;
  durationSeconds: number;
}

interface AudioState {
  currentEpisode: EpisodePlayData | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  playbackRate: number;
  isLoading: boolean;
}

interface AudioActions {
  play: (episode: EpisodePlayData) => void;
  pause: () => void;
  resume: () => void;
  seek: (seconds: number) => void;
  skipBack: (seconds?: number) => void;
  skipForward: (seconds?: number) => void;
  setPlaybackRate: (rate: number) => void;
}

type AudioContextType = AudioState & AudioActions;

const AudioContext = createContext<AudioContextType | null>(null);

export function useAudio() {
  const ctx = useContext(AudioContext);
  if (!ctx) {
    throw new Error("useAudio must be used within an AudioPlayerProvider");
  }
  return ctx;
}

const LOCALSTORAGE_KEY = "podcraft_last_played";

export function AudioPlayerProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [currentEpisode, setCurrentEpisode] = useState<EpisodePlayData | null>(
    null
  );
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRateState] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const progressIntervalRef = useRef<ReturnType<typeof setInterval> | null>(
    null
  );

  // Create audio element once
  useEffect(() => {
    if (!audioRef.current) {
      audioRef.current = new Audio();
      audioRef.current.preload = "metadata";
    }

    const audio = audioRef.current;

    const onTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
    };
    const onDurationChange = () => {
      setDuration(audio.duration || 0);
    };
    const onPlay = () => {
      setIsPlaying(true);
      setIsLoading(false);
    };
    const onPause = () => {
      setIsPlaying(false);
    };
    const onWaiting = () => {
      setIsLoading(true);
    };
    const onCanPlay = () => {
      setIsLoading(false);
    };
    const onEnded = () => {
      setIsPlaying(false);
    };

    audio.addEventListener("timeupdate", onTimeUpdate);
    audio.addEventListener("durationchange", onDurationChange);
    audio.addEventListener("play", onPlay);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("waiting", onWaiting);
    audio.addEventListener("canplay", onCanPlay);
    audio.addEventListener("ended", onEnded);

    // Restore last played episode from localStorage (don't auto-play)
    try {
      const saved = localStorage.getItem(LOCALSTORAGE_KEY);
      if (saved) {
        const data = JSON.parse(saved);
        const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
        if (data.savedAt && Date.now() - data.savedAt < SEVEN_DAYS_MS && data.audioUrl) {
          const episode: EpisodePlayData = {
            episodeId: data.episodeId,
            audioUrl: data.audioUrl,
            title: data.title,
            seriesTitle: data.seriesTitle,
            seriesSlug: data.seriesSlug,
            episodeSlug: data.episodeSlug,
            durationSeconds: data.durationSeconds,
          };
          setCurrentEpisode(episode);
          setCurrentTime(data.positionSeconds || 0);
          audio.src = data.audioUrl;
          audio.preload = "metadata";
          audio.load();
          audio.addEventListener(
            "loadedmetadata",
            () => {
              audio.currentTime = data.positionSeconds || 0;
            },
            { once: true }
          );
        }
      }
    } catch {
      // Ignore localStorage errors
    }

    return () => {
      audio.removeEventListener("timeupdate", onTimeUpdate);
      audio.removeEventListener("durationchange", onDurationChange);
      audio.removeEventListener("play", onPlay);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("waiting", onWaiting);
      audio.removeEventListener("canplay", onCanPlay);
      audio.removeEventListener("ended", onEnded);
    };
  }, []);

  // Save to localStorage periodically
  useEffect(() => {
    if (isPlaying && currentEpisode) {
      progressIntervalRef.current = setInterval(() => {
        if (currentEpisode && audioRef.current) {
          localStorage.setItem(
            LOCALSTORAGE_KEY,
            JSON.stringify({
              ...currentEpisode,
              positionSeconds: Math.floor(audioRef.current.currentTime),
              savedAt: Date.now(),
            })
          );
        }
      }, 30000);
    }

    return () => {
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
        progressIntervalRef.current = null;
      }
    };
  }, [isPlaying, currentEpisode]);

  // Save on visibilitychange and beforeunload
  useEffect(() => {
    const save = () => {
      if (currentEpisode && audioRef.current) {
        localStorage.setItem(
          LOCALSTORAGE_KEY,
          JSON.stringify({
            ...currentEpisode,
            positionSeconds: Math.floor(audioRef.current.currentTime),
            savedAt: Date.now(),
          })
        );
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") save();
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("beforeunload", save);

    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("beforeunload", save);
    };
  }, [currentEpisode]);

  const play = useCallback((episode: EpisodePlayData) => {
    const audio = audioRef.current;
    if (!audio) return;

    // If same episode, just resume
    if (audio.src === episode.audioUrl && audio.src !== "") {
      audio.play().catch(() => {});
      setCurrentEpisode(episode);
      return;
    }

    setIsLoading(true);
    setCurrentEpisode(episode);
    audio.src = episode.audioUrl;
    audio.load();
    audio.addEventListener(
      "canplay",
      () => {
        audio.play().catch(() => {});
      },
      { once: true }
    );
  }, []);

  const pause = useCallback(() => {
    audioRef.current?.pause();
  }, []);

  const resume = useCallback(() => {
    audioRef.current?.play().catch(() => {});
  }, []);

  const seek = useCallback((seconds: number) => {
    if (audioRef.current) {
      audioRef.current.currentTime = seconds;
    }
  }, []);

  const skipBack = useCallback((seconds = 15) => {
    if (audioRef.current) {
      audioRef.current.currentTime = Math.max(
        0,
        audioRef.current.currentTime - seconds
      );
    }
  }, []);

  const skipForward = useCallback((seconds = 30) => {
    if (audioRef.current) {
      audioRef.current.currentTime = Math.min(
        audioRef.current.duration || 0,
        audioRef.current.currentTime + seconds
      );
    }
  }, []);

  const setPlaybackRate = useCallback((rate: number) => {
    if (audioRef.current) {
      audioRef.current.playbackRate = rate;
    }
    setPlaybackRateState(rate);
  }, []);

  return (
    <AudioContext.Provider
      value={{
        currentEpisode,
        isPlaying,
        currentTime,
        duration,
        playbackRate,
        isLoading,
        play,
        pause,
        resume,
        seek,
        skipBack,
        skipForward,
        setPlaybackRate,
      }}
    >
      {children}
    </AudioContext.Provider>
  );
}
