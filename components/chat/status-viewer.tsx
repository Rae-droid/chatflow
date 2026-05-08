'use client';

import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

interface StatusUpdate {
  id: string;
  user_id: string;
  content: string;
  media_url?: string;
  text_color: string;
  background_color: string;
  created_at: string;
  users?: {
    display_name: string;
    avatar_url?: string;
  };
}

interface StatusViewerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  statusUpdates: StatusUpdate[];
  onStatusViewed: (statusId: string) => void;
}

export function StatusViewer({
  open,
  onOpenChange,
  statusUpdates,
  onStatusViewed,
}: StatusViewerProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [progress, setProgress] = useState(0);

  const currentStatus = statusUpdates[currentIndex];

  // Auto-progress through statuses
  useEffect(() => {
    if (!open || !currentStatus) return;

    const duration = 5000; // 5 seconds per status
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          // Move to next status
          if (currentIndex < statusUpdates.length - 1) {
            setCurrentIndex(currentIndex + 1);
            onStatusViewed(
              statusUpdates[currentIndex + 1].id
            );
            return 0;
          } else {
            // All statuses viewed, close dialog
            onOpenChange(false);
            return 0;
          }
        }
        return prev + (100 / (duration / 100));
      });
    }, 100);

    return () => clearInterval(interval);
  }, [open, currentIndex, statusUpdates, onOpenChange, onStatusViewed]);

  const handlePrevious = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
      setProgress(0);
    }
  };

  const handleNext = () => {
    if (currentIndex < statusUpdates.length - 1) {
      setCurrentIndex(currentIndex + 1);
      setProgress(0);
    }
  };

  if (!currentStatus) return null;

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl bg-black border-0 p-0 overflow-hidden">
        <div className="relative w-full h-screen md:h-[600px] flex items-center justify-center">
          {/* Close button */}
          <button
            onClick={() => onOpenChange(false)}
            className="absolute top-4 right-4 z-50 text-white hover:bg-white/20 p-2 rounded-full transition-colors"
          >
            <X className="h-6 w-6" />
          </button>

          {/* Status content */}
          <div
            className="w-full h-full flex items-center justify-center relative"
            style={{
              backgroundColor: currentStatus.background_color,
              color: currentStatus.text_color,
            }}
          >
            <div className="text-center px-8 max-w-2xl">
              {currentStatus.media_url ? (
                <img
                  src={currentStatus.media_url}
                  alt="status"
                  className="w-full h-full object-cover"
                />
              ) : (
                <p className="text-4xl font-bold break-words">
                  {currentStatus.content}
                </p>
              )}
            </div>

            {/* Header with user info */}
            <div className="absolute top-0 left-0 right-0 bg-gradient-to-b from-black/50 to-transparent p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Avatar className="h-10 w-10 border-2 border-white">
                    <AvatarImage src={currentStatus.users?.avatar_url} />
                    <AvatarFallback className="bg-emerald-600 text-white">
                      {getInitials(currentStatus.users?.display_name || 'User')}
                    </AvatarFallback>
                  </Avatar>
                  <div className="text-white">
                    <p className="font-semibold">
                      {currentStatus.users?.display_name}
                    </p>
                    <p className="text-xs opacity-75">
                      {new Date(currentStatus.created_at).toLocaleString()}
                    </p>
                  </div>
                </div>
              </div>

              {/* Progress bars */}
              <div className="flex gap-1 mt-3">
                {statusUpdates.map((_, index) => (
                  <div
                    key={index}
                    className="flex-1 h-1 bg-white/30 rounded-full overflow-hidden"
                  >
                    <div
                      className="h-full bg-white transition-all"
                      style={{
                        width: `${
                          index < currentIndex
                            ? 100
                            : index === currentIndex
                              ? progress
                              : 0
                        }%`,
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Navigation */}
            {currentIndex > 0 && (
              <button
                onClick={handlePrevious}
                className="absolute left-4 top-1/2 -translate-y-1/2 z-40 text-white hover:bg-white/20 p-2 rounded-full transition-colors"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
            )}

            {currentIndex < statusUpdates.length - 1 && (
              <button
                onClick={handleNext}
                className="absolute right-4 top-1/2 -translate-y-1/2 z-40 text-white hover:bg-white/20 p-2 rounded-full transition-colors"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
