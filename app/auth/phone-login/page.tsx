'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { PhoneInput } from '@/components/auth/phone-input';
import { OtpInput } from '@/components/auth/otp-input';
import { OtpDisplayDialog } from '@/components/auth/otp-display-dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ArrowLeft } from 'lucide-react';
import { COUNTRY_CODES } from '@/lib/country-codes';

type Step = 'phone' | 'otp';

export default function PhoneLoginPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>('phone');
  const [countryCode, setCountryCode] = useState('US');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [displayedOtp, setDisplayedOtp] = useState('');
  const [showOtpDialog, setShowOtpDialog] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [resendCountdown, setResendCountdown] = useState(0);

  const currentCountry = COUNTRY_CODES.find((c) => c.code === countryCode);
  const fullPhoneNumber = `${currentCountry?.dial}${phone.replace(/\D/g, '')}`;

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phoneNumber: fullPhoneNumber }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.message || 'Failed to send OTP');
        return;
      }

      // Display the OTP in dev mode
      if (process.env.NODE_ENV === 'development' && data.otp) {
        setDisplayedOtp(data.otp);
        setShowOtpDialog(true);
      }

      setStep('otp');
      setResendCountdown(30);
      const interval = setInterval(() => {
        setResendCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(interval);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } catch (err) {
      setError('An error occurred. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phoneNumber: fullPhoneNumber, otp }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.message || 'Failed to verify OTP');
        return;
      }

      // Set authentication token
      localStorage.setItem('auth_token', data.token || data.tempToken);
      
      // Also set cookie for server-side auth
      document.cookie = `auth_token=${data.token || data.tempToken}; path=/; max-age=${7 * 24 * 60 * 60}`;
      
      // Redirect to dashboard for both new and existing users after OTP verification
      router.push('/dashboard');
    } catch (err) {
      setError('An error occurred. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/auth/resend-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phoneNumber: fullPhoneNumber }),
      });

      const data = await res.json();

      if (res.ok) {
        // Display the new OTP in dev mode
        if (process.env.NODE_ENV === 'development' && data.otp) {
          setDisplayedOtp(data.otp);
          setShowOtpDialog(true);
        }

        setOtp('');
        setResendCountdown(30);
        const interval = setInterval(() => {
          setResendCountdown((prev) => {
            if (prev <= 1) {
              clearInterval(interval);
              return 0;
            }
            return prev - 1;
          });
        }, 1000);
      } else {
        setError(data.message || 'Failed to resend OTP');
      }
    } catch (err) {
      setError('An error occurred. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-green-50 to-emerald-100 p-4">
      <OtpDisplayDialog
        isOpen={showOtpDialog}
        otp={displayedOtp}
        phoneNumber={fullPhoneNumber}
        onClose={() => setShowOtpDialog(false)}
      />
      <div className="w-full max-w-md rounded-xl bg-white p-8 shadow-lg">
        {/* Header */}
        <div className="mb-8 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-100">
            <span className="text-lg font-bold text-green-700">💬</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Chat App</h1>
        </div>

        {error && (
          <Alert variant="destructive" className="mb-6">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Phone Step */}
        {step === 'phone' && (
          <form onSubmit={handleSendOtp}>
            <div className="mb-6">
              <h2 className="mb-2 text-xl font-semibold text-gray-900">Welcome back!</h2>
              <p className="text-sm text-gray-600">Enter your phone number to sign in</p>
            </div>

            <div className="space-y-4">
              <PhoneInput
                value={phone}
                onChange={setPhone}
                countryCode={countryCode}
                onCountryChange={setCountryCode}
                disabled={loading}
              />

              <Button
                type="submit"
                disabled={!phone || loading}
                className="w-full bg-green-600 hover:bg-green-700"
              >
                {loading ? 'Sending...' : 'Send Code'}
              </Button>
            </div>
          </form>
        )}

        {/* OTP Step */}
        {step === 'otp' && (
          <form onSubmit={handleVerifyOtp}>
            <div className="mb-6">
              <div className="mb-4 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setStep('phone')}
                  className="p-1 hover:bg-gray-100 rounded"
                >
                  <ArrowLeft className="h-5 w-5 text-gray-600" />
                </button>
                <div>
                  <h2 className="text-xl font-semibold text-gray-900">Verify your code</h2>
                  <p className="text-sm text-gray-600">Sent to {phone}</p>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <OtpInput
                value={otp}
                onChange={setOtp}
                disabled={loading}
              />

              <Button
                type="submit"
                disabled={otp.length !== 6 || loading}
                className="w-full bg-green-600 hover:bg-green-700"
              >
                {loading ? 'Verifying...' : 'Verify'}
              </Button>

              <button
                type="button"
                onClick={handleResendOtp}
                disabled={resendCountdown > 0 || loading}
                className="w-full text-sm text-green-600 hover:underline disabled:text-gray-400"
              >
                {resendCountdown > 0 ? `Resend in ${resendCountdown}s` : 'Resend code'}
              </button>
            </div>
          </form>
        )}
      </div>
    </main>
  );
}
