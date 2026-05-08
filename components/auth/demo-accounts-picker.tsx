'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { useRouter } from 'next/navigation';

interface DemoAccount {
  index: number;
  name: string;
  phone: string;
  avatar: string;
  description: string;
}

const DEMO_ACCOUNTS: DemoAccount[] = [
  { index: 0, name: 'Alice', phone: '+1 555 0101', avatar: '👩', description: 'Testing the app' },
  { index: 1, name: 'Bob', phone: '+1 555 0102', avatar: '👨', description: 'Trying out Connect' },
  { index: 2, name: 'Charlie', phone: '+1 555 0103', avatar: '🧑', description: 'Exploring features' },
  { index: 3, name: 'Diana', phone: '+1 555 0104', avatar: '👩‍🦰', description: 'Testing conversations' },
  { index: 4, name: 'Eve', phone: '+1 555 0105', avatar: '👩‍🦱', description: 'Testing the app' },
  { index: 5, name: 'Frank', phone: '+1 555 0106', avatar: '👨‍💼', description: 'Demo user' },
];

export function DemoAccountsPicker() {
  const router = useRouter();
  const [loadingIndex, setLoadingIndex] = useState<number | null>(null);
  const [error, setError] = useState('');

  const handleDemoLogin = async (index: number) => {
    setLoadingIndex(index);
    setError('');

    try {
      const response = await fetch('/api/auth/demo-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ demoAccountIndex: index }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || 'Demo login failed');
      }

      const data = await response.json();

      // Store token and demo flag in localStorage for client-side use
      if (typeof window !== 'undefined') {
        localStorage.setItem('auth_token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        localStorage.setItem('is_demo_user', 'true');
      }

      // Redirect to dashboard
      router.push('/dashboard');
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Login failed';
      setError(errorMessage);
      console.error('[v0] Demo login error:', err);
    } finally {
      setLoadingIndex(null);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Demo Accounts</h2>
        <p className="text-slate-600">
          Login with a demo account to test the app quickly. Each account has pre-loaded conversations.
        </p>
      </div>

      {error && (
        <div className="mb-4 rounded-lg bg-red-50 p-4 border border-red-200">
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {DEMO_ACCOUNTS.map((account) => (
          <Card
            key={account.index}
            className="p-4 hover:shadow-lg transition-shadow cursor-pointer border border-slate-200"
          >
            <div className="flex flex-col items-center text-center gap-3">
              {/* Avatar */}
              <div className="text-5xl">{account.avatar}</div>

              {/* Name */}
              <div>
                <h3 className="text-lg font-semibold text-slate-900">{account.name}</h3>
                <p className="text-xs text-slate-500 font-mono">{account.phone}</p>
              </div>

              {/* Description */}
              <p className="text-sm text-slate-600">{account.description}</p>

              {/* Login Button */}
              <Button
                onClick={() => handleDemoLogin(account.index)}
                disabled={loadingIndex !== null}
                className="w-full mt-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white"
              >
                {loadingIndex === account.index ? (
                  <div className="flex items-center gap-2">
                    <Spinner className="h-4 w-4" />
                    Login
                  </div>
                ) : (
                  'Login as ' + account.name
                )}
              </Button>
            </div>
          </Card>
        ))}
      </div>

      <div className="mt-6 p-4 rounded-lg bg-blue-50 border border-blue-200">
        <p className="text-xs sm:text-sm text-blue-900">
          <span className="font-semibold">Tip:</span> These are demo accounts for testing. Each account can message and interact with other demo accounts. Perfect for testing conversations and features without real phone numbers.
        </p>
      </div>
    </div>
  );
}
