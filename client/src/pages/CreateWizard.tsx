import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Sparkles, Brain, Loader2 } from 'lucide-react';
import { startupService, authService } from '../services/api';

const INDUSTRIES = [
  'SaaS & Software',
  'E-Commerce & Retail',
  'Healthcare & Biotech',
  'Fintech & Web3',
  'Logistics & Delivery',
  'EdTech & Education',
  'Sustainability & Energy'
];

const SUGGESTIONS = [
  {
    industry: 'Logistics & Delivery',
    idea: 'I want to build an AI-powered grocery delivery startup that predicts local household demand and ensures zero stockouts.'
  },
  {
    industry: 'Healthcare & Biotech',
    idea: 'A smart wearable device that uses Gemini AI to analyze sweat biomarkers in real-time, warning users of incoming hydration or glucose dips.'
  },
  {
    industry: 'Fintech & Web3',
    idea: 'An automated micro-investing platform that uses AI agents to rebalance cryptocurrency portfolios based on real-time developer activity on GitHub.'
  }
];

export default function CreateWizard() {
  const [industry, setIndustry] = useState(INDUSTRIES[0]);
  const [idea, setIdea] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    if (!authService.isAuthenticated()) {
      navigate('/login');
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!idea.trim()) {
      setError('Please provide your startup idea.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await startupService.create({ raw_idea: idea, industry });
      navigate(`/processing/${res.id}`);
    } catch (err: any) {
      setError('Failed to initiate agent workflow. Please try again.');
      setLoading(false);
    }
  };

  const applySuggestion = (sug: typeof SUGGESTIONS[0]) => {
    setIndustry(sug.industry);
    setIdea(sug.idea);
  };

  return (
    <div className="min-h-screen bg-[#0B0F19] bg-grid-pattern py-16 px-6 relative overflow-hidden">
      <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] rounded-full bg-emerald-500/5 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] rounded-full bg-blue-500/5 blur-[120px] pointer-events-none" />

      <div className="max-w-2xl mx-auto relative z-10">
        <Link to="/dashboard" className="inline-flex items-center gap-2 text-xs font-semibold text-slate-400 hover:text-white mb-8 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back to Dashboard
        </Link>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-400 border border-emerald-500/20">
            <Brain className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-white tracking-tight">Co-Found Your Venture</h1>
            <p className="text-xs text-slate-400">Describe your idea; our agents will design the blueprint</p>
          </div>
        </div>

        {error && (
          <div className="p-3 mb-6 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-400 text-xs font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Select Industry */}
          <div className="glass-card rounded-2xl p-6 border border-white/5 bg-[#111827]/30">
            <label className="block text-xs font-semibold text-slate-400 mb-3 uppercase tracking-wider">
              Select Market Domain
            </label>
            <div className="flex flex-wrap gap-2">
              {INDUSTRIES.map((ind) => (
                <button
                  key={ind}
                  type="button"
                  onClick={() => setIndustry(ind)}
                  className={`px-4 py-2 rounded-xl text-xs font-medium border transition-all ${
                    industry === ind
                      ? 'bg-emerald-500 text-slate-900 border-emerald-500 font-semibold shadow-lg shadow-emerald-500/10'
                      : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {ind}
                </button>
              ))}
            </div>
          </div>

          {/* Description Textarea */}
          <div className="glass-card rounded-2xl p-6 border border-white/5 bg-[#111827]/30">
            <label className="block text-xs font-semibold text-slate-400 mb-3 uppercase tracking-wider">
              Describe Your Startup Idea
            </label>
            <textarea
              required
              rows={5}
              placeholder="E.g., I want to build an AI-powered grocery delivery service that integrates local micro-warehouses..."
              value={idea}
              onChange={(e) => setIdea(e.target.value)}
              className="w-full p-4 rounded-xl bg-white/5 border border-white/10 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-emerald-500/50 transition-colors resize-none"
            />
          </div>

          {/* Suggestion prompts */}
          <div>
            <span className="block text-xs font-semibold text-slate-500 mb-3 uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
              Not sure? Try one of these template prompts
            </span>
            <div className="space-y-3">
              {SUGGESTIONS.map((sug, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => applySuggestion(sug)}
                  className="w-full text-left p-4 rounded-xl border border-white/5 bg-[#111827]/20 hover:border-emerald-500/20 transition-all hover:bg-white/5 flex flex-col gap-1.5"
                >
                  <span className="text-[10px] font-semibold text-emerald-400 uppercase tracking-wider">
                    {sug.industry}
                  </span>
                  <p className="text-xs text-slate-300">
                    "{sug.idea}"
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* Action button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 rounded-xl bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-slate-900 font-bold text-sm flex items-center justify-center gap-2 transition-all hover:scale-101 shadow-lg shadow-emerald-500/25"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Starting Multi-Agent Session...
              </>
            ) : (
              <>
                Deploy Agent Founding Team 🚀
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
