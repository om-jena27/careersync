'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { Resume, JobDescription, MatchReport, InterviewQuestion } from '@/types';
import {
  Sparkles,
  LayoutDashboard,
  FileText,
  Users,
  BarChart3,
  User,
  LogOut,
  Upload,
  Download,
  FileCode,
  HelpCircle,
  Check,
  Copy,
  MailCheck,
  XCircle,
  CheckCircle2,
  Send,
  Menu,
  X,
  TrendingUp,
  Award,
} from 'lucide-react';

export default function RecruiterDashboard() {
  const { user, loading: authLoading, apiFetch, logout } = useAuth();
  const router = useRouter();

  // Navigation tab state
  const [activeTab, setActiveTab] = useState<'dashboard' | 'jds' | 'candidates' | 'reports' | 'profile'>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Input State
  const [jobDescriptions, setJobDescriptions] = useState<JobDescription[]>([]);
  const [selectedJdId, setSelectedJdId] = useState<number | ''>('');
  const [jobTitle, setJobTitle] = useState('Backend Developer');
  const [company, setCompany] = useState('TechSolutions Inc.');
  const [jobText, setJobText] = useState(
    'We are looking for a Backend Developer with experience in Python, Flask, PostgreSQL, REST APIs, Git and Docker. The candidate should have strong problem solving skills and experience building scalable web applications.'
  );

  // Files & Reports
  const [filesToUpload, setFilesToUpload] = useState<File[]>([]);
  const [rankedReports, setRankedReports] = useState<MatchReport[]>([]);
  const [allReports, setAllReports] = useState<MatchReport[]>([]);

  // AI Interview Questions Drawer State
  const [selectedCandidateReport, setSelectedCandidateReport] = useState<MatchReport | null>(null);
  const [interviewQuestions, setInterviewQuestions] = useState<InterviewQuestion[]>([]);
  const [isGeneratingQuestions, setIsGeneratingQuestions] = useState(false);
  const [copiedQIdx, setCopiedQIdx] = useState<number | null>(null);

  // Email Candidate Modal State
  const [emailModalCandidate, setEmailModalCandidate] = useState<MatchReport | null>(null);
  const [recipientEmail, setRecipientEmail] = useState('');
  const [emailDecisionStatus, setEmailDecisionStatus] = useState<'selected' | 'rejected'>('selected');
  const [customEmailNote, setCustomEmailNote] = useState('');
  const [isSendingEmail, setIsSendingEmail] = useState(false);

  // Loading & Feedback
  const [isUploading, setIsUploading] = useState(false);
  const [isMatching, setIsMatching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Filter State
  const [minScore, setMinScore] = useState<number>(50);

  const loadInitialData = useCallback(async () => {
    try {
      setError(null);
      const [jdsData, reportsData] = await Promise.all([
        apiFetch<JobDescription[]>('/job-descriptions'),
        apiFetch<MatchReport[]>('/match/reports'),
      ]);
      setJobDescriptions(jdsData);
      setAllReports(reportsData);
      if (jdsData.length > 0) {
        setSelectedJdId(jdsData[0].id);
        setJobTitle(jdsData[0].title);
        setCompany(jdsData[0].company || '');
        setJobText(jdsData[0].raw_text);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load recruiter workspace data.');
    }
  }, [apiFetch]);

  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        router.push('/login?role=recruiter');
      } else if (user.role !== 'recruiter') {
        router.push('/candidate');
      } else {
        const id = window.requestAnimationFrame(() => {
          void loadInitialData();
        });
        return () => window.cancelAnimationFrame(id);
      }
    }
  }, [user, authLoading, router, loadInitialData]);

  const handleSaveJd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!jobTitle || !jobText) return;

    setError(null);
    setSuccessMsg(null);
    try {
      const createdJd = await apiFetch<JobDescription>('/job-descriptions', {
        method: 'POST',
        body: JSON.stringify({
          title: jobTitle,
          company: company || undefined,
          raw_text: jobText,
        }),
      });
      setJobDescriptions((prev) => [createdJd, ...prev]);
      setSelectedJdId(createdJd.id);
      setSuccessMsg('Job description saved successfully!');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save job description.');
    }
  };

  const handleFileDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files) {
      const selected = Array.from(e.dataTransfer.files);
      setFilesToUpload((prev) => [...prev, ...selected]);
    }
  };

  const handleAnalyzeCandidates = async () => {
    let currentJdId = selectedJdId;

    if (!currentJdId) {
      try {
        const createdJd = await apiFetch<JobDescription>('/job-descriptions', {
          method: 'POST',
          body: JSON.stringify({
            title: jobTitle || 'Target Position',
            company: company || undefined,
            raw_text: jobText,
          }),
        });
        setJobDescriptions((prev) => [createdJd, ...prev]);
        currentJdId = createdJd.id;
        setSelectedJdId(createdJd.id);
      } catch {
        setError('Please save a valid job description first.');
        return;
      }
    }

    setIsUploading(true);
    setIsMatching(true);
    setError(null);
    setSuccessMsg(null);

    try {
      const uploadedIds: number[] = [];

      if (filesToUpload.length > 0) {
        for (const f of filesToUpload) {
          const formData = new FormData();
          formData.append('file', f);
          try {
            const res = await apiFetch<Resume>('/resumes', { method: 'POST', body: formData });
            uploadedIds.push(res.id);
          } catch (uploadErr) {
            console.error('File upload error:', uploadErr);
          }
        }
      }

      if (uploadedIds.length === 0) {
        const allResumes = await apiFetch<Resume[]>('/resumes');
        if (allResumes.length === 0) {
          setError('No resumes found. Please upload at least one candidate resume.');
          setIsUploading(false);
          setIsMatching(false);
          return;
        }
        allResumes.forEach((r) => uploadedIds.push(r.id));
      }

      const matchedReports = await apiFetch<MatchReport[]>('/match/bulk', {
        method: 'POST',
        body: JSON.stringify({
          jd_id: Number(currentJdId),
          resume_ids: uploadedIds,
        }),
      });

      setRankedReports(matchedReports);
      setFilesToUpload([]);
      setSuccessMsg(`Analyzed ${matchedReports.length} candidate(s) successfully!`);
      const refreshedReports = await apiFetch<MatchReport[]>('/match/reports');
      setAllReports(refreshedReports);
      setActiveTab('candidates');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Bulk matching error.');
    } finally {
      setIsUploading(false);
      setIsMatching(false);
    }
  };

  const handleGenerateInterviewQuestions = async (report: MatchReport) => {
    setSelectedCandidateReport(report);
    setIsGeneratingQuestions(true);
    setInterviewQuestions([]);

    try {
      const res = await apiFetch<{ questions: InterviewQuestion[] }>('/match/interview-questions', {
        method: 'POST',
        body: JSON.stringify({
          resume_id: report.resume_id,
          jd_id: report.jd_id,
        }),
      });
      setInterviewQuestions(res.questions || []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to generate interview questions.');
    } finally {
      setIsGeneratingQuestions(false);
    }
  };

  const openEmailModal = (report: MatchReport, status: 'selected' | 'rejected') => {
    const name = report.candidate_name && report.candidate_name !== 'Unknown' ? report.candidate_name : 'candidate';
    const guessedEmail = name.toLowerCase().replace(/[^a-z0-9]+/g, '.') + '@example.com';
    setEmailModalCandidate(report);
    setRecipientEmail(guessedEmail);
    setEmailDecisionStatus(status);
    setCustomEmailNote('');
  };

  const handleSendEmailSubmit = async () => {
    if (!emailModalCandidate || !recipientEmail.trim()) return;

    const candidateName = emailModalCandidate.candidate_name || 'Candidate';

    setIsSendingEmail(true);
    setError(null);
    try {
      await apiFetch('/match/send-candidate-email', {
        method: 'POST',
        body: JSON.stringify({
          candidate_email: recipientEmail.trim(),
          candidate_name: candidateName,
          job_title: jobTitle,
          status: emailDecisionStatus,
          custom_note: customEmailNote || undefined,
        }),
      });

      setSuccessMsg(`Email preview (${emailDecisionStatus.toUpperCase()}) logged for ${recipientEmail.trim()}!`);
      setEmailModalCandidate(null);
      setCustomEmailNote('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to dispatch email notification.');
    } finally {
      setIsSendingEmail(false);
    }
  };

  const handleExportCSV = () => {
    if (filteredReports.length === 0) return;

    let csvContent = 'data:text/csv;charset=utf-8,Rank,Candidate Name,Match Score %,Matched Skills,Missing Skills\n';
    filteredReports.forEach((report, index) => {
      const name = report.candidate_name || `Candidate ${index + 1}`;
      const score = report.match_score;
      const matched = report.matched_skills.join('; ');
      const missing = report.missing_skills.join('; ');
      csvContent += `${index + 1},"${name}",${score},"${matched}","${missing}"\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `shortlist_${jobTitle.toLowerCase().replace(/\s+/g, '_')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const copyQToClipboard = (text: string, idx: number) => {
    navigator.clipboard.writeText(text);
    setCopiedQIdx(idx);
    setTimeout(() => setCopiedQIdx(null), 2000);
  };

  const getJdLabel = (jdId: number) => {
    const found = jobDescriptions.find((j) => j.id === jdId);
    return found ? found.title : `JD #${jdId}`;
  };

  const filteredReports = rankedReports.filter((r) => r.match_score >= minScore);
  const avgScore =
    allReports.length > 0
      ? Math.round(allReports.reduce((sum, r) => sum + r.match_score, 0) / allReports.length)
      : 0;
  const topScore = allReports.length > 0 ? Math.max(...allReports.map((r) => r.match_score)) : 0;
  const shortlistedCount = allReports.filter((r) => r.match_score >= 70).length;

  const navItems: Array<{
    key: 'dashboard' | 'jds' | 'candidates' | 'reports' | 'profile';
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { key: 'jds', label: 'Job Descriptions', icon: FileText },
    { key: 'candidates', label: 'Candidates', icon: Users },
    { key: 'reports', label: 'Reports', icon: BarChart3 },
    { key: 'profile', label: 'Profile', icon: User },
  ];

  const switchTab = (tab: 'dashboard' | 'jds' | 'candidates' | 'reports' | 'profile') => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  if (authLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center font-mono text-purple-300 text-sm">
        Authorizing Recruiter Portal...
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
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-pink-500 to-rose-500 flex items-center justify-center text-white shadow-lg shadow-pink-950">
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
                    ? 'bg-gradient-to-r from-pink-600/30 to-rose-600/25 border border-pink-400/40 text-pink-200 font-semibold shadow-md'
                    : 'text-purple-300/75 hover:bg-violet-950/50 hover:text-white border border-transparent'
                }`}
              >
                <Icon className="w-4 h-4 text-pink-400" />
                {label}
                {key === 'reports' && allReports.length > 0 && (
                  <span className="ml-auto text-[10px] font-mono px-2 py-0.5 rounded-full bg-pink-500/20 text-pink-200">
                    {allReports.length}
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
            <span className="px-3.5 py-1 bg-gradient-to-r from-pink-600/25 to-rose-600/20 text-pink-200 text-xs font-semibold rounded-full border border-pink-400/30">
              Recruiter Portal
            </span>
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-pink-600/30 flex items-center justify-center text-pink-200 font-bold text-xs border border-pink-400/40">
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

        <main className="p-5 sm:p-8 max-w-6xl w-full mx-auto flex-1">
          {error && (
            <div className="mb-6 p-4 bg-rose-950/70 border border-rose-500/40 text-rose-200 rounded-xl text-sm flex items-center justify-between shadow-lg">
              <span>{error}</span>
              <button onClick={() => setError(null)} className="text-xs font-bold text-rose-300 hover:text-white ml-4 cursor-pointer">
                ✕
              </button>
            </div>
          )}
          {successMsg && (
            <div className="mb-6 p-4 bg-emerald-950/70 border border-emerald-500/40 text-emerald-200 rounded-xl text-sm flex items-center justify-between shadow-lg">
              <span>{successMsg}</span>
              <button onClick={() => setSuccessMsg(null)} className="text-xs font-bold text-emerald-300 hover:text-white ml-4 cursor-pointer">
                ✕
              </button>
            </div>
          )}

          {/* DASHBOARD INPUT FORM */}
          {activeTab === 'dashboard' && (
            <div>
              <div className="mb-6">
                <h1 className="text-2xl sm:text-3xl font-serif font-bold text-white mb-1">Bulk Candidate Screening</h1>
                <p className="text-sm text-purple-200/70">
                  Define a role, upload candidate resumes (or score all saved resumes), and rank top matches with AI.
                </p>
              </div>

              <div className="glass-effect rounded-3xl p-6 mb-6">
                <h3 className="font-semibold text-purple-100 text-sm mb-4 flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-pink-600 text-white text-xs flex items-center justify-center font-bold">
                    1
                  </span>
                  Create / Select Job Description
                </h3>

                <form onSubmit={handleSaveJd} className="space-y-4">
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-mono uppercase text-purple-300/80 mb-1.5">Job Title</label>
                      <input
                        type="text"
                        value={jobTitle}
                        onChange={(e) => setJobTitle(e.target.value)}
                        placeholder="e.g. Backend Developer"
                        className="w-full p-3 border border-violet-400/25 rounded-xl text-xs bg-[#110920]/85 text-white placeholder-purple-400/35 focus:outline-none focus:ring-2 focus:ring-pink-500/50 transition-all"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-mono uppercase text-purple-300/80 mb-1.5">
                        Company (Optional)
                      </label>
                      <input
                        type="text"
                        value={company}
                        onChange={(e) => setCompany(e.target.value)}
                        placeholder="e.g. TechSolutions Inc."
                        className="w-full p-3 border border-violet-400/25 rounded-xl text-xs bg-[#110920]/85 text-white placeholder-purple-400/35 focus:outline-none focus:ring-2 focus:ring-pink-500/50 transition-all"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-mono uppercase text-purple-300/80 mb-1.5">Job Description</label>
                    <textarea
                      rows={4}
                      value={jobText}
                      onChange={(e) => setJobText(e.target.value)}
                      placeholder="Paste the full job description here..."
                      className="w-full p-3 border border-violet-400/25 rounded-xl text-xs bg-[#110920]/85 text-white placeholder-purple-400/35 focus:outline-none focus:ring-2 focus:ring-pink-500/50 transition-all resize-none"
                      required
                    />
                  </div>

                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-500 hover:to-rose-500 text-white font-semibold text-xs shadow-md transition-all cursor-pointer"
                  >
                    Save Job Description
                  </button>
                </form>
              </div>

              <div className="glass-effect rounded-3xl p-6 mb-6">
                <h3 className="font-semibold text-purple-100 text-sm mb-4 flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-violet-600 text-white text-xs flex items-center justify-center font-bold">
                    2
                  </span>
                  Upload Candidate Resumes
                </h3>

                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={handleFileDrop}
                  onClick={() => document.getElementById('bulk-file-input')?.click()}
                  className="border-2 border-dashed border-violet-400/30 hover:border-pink-400/55 bg-[#110920]/55 rounded-2xl p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-all"
                >
                  <input
                    id="bulk-file-input"
                    type="file"
                    multiple
                    accept=".pdf,.docx,.txt"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files) {
                        setFilesToUpload((prev) => [...prev, ...Array.from(e.target.files || [])]);
                      }
                    }}
                  />
                  <div className="w-12 h-12 rounded-2xl bg-pink-500/20 text-pink-300 flex items-center justify-center mb-3 border border-pink-400/30">
                    <Upload className="w-6 h-6" />
                  </div>
                  <p className="text-xs font-medium text-purple-100 mb-1">
                    Drag &amp; drop multiple files here or{' '}
                    <span className="text-pink-400 underline font-semibold">click to browse</span>
                  </p>
                  <span className="text-[10px] text-purple-400/70 font-mono">
                    PDF, DOCX, TXT (Max 5MB each) • Leave empty to score all existing resumes
                  </span>
                </div>

                {filesToUpload.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {filesToUpload.map((f, idx) => (
                      <div
                        key={idx}
                        className="px-3 py-1.5 bg-[#110920] border border-violet-400/30 rounded-xl flex items-center gap-2 text-xs"
                      >
                        <FileCode className="w-3.5 h-3.5 text-pink-400" />
                        <span className="font-medium text-purple-100 truncate max-w-[160px]">{f.name}</span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setFilesToUpload((prev) => prev.filter((_, i) => i !== idx));
                          }}
                          className="text-purple-400/70 hover:text-rose-400 font-bold ml-1 cursor-pointer"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <button
                onClick={handleAnalyzeCandidates}
                disabled={isMatching || isUploading}
                className="w-full py-4 rounded-2xl bg-gradient-to-r from-pink-600 via-rose-600 to-violet-600 hover:from-pink-500 hover:to-violet-500 text-white font-semibold text-base shadow-xl shadow-purple-950/80 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                <Sparkles className="w-4 h-4" />
                {isMatching ? 'Evaluating & Shortlisting Candidates...' : 'Analyze & Rank Candidates'}
              </button>
            </div>
          )}

          {/* CANDIDATES TAB */}
          {activeTab === 'candidates' && rankedReports.length === 0 && (
            <div className="glass-effect rounded-3xl p-12 text-center">
              <Users className="w-10 h-10 text-pink-400 mx-auto mb-3 opacity-85" />
              <h2 className="text-xl font-serif font-bold text-white mb-1">No Ranked Candidates Yet</h2>
              <p className="text-xs text-purple-200/70 max-w-md mx-auto mb-6">
                Run a bulk match against your selected job description to score, filter, and compare applicants here.
              </p>
              <button
                onClick={handleAnalyzeCandidates}
                disabled={isMatching}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-pink-600 to-violet-600 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {isMatching ? 'Analyzing...' : 'Rank All Existing Resumes'}
              </button>
            </div>
          )}

          {activeTab === 'candidates' && rankedReports.length > 0 && (
            <div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-serif font-bold text-white">Matched Candidates</h1>
                  <p className="text-xs text-purple-200/70 mt-0.5">
                    Ranked against:{' '}
                    <span className="font-semibold text-pink-300">
                      {jobTitle} {company ? `at ${company}` : ''}
                    </span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="flex items-center gap-2 bg-[#180f2c] border border-violet-400/30 px-3 py-2 rounded-xl text-xs">
                    <span className="text-purple-300/80">Min Score:</span>
                    <select
                      value={minScore}
                      onChange={(e) => setMinScore(Number(e.target.value))}
                      className="font-semibold text-pink-300 bg-transparent focus:outline-none cursor-pointer"
                    >
                      <option value={0} className="bg-[#120a24] text-white">All</option>
                      <option value={50} className="bg-[#120a24] text-white">50%</option>
                      <option value={60} className="bg-[#120a24] text-white">60%</option>
                      <option value={70} className="bg-[#120a24] text-white">70%</option>
                      <option value={80} className="bg-[#120a24] text-white">80%</option>
                    </select>
                  </div>

                  <button
                    onClick={handleExportCSV}
                    className="px-4 py-2 bg-[#180f2c] border border-violet-400/30 rounded-xl text-xs font-medium text-purple-100 hover:border-pink-400/50 shadow-md flex items-center gap-2 transition-all cursor-pointer"
                  >
                    <Download className="w-4 h-4 text-pink-400" /> Export CSV
                  </button>

                  <button
                    onClick={() => switchTab('dashboard')}
                    className="px-3 py-2 text-xs text-pink-300 font-semibold hover:underline cursor-pointer"
                  >
                    + New Search
                  </button>
                </div>
              </div>

              {/* AI Interview Questions Drawer */}
              {selectedCandidateReport && (
                <div className="mb-6 bg-gradient-to-r from-violet-950/90 to-purple-950/90 border-2 border-pink-500/40 rounded-3xl p-6 shadow-2xl relative backdrop-blur-xl">
                  <button
                    onClick={() => setSelectedCandidateReport(null)}
                    className="absolute top-4 right-4 text-xs font-bold text-purple-300 hover:text-white cursor-pointer"
                  >
                    ✕ Close
                  </button>

                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-9 h-9 rounded-xl bg-pink-600 text-white flex items-center justify-center shadow-lg shadow-pink-950">
                      <HelpCircle className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-white text-base">
                        AI Interview Questions: {selectedCandidateReport.candidate_name || 'Candidate'}
                      </h3>
                      <p className="text-xs text-purple-200">Custom technical questions targeting missing skills &amp; gaps:</p>
                    </div>
                  </div>

                  {isGeneratingQuestions ? (
                    <div className="py-6 text-center text-xs font-mono text-pink-300 animate-pulse">
                      Generating tailored interview screening questions...
                    </div>
                  ) : (
                    <div className="space-y-3 mt-4">
                      {interviewQuestions.map((q, idx) => (
                        <div
                          key={idx}
                          className="bg-[#110920]/90 p-4 rounded-xl border border-violet-400/25 shadow-md space-y-2"
                        >
                          <div className="flex justify-between items-start gap-4">
                            <span className="px-2.5 py-0.5 rounded-full bg-pink-500/20 text-pink-200 text-[10px] font-mono uppercase tracking-wider border border-pink-400/30">
                              {q.focus}
                            </span>
                            <button
                              onClick={() => copyQToClipboard(q.question, idx)}
                              className="text-xs text-pink-300 hover:underline flex items-center gap-1 font-medium cursor-pointer"
                            >
                              {copiedQIdx === idx ? (
                                <Check className="w-3.5 h-3.5 text-emerald-400" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                              {copiedQIdx === idx ? 'Copied' : 'Copy Question'}
                            </button>
                          </div>
                          <p className="text-xs font-bold text-white">&ldquo;{q.question}&rdquo;</p>
                          <p className="text-[11px] text-purple-200/80 italic bg-[#0b0614] p-2.5 rounded-lg border border-violet-400/15">
                            <strong className="text-pink-300">Evaluation Criteria:</strong> {q.eval_criteria}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Ranked Candidates Table */}
              <div className="glass-effect rounded-3xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#110920] border-b border-violet-400/25 text-purple-300/80 font-mono text-[10px] tracking-wider uppercase">
                        <th className="py-3 px-3">Rank</th>
                        <th className="py-3 px-3">Candidate</th>
                        <th className="py-3 px-3">Score</th>
                        <th className="py-3 px-3">Matched</th>
                        <th className="py-3 px-3">Missing</th>
                        <th className="py-3 px-3 text-center">Decision</th>
                        <th className="py-3 px-3 text-center">AI Toolkit</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-violet-400/15">
                      {filteredReports.map((report, index) => {
                        const rankNum = index + 1;
                        const candidateName =
                          report.candidate_name && report.candidate_name !== 'Unknown'
                            ? report.candidate_name
                            : report.resume_filename || `Candidate ${rankNum}`;
                        const initials = candidateName
                          .split(/[\s_.-]+/)
                          .filter(Boolean)
                          .slice(0, 2)
                          .map((n) => n[0].toUpperCase())
                          .join('');

                        return (
                          <tr key={report.id} className="hover:bg-violet-950/35 transition-all">
                            <td className="py-3.5 px-3 font-semibold">
                              <div
                                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white ${
                                  rankNum === 1
                                    ? 'bg-gradient-to-r from-amber-400 to-pink-500 shadow-md'
                                    : rankNum === 2
                                      ? 'bg-purple-600'
                                      : rankNum === 3
                                        ? 'bg-pink-600'
                                        : 'bg-violet-900 text-purple-200'
                                }`}
                              >
                                {rankNum}
                              </div>
                            </td>

                            <td className="py-3.5 px-3">
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-full bg-pink-500/20 flex items-center justify-center text-pink-200 font-bold text-xs border border-pink-400/30 shrink-0">
                                  {initials || 'C'}
                                </div>
                                <div>
                                  <div className="font-semibold text-white text-xs">{candidateName}</div>
                                  <div className="text-[11px] text-purple-300/65 font-mono truncate max-w-[160px]">
                                    {report.resume_filename || `resume_${report.resume_id}`}
                                  </div>
                                </div>
                              </div>
                            </td>

                            <td className="py-3.5 px-3">
                              <div className="flex items-center gap-2 w-24">
                                <span className="font-bold font-mono text-xs text-white">{report.match_score}%</span>
                                <div className="flex-1 h-2 bg-[#110920] rounded-full overflow-hidden border border-violet-400/20">
                                  <div
                                    className={`h-full rounded-full ${
                                      report.match_score >= 80
                                        ? 'bg-emerald-400'
                                        : report.match_score >= 60
                                          ? 'bg-pink-500'
                                          : 'bg-amber-400'
                                    }`}
                                    style={{ width: `${report.match_score}%` }}
                                  />
                                </div>
                              </div>
                            </td>

                            <td className="py-3.5 px-3">
                              <div className="text-xs text-emerald-200/90 max-w-[160px] truncate">
                                {report.matched_skills.slice(0, 4).join(', ') || '—'}
                              </div>
                            </td>

                            <td className="py-3.5 px-3">
                              <div className="text-xs text-rose-200/80 max-w-[140px] truncate">
                                {report.missing_skills.slice(0, 3).join(', ') || 'None'}
                              </div>
                            </td>

                            <td className="py-3.5 px-3 text-center">
                              <div className="flex items-center justify-center gap-1.5">
                                <button
                                  onClick={() => openEmailModal(report, 'selected')}
                                  className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 text-[11px] font-semibold border border-emerald-400/30 transition-all flex items-center gap-1 cursor-pointer"
                                >
                                  <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                                  Select
                                </button>
                                <button
                                  onClick={() => openEmailModal(report, 'rejected')}
                                  className="px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 text-[11px] font-semibold border border-rose-400/30 transition-all flex items-center gap-1 cursor-pointer"
                                >
                                  <XCircle className="w-3 h-3 text-rose-400" />
                                  Reject
                                </button>
                              </div>
                            </td>

                            <td className="py-3.5 px-3 text-center">
                              <button
                                onClick={() => handleGenerateInterviewQuestions(report)}
                                className="px-3 py-1.5 rounded-xl bg-pink-500/20 hover:bg-pink-500/30 text-pink-200 text-xs font-medium border border-pink-400/30 flex items-center gap-1.5 transition-all shadow-sm mx-auto cursor-pointer"
                              >
                                <HelpCircle className="w-3.5 h-3.5 text-pink-400" />
                                Interview Qs
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="p-4 bg-[#110920] border-t border-violet-400/15 text-xs text-purple-300/65 font-mono">
                  Showing {filteredReports.length} of {rankedReports.length} candidate(s) (min score {minScore}%)
                </div>
              </div>
            </div>
          )}

          {/* JOB DESCRIPTIONS TAB */}
          {activeTab === 'jds' && (
            <div>
              <h1 className="text-2xl sm:text-3xl font-serif font-bold text-white mb-1">Saved Job Descriptions</h1>
              <p className="text-sm text-purple-200/70 mb-6">Click any role to load it into the matcher dashboard.</p>
              {jobDescriptions.length === 0 ? (
                <div className="glass-effect rounded-3xl p-12 text-center">
                  <FileText className="w-10 h-10 text-pink-400 mx-auto mb-3 opacity-80" />
                  <h3 className="text-lg font-semibold text-white mb-1">No job descriptions saved</h3>
                  <p className="text-xs text-purple-200/70 mb-5">Create your first role from the Dashboard tab.</p>
                </div>
              ) : (
                <div className="grid md:grid-cols-2 gap-4">
                  {jobDescriptions.map((j) => (
                    <div
                      key={j.id}
                      onClick={() => {
                        setSelectedJdId(j.id);
                        setJobTitle(j.title);
                        setCompany(j.company || '');
                        setJobText(j.raw_text);
                        setActiveTab('dashboard');
                      }}
                      className="glass-effect p-5 rounded-2xl hover:border-pink-400/50 transition-all cursor-pointer flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-3 mb-1">
                          <h4 className="font-bold text-white text-sm">{j.title}</h4>
                          <span className="text-[10px] font-mono text-purple-400 shrink-0">
                            {new Date(j.created_at).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="text-xs text-pink-300 font-medium mb-2">{j.company || 'Direct Hiring'}</p>
                        <p className="text-xs text-purple-200/70 line-clamp-3 leading-relaxed">{j.raw_text}</p>
                      </div>
                      <div className="mt-4 pt-3 border-t border-violet-400/15 flex justify-between items-center text-[11px] font-mono">
                        <span className="text-purple-400/70">
                          {j.raw_text.trim().split(/\s+/).length} words
                        </span>
                        <span className="text-pink-300">Load into Matcher →</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* REPORTS TAB */}
          {activeTab === 'reports' && (
            <div>
              <h1 className="text-2xl sm:text-3xl font-serif font-bold text-white mb-1">Analytics &amp; Evaluation History</h1>
              <p className="text-sm text-purple-200/70 mb-6">Aggregate candidate fit scores across all evaluated job descriptions.</p>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <div className="glass-effect rounded-2xl p-5">
                  <div className="flex items-center justify-between text-[11px] font-mono uppercase text-purple-300/75 mb-1">
                    <span>Evaluations</span>
                    <BarChart3 className="w-3.5 h-3.5 text-violet-400" />
                  </div>
                  <div className="text-2xl font-bold font-mono text-white">{allReports.length}</div>
                </div>
                <div className="glass-effect rounded-2xl p-5">
                  <div className="flex items-center justify-between text-[11px] font-mono uppercase text-purple-300/75 mb-1">
                    <span>Avg Fit Score</span>
                    <TrendingUp className="w-3.5 h-3.5 text-pink-400" />
                  </div>
                  <div className="text-2xl font-bold font-mono text-white">{avgScore}%</div>
                </div>
                <div className="glass-effect rounded-2xl p-5">
                  <div className="flex items-center justify-between text-[11px] font-mono uppercase text-purple-300/75 mb-1">
                    <span>Top Score</span>
                    <Award className="w-3.5 h-3.5 text-emerald-400" />
                  </div>
                  <div className="text-2xl font-bold font-mono text-emerald-300">{topScore}%</div>
                </div>
                <div className="glass-effect rounded-2xl p-5">
                  <div className="flex items-center justify-between text-[11px] font-mono uppercase text-purple-300/75 mb-1">
                    <span>Shortlisted (≥70%)</span>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  </div>
                  <div className="text-2xl font-bold font-mono text-white">{shortlistedCount}</div>
                </div>
              </div>

              {allReports.length === 0 ? (
                <div className="glass-effect rounded-3xl p-12 text-center">
                  <BarChart3 className="w-10 h-10 text-pink-400 mx-auto mb-3 opacity-80" />
                  <h3 className="text-lg font-semibold text-white mb-1">No evaluations recorded yet</h3>
                  <p className="text-xs text-purple-200/70">Run candidate matching from the Dashboard to populate analytics.</p>
                </div>
              ) : (
                <div className="glass-effect rounded-3xl overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-[#110920] border-b border-violet-400/25 text-purple-300/80 font-mono text-[10px] tracking-wider uppercase">
                          <th className="py-3.5 px-5">Candidate</th>
                          <th className="py-3.5 px-5">Role</th>
                          <th className="py-3.5 px-5">Score</th>
                          <th className="py-3.5 px-5">Matched</th>
                          <th className="py-3.5 px-5">Date</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-violet-400/15">
                        {allReports.map((r) => (
                          <tr key={r.id} className="hover:bg-violet-950/30 transition-colors">
                            <td className="py-3.5 px-5 font-semibold text-white">
                              {r.candidate_name || r.resume_filename || `Resume #${r.resume_id}`}
                            </td>
                            <td className="py-3.5 px-5 text-purple-200/80">{getJdLabel(r.jd_id)}</td>
                            <td className="py-3.5 px-5 font-mono font-bold">
                              <span
                                className={
                                  r.match_score >= 80
                                    ? 'text-emerald-300'
                                    : r.match_score >= 60
                                      ? 'text-pink-300'
                                      : 'text-amber-300'
                                }
                              >
                                {r.match_score}%
                              </span>
                            </td>
                            <td className="py-3.5 px-5 text-purple-300/75 font-mono">
                              {r.matched_skills.length} skills
                            </td>
                            <td className="py-3.5 px-5 text-purple-400/70 font-mono">
                              {new Date(r.created_at).toLocaleDateString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* PROFILE TAB */}
          {activeTab === 'profile' && (
            <div className="glass-effect p-7 sm:p-8 rounded-3xl max-w-xl mx-auto">
              <h1 className="text-2xl font-serif font-bold text-white mb-6">Recruiter Profile</h1>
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
                    <div className="text-[11px] font-mono text-purple-400 uppercase">Saved JDs</div>
                    <div className="text-xl font-bold font-mono text-white mt-1">{jobDescriptions.length}</div>
                  </div>
                  <div className="p-4 rounded-xl bg-[#110920]/70 border border-violet-400/20">
                    <div className="text-[11px] font-mono text-purple-400 uppercase">Total Reports</div>
                    <div className="text-xl font-bold font-mono text-white mt-1">{allReports.length}</div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* EMAIL DISPATCH MODAL */}
      {emailModalCandidate && (
        <div
          className="fixed inset-0 bg-[#080410]/80 backdrop-blur-md z-50 flex items-center justify-center p-4"
          onClick={() => setEmailModalCandidate(null)}
        >
          <div
            className="glass-effect rounded-3xl p-6 border border-violet-400/35 max-w-lg w-full shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center pb-3 border-b border-violet-400/20">
              <div className="flex items-center gap-2">
                <MailCheck className="w-5 h-5 text-pink-400" />
                <h3 className="font-bold text-white text-base">Send Candidate Email</h3>
              </div>
              <button
                onClick={() => setEmailModalCandidate(null)}
                className="text-xs font-bold text-purple-300 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-purple-300/80 font-medium mb-1">Recipient Email</label>
                <input
                  type="email"
                  value={recipientEmail}
                  onChange={(e) => setRecipientEmail(e.target.value)}
                  className="w-full p-2.5 bg-[#110920] border border-violet-400/30 rounded-xl font-mono text-purple-100 focus:outline-none focus:ring-2 focus:ring-pink-500/50"
                />
              </div>

              <div>
                <label className="block text-purple-300/80 font-medium mb-1">Select Decision Status</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setEmailDecisionStatus('selected')}
                    className={`py-2.5 rounded-xl font-semibold flex items-center justify-center gap-1.5 border transition-all cursor-pointer ${
                      emailDecisionStatus === 'selected'
                        ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200 ring-2 ring-emerald-500/30'
                        : 'bg-[#110920] border-violet-400/25 text-purple-300/70 hover:bg-violet-950/40'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    Select Candidate
                  </button>

                  <button
                    type="button"
                    onClick={() => setEmailDecisionStatus('rejected')}
                    className={`py-2.5 rounded-xl font-semibold flex items-center justify-center gap-1.5 border transition-all cursor-pointer ${
                      emailDecisionStatus === 'rejected'
                        ? 'bg-rose-500/20 border-rose-400/50 text-rose-200 ring-2 ring-rose-500/30'
                        : 'bg-[#110920] border-violet-400/25 text-purple-300/70 hover:bg-violet-950/40'
                    }`}
                  >
                    <XCircle className="w-4 h-4 text-rose-400" />
                    Reject Candidate
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-purple-300/80 font-medium mb-1">Custom Note / Feedback (Optional)</label>
                <textarea
                  rows={3}
                  value={customEmailNote}
                  onChange={(e) => setCustomEmailNote(e.target.value)}
                  placeholder={
                    emailDecisionStatus === 'selected'
                      ? "e.g. We loved your Python background. Let's schedule an interview!"
                      : 'e.g. We required 5+ years of production experience.'
                  }
                  className="w-full p-2.5 border border-violet-400/25 rounded-xl text-xs text-purple-100 bg-[#110920] focus:outline-none focus:ring-2 focus:ring-pink-500/50 resize-none placeholder-purple-400/35"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-violet-400/20">
              <button
                onClick={() => setEmailModalCandidate(null)}
                className="px-4 py-2 rounded-xl border border-violet-400/30 text-xs font-medium text-purple-200 hover:bg-violet-950/40 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleSendEmailSubmit}
                disabled={isSendingEmail}
                className={`px-5 py-2 rounded-xl text-white text-xs font-semibold flex items-center gap-1.5 shadow-md cursor-pointer disabled:opacity-50 ${
                  emailDecisionStatus === 'selected'
                    ? 'bg-emerald-600 hover:bg-emerald-500'
                    : 'bg-rose-600 hover:bg-rose-500'
                }`}
              >
                <Send className="w-3.5 h-3.5" />
                {isSendingEmail
                  ? 'Dispatching...'
                  : `Send ${emailDecisionStatus === 'selected' ? 'Selection' : 'Rejection'} Email`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
