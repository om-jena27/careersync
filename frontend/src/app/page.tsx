'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import {
  Sparkles,
  User,
  Briefcase,
  ArrowRight,
  Upload,
  Cpu,
  TrendingUp,
  CheckCircle2,
  ShieldCheck,
  FileSearch,
  Wand2,
  Users,
  X,
} from 'lucide-react';

export default function Home() {
  const { user } = useAuth();
  const [showHowItWorks, setShowHowItWorks] = useState(false);

  return (
    <div className="min-h-screen bg-grid-subtle flex flex-col justify-between font-sans text-purple-100 relative overflow-hidden">
      {/* Ambient Background Glows */}
      <div className="absolute -top-44 -left-44 w-[30rem] h-[30rem] bg-violet-600/20 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute top-1/3 -right-44 w-[28rem] h-[28rem] bg-pink-600/15 rounded-full blur-[120px] pointer-events-none" />

      {/* Top Navbar */}
      <header className="max-w-7xl w-full mx-auto px-5 sm:px-8 py-5 flex justify-between items-center z-10">
        <Link href="/" className="flex items-center gap-3 group">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-pink-500 flex items-center justify-center text-white shadow-lg shadow-violet-950/80 group-hover:scale-105 transition-transform">
            <Sparkles className="w-5 h-5" />
          </div>
          <span className="font-serif font-bold text-2xl tracking-tight bg-gradient-to-r from-white via-purple-100 to-pink-200 bg-clip-text text-transparent">
            CareerSync
          </span>
        </Link>

        <div className="flex items-center gap-2.5 sm:gap-3">
          <button
            onClick={() => setShowHowItWorks(true)}
            className="px-4 py-2 text-xs font-medium text-purple-200 hover:text-white border border-violet-400/25 hover:border-pink-400/50 rounded-full bg-[#180f2c]/80 backdrop-blur-md transition-all cursor-pointer"
          >
            How it works
          </button>
          {user && (
            <Link
              href={user.role === 'recruiter' ? '/recruiter' : '/candidate'}
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white rounded-full bg-gradient-to-r from-violet-600 to-pink-600 hover:from-violet-500 hover:to-pink-500 shadow-lg shadow-violet-950/60 transition-all"
            >
              Open Dashboard <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>
      </header>

      {/* Main Content Hero */}
      <main className="max-w-5xl w-full mx-auto px-5 sm:px-6 py-10 sm:py-14 text-center flex-1 flex flex-col justify-center items-center z-10">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-violet-950/75 border border-violet-400/30 text-pink-200 font-medium text-xs mb-6 backdrop-blur-md violet-glow">
          <Sparkles className="w-3.5 h-3.5 text-pink-400 animate-pulse" />
          <span>AI-Powered Resume &amp; Job Matching</span>
        </div>

        <h1 className="text-4xl sm:text-6xl lg:text-7xl font-serif font-bold tracking-tight leading-[1.08] mb-5 bg-gradient-to-b from-white via-purple-100 to-purple-300 bg-clip-text text-transparent">
          Match Faster.<br className="hidden sm:inline" /> Hire Smarter.
        </h1>

        <p className="text-purple-200/80 max-w-xl mx-auto text-sm sm:text-base leading-relaxed mb-8">
          Parse PDF, DOCX, and TXT resumes in seconds, calculate dynamic fit scores against any job description, uncover missing skills, and generate tailored interview or STAR bullet recommendations.
        </p>

        {/* Feature Pill Strip */}
        <div className="flex flex-wrap items-center justify-center gap-2.5 mb-12 text-[11px] font-mono text-purple-200/85">
          {[
            { icon: FileSearch, label: 'ATS Resume Parsing' },
            { icon: Cpu, label: 'Groq & Gemini AI' },
            { icon: Wand2, label: 'STAR Bullet Optimizer' },
            { icon: Users, label: 'Bulk Candidate Ranking' },
          ].map(({ icon: Icon, label }) => (
            <span
              key={label}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#180f2c]/70 border border-violet-400/20 backdrop-blur-md"
            >
              <Icon className="w-3.5 h-3.5 text-pink-400" />
              {label}
            </span>
          ))}
        </div>

        {/* Portal Selection Cards */}
        <div className="grid md:grid-cols-2 gap-6 sm:gap-8 w-full max-w-3xl mx-auto text-left">
          {/* Candidate Card */}
          <div className="glass-effect rounded-3xl p-7 sm:p-8 flex flex-col border border-violet-400/25 hover:border-violet-400/55 hover:bg-[#201338]/80 transition-all duration-300 group">
            <div className="flex items-center justify-between mb-6">
              <div className="w-14 h-14 rounded-2xl bg-violet-500/15 border border-violet-400/30 flex items-center justify-center text-violet-300 group-hover:scale-105 group-hover:bg-violet-500/25 transition-all">
                <User className="w-7 h-7" />
              </div>
              <span className="px-2.5 py-1 rounded-full bg-violet-500/15 border border-violet-400/25 text-[10px] font-mono uppercase tracking-wider text-violet-200">
                For Job Seekers
              </span>
            </div>
            <h2 className="font-bold text-white text-xl tracking-tight mb-2">Candidate Portal</h2>
            <p className="text-purple-200/70 text-sm mb-5 leading-relaxed">
              Analyze your resume against target roles, fix ATS issues, and turn skill gaps into strong bullet points.
            </p>
            <ul className="space-y-2 text-xs text-purple-200/80 mb-7">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                Dynamic fit score &amp; skill-gap breakdown
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                One-click AI STAR-method bullet writer
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                Saved resume JSON viewer &amp; review history
              </li>
            </ul>
            <Link
              href={user && user.role === 'candidate' ? '/candidate' : '/login?role=candidate'}
              className="mt-auto w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-violet-950/60 transition-all"
            >
              Enter Candidate Portal <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </div>

          {/* Recruiter Card */}
          <div className="glass-effect rounded-3xl p-7 sm:p-8 flex flex-col border border-pink-400/25 hover:border-pink-400/55 hover:bg-[#221338]/80 transition-all duration-300 group">
            <div className="flex items-center justify-between mb-6">
              <div className="w-14 h-14 rounded-2xl bg-pink-500/15 border border-pink-400/30 flex items-center justify-center text-pink-300 group-hover:scale-105 group-hover:bg-pink-500/25 transition-all">
                <Briefcase className="w-7 h-7" />
              </div>
              <span className="px-2.5 py-1 rounded-full bg-pink-500/15 border border-pink-400/25 text-[10px] font-mono uppercase tracking-wider text-pink-200">
                For Hiring Teams
              </span>
            </div>
            <h2 className="font-bold text-white text-xl tracking-tight mb-2">Recruiter Portal</h2>
            <p className="text-purple-200/70 text-sm mb-5 leading-relaxed">
              Post job descriptions, evaluate resumes in bulk, rank applicants, and generate screening questions.
            </p>
            <ul className="space-y-2 text-xs text-purple-200/80 mb-7">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-pink-400 shrink-0" />
                Bulk resume matching &amp; score filtering
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-pink-400 shrink-0" />
                Tailored AI technical interview questions
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-pink-400 shrink-0" />
                CSV shortlist export &amp; candidate email preview
              </li>
            </ul>
            <Link
              href={user && user.role === 'recruiter' ? '/recruiter' : '/login?role=recruiter'}
              className="mt-auto w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-500 hover:to-rose-500 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-pink-950/60 transition-all"
            >
              Enter Recruiter Portal <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </div>
        </div>

        {/* Inline 3-step summary */}
        <section className="w-full max-w-3xl mx-auto mt-14 pt-10 border-t border-violet-400/15">
          <div className="grid sm:grid-cols-3 gap-5 text-left">
            {[
              {
                step: '01',
                icon: Upload,
                title: 'Upload & Parse',
                desc: 'Drop PDF, DOCX, or TXT resumes and extract structured skills and experience.',
              },
              {
                step: '02',
                icon: Cpu,
                title: 'AI Fit Analysis',
                desc: 'Score candidates against job descriptions with automatic keyword-gap fallback.',
              },
              {
                step: '03',
                icon: TrendingUp,
                title: 'Act & Improve',
                desc: 'Generate STAR bullets, interview questions, CSV shortlists, and decision emails.',
              },
            ].map(({ step, icon: Icon, title, desc }) => (
              <div key={step} className="p-4 rounded-2xl bg-[#150d26]/65 border border-violet-400/15">
                <div className="flex items-center justify-between mb-2.5">
                  <div className="w-8 h-8 rounded-lg bg-violet-500/15 text-pink-300 flex items-center justify-center">
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="text-[11px] font-mono text-purple-400/60">{step}</span>
                </div>
                <h3 className="text-sm font-semibold text-white mb-1">{title}</h3>
                <p className="text-xs text-purple-200/65 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* How It Works Modal */}
      {showHowItWorks && (
        <div
          className="fixed inset-0 bg-[#080410]/80 backdrop-blur-md z-50 flex items-center justify-center p-4"
          onClick={() => setShowHowItWorks(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="how-it-works-title"
            className="glass-effect rounded-3xl p-6 sm:p-8 max-w-lg w-full border border-violet-400/35 relative text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setShowHowItWorks(false)}
              className="absolute top-5 right-5 p-1.5 rounded-lg text-purple-300 hover:text-white hover:bg-violet-500/20 transition-colors cursor-pointer"
              aria-label="Close modal"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-600 to-pink-500 flex items-center justify-center text-white">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-lg font-serif font-bold text-white">How CareerSync Works</h3>
                <p className="text-xs text-purple-300/70">End-to-end AI screening in 3 steps</p>
              </div>
            </div>

            <div className="space-y-4 my-5 text-sm">
              <div className="p-3.5 rounded-2xl bg-[#110920]/80 border border-violet-400/20">
                <div className="font-semibold text-white text-xs mb-1">1. Choose your portal</div>
                <p className="text-xs text-purple-200/75 leading-relaxed">
                  Use the built-in instant demo login on the Candidate or Recruiter login screen to explore immediately, or create your own account.
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#110920]/80 border border-violet-400/20">
                <div className="font-semibold text-white text-xs mb-1">2. Upload resumes &amp; job descriptions</div>
                <p className="text-xs text-purple-200/75 leading-relaxed">
                  Drag and drop PDF, DOCX, or TXT files (up to 5MB each). CareerSync extracts clean text, structured JSON profiles, and core skills.
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#110920]/80 border border-violet-400/20">
                <div className="font-semibold text-white text-xs mb-1">3. Review scores &amp; take action</div>
                <p className="text-xs text-purple-200/75 leading-relaxed">
                  Candidates get ATS feedback and STAR bullet points. Recruiters get ranked leaderboards, tailored interview questions, and CSV export.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-violet-400/15">
              <span className="inline-flex items-center gap-1.5 text-[11px] text-purple-300/70 font-mono">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                JWT Protected API
              </span>
              <button
                onClick={() => setShowHowItWorks(false)}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-pink-600 hover:from-violet-500 hover:to-pink-500 text-white text-xs font-semibold cursor-pointer"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="py-6 px-4 text-center text-purple-300/55 text-xs font-mono z-10 border-t border-violet-400/10">
        © 2026 CareerSync • Powered by Groq &amp; Gemini AI
      </footer>
    </div>
  );
}
