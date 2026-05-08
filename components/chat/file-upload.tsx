'use client';

import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Paperclip, X, Image as ImageIcon, FileIcon } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

interface FileUploadProps {
  conversationId: string;
  onFileUploaded?: (message: any) => void;
}

export function FileUpload({ conversationId, onFileUploaded }: FileUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [message, setMessage] = useState('');
  const [uploading, setUploading] = useState(false);
  const [showDialog, setShowDialog] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setShowDialog(true);

      // Generate preview for images
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (event) => {
          setPreview(event.target?.result as string);
        };
        reader.readAsDataURL(file);
      }
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('content', message);

      const res = await fetch(`/api/conversations/${conversationId}/upload`, {
        method: 'POST',
        body: formData,
      });

      if (res.ok) {
        const data = await res.json();
        onFileUploaded?.(data.message);
        
        // Reset form
        setSelectedFile(null);
        setMessage('');
        setPreview(null);
        setShowDialog(false);
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      }
    } catch (error) {
      console.error('[v0] Error uploading file:', error);
      alert('Failed to upload file');
    } finally {
      setUploading(false);
    }
  };

  const handleCancel = () => {
    setSelectedFile(null);
    setMessage('');
    setPreview(null);
    setShowDialog(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const getFileIcon = () => {
    if (!selectedFile) return null;
    if (selectedFile.type.startsWith('image/')) {
      return <ImageIcon className="h-4 w-4" />;
    }
    return <FileIcon className="h-4 w-4" />;
  };

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        onChange={handleFileSelect}
        className="hidden"
      />

      <Button
        type="button"
        size="sm"
        variant="ghost"
        className="text-gray-500 hover:text-gray-700"
        onClick={() => fileInputRef.current?.click()}
        title="Send file"
      >
        <Paperclip className="h-5 w-5" />
      </Button>

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Send File</DialogTitle>
            <DialogDescription>
              Add an optional message and send the file
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* File Preview */}
            {preview ? (
              <div className="rounded-lg border border-gray-200 overflow-hidden">
                <img
                  src={preview}
                  alt="Preview"
                  className="w-full h-64 object-cover"
                />
              </div>
            ) : (
              <div className="rounded-lg border-2 border-dashed border-gray-300 p-8 flex items-center justify-center gap-3 bg-gray-50">
                {getFileIcon()}
                <div>
                  <p className="font-medium text-gray-900">{selectedFile?.name}</p>
                  <p className="text-sm text-gray-500">
                    {(selectedFile?.size || 0) / 1024 < 1024
                      ? `${Math.round((selectedFile?.size || 0) / 1024)} KB`
                      : `${((selectedFile?.size || 0) / 1024 / 1024).toFixed(2)} MB`}
                  </p>
                </div>
              </div>
            )}

            {/* Message Input */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">
                Message (optional)
              </label>
              <Textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Add a message..."
                className="h-24 resize-none"
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={handleCancel}
              disabled={uploading}
            >
              Cancel
            </Button>
            <Button
              onClick={handleUpload}
              disabled={uploading}
              className="bg-indigo-600 hover:bg-indigo-700"
            >
              {uploading ? 'Uploading...' : 'Send'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
