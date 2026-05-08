'use client';

import { useState, useRef, useEffect, Suspense } from 'react';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Spinner } from '@/components/ui/spinner';
import { Upload, ArrowLeft } from 'lucide-react';

function ProfileSetupInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const phoneNumber = searchParams.get('phone') || '';
  const countryCode = searchParams.get('country') || 'US';
  const tempToken = searchParams.get('tempToken') || '';

  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const [profileImage, setProfileImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Check if user is authenticated - if they have an auth token, redirect to dashboard
    const token = localStorage.getItem('auth_token');
    if (token && !tempToken) {
      // User is already authenticated from OTP verification, go to dashboard
      router.push('/dashboard');
    }
  }, [tempToken, router]);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setError('Image size must be less than 5MB');
        return;
      }

      setProfileImage(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviewUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
      setError('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      if (!name.trim()) {
        setError('Please enter your name');
        setIsLoading(false);
        return;
      }

      if (!profileImage) {
        setError('Please select a profile picture');
        setIsLoading(false);
        return;
      }

      const formData = new FormData();
      formData.append('name', name);
      formData.append('bio', bio);
      formData.append('phone', phoneNumber);
      formData.append('profileImage', profileImage);
      formData.append('tempToken', tempToken);

      const response = await fetch('/api/auth/create-profile', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || 'Failed to create profile');
        setIsLoading(false);
        return;
      }

      if (data.token) {
        localStorage.setItem('auth_token', data.token);
      }
      router.push('/dashboard');
    } catch (err) {
      setError('Something went wrong. Please try again.');
      console.error(err);
      setIsLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100 p-4 sm:p-6">
      <div className="w-full max-w-md">
        <div className="rounded-xl bg-white p-6 sm:p-8 shadow-lg">
          <div className="flex items-start gap-3 mb-6">
            <button
              type="button"
              onClick={() => router.back()}
              className="p-1.5 hover:bg-slate-100 rounded-lg transition flex-shrink-0 mt-0.5"
            >
              <ArrowLeft className="h-5 w-5 text-slate-600" />
            </button>
            <div className="flex-1 min-w-0">
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">Set Up Profile</h1>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">Complete your profile to get started</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-5 sm:gap-6">
            <div className="flex flex-col items-center gap-3 sm:gap-4">
              <div className="relative w-24 h-24 sm:w-32 sm:h-32 shadow-md">
                {previewUrl ? (
                  <Image
                    src={previewUrl}
                    alt="Profile preview"
                    fill
                    className="object-cover rounded-full border-4 border-blue-100"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-blue-100 to-purple-100 rounded-full flex items-center justify-center">
                    <Upload className="h-8 w-8 sm:h-10 sm:w-10 text-slate-400" />
                  </div>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageSelect}
                  className="hidden"
                  aria-label="Upload profile picture"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isLoading}
                  className="absolute bottom-0 right-0 bg-gradient-to-r from-blue-600 to-purple-600 text-white p-2 rounded-full hover:from-blue-700 hover:to-purple-700 transition shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
                  aria-label="Change profile picture"
                >
                  <Upload className="h-4 w-4 sm:h-5 sm:w-5" />
                </button>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 text-center leading-relaxed">
                {previewUrl ? 'Click to change photo (max 5MB)' : 'Click the button to upload a profile picture (max 5MB)'}
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-xs sm:text-sm font-medium text-slate-700">
                Full Name <span className="text-red-500">*</span>
              </label>
              <Input
                type="text"
                placeholder="Enter your full name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={isLoading}
                className="h-10 sm:h-12 text-sm sm:text-base placeholder:text-slate-400"
              />
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-xs sm:text-sm font-medium text-slate-700">
                Bio <span className="text-slate-500 font-normal">(optional)</span>
              </label>
              <Textarea
                placeholder="Tell us about yourself..."
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                disabled={isLoading}
                className="resize-none h-20 sm:h-24 text-sm sm:text-base placeholder:text-slate-400"
              />
            </div>

            {error && (
              <div className="rounded-md bg-red-50 p-3 text-xs sm:text-sm text-red-700 border border-red-200">
                {error}
              </div>
            )}

            <Button
              type="submit"
              disabled={isLoading || !name.trim() || !profileImage}
              className="w-full h-10 sm:h-12 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-sm sm:text-base transition-all"
            >
              {isLoading ? (
                <div className="flex items-center justify-center gap-2">
                  <Spinner className="h-4 w-4" />
                  <span>Creating Profile...</span>
                </div>
              ) : (
                'Complete Setup'
              )}
            </Button>
          </form>
        </div>
      </div>
    </main>
  );
}

export default function ProfileSetup() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100">
          <Spinner className="h-8 w-8" />
        </main>
      }
    >
      <ProfileSetupInner />
    </Suspense>
  );
}
