import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, LayoutGrid, Settings, LogOut, ArrowRight, Clock, ShieldCheck, AlertCircle, RefreshCw } from 'lucide-react';
import { startupService, authService } from '../services/api';

export default function Dashboard() {
  const [startups, setStartups] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    if (!authService.isAuthenticated()) {
      navigate('/login');
      return;
    }
    setUserEmail(localStorage.getItem('email') || '');
    loadStartups();
  }, []);

  const loadStartups = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await startupService.list();
      setStartups(data);
    } catch (err: any) {
      if (err.response?.status === 401) {
        authService.logout();
        navigate('/login');
      } else {
        setError('Failed to load blueprints. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    authService.logout();
    navigate('/');
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return (
          <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 text-xs font-semibold">
            Ready
          </span>
        );
      case 'failed':
        return (
          <span className="px-2.5 py-1 rounded-full bg-rose-500/10 border border-rose-500/25 text-rose-400 text-xs font-semibold">
            Failed
          </span>
        );
      case 'pending':
        return (
          <span className="px-2.5 py-1 rounded-full bg-slate-500/10 border border-slate-500/25 text-slate-400 text-xs font-semibold">
            Queued
          </span>
        );
      default:
        return (
          <span className="px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/25 text-amber-400 text-xs font-semibold flex items-center gap-1.5 animate-pulse">
            <RefreshCw className="w-3 h-3 animate-spin" /> Co-Founding...
          </span>
        );
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0F19] text-slate-100 flex flex-col">
      {/* Top Navbar */}
      <nav className="border-b border-white/5 bg-[#0F172A]/40 backdrop-blur-md px-6 py-4 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-emerald-400 to-emerald-600 flex items-center justify-center font-bold text-white shadow-lg shadow-emerald-500/25">
              F
            </div>
            <span className="text-lg font-bold tracking-tight text-white">
              ForgeX <span className="text-emerald-400">AI</span>
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-xs text-slate-400 font-mono hidden md:inline">{userEmail}</span>
            <button
              onClick={handleLogout}
              className="text-slate-400 hover:text-white p-2 rounded-lg hover:bg-white/5 transition-colors"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </nav>

      {/* Main Body */}
      <div className="flex-1 max-w-7xl mx-auto w-full px-6 py-10">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-10">
          <div>
            <h1 className="text-3xl font-bold text-white tracking-tight">Your Startup Blueprints</h1>
            <p className="text-sm text-slate-400 mt-1">Manage and track your co-founded business designs</p>
          </div>
          <Link
            to="/create"
            className="px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-900 font-semibold text-sm flex items-center gap-2 shadow-lg shadow-emerald-500/10 hover:scale-101 transition-all"
          >
            <Plus className="w-4 h-4" /> Co-Found New Venture
          </Link>
        </div>

        {error && (
          <div className="p-4 mb-6 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-400 text-sm flex items-center gap-2">
            <AlertCircle className="w-5 h-5" />
            {error}
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="glass-card rounded-2xl p-6 border border-white/5 bg-[#111827]/20 h-48 animate-pulse flex flex-col justify-between">
                <div>
                  <div className="w-24 h-4 bg-white/10 rounded mb-4" />
                  <div className="w-48 h-6 bg-white/10 rounded" />
                </div>
                <div className="w-full h-8 bg-white/10 rounded" />
              </div>
            ))}
          </div>
        ) : startups.length === 0 ? (
          <div className="glass-card rounded-2xl p-12 text-center border border-white/5 bg-[#111827]/20 max-w-md mx-auto mt-12">
            <LayoutGrid className="w-12 h-12 text-slate-500 mx-auto mb-4" />
            <h3 className="text-lg font-bold text-white mb-2">No Blueprints Yet</h3>
            <p className="text-sm text-slate-400 mb-6">You haven't co-founded a startup idea yet. Launch your first one now!</p>
            <Link
              to="/create"
              className="px-5 py-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white font-semibold text-sm inline-flex items-center gap-2 transition-colors"
            >
              Get Started <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {startups.map((startup) => (
              <div
                key={startup.id}
                className="glass-card rounded-2xl p-6 border border-white/5 bg-[#111827]/20 hover:border-emerald-500/20 flex flex-col justify-between group"
              >
                <div>
                  <div className="flex justify-between items-start gap-2 mb-4">
                    <span className="text-xs font-semibold px-2 py-0.5 rounded bg-white/5 border border-white/10 text-slate-400 uppercase tracking-wider">
                      {startup.industry}
                    </span>
                    {getStatusBadge(startup.status)}
                  </div>
                  <h3 className="text-lg font-bold text-white group-hover:text-emerald-400 transition-colors line-clamp-2">
                    {startup.branding?.startup_name || 'Generating Name...'}
                  </h3>
                  <p className="text-xs text-slate-400 mt-2 line-clamp-3 italic">
                    "{startup.raw_idea}"
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-white/5 flex items-center justify-between">
                  <span className="text-[10px] text-slate-500 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {new Date(startup.created_at).toLocaleDateString()}
                  </span>
                  
                  {startup.status === 'completed' ? (
                    <Link
                      to={`/blueprint/${startup.id}`}
                      className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 flex items-center gap-1 transition-colors"
                    >
                      View Blueprint <ArrowRight className="w-3 h-3" />
                    </Link>
                  ) : startup.status === 'failed' ? (
                    <span className="text-xs text-rose-400 font-medium">Failed</span>
                  ) : (
                    <Link
                      to={`/processing/${startup.id}`}
                      className="text-xs font-semibold text-amber-400 hover:text-amber-300 flex items-center gap-1 transition-colors animate-pulse"
                    >
                      Track Agents <ArrowRight className="w-3 h-3" />
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
