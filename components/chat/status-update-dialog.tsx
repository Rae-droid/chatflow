'use client';

import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Image, Loader2 } from 'lucide-react';

interface StatusUpdateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: StatusData) => Promise<void>;
}

interface StatusData {
  content: string;
  mediaUrl?: string;
  mediaType?: string;
  textColor: string;
  backgroundColor: string;
}

const TEXT_COLORS = [
  '#FFFFFF',
  '#000000',
  '#FF6B6B',
  '#4ECDC4',
  '#FFE66D',
  '#95E1D3',
];

const BG_COLORS = [
  '#FF6B6B',
  '#4ECDC4',
  '#FFE66D',
  '#95E1D3',
  '#A8E6CF',
  '#C7CEEA',
];

export function StatusUpdateDialog({
  open,
  onOpenChange,
  onSubmit,
}: StatusUpdateDialogProps) {
  const [content, setContent] = useState('');
  const [textColor, setTextColor] = useState(TEXT_COLORS[0]);
  const [backgroundColor, setBackgroundColor] = useState(BG_COLORS[0]);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!content.trim()) return;

    setLoading(true);
    try {
      await onSubmit({
        content: content.trim(),
        textColor,
        backgroundColor,
      });
      setContent('');
      setTextColor(TEXT_COLORS[0]);
      setBackgroundColor(BG_COLORS[0]);
      onOpenChange(false);
    } catch (error) {
      console.error('Error posting status:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Post a Status</DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="text" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="text">Text</TabsTrigger>
            <TabsTrigger value="image" disabled>
              Photo
            </TabsTrigger>
          </TabsList>

          <TabsContent value="text" className="space-y-4">
            {/* Preview */}
            <div
              className="w-full h-32 rounded-lg p-4 flex items-center justify-center text-center overflow-hidden"
              style={{
                backgroundColor,
                color: textColor,
              }}
            >
              <p className="text-lg font-semibold line-clamp-4">{content}</p>
            </div>

            {/* Text Input */}
            <div className="space-y-2">
              <Label htmlFor="status-content">Your Status</Label>
              <Textarea
                id="status-content"
                placeholder="What's on your mind?"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                maxLength={300}
                className="resize-none"
                rows={4}
              />
              <p className="text-xs text-muted-foreground text-right">
                {content.length}/300
              </p>
            </div>

            {/* Text Color Picker */}
            <div className="space-y-2">
              <Label>Text Color</Label>
              <div className="flex gap-2">
                {TEXT_COLORS.map((color) => (
                  <button
                    key={color}
                    className={`h-8 w-8 rounded-full border-2 transition-all ${
                      textColor === color
                        ? 'border-foreground scale-110'
                        : 'border-transparent'
                    }`}
                    style={{ backgroundColor: color }}
                    onClick={() => setTextColor(color)}
                  />
                ))}
              </div>
            </div>

            {/* Background Color Picker */}
            <div className="space-y-2">
              <Label>Background Color</Label>
              <div className="flex gap-2">
                {BG_COLORS.map((color) => (
                  <button
                    key={color}
                    className={`h-8 w-8 rounded-full border-2 transition-all ${
                      backgroundColor === color
                        ? 'border-foreground scale-110'
                        : 'border-transparent'
                    }`}
                    style={{ backgroundColor: color }}
                    onClick={() => setBackgroundColor(color)}
                  />
                ))}
              </div>
            </div>

            {/* Submit Button */}
            <Button
              onClick={handleSubmit}
              disabled={!content.trim() || loading}
              className="w-full bg-emerald-600 hover:bg-emerald-700"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Posting...
                </>
              ) : (
                'Post Status'
              )}
            </Button>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
