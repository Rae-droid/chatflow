'use client';

import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Play, Pause, Download } from 'lucide-react';

interface VoiceMessage {
  url: string;
  duration: number;
}

interface VoicePlayerProps {
  voiceMessage?: VoiceMessage;
}

export function VoicePlayer({ voiceMessage }: VoicePlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);

  if (!voiceMessage) {
    return null;
  }

  const togglePlayPause = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
    }
  };

  const handleEnded = () => {
    setIsPlaying(false);
    setCurrentTime(0);
  };

  const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (audioRef.current) {
      const rect = e.currentTarget.getBoundingClientRect();
      const percent = (e.clientX - rect.left) / rect.width;
      audioRef.current.currentTime = percent * (voiceMessage.duration || audioRef.current.duration);
    }
  };

  const formatTime = (seconds: number) => {
    if (!seconds || isNaN(seconds)) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const progress = voiceMessage.duration ? (currentTime / voiceMessage.duration) * 100 : 0;

  return (
    <div className="flex items-center gap-2 bg-gray-50 rounded-lg p-2 max-w-xs">
      <audio
        ref={audioRef}
        src={voiceMessage.url}
        onTimeUpdate={handleTimeUpdate}
        onEnded={handleEnded}
      />

      <Button
        size="sm"
        variant="ghost"
        className="h-8 w-8 p-0 flex-shrink-0"
        onClick={togglePlayPause}
      >
        {isPlaying ? (
          <Pause className="h-4 w-4 text-indigo-600" />
        ) : (
          <Play className="h-4 w-4 text-indigo-600" />
        )}
      </Button>

      <div className="flex-1 flex flex-col gap-1">
        <div
          className="h-1 bg-gray-200 rounded-full cursor-pointer hover:bg-gray-300 transition-colors"
          onClick={handleProgressClick}
        >
          <div
            className="h-1 bg-indigo-600 rounded-full transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
        <span className="text-xs text-gray-500">
          {formatTime(currentTime)} / {formatTime(voiceMessage.duration)}
        </span>
      </div>

      <a
        href={voiceMessage.url}
        download="voice-message.webm"
        className="flex-shrink-0"
      >
        <Button
          size="sm"
          variant="ghost"
          className="h-8 w-8 p-0 text-gray-500 hover:text-gray-700"
        >
          <Download className="h-4 w-4" />
        </Button>
      </a>
    </div>
  );
}
