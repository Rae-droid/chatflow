'use client';

import { Button } from '@/components/ui/button';
import { useState, useEffect } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { PhoneInput } from '@/components/auth/phone-input';
import { OtpInput } from '@/components/auth/otp-input';
import { Spinner } from '@/components/ui/spinner';
import { OtpDisplayDialog } from '@/components/auth/otp-display-dialog';
import { ArrowLeft } from 'lucide-react';
import { COUNTRY_CODES } from '@/lib/country-codes';

type Step = 'phone' | 'verify';

export default function Home() {
  const router = useRouter();
  const [showAuth, setShowAuth] = useState(false);
  const [step, setStep] = useState<Step>('phone');
  const [phone, setPhone] = useState('');
  const [countryCode, setCountryCode] = useState('US');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [showOtpDialog, setShowOtpDialog] = useState(false);
  const [otp, setOtp] = useState('');
  const [verificationCode, setVerificationCode] = useState('');

  const currentCountry = COUNTRY_CODES.find((c) => c.code === countryCode);

  useEffect(() => {
    const timer = setTimeout(() => {
      setShowAuth(true);
    }, 3000);

    return () => clearTimeout(timer);
  }, []);

  const generateOTP = () => {
    return Math.floor(100000 + Math.random() * 900000).toString();
  };

  const handleContinue = async () => {
    if (!phone.trim()) {
      setError('Please enter a phone number');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const generatedOTP = generateOTP();
      setOtp(generatedOTP);
      setShowOtpDialog(true);
    } catch (err) {
      setError('Something went wrong. Please try again.');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleOtpConfirm = () => {
    setStep('verify');
    setShowOtpDialog(false);
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!verificationCode || verificationCode.length !== 6) {
      setError('Please enter all 6 digits');
      return;
    }

    if (verificationCode !== otp) {
      setError('Invalid code. Please try again.');
      return;
    }

    setIsLoading(true);

    try {
      // Code is correct, redirect to profile setup
      await new Promise(resolve => setTimeout(resolve, 500));
      router.push(`/auth/profile-setup?phone=${encodeURIComponent(phone)}&country=${countryCode}`);
    } catch (err) {
      setError('Something went wrong. Please try again.');
      console.error(err);
      setIsLoading(false);
    }
  };

  return (
    <main className="relative flex h-screen overflow-hidden box-border flex-col items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100 p-4 sm:p-6">
      {!showAuth && (
        <div className="flex flex-col items-center justify-center gap-6 animate-fadeIn">
          <div className="relative h-24 w-24 sm:h-28 sm:w-28">
            <Image
              src="/clogo.png"
              alt="AF Logo"
              fill
              className="object-contain"
              priority
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-slate-400 opacity-100 animate-[pulse_2.5s_ease-in-out_infinite]"></span>
            <span className="h-2 w-2 rounded-full bg-slate-400 opacity-100 animate-[pulse_2.5s_ease-in-out_infinite] delay-300"></span>
            <span className="h-2 w-2 rounded-full bg-slate-400 opacity-100 animate-[pulse_2.5s_ease-in-out_infinite] delay-600"></span>
          </div>
        </div>
      )}
      {showAuth && (
        <div className="w-full max-w-sm animate-fadeIn">
          {step === 'phone' ? (
            // Phone Input Step
            <div className="rounded-xl bg-white p-6 sm:p-8 shadow-lg">
              <div className="flex flex-col gap-6">
                {/* Logo and Title */}
                <div className="flex flex-col items-center gap-3">
                  <div className="relative h-14 w-14 sm:h-16 sm:w-16">
                    <Image
                      src="/clogo.png"
                      alt="AF Logo"
                      fill
                      className="object-contain"
                    />
                  </div>
                  {/* <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">Connect</h1>
                  <p className="text-xs sm:text-sm text-slate-600 text-center">
                    Secure your account with a one-time password
                  </p> */}
                </div>

                {/* Phone Input Form */}
                <div className="flex flex-col gap-4">
                  <div>
                    <label className="text-xs sm:text-sm font-medium text-slate-700 mb-2 block">
                      Phone Number
                    </label>
                    <PhoneInput
                      value={phone}
                      onChange={setPhone}
                      countryCode={countryCode}
                      onCountryChange={setCountryCode}
                      disabled={isLoading}
                    />
                  </div>

                  {error && (
                    <div className="rounded-md bg-red-50 p-3 text-xs sm:text-sm text-red-700 border border-red-200">
                      {error}
                    </div>
                  )}

                  <Button
                    onClick={handleContinue}
                    disabled={isLoading || !phone.trim()}
                    className="w-full h-10 sm:h-12 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-semibold text-sm sm:text-base"
                  >
                    {isLoading ? (
                      <div className="flex items-center gap-2">
                        <Spinner className="h-4 w-4" />
                        Generating...
                      </div>
                    ) : (
                      'Continue'
                    )}
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            // OTP Verification Step
            <div className="rounded-xl bg-white p-6 sm:p-8 shadow-lg">
              <form onSubmit={handleVerifyCode} className="flex flex-col gap-5 sm:gap-6">
                {/* Header with Back Button */}
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setStep('phone');
                      setError('');
                      setVerificationCode('');
                    }}
                    className="p-1.5 hover:bg-slate-100 rounded-lg transition flex-shrink-0 mt-0.5"
                  >
                    <ArrowLeft className="h-5 w-5 text-slate-600" />
                  </button>
                  <div className="flex-1 min-w-0">
                    <h2 className="text-xl sm:text-2xl font-bold text-slate-900 break-words">Verify Code</h2>
                    <p className="text-xs sm:text-sm text-slate-600 mt-0.5 break-all">Sent to {phone}</p>
                  </div>
                </div>

                {/* OTP Input */}
                <div className="flex flex-col gap-3 items-center">
                  <label className="text-xs sm:text-sm font-medium text-slate-700 w-full">
                    Enter Verification Code
                  </label>
                  <div className="w-full flex justify-center">
                    <OtpInput
                      value={verificationCode}
                      onChange={setVerificationCode}
                      disabled={isLoading}
                    />
                  </div>
                </div>

                {error && (
                  <div className="rounded-md bg-red-50 p-3 text-xs sm:text-sm text-red-700 border border-red-200">
                    {error}
                  </div>
                )}

                {/* Info Box */}
                <div className="rounded-lg bg-blue-50 p-3 sm:p-4 border border-blue-200">
                  <p className="text-xs sm:text-sm text-blue-900 leading-relaxed">
                    <span className="font-semibold">Tip:</span> You can paste the code directly into the input fields or enter it digit by digit.
                  </p>
                </div>

                <Button
                  type="submit"
                  disabled={verificationCode.length !== 6 || isLoading}
                  className="w-full h-10 sm:h-12 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-sm sm:text-base transition-all"
                >
                  {isLoading ? (
                    <div className="flex items-center justify-center gap-2">
                      <Spinner className="h-4 w-4" />
                      <span>Verifying...</span>
                    </div>
                  ) : (
                    'Verify & Continue'
                  )}
                </Button>
              </form>
            </div>
          )}
        </div>
      )}

      {/* OTP Display Dialog */}
      <OtpDisplayDialog
        isOpen={showOtpDialog}
        otp={otp}
        phoneNumber={phone}
        onClose={() => setShowOtpDialog(false)}
        onConfirm={handleOtpConfirm}
      />
    </main>
  );
}
