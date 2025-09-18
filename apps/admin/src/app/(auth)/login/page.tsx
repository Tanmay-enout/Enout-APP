'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '../../../lib/api';
import { getAccessToken, getUser, hasAdminAccess, setAccessToken, setUser } from '../../../lib/auth';
import { toast } from '../../../lib/use-toast';
import Button from '../../../lib/ui/Button';
import Input from '../../../lib/ui/Input';

export default function LoginPage() {
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState(process.env.NEXT_PUBLIC_SEEDED_ADMIN_EMAIL || '');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const router = useRouter();

  // Check if user is already authenticated
  useEffect(() => {
    const checkExistingAuth = () => {
      try {
        const token = getAccessToken();
        const user = getUser();
        
        if (token && user && hasAdminAccess(user)) {
          // User is already authenticated, redirect to schedule
          router.replace('/schedule');
          return;
        }
      } catch (error) {
        console.error('Auth check error:', error);
      }
      
      setCheckingAuth(false);
    };

    // Small delay to ensure client-side hydration
    const timer = setTimeout(checkExistingAuth, 100);
    return () => clearTimeout(timer);
  }, [router]);

  const handleSendOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      toast('Please enter your email address');
      return;
    }

    setLoading(true);
    try {
      await api.requestOtp(email);
      setStep('code');
      toast('OTP sent to your email');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) {
      toast('Please enter the OTP code');
      return;
    }

    setLoading(true);
    try {
      const response = await api.verifyOtp(email, code);
      
      // Check if user has admin/HR role
      if (!response.user.role || !['ADMIN', 'HR'].includes(response.user.role)) {
        toast('Access denied. Admin or HR role required.');
        setLoading(false);
        return;
      }
      
      setAccessToken(response.accessToken);
      setUser(response.user);
      toast('Login successful');
      router.push('/schedule');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Invalid OTP code');
    } finally {
      setLoading(false);
    }
  };

  const handleBackToEmail = () => {
    setStep('email');
    setCode('');
  };

  // Show loading while checking existing authentication
  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-2 text-gray-600">Checking authentication...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          <h2 className="mt-6 text-3xl font-extrabold text-gray-900">
            Enout Admin Dashboard
          </h2>
          <p className="mt-2 text-sm text-gray-600">
            {step === 'email' ? 'Sign in to your admin account' : 'Enter the code sent to your email'}
          </p>
        </div>

        {step === 'email' ? (
          <form className="mt-8 space-y-6" onSubmit={handleSendOTP}>
            <Input
              label="Email Address"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={loading}
              placeholder="admin@example.com"
              required
            />
            
            <Button
              type="submit"
              loading={loading}
              className="w-full"
            >
              Send Code
            </Button>
          </form>
        ) : (
          <form className="mt-8 space-y-6" onSubmit={handleVerifyOTP}>
            <Input
              label="Verification Code"
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              disabled={loading}
              placeholder="Enter verification code"
              maxLength={6}
              required
            />
            
            <div className="space-y-3">
              <Button
                type="submit"
                loading={loading}
                className="w-full"
              >
                Verify Code
              </Button>
              
              <Button
                type="button"
                variant="outline"
                onClick={handleBackToEmail}
                className="w-full"
              >
                Back to Email
              </Button>
            </div>
          </form>
        )}

        <div className="text-center">
          <p className="text-xs text-gray-500">
            {step === 'email' 
              ? 'Enter your admin email to receive a verification code'
              : 'Check your email for the verification code. It may take a few minutes to arrive.'
            }
          </p>
        </div>
      </div>
    </div>
  );
}
