'use client';

import React, { useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { GlassCard } from '@/components/GlassCard';
import { User, Briefcase, Sparkles, Eye, EyeOff, ArrowLeft } from 'lucide-react';

function LoginContent() {
  const searchParams = useSearchParams();
  const roleParam = searchParams.get('role');
  const { login } = useAuth();

  const defaultEmail =
    roleParam === 'candidate'
      ? 'candidate@example.com'
      : roleParam === 'recruiter'
        ? 'recruiter@example.com'
        : '';
  const defaultPassword = roleParam === 'candidate' || roleParam === 'recruiter' ? 'password123' : '';

  const [email, setEmail] = useState(defaultEmail);
  const [password, setPassword] = useState(defaultPassword);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email || !password) {
      setError('Please fill in all fields.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      await login(email, password);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Login failed. Please check credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemoLogin = async (demoRole: 'candidate' | 'recruiter') => {
    setError(null);
    setLoading(true);
    const demoEmail = demoRole === 'candidate' ? 'candidate@example.com' : 'recruiter@example.com';
    setEmail(demoEmail);
    setPassword('password123');
    try {
      await login(demoEmail, 'password123');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Demo login failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col justify-center items-center px-4 py-12 bg-grid-subtle min-h-screen text-purple-100 relative overflow-hidden">
      <div className="absolute -top-32 -left-32 w-80 h-80 bg-violet-600/20 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute -bottom-32 -right-32 w-80 h-80 bg-pink-600/20 rounded-full blur-[100px] pointer-events-none" />

      <GlassCard className="max-w-md w-full p-7 sm:p-8 border border-violet-400/25 shadow-2xl shadow-purple-950/60 relative z-10">
        <div className="text-center mb-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 font-mono text-xs text-purple-300/80 hover:text-pink-300 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> BACK TO HOME
          </Link>
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-violet-600 to-pink-500 flex items-center justify-center text-white mx-auto mt-4 shadow-lg shadow-violet-950/70">
            <Sparkles className="w-5 h-5" />
          </div>
          <h2 className="text-3xl font-serif font-bold text-white mt-3 tracking-tight">Welcome Back</h2>
          <p className="text-[11px] text-purple-300/70 font-mono mt-1 uppercase tracking-wider">
            {roleParam ? `${roleParam.toUpperCase()} PORTAL LOGIN` : 'LOG IN TO YOUR CAREERSYNC DESK'}
          </p>
        </div>

        {/* Quick Demo Credentials Switcher */}
        <div className="mb-6 p-3.5 bg-[#110920]/90 border border-violet-400/25 rounded-2xl">
          <div className="text-[10px] font-mono text-purple-300/75 mb-2.5 text-center flex items-center justify-center gap-1.5 uppercase tracking-wider">
            <Sparkles className="w-3 h-3 text-pink-400" />
            <span>Instant Demo Access</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={() => handleQuickDemoLogin('candidate')}
              className="py-2.5 px-3 bg-violet-600/20 hover:bg-violet-600/35 text-purple-100 border border-violet-400/30 rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
            >
              <User className="w-3.5 h-3.5 text-violet-300" />
              Candidate Demo
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => handleQuickDemoLogin('recruiter')}
              className="py-2.5 px-3 bg-pink-500/20 hover:bg-pink-500/35 text-pink-100 border border-pink-400/30 rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
            >
              <Briefcase className="w-3.5 h-3.5 text-pink-300" />
              Recruiter Demo
            </button>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-rose-950/70 border border-rose-500/40 text-rose-200 text-xs font-mono rounded-xl">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-mono uppercase text-purple-300/80 mb-1.5">Email Address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@company.com"
              className="w-full px-3.5 py-2.5 border border-violet-400/25 rounded-xl text-sm bg-[#110920]/85 text-white placeholder-purple-400/40 focus:outline-none focus:ring-2 focus:ring-pink-500/50 focus:border-pink-400 transition-all"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-mono uppercase text-purple-300/80 mb-1.5">Password</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 pr-10 border border-violet-400/25 rounded-xl text-sm bg-[#110920]/85 text-white placeholder-purple-400/40 focus:outline-none focus:ring-2 focus:ring-pink-500/50 focus:border-pink-400 transition-all"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-purple-400 hover:text-white cursor-pointer"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-violet-600 via-purple-600 to-pink-600 hover:from-violet-500 hover:to-pink-500 text-white font-mono text-xs tracking-wider uppercase font-semibold transition-all shadow-lg shadow-violet-950/60 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'AUTHENTICATING...' : 'ACCESS PORTAL'}
          </button>
        </form>

        <div className="mt-6 text-center text-xs text-purple-300/70">
          New to CareerSync?{' '}
          <Link
            href={roleParam ? `/signup?role=${roleParam}` : '/signup'}
            className="underline font-mono text-pink-400 hover:text-pink-300"
          >
            Create an account
          </Link>
        </div>
      </GlassCard>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex-1 flex justify-center items-center min-h-screen text-purple-300 text-sm font-mono">
          Loading portal...
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
