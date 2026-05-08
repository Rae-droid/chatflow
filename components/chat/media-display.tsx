'use client';

import { useState } from 'react';
import { FileIcon, Download, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

interface Attachment {
  id: string;
  file_url: string;
  file_type: string;
  file_name: string;
  file_size: number;
}

interface MediaDisplayProps {
  attachments?: Attachment[];
}

export function MediaDisplay({ attachments }: MediaDisplayProps) {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  if (!attachments || attachments.length === 0) {
    return null;
  }

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <>
      <div className="flex flex-wrap gap-2 mt-2">
        {attachments.map((attachment) => (
          <div key={attachment.id}>
            {attachment.file_type.startsWith('image/') ? (
              <button
                onClick={() => setSelectedImage(attachment.file_url)}
                className="group relative overflow-hidden rounded-lg max-w-xs max-h-64"
              >
                <img
                  src={attachment.file_url}
                  alt={attachment.file_name}
                  className="max-w-xs max-h-64 object-cover rounded-lg hover:opacity-90 transition-opacity"
                />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={(e) => {
                      e.stopPropagation();
                      const link = document.createElement('a');
                      link.href = attachment.file_url;
                      link.download = attachment.file_name;
                      link.click();
                    }}
                  >
                    <Download className="h-4 w-4" />
                  </Button>
                </div>
              </button>
            ) : (
              <a
                href={attachment.file_url}
                download={attachment.file_name}
                className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg border border-gray-200 hover:bg-gray-100 transition-colors max-w-xs"
              >
                <FileIcon className="h-6 w-6 text-gray-400 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-900 truncate">
                    {attachment.file_name}
                  </p>
                  <p className="text-xs text-gray-500">
                    {formatFileSize(attachment.file_size)}
                  </p>
                </div>
                <Download className="h-4 w-4 text-gray-400 flex-shrink-0" />
              </a>
            )}
          </div>
        ))}
      </div>

      {/* Full Image Viewer */}
      <Dialog open={!!selectedImage} onOpenChange={() => setSelectedImage(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Image Preview</DialogTitle>
          </DialogHeader>
          {selectedImage && (
            <img
              src={selectedImage}
              alt="Full view"
              className="w-full h-auto rounded-lg"
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
