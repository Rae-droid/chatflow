'use client';

import { useState, useEffect } from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Copy, CheckCircle2, Clock, Lock } from 'lucide-react';

interface OtpDisplayDialogProps {
  isOpen: boolean;
  otp: string;
  phoneNumber: string;
  onClose: () => void;
  onConfirm?: () => void;
}

export function OtpDisplayDialog({
  isOpen,
  otp,
  phoneNumber,
  onClose,
  onConfirm,
}: OtpDisplayDialogProps) {
  const [copied, setCopied] = useState(false);
  const [timeLeft, setTimeLeft] = useState(300);

  useEffect(() => {
    if (!isOpen) return;

    setTimeLeft(300);
    const timer = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [isOpen]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(otp);
      setCopied(true);
      setTimeout(() => {
        setCopied(false);
      }, 3000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const handleConfirm = () => {
    onConfirm?.();
    onClose();
  };

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="w-full max-w-sm p-0 border-0 bg-gradient-to-b from-white to-slate-50 shadow-2xl rounded-3xl overflow-hidden">
        {/* Animated Header */}
        <div className="relative h-28 bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-600 overflow-hidden">
          {/* Animated Background Elements */}
          <div className="absolute inset-0 opacity-30">
            <div className="absolute top-0 right-0 w-40 h-40 bg-white rounded-full mix-blend-screen filter blur-3xl opacity-30 animate-pulse" />
            <div className="absolute bottom-0 left-0 w-32 h-32 bg-cyan-300 rounded-full mix-blend-screen filter blur-3xl opacity-20 animate-pulse" style={{ animationDelay: '1s' }} />
          </div>

          {/* Shield Icon */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="relative">
              <div className="absolute inset-0 bg-white/20 rounded-full blur-2xl" />
              <div className="relative bg-white/15 backdrop-blur-md rounded-full p-4 border-2 border-white/30">
                <Lock className="h-7 w-7 text-white animate-pulse" />
              </div>
            </div>
          </div>
        </div>

        <div className="relative px-7 py-7 flex flex-col">
          {/* Content */}
          <div className="space-y-5">
            {/* Title */}
            <div className="text-center space-y-1.5">
              <h2 className="text-2xl font-black text-slate-950 tracking-tight">
                Verification Code
              </h2>
              <p className="text-xs text-slate-600">
                Code sent to <span className="font-bold text-slate-900">{phoneNumber}</span>
              </p>
            </div>

            {/* OTP Display Cards */}
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-r from-blue-300 to-indigo-300 rounded-2xl blur opacity-40" />
              <div className="relative bg-white rounded-2xl p-5 border-2 border-slate-200 shadow-lg">
                <div className="flex items-center justify-center gap-2.5">
                  {otp.split('').map((digit, index) => (
                    <div
                      key={index}
                      className="flex-1 aspect-square flex items-center justify-center bg-gradient-to-br from-blue-50 via-slate-50 to-indigo-50 rounded-xl border-2 border-slate-300 hover:border-blue-500 hover:bg-gradient-to-br hover:from-blue-100 hover:to-indigo-100 transition-all duration-300 hover:shadow-lg cursor-default font-mono"
                    >
                      <span className="text-3xl font-black text-slate-900 select-none">
                        {digit}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Copy Button with Perfect Feedback */}
            <div className="relative group">
              <div
                className={`absolute -inset-1 rounded-xl blur-lg transition-all duration-300 ${
                  copied
                    ? 'bg-gradient-to-r from-green-400 via-emerald-400 to-teal-400 opacity-100'
                    : 'bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500 opacity-50 group-hover:opacity-75'
                }`}
              />
              <button
                onClick={handleCopy}
                className={`relative w-full h-13 rounded-xl text-sm font-black transition-all duration-300 flex items-center justify-center gap-3 z-10 ${
                  copied
                    ? 'bg-gradient-to-r from-green-500 via-emerald-500 to-teal-500 text-white shadow-xl scale-105 hover:shadow-2xl active:scale-95'
                    : 'bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 text-white shadow-lg hover:shadow-xl hover:scale-105 active:scale-95'
                }`}
                type="button"
              >
                <span
                  className={`inline-flex items-center justify-center transition-all duration-300 ${
                    copied ? 'scale-125 animate-bounce' : 'scale-100'
                  }`}
                >
                  {copied ? (
                    <CheckCircle2 className="h-6 w-6" strokeWidth={2.5} />
                  ) : (
                    <Copy className="h-5 w-5" />
                  )}
                </span>
                <span className="text-white font-black tracking-wide">
                  {copied ? '✓ Copied!' : 'Copy Code'}
                </span>
              </button>
            </div>

            {/* Timer Badge with Animation */}
            <div className="flex items-center justify-center gap-2.5 p-3.5 bg-gradient-to-r from-blue-100 to-indigo-100 rounded-xl border-2 border-blue-300 shadow-sm">
              <Clock className="h-4 w-4 text-blue-700 animate-spin flex-shrink-0" style={{ animationDuration: '3s' }} />
              <span className="text-xs font-bold text-blue-950">
                Expires in <span className="font-black ml-1 text-blue-950">{String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}</span>
              </span>
            </div>

            {/* Info Box with Steps */}
            <div className="p-4 bg-gradient-to-br from-slate-100 to-slate-50 rounded-xl border-2 border-slate-300 shadow-sm">
              <p className="text-xs font-black text-slate-800 uppercase tracking-widest mb-3 ml-0.5">
                How it works
              </p>
              <ul className="space-y-2">
                <li className="flex gap-2.5 items-start">
                  <span className="flex-shrink-0 h-5 w-5 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 border-2 border-blue-700 flex items-center justify-center text-xs font-black text-white">
                    1
                  </span>
                  <span className="text-xs text-slate-700 font-semibold pt-0.5">Copy the code</span>
                </li>
                <li className="flex gap-2.5 items-start">
                  <span className="flex-shrink-0 h-5 w-5 rounded-full bg-gradient-to-br from-indigo-500 to-indigo-600 border-2 border-indigo-700 flex items-center justify-center text-xs font-black text-white">
                    2
                  </span>
                  <span className="text-xs text-slate-700 font-semibold pt-0.5">Paste in the field</span>
                </li>
                <li className="flex gap-2.5 items-start">
                  <span className="flex-shrink-0 h-5 w-5 rounded-full bg-gradient-to-br from-cyan-500 to-cyan-600 border-2 border-cyan-700 flex items-center justify-center text-xs font-black text-white">
                    3
                  </span>
                  <span className="text-xs text-slate-700 font-semibold pt-0.5">You&apos;re verified!</span>
                </li>
              </ul>
            </div>

            {/* Action Button */}
            <Button
              onClick={handleConfirm}
              className="w-full h-11 text-sm font-bold bg-slate-900 hover:bg-slate-800 text-white transition-all duration-200 active:scale-95 shadow-lg hover:shadow-xl"
            >
              Continue
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
