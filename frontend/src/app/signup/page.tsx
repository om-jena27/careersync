'use client';

import React, { useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { GlassCard } from '@/components/GlassCard';
import { Sparkles, Eye, EyeOff, ArrowLeft } from 'lucide-react';

function SignupContent() {
  const searchParams = useSearchParams();
  const roleParam = searchParams.get('role');
  const { signup } = useAuth();

  const initialRole: 'candidate' | 'recruiter' = roleParam === 'recruiter' ? 'recruiter' : 'candidate';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<'candidate' | 'recruiter'>(initialRole);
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
      await signup(email, password, role);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Signup failed. Email may already exist.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col justify-center items-center px-4 py-12 bg-grid-subtle min-h-screen text-purple-100 relative overflow-hidden">
      <div className="absolute -top-32 -right-32 w-80 h-80 bg-violet-600/20 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute -bottom-32 -left-32 w-80 h-80 bg-pink-600/20 rounded-full blur-[100px] pointer-events-none" />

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
          <h2 className="text-3xl font-serif font-bold text-white mt-3 tracking-tight">Create Account</h2>
          <p className="text-[11px] text-purple-300/70 font-mono mt-1 uppercase tracking-wider">
            REGISTER NEW {role.toUpperCase()} ACCOUNT
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-rose-950/70 border border-rose-500/40 text-rose-200 text-xs font-mono rounded-xl">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-mono uppercase text-purple-300/80 mb-1.5">Select Role</label>
            <div className="grid grid-cols-2 gap-2 p-1 bg-[#110920] border border-violet-400/20 rounded-xl">
              <button
                type="button"
                onClick={() => setRole('candidate')}
                className={`py-2.5 text-xs font-mono rounded-lg transition-all cursor-pointer ${
                  role === 'candidate'
                    ? 'bg-gradient-to-r from-violet-600 to-purple-600 text-white font-bold shadow-md'
                    : 'text-purple-300/60 hover:text-white'
                }`}
              >
                CANDIDATE
              </button>
              <button
                type="button"
                onClick={() => setRole('recruiter')}
                className={`py-2.5 text-xs font-mono rounded-lg transition-all cursor-pointer ${
                  role === 'recruiter'
                    ? 'bg-gradient-to-r from-pink-600 to-rose-600 text-white font-bold shadow-md'
                    : 'text-purple-300/60 hover:text-white'
                }`}
              >
                RECRUITER
              </button>
            </div>
          </div>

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
                placeholder="Minimum 6 characters"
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
            {loading ? 'CREATING...' : `REGISTER & ENTER ${role.toUpperCase()} PORTAL`}
          </button>
        </form>

        <div className="mt-6 text-center text-xs text-purple-300/70">
          Already have an account?{' '}
          <Link
            href={role ? `/login?role=${role}` : '/login'}
            className="underline font-mono text-pink-400 hover:text-pink-300"
          >
            Log in here
          </Link>
        </div>
      </GlassCard>
    </div>
  );
}

export default function SignupPage() {
  return (
    <Suspense
      fallback={
        <div className="flex-1 flex justify-center items-center min-h-screen text-purple-300 text-sm font-mono">
          Loading signup...
        </div>
      }
    >
      <SignupContent />
    </Suspense>
  );
}
