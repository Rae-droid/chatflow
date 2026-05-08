'use client';

import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Mic, Send, X } from 'lucide-react';

interface VoiceRecorderProps {
  conversationId: string;
  onVoiceSent?: (message: any) => void;
}

export function VoiceRecorder({ conversationId, onVoiceSent }: VoiceRecorderProps) {
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [uploading, setUploading] = useState(false);
  const timerRef = useRef<NodeJS.Timeout>();
  const audioRef = useRef<HTMLAudioElement>(null);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        audioChunksRef.current.push(event.data);
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        setAudioBlob(blob);
        
        // Stop all tracks
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);

      // Timer
      timerRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
    } catch (error) {
      console.error('[v0] Error accessing microphone:', error);
      alert('Could not access microphone. Please check permissions.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    }
  };

  const sendVoiceMessage = async () => {
    if (!audioBlob) return;

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', audioBlob, 'voice-message.webm');
      formData.append('duration', recordingTime.toString());

      const res = await fetch(`/api/conversations/${conversationId}/voice`, {
        method: 'POST',
        body: formData,
      });

      if (res.ok) {
        const data = await res.json();
        onVoiceSent?.(data.message);
        
        // Reset
        setAudioBlob(null);
        setRecordingTime(0);
      }
    } catch (error) {
      console.error('[v0] Error sending voice message:', error);
      alert('Failed to send voice message');
    } finally {
      setUploading(false);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (audioBlob) {
    return (
      <div className="flex items-center gap-2">
        <audio
          ref={audioRef}
          src={URL.createObjectURL(audioBlob)}
          controls
          className="flex-1 h-8"
        />
        <Button
          size="sm"
          variant="outline"
          onClick={() => setAudioBlob(null)}
          className="px-3"
        >
          <X className="h-4 w-4" />
        </Button>
        <Button
          size="sm"
          onClick={sendVoiceMessage}
          disabled={uploading}
          className="px-3 bg-indigo-600 hover:bg-indigo-700 text-white"
        >
          <Send className="h-4 w-4" />
        </Button>
      </div>
    );
  }

  if (isRecording) {
    return (
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-red-50 border border-red-200 flex-1">
          <div className="h-3 w-3 rounded-full bg-red-500 animate-pulse" />
          <span className="text-sm font-medium text-red-700">
            Recording: {formatTime(recordingTime)}
          </span>
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={stopRecording}
          className="px-3"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
    );
  }

  return (
    <Button
      type="button"
      size="sm"
      variant="ghost"
      className="text-gray-500 hover:text-gray-700"
      onClick={startRecording}
      title="Record voice message"
    >
      <Mic className="h-5 w-5" />
    </Button>
  );
}
