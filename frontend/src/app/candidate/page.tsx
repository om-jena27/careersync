'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { Resume, JobDescription, MatchReport } from '@/types';
import {
  Sparkles,
  LayoutDashboard,
  FileText,
  CheckSquare,
  User,
  LogOut,
  Upload,
  Lock,
  ArrowLeft,
  Download,
  CheckCircle2,
  XCircle,
  FileCode,
  Star,
  Wand2,
  Copy,
  Check,
  Menu,
  X,
  Clock,
  TrendingUp,
} from 'lucide-react';

export default function CandidateDashboard() {
  const { user, loading: authLoading, apiFetch, logout } = useAuth();
  const router = useRouter();

  // Navigation tab state
  const [activeTab, setActiveTab] = useState<'dashboard' | 'resumes' | 'reviews' | 'profile'>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Input State
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [selectedResumeId, setSelectedResumeId] = useState<number | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [jobDescriptions, setJobDescriptions] = useState<JobDescription[]>([]);
  const [selectedJdId, setSelectedJdId] = useState<number | ''>('');
  const [jdText, setJdText] = useState('');

  // Results State
  const [activeReport, setActiveReport] = useState<MatchReport | null>(null);
  const [history, setHistory] = useState<MatchReport[]>([]);

  // AI Bullet Optimizer Modal State
  const [selectedMissingSkill, setSelectedMissingSkill] = useState<string | null>(null);
  const [generatedBullets, setGeneratedBullets] = useState<string[]>([]);
  const [isGeneratingBullets, setIsGeneratingBullets] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  // Resume Inspector Modal
  const [inspectResume, setInspectResume] = useState<Resume | null>(null);
  const [copiedJson, setCopiedJson] = useState(false);

  // Loading & Feedback
  const [isUploading, setIsUploading] = useState(false);
  const [isMatching, setIsMatching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const loadInitialData = useCallback(async () => {
    try {
      setError(null);
      const [resumesData, jdsData, historyData] = await Promise.all([
        apiFetch<Resume[]>('/resumes'),
        apiFetch<JobDescription[]>('/job-descriptions'),
        apiFetch<MatchReport[]>('/match/reports'),
      ]);
      setResumes(resumesData);
      setJobDescriptions(jdsData);
      setHistory(historyData);

      if (resumesData.length > 0) setSelectedResumeId(resumesData[0].id);
      if (jdsData.length > 0) {
        setSelectedJdId(jdsData[0].id);
        setJdText(jdsData[0].raw_text || '');
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load initial data.');
    }
  }, [apiFetch]);

  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        router.push('/login?role=candidate');
      } else if (user.role !== 'candidate') {
        router.push('/recruiter');
      } else {
        const id = window.requestAnimationFrame(() => {
          void loadInitialData();
        });
        return () => window.cancelAnimationFrame(id);
      }
    }
  }, [user, authLoading, router, loadInitialData]);

  const handleFileDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setFile(e.dataTransfer.files[0]);
    }
  };

  const handleAnalyze = async () => {
    if (!file && resumes.length === 0) {
      setError('Please upload a resume file first.');
      return;
    }
    if (!jdText.trim()) {
      setError('Please enter or select a job description.');
      return;
    }

    setIsMatching(true);
    setError(null);

    try {
      let targetResumeId: number;
      if (file) {
        setIsUploading(true);
        const formData = new FormData();
        formData.append('file', file);
        const uploaded = await apiFetch<Resume>('/resumes', { method: 'POST', body: formData });
        setResumes((prev) => [uploaded, ...prev]);
        targetResumeId = uploaded.id;
        setSelectedResumeId(uploaded.id);
        setFile(null);
        setIsUploading(false);
      } else {
        targetResumeId = selectedResumeId || resumes[0].id;
      }

      let targetJdId = selectedJdId;
      if (!targetJdId || jobDescriptions.find((j) => j.id === selectedJdId)?.raw_text !== jdText) {
        const createdJd = await apiFetch<JobDescription>('/job-descriptions', {
          method: 'POST',
          body: JSON.stringify({
            title: 'Custom Target Position',
            company: 'Target Role',
            raw_text: jdText,
          }),
        });
        setJobDescriptions((prev) => [createdJd, ...prev]);
        targetJdId = createdJd.id;
        setSelectedJdId(createdJd.id);
      }

      const report = await apiFetch<MatchReport>('/match', {
        method: 'POST',
        body: JSON.stringify({
          resume_id: Number(targetResumeId),
          jd_id: Number(targetJdId),
        }),
      });

      setActiveReport(report);
      setHistory((prev) => [report, ...prev.filter((r) => r.id !== report.id)]);
      setSelectedMissingSkill(null);
      setActiveTab('reviews');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to generate assessment report.');
    } finally {
      setIsMatching(false);
      setIsUploading(false);
    }
  };

  const handleOptimizeBulletForSkill = async (skill: string) => {
    if (!activeReport) return;
    setSelectedMissingSkill(skill);
    setIsGeneratingBullets(true);
    setGeneratedBullets([]);

    try {
      const res = await apiFetch<{ bullets: string[] }>('/match/optimize-bullet', {
        method: 'POST',
        body: JSON.stringify({
          resume_id: activeReport.resume_id,
          jd_id: activeReport.jd_id,
          target_skill: skill,
        }),
      });
      setGeneratedBullets(res.bullets || []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to generate bullet suggestions.');
    } finally {
      setIsGeneratingBullets(false);
    }
  };

  const copyToClipboard = (text: string, idx: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 2000);
  };

  const handleCopyJson = (data: unknown) => {
    navigator.clipboard.writeText(JSON.stringify(data, null, 2));
    setCopiedJson(true);
    setTimeout(() => setCopiedJson(false), 2000);
  };

  const getJdTitle = (jdId: number) => {
    const found = jobDescriptions.find((j) => j.id === jdId);
    return found ? `${found.title}${found.company ? ` • ${found.company}` : ''}` : `Job #${jdId}`;
  };

  const wordCount = jdText.trim() ? jdText.trim().split(/\s+/).length : 0;
  const bestScore = history.length > 0 ? Math.max(...history.map((h) => h.match_score)) : null;

  const navItems: Array<{
    key: 'dashboard' | 'resumes' | 'reviews' | 'profile';
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { key: 'resumes', label: 'My Resumes', icon: FileText },
    { key: 'reviews', label: 'My Reviews', icon: CheckSquare },
    { key: 'profile', label: 'Profile', icon: User },
  ];

  const switchTab = (tab: 'dashboard' | 'resumes' | 'reviews' | 'profile') => {
    setActiveTab(tab);
    if (tab !== 'reviews') setSelectedMissingSkill(null);
    if (tab === 'dashboard') setActiveReport(null);
    setMobileMenuOpen(false);
  };

  if (authLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center font-mono text-purple-300 text-sm">
        Authorizing Candidate Portal...
      </div>
    );
  }

  return (
    <div className="min-h-screen flex font-sans text-purple-100 relative">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-30 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar Navigation */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 w-64 bg-[#120a22]/95 border-r border-violet-400/20 p-6 flex flex-col justify-between shrink-0 backdrop-blur-xl z-40 transform transition-transform duration-200 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div>
          <div className="flex items-center justify-between mb-8">
            <Link href="/" className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-500 to-pink-500 flex items-center justify-center text-white shadow-lg shadow-violet-950">
                <Sparkles className="w-4 h-4" />
              </div>
              <span className="font-serif font-bold text-xl text-white tracking-tight">CareerSync</span>
            </Link>
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden p-1 text-purple-300 hover:text-white"
              aria-label="Close menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="space-y-1.5">
            {navItems.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                onClick={() => switchTab(key)}
                className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer ${
                  activeTab === key
                    ? 'bg-gradient-to-r from-violet-600/30 to-purple-600/25 border border-violet-400/40 text-pink-200 font-semibold shadow-md'
                    : 'text-purple-300/75 hover:bg-violet-950/50 hover:text-white border border-transparent'
                }`}
              >
                <Icon className="w-4 h-4 text-violet-400" />
                {label}
                {key === 'reviews' && history.length > 0 && (
                  <span className="ml-auto text-[10px] font-mono px-2 py-0.5 rounded-full bg-violet-500/20 text-purple-200">
                    {history.length}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </div>

        <button
          onClick={logout}
          className="flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium text-rose-300/90 hover:text-rose-100 hover:bg-rose-950/50 transition-all border border-rose-500/20 cursor-pointer"
        >
          <LogOut className="w-4 h-4 text-rose-400" />
          Logout
        </button>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="h-16 bg-[#120a22]/85 border-b border-violet-400/20 px-4 sm:px-8 flex justify-between items-center sticky top-0 z-20 backdrop-blur-xl">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg text-purple-200 hover:bg-violet-500/20"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="px-3.5 py-1 bg-gradient-to-r from-violet-600/25 to-pink-600/20 text-pink-200 text-xs font-semibold rounded-full border border-violet-400/30">
              Candidate Portal
            </span>
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-violet-600/30 flex items-center justify-center text-pink-200 font-bold text-xs border border-violet-400/40">
                {user.email.slice(0, 2).toUpperCase()}
              </div>
              <span className="hidden sm:inline text-sm font-medium text-purple-100">{user.email}</span>
            </div>

            <button
              onClick={logout}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-rose-300 hover:text-white hover:bg-rose-950/50 border border-rose-500/30 rounded-lg transition-all cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Logout
            </button>
          </div>
        </header>

        {/* Content Body */}
        <main className="p-5 sm:p-8 max-w-6xl w-full mx-auto flex-1">
          {error && (
            <div className="mb-6 p-4 bg-rose-950/70 border border-rose-500/40 text-rose-200 rounded-xl text-sm flex items-center justify-between shadow-lg">
              <span>{error}</span>
              <button onClick={() => setError(null)} className="text-xs font-bold text-rose-300 hover:text-white ml-4 cursor-pointer">
                ✕
              </button>
            </div>
          )}

          {/* DASHBOARD INPUT FORM */}
          {activeTab === 'dashboard' && (
            <div>
              <div className="mb-6">
                <h1 className="text-2xl sm:text-3xl font-serif font-bold text-white mb-1">Analyze Your Resume</h1>
                <p className="text-sm text-purple-200/70">
                  Upload your resume and target job description to receive instant AI evaluation &amp; match score.
                </p>
              </div>

              {/* Quick KPI Row */}
              <div className="grid grid-cols-3 gap-3 sm:gap-5 mb-6">
                <div className="glass-effect rounded-2xl p-4 sm:p-5">
                  <div className="flex items-center justify-between text-purple-300/75 text-[11px] font-mono uppercase mb-1">
                    <span>Resumes</span>
                    <FileText className="w-3.5 h-3.5 text-violet-400" />
                  </div>
                  <div className="text-2xl sm:text-3xl font-bold font-mono text-white">{resumes.length}</div>
                </div>
                <div className="glass-effect rounded-2xl p-4 sm:p-5">
                  <div className="flex items-center justify-between text-purple-300/75 text-[11px] font-mono uppercase mb-1">
                    <span>Reviews</span>
                    <Clock className="w-3.5 h-3.5 text-pink-400" />
                  </div>
                  <div className="text-2xl sm:text-3xl font-bold font-mono text-white">{history.length}</div>
                </div>
                <div className="glass-effect rounded-2xl p-4 sm:p-5">
                  <div className="flex items-center justify-between text-purple-300/75 text-[11px] font-mono uppercase mb-1">
                    <span>Best Score</span>
                    <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                  </div>
                  <div className="text-2xl sm:text-3xl font-bold font-mono text-emerald-300">
                    {bestScore !== null ? `${bestScore}%` : '—'}
                  </div>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-6 mb-6">
                {/* Upload Resume Box */}
                <div className="glass-effect rounded-3xl p-6 flex flex-col">
                  <h3 className="font-semibold text-purple-100 text-sm mb-4 flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-violet-600 text-white text-xs flex items-center justify-center font-bold">
                      1
                    </span>
                    Upload Resume
                  </h3>
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={handleFileDrop}
                    className={`border-2 border-dashed rounded-2xl p-7 flex flex-col items-center justify-center text-center cursor-pointer transition-all flex-1 min-h-[175px] ${
                      isDragging
                        ? 'border-pink-400 bg-pink-500/10'
                        : 'border-violet-400/30 hover:border-pink-400/55 bg-[#110920]/55'
                    }`}
                    onClick={() => document.getElementById('file-input')?.click()}
                  >
                    <input
                      id="file-input"
                      type="file"
                      accept=".pdf,.docx,.txt"
                      className="hidden"
                      onChange={(e) => setFile(e.target.files?.[0] || null)}
                    />
                    <div className="w-12 h-12 rounded-2xl bg-violet-500/20 text-pink-300 flex items-center justify-center mb-3 border border-violet-400/30">
                      <Upload className="w-6 h-6" />
                    </div>
                    <p className="text-xs font-medium text-purple-100 mb-1">
                      Drag &amp; drop file here <br /> or{' '}
                      <span className="text-pink-400 underline font-semibold">click to browse</span>
                    </p>
                    <span className="text-[10px] text-purple-400/70 font-mono">PDF, DOCX, TXT (Max 5MB)</span>
                  </div>

                  {file ? (
                    <div className="mt-4 p-3 bg-[#110920] border border-pink-400/35 rounded-xl flex justify-between items-center text-xs">
                      <div className="flex items-center gap-2 truncate">
                        <FileCode className="w-4 h-4 text-pink-400 shrink-0" />
                        <span className="font-medium text-purple-100 truncate">{file.name}</span>
                        <span className="text-[10px] text-purple-400/70 font-mono">
                          {(file.size / 1024).toFixed(0)} KB
                        </span>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setFile(null);
                        }}
                        className="text-purple-400 hover:text-rose-400 font-bold ml-2 cursor-pointer"
                        aria-label="Remove selected file"
                      >
                        ✕
                      </button>
                    </div>
                  ) : resumes.length > 0 ? (
                    <div className="mt-4 flex items-center gap-2">
                      <select
                        value={selectedResumeId ?? ''}
                        onChange={(e) => setSelectedResumeId(Number(e.target.value))}
                        className="flex-1 p-2.5 bg-[#110920] border border-violet-400/30 rounded-xl text-xs text-purple-100 focus:outline-none focus:ring-2 focus:ring-pink-500/40"
                      >
                        {resumes.map((r) => (
                          <option key={r.id} value={r.id} className="bg-[#120a24]">
                            Use saved: {r.filename}
                          </option>
                        ))}
                      </select>
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    </div>
                  ) : null}
                </div>

                {/* Job Description Box */}
                <div className="glass-effect rounded-3xl p-6 flex flex-col">
                  <div className="flex justify-between items-center mb-4 gap-2">
                    <h3 className="font-semibold text-purple-100 text-sm flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-pink-600 text-white text-xs flex items-center justify-center font-bold">
                        2
                      </span>
                      Job Description
                    </h3>
                    {jobDescriptions.length > 0 && (
                      <select
                        value={selectedJdId}
                        onChange={(e) => {
                          const found = jobDescriptions.find((j) => j.id === Number(e.target.value));
                          if (found) {
                            setSelectedJdId(found.id);
                            setJdText(found.raw_text);
                          }
                        }}
                        className="text-xs text-pink-200 font-medium bg-[#110920] border border-violet-400/30 rounded-lg px-2.5 py-1.5 focus:outline-none max-w-[180px] truncate"
                      >
                        <option value="" className="bg-[#120a24]">Select Saved JD</option>
                        {jobDescriptions.map((j) => (
                          <option key={j.id} value={j.id} className="bg-[#120a24]">
                            {j.title}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  <p className="text-xs text-purple-300/65 mb-2">Paste the target job description text below</p>
                  <textarea
                    rows={7}
                    value={jdText}
                    onChange={(e) => setJdText(e.target.value)}
                    placeholder="We are looking for a Software Engineer with experience in Python, React, PostgreSQL, REST APIs..."
                    className="w-full p-3.5 border border-violet-400/25 rounded-xl text-xs text-purple-100 bg-[#110920]/75 focus:outline-none focus:ring-2 focus:ring-pink-500/50 transition-all resize-none flex-1 placeholder-purple-400/35"
                  />
                  <div className="mt-2 text-right text-[11px] text-purple-400/70 font-mono">
                    Total words: <span className="font-medium text-pink-300">{wordCount}</span>
                  </div>
                </div>
              </div>

              <button
                onClick={handleAnalyze}
                disabled={isMatching || isUploading}
                className="w-full py-4 rounded-2xl bg-gradient-to-r from-violet-600 via-purple-600 to-pink-600 hover:from-violet-500 hover:to-pink-500 text-white font-semibold text-base shadow-xl shadow-violet-950/80 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed mb-6 flex items-center justify-center gap-2"
              >
                <Sparkles className="w-4 h-4" />
                {isUploading
                  ? 'Uploading & Parsing Resume...'
                  : isMatching
                    ? 'Analyzing Resume & Calculating Fit Score...'
                    : 'Analyze Resume'}
              </button>

              <div className="flex items-center justify-center gap-2 text-purple-300/65 text-xs py-3.5 border border-violet-400/15 rounded-xl bg-[#120a22]/60">
                <Lock className="w-3.5 h-3.5 text-purple-400" />
                <span>Your uploaded data is processed via JWT-protected API &amp; Groq/Gemini AI.</span>
              </div>
            </div>
          )}

          {/* REVIEWS TAB: DETAIL VIEW */}
          {activeTab === 'reviews' && activeReport && (
            <div>
              <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-serif font-bold text-white">Analysis Result</h1>
                  <div className="flex flex-wrap items-center gap-3 mt-1">
                    <button
                      onClick={() => setActiveReport(null)}
                      className="text-xs font-medium text-purple-300 hover:text-pink-300 flex items-center gap-1 cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" /> All Reviews
                    </button>
                    <span className="text-purple-500/50">•</span>
                    <span className="text-xs font-mono text-purple-300/75">
                      {activeReport.resume_filename || `Resume #${activeReport.resume_id}`} → {getJdTitle(activeReport.jd_id)}
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => window.print()}
                  className="no-print px-4 py-2 border border-violet-400/30 rounded-xl bg-[#180f2c] text-xs font-medium text-purple-100 hover:bg-[#22153d] hover:border-pink-400/45 shadow-md flex items-center gap-2 transition-all cursor-pointer"
                >
                  <Download className="w-4 h-4 text-pink-400" /> Download Report
                </button>
              </div>

              <div className="grid md:grid-cols-12 gap-6">
                {/* Score Card */}
                <div className="md:col-span-4 glass-effect rounded-3xl p-6 flex flex-col justify-center items-center text-center">
                  <span className="text-xs font-mono font-semibold text-purple-400 uppercase tracking-widest mb-4">
                    Match Score
                  </span>
                  <div className="relative w-40 h-40 flex items-center justify-center mb-4">
                    <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                      <path
                        className="text-purple-950"
                        strokeWidth="3.5"
                        stroke="currentColor"
                        fill="none"
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      />
                      <path
                        className={
                          activeReport.match_score >= 80
                            ? 'text-emerald-400'
                            : activeReport.match_score >= 60
                              ? 'text-pink-500'
                              : 'text-amber-400'
                        }
                        strokeDasharray={`${activeReport.match_score}, 100`}
                        strokeWidth="3.5"
                        strokeLinecap="round"
                        stroke="currentColor"
                        fill="none"
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      />
                    </svg>
                    <div className="absolute flex flex-col items-center">
                      <span className="text-4xl font-bold font-mono text-white">{activeReport.match_score}%</span>
                    </div>
                  </div>
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-pink-500/15 text-pink-200 text-xs font-medium border border-pink-400/30">
                    <Star className="w-3.5 h-3.5 fill-pink-400 text-pink-400" />
                    {activeReport.match_score >= 80
                      ? 'Excellent Match'
                      : activeReport.match_score >= 60
                        ? 'Good Match'
                        : 'Potential Match'}
                  </div>
                </div>

                {/* Experience Fit Card */}
                <div className="md:col-span-8 glass-effect rounded-3xl p-6 flex flex-col justify-center">
                  <span className="text-xs font-mono font-semibold text-purple-400 uppercase tracking-widest mb-2">
                    Experience Fit
                  </span>
                  <p className="text-purple-100 text-sm leading-relaxed">{activeReport.experience_fit}</p>
                </div>

                {/* Matched Skills */}
                <div className="md:col-span-6 glass-effect rounded-3xl p-6">
                  <span className="text-xs font-mono font-semibold text-purple-400 uppercase tracking-widest mb-4 block">
                    Matched Skills ({activeReport.matched_skills.length})
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {activeReport.matched_skills.map((skill, idx) => (
                      <span
                        key={idx}
                        className="px-3 py-1.5 rounded-full bg-emerald-500/12 text-emerald-200 text-xs font-medium border border-emerald-400/30 flex items-center gap-1.5"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Missing Skills */}
                <div className="md:col-span-6 glass-effect rounded-3xl p-6">
                  <div className="flex flex-wrap justify-between items-center gap-2 mb-4">
                    <span className="text-xs font-mono font-semibold text-purple-400 uppercase tracking-widest block">
                      Missing Skills ({activeReport.missing_skills.length})
                    </span>
                    {activeReport.missing_skills.length > 0 && (
                      <span className="text-[10px] text-pink-200 font-medium bg-pink-500/15 px-2.5 py-0.5 rounded-full border border-pink-400/25 flex items-center gap-1">
                        <Wand2 className="w-3 h-3 text-pink-400" /> Click for STAR bullet
                      </span>
                    )}
                  </div>
                  {activeReport.missing_skills.length === 0 ? (
                    <div className="flex items-center gap-2 p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-400/25 text-emerald-200 text-xs">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      All detected core job-description skills are present in your resume!
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {activeReport.missing_skills.map((skill, idx) => (
                        <button
                          key={idx}
                          onClick={() => handleOptimizeBulletForSkill(skill)}
                          className="px-3 py-1.5 rounded-full bg-rose-500/12 text-rose-200 hover:bg-rose-500/25 text-xs font-medium border border-rose-400/30 flex items-center gap-1.5 transition-all cursor-pointer shadow-sm hover:scale-105"
                        >
                          <XCircle className="w-3.5 h-3.5 text-rose-400" />
                          {skill}
                          <Wand2 className="w-3 h-3 text-pink-400 ml-0.5" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* STAR Bullet Optimizer Box */}
                {selectedMissingSkill && (
                  <div className="md:col-span-12 bg-gradient-to-r from-violet-950/90 to-purple-950/90 border-2 border-pink-500/40 rounded-3xl p-6 shadow-2xl relative backdrop-blur-xl">
                    <button
                      onClick={() => setSelectedMissingSkill(null)}
                      className="absolute top-4 right-4 text-xs font-bold text-purple-300 hover:text-white cursor-pointer"
                    >
                      ✕ Close
                    </button>

                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-9 h-9 rounded-xl bg-pink-600 text-white flex items-center justify-center shadow-lg shadow-pink-950/50">
                        <Wand2 className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-bold text-white text-base">AI STAR-Method Bullet Optimizer</h3>
                        <p className="text-xs text-purple-200">
                          Action points for{' '}
                          <span className="font-bold underline text-pink-300">{selectedMissingSkill}</span> ready to
                          add to your resume:
                        </p>
                      </div>
                    </div>

                    {isGeneratingBullets ? (
                      <div className="py-6 text-center text-xs font-mono text-pink-300 animate-pulse">
                        Generating STAR-formatted bullet points for {selectedMissingSkill}...
                      </div>
                    ) : (
                      <div className="space-y-3 mt-4">
                        {generatedBullets.map((bullet, idx) => (
                          <div
                            key={idx}
                            className="bg-[#110920]/90 p-4 rounded-xl border border-violet-400/25 shadow-md flex justify-between items-start gap-4"
                          >
                            <p className="text-xs text-purple-100 leading-relaxed flex-1">
                              <span className="font-bold text-pink-400 mr-2">•</span>
                              {bullet}
                            </p>
                            <button
                              onClick={() => copyToClipboard(bullet, idx)}
                              className="px-3 py-1.5 bg-violet-600/30 hover:bg-violet-600/50 text-pink-200 rounded-lg text-xs font-medium border border-violet-400/35 flex items-center gap-1.5 shrink-0 transition-all cursor-pointer"
                            >
                              {copiedIdx === idx ? (
                                <Check className="w-3.5 h-3.5 text-emerald-400" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                              {copiedIdx === idx ? 'Copied!' : 'Copy'}
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Recommendations */}
                <div className="md:col-span-6 glass-effect rounded-3xl p-6">
                  <span className="text-xs font-mono font-semibold text-purple-400 uppercase tracking-widest mb-4 block">
                    Recommendations
                  </span>
                  <ul className="space-y-2.5 text-xs text-purple-100/90">
                    {activeReport.recommendations.map((rec, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <span className="text-pink-400 font-bold">•</span>
                        <span className="leading-relaxed">{rec}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* ATS Issues */}
                <div className="md:col-span-6 glass-effect rounded-3xl p-6">
                  <span className="text-xs font-mono font-semibold text-purple-400 uppercase tracking-widest mb-4 block">
                    ATS Issues
                  </span>
                  <ul className="space-y-2.5 text-xs text-amber-200/95">
                    {activeReport.ats_issues.map((issue, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <span className="text-amber-400 font-bold">•</span>
                        <span className="leading-relaxed">{issue}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* REVIEWS TAB: HISTORY LIST */}
          {activeTab === 'reviews' && !activeReport && (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-serif font-bold text-white">My Match Reviews</h1>
                  <p className="text-sm text-purple-200/70">Select any past evaluation to inspect full feedback and STAR bullets.</p>
                </div>
                <button
                  onClick={() => switchTab('dashboard')}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-pink-600 text-white text-xs font-semibold cursor-pointer"
                >
                  + New Analysis
                </button>
              </div>

              {history.length === 0 ? (
                <div className="glass-effect rounded-3xl p-12 text-center">
                  <CheckSquare className="w-10 h-10 text-violet-400 mx-auto mb-3 opacity-80" />
                  <h3 className="text-lg font-semibold text-white mb-1">No match reviews yet</h3>
                  <p className="text-xs text-purple-200/70 mb-5 max-w-sm mx-auto">
                    Upload a resume and compare it against a job description to see your personalized AI report here.
                  </p>
                  <button
                    onClick={() => switchTab('dashboard')}
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-pink-600 text-white text-xs font-semibold cursor-pointer"
                  >
                    Go to Dashboard
                  </button>
                </div>
              ) : (
                <div className="grid md:grid-cols-2 gap-4">
                  {history.map((rep) => (
                    <button
                      key={rep.id}
                      type="button"
                      onClick={() => setActiveReport(rep)}
                      className="glass-effect text-left p-5 rounded-2xl hover:border-pink-400/50 transition-all flex items-center justify-between gap-4 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-white text-sm truncate">
                          {getJdTitle(rep.jd_id)}
                        </div>
                        <div className="text-[11px] text-purple-300/70 font-mono truncate mt-0.5">
                          {rep.resume_filename || `Resume #${rep.resume_id}`}
                        </div>
                        <div className="text-[10px] text-purple-400/60 font-mono mt-1">
                          {new Date(rep.created_at).toLocaleDateString()} • {rep.matched_skills.length} matched • {rep.missing_skills.length} missing
                        </div>
                      </div>
                      <div className="flex flex-col items-end shrink-0">
                        <span
                          className={`text-xl font-bold font-mono ${
                            rep.match_score >= 80
                              ? 'text-emerald-300'
                              : rep.match_score >= 60
                                ? 'text-pink-300'
                                : 'text-amber-300'
                          }`}
                        >
                          {rep.match_score}%
                        </span>
                        <span className="text-[10px] text-pink-300/80 mt-0.5">Open →</span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* MY RESUMES TAB */}
          {activeTab === 'resumes' && (
            <div>
              <h1 className="text-2xl sm:text-3xl font-serif font-bold text-white mb-1">My Resumes &amp; Extracted Data</h1>
              <p className="text-sm text-purple-200/70 mb-6">Inspect structured JSON parsed from your uploaded resumes.</p>

              {resumes.length === 0 ? (
                <div className="glass-effect rounded-3xl p-12 text-center">
                  <FileText className="w-10 h-10 text-violet-400 mx-auto mb-3 opacity-80" />
                  <h3 className="text-lg font-semibold text-white mb-1">No resumes uploaded yet</h3>
                  <p className="text-xs text-purple-200/70 mb-5">Upload your first PDF, DOCX, or TXT resume from the Dashboard.</p>
                  <button
                    onClick={() => switchTab('dashboard')}
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-pink-600 text-white text-xs font-semibold cursor-pointer"
                  >
                    Upload Resume
                  </button>
                </div>
              ) : (
                <div className="grid md:grid-cols-2 gap-4">
                  {resumes.map((r) => (
                    <div
                      key={r.id}
                      onClick={() => setInspectResume(r)}
                      className="glass-effect p-5 rounded-2xl hover:border-pink-400/50 cursor-pointer transition-all flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-violet-500/20 text-pink-300 flex items-center justify-center border border-violet-400/30 shrink-0">
                          <FileText className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-semibold text-white text-sm truncate">{r.filename}</h4>
                          <p className="text-[11px] text-purple-300/65 font-mono">
                            Uploaded: {new Date(r.uploaded_at).toLocaleDateString()}
                            {r.parsed_json?.skills ? ` • ${r.parsed_json.skills.length} skills` : ''}
                          </p>
                        </div>
                      </div>
                      <span className="px-3 py-1 bg-pink-500/15 text-pink-200 text-xs rounded-full font-medium border border-pink-400/30 shrink-0">
                        View JSON →
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* PROFILE TAB */}
          {activeTab === 'profile' && (
            <div className="glass-effect p-7 sm:p-8 rounded-3xl max-w-xl mx-auto">
              <h1 className="text-2xl font-serif font-bold text-white mb-6">Candidate Profile</h1>
              <div className="space-y-4 text-sm">
                <div>
                  <label className="block text-xs font-mono uppercase text-purple-400 mb-1.5">Email Address</label>
                  <div className="p-3.5 bg-[#110920] border border-violet-400/25 rounded-xl font-mono text-purple-100">
                    {user.email}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-mono uppercase text-purple-400 mb-1.5">Account Role</label>
                  <div className="p-3.5 bg-[#110920] border border-violet-400/25 rounded-xl font-mono text-purple-100 capitalize">
                    {user.role}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 pt-2">
                  <div className="p-4 rounded-xl bg-[#110920]/70 border border-violet-400/20">
                    <div className="text-[11px] font-mono text-purple-400 uppercase">Saved Resumes</div>
                    <div className="text-xl font-bold font-mono text-white mt-1">{resumes.length}</div>
                  </div>
                  <div className="p-4 rounded-xl bg-[#110920]/70 border border-violet-400/20">
                    <div className="text-[11px] font-mono text-purple-400 uppercase">Completed Matches</div>
                    <div className="text-xl font-bold font-mono text-white mt-1">{history.length}</div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* RESUME JSON INSPECTOR MODAL */}
      {inspectResume && (
        <div
          className="fixed inset-0 bg-[#080410]/80 backdrop-blur-md z-50 flex items-center justify-center p-4"
          onClick={() => setInspectResume(null)}
        >
          <div
            className="glass-effect rounded-3xl p-6 max-w-2xl w-full max-h-[85vh] flex flex-col border border-violet-400/35"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-violet-400/20">
              <div className="min-w-0">
                <h3 className="text-base font-bold text-white truncate">{inspectResume.filename}</h3>
                <p className="text-[11px] font-mono text-purple-300/70">Parsed Resume Structured JSON</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => handleCopyJson(inspectResume.parsed_json || {})}
                  className="px-3 py-1.5 rounded-lg bg-violet-600/30 hover:bg-violet-600/50 border border-violet-400/35 text-xs text-purple-100 flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedJson ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedJson ? 'Copied' : 'Copy JSON'}
                </button>
                <button
                  onClick={() => setInspectResume(null)}
                  className="p-1.5 rounded-lg text-purple-300 hover:text-white hover:bg-violet-500/20 cursor-pointer"
                  aria-label="Close modal"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="overflow-y-auto mt-4 space-y-4 pr-1">
              {inspectResume.parsed_json?.skills && inspectResume.parsed_json.skills.length > 0 && (
                <div>
                  <div className="text-[11px] font-mono uppercase text-purple-400 mb-2">Extracted Skills</div>
                  <div className="flex flex-wrap gap-1.5">
                    {inspectResume.parsed_json.skills.map((s, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 rounded-full bg-violet-500/15 border border-violet-400/30 text-xs text-purple-100"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <div className="text-[11px] font-mono uppercase text-purple-400 mb-2">Raw JSON Output</div>
                <pre className="p-4 rounded-2xl bg-[#0b0614] border border-violet-400/20 text-[11px] font-mono text-purple-200 whitespace-pre-wrap break-words leading-relaxed">
                  {JSON.stringify(inspectResume.parsed_json || {}, null, 2)}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
