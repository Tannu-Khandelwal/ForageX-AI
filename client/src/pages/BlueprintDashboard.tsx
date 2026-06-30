import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, FileText, LayoutGrid, Palette, Presentation, Activity, 
  Copy, Check, Edit2, Save, X, Sparkles, ChevronLeft, ChevronRight 
} from 'lucide-react';
import { startupService, authService } from '../services/api';

export default function BlueprintDashboard() {
  const { id } = useParams<{ id: string }>();
  const [startup, setStartup] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'summary' | 'canvas' | 'branding' | 'pitch'>('summary');
  const [copiedText, setCopiedText] = useState<string | null>(null);
  const [editingCanvasKey, setEditingCanvasKey] = useState<string | null>(null);
  const [canvasEditValue, setCanvasEditValue] = useState<string>('');
  const [pitchSlideIdx, setPitchSlideIdx] = useState<number>(0);
  const navigate = useNavigate();

  useEffect(() => {
    if (!authService.isAuthenticated()) {
      navigate('/login');
      return;
    }
    loadStartup();
  }, [id]);

  const loadStartup = async () => {
    if (!id) return;
    try {
      const data = await startupService.get(id);
      setStartup(data);
    } catch (err: any) {
      console.error(err);
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(id);
    setTimeout(() => setCopiedText(null), 1500);
  };

  const handleEditCanvas = (key: string, items: string[]) => {
    setEditingCanvasKey(key);
    setCanvasEditValue(items.join('\n'));
  };

  const handleSaveCanvas = async (key: string) => {
    if (!startup || !id) return;
    const updatedItems = canvasEditValue
      .split('\n')
      .map(item => item.trim())
      .filter(item => item.length > 0);

    const updatedCanvas = {
      ...startup.business_strategy.canvas,
      [key]: {
        ...startup.business_strategy.canvas[key],
        items: updatedItems
      }
    };

    try {
      const res = await startupService.update(id, {
        business_strategy: {
          ...startup.business_strategy,
          canvas: updatedCanvas
        }
      });
      setStartup(res);
      setEditingCanvasKey(null);
    } catch (err) {
      console.error('Failed to update canvas item', err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0B0F19] text-slate-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-t-2 border-emerald-400 rounded-full animate-spin mx-auto mb-4" />
          <p className="text-sm text-slate-400">Loading your co-founder blueprint...</p>
        </div>
      </div>
    );
  }

  if (!startup) return null;

  const canvas = startup.business_strategy?.canvas || {};
  const branding = startup.branding || {};
  const summary = startup.business_summary || {};
  const market = startup.market_research || {};
  const strategy = startup.business_strategy || {};
  const pitch = startup.pitch_deck || {};
  const slides = pitch.slides || [];
  const healthScore = startup.health_score;

  return (
    <div className="min-h-screen bg-[#0B0F19] text-slate-100 flex flex-col pb-20">
      {/* Top Header */}
      <header className="border-b border-white/5 bg-[#0F172A]/40 backdrop-blur-md px-6 py-4 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="flex items-center gap-3">
            <Link to="/dashboard" className="p-2 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 text-slate-400 hover:text-white transition-colors">
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <span className="text-[10px] font-semibold text-emerald-400 uppercase tracking-widest block font-mono">Blueprint</span>
              <h1 className="text-xl font-bold text-white leading-tight">
                {branding.startup_name || 'GrocerAI'}
              </h1>
            </div>
          </div>
          {/* Tabs */}
          <div className="flex bg-white/5 border border-white/10 p-1 rounded-xl">
            {(['summary', 'canvas', 'branding', 'pitch'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all ${
                  activeTab === tab 
                    ? 'bg-emerald-500 text-slate-900 shadow-md shadow-emerald-500/10'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Content wrapper */}
      <main className="max-w-7xl mx-auto w-full px-6 pt-10 flex-1">
        {/* Tab 1: Summary */}
        {activeTab === 'summary' && (
          <div className="space-y-6">
            {/* Health Score Panel */}
            {healthScore && (
              <div className="glass-card rounded-2xl p-6 border border-white/5 bg-gradient-to-br from-[#111827]/40 to-[#10B981]/5">
                <div className="flex flex-col lg:flex-row gap-6 items-center">
                  <div className="flex flex-col items-center justify-center shrink-0">
                    <div className="relative w-32 h-32 flex items-center justify-center">
                      <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                        <circle
                          cx="50"
                          cy="50"
                          r="40"
                          stroke="rgba(255,255,255,0.05)"
                          strokeWidth="8"
                          fill="transparent"
                        />
                        <circle
                          cx="50"
                          cy="50"
                          r="40"
                          stroke="#10B981"
                          strokeWidth="8"
                          fill="transparent"
                          strokeDasharray={2 * Math.PI * 40}
                          strokeDashoffset={2 * Math.PI * 40 * (1 - healthScore.overall_score / 100)}
                          strokeLinecap="round"
                          className="transition-all duration-1000 ease-out"
                        />
                      </svg>
                      <div className="absolute flex flex-col items-center justify-center">
                        <span className="text-3xl font-bold text-white tracking-tight">{healthScore.overall_score}%</span>
                        <span className="text-[10px] text-slate-400 font-medium uppercase tracking-wider">Health</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex-1 space-y-4">
                    <div>
                      <h3 className="text-sm font-semibold text-white tracking-wide flex items-center gap-2">
                        <Activity className="w-4 h-4 text-emerald-400" /> Startup Health Assessment
                      </h3>
                      <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                        {healthScore.summary}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                      {[
                        { label: 'Innovation', val: healthScore.innovation, color: 'bg-indigo-500' },
                        { label: 'Market Potential', val: healthScore.market_potential, color: 'bg-emerald-500' },
                        { label: 'Competition Risk', val: healthScore.competition_risk, color: 'bg-amber-500' },
                        { label: 'Scalability', val: healthScore.scalability, color: 'bg-blue-500' },
                        { label: 'Investment Readiness', val: healthScore.investment_readiness, color: 'bg-purple-500' },
                      ].map((metric, idx) => (
                        <div key={idx} className="space-y-1 bg-white/5 border border-white/5 p-3 rounded-xl">
                          <div className="flex justify-between items-center text-[10px] font-semibold">
                            <span className="text-slate-400">{metric.label}</span>
                            <span className="text-white">{metric.val}%</span>
                          </div>
                          <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                            <div className={`h-full ${metric.color} rounded-full`} style={{ width: `${metric.val}%` }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Left Column: Summary and Target Audience */}
              <div className="md:col-span-2 space-y-6">
                <div className="glass-card rounded-2xl p-6 border border-white/5 bg-[#111827]/20">
                  <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4 flex items-center gap-2">
                    <FileText className="w-4 h-4 text-emerald-400" /> Business Summary
                  </h3>
                  <p className="text-slate-300 leading-relaxed text-sm">
                    {summary.summary}
                  </p>
                </div>

                <div className="glass-card rounded-2xl p-6 border border-white/5 bg-[#111827]/20">
                  <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">Value Proposition</h3>
                  <p className="text-slate-300 leading-relaxed text-sm">
                    {summary.value_proposition}
                  </p>
                </div>
              </div>

              {/* Right Column: Problem and Target Audience */}
              <div className="space-y-6">
                <div className="glass-card rounded-2xl p-6 border border-white/5 bg-[#111827]/20">
                  <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">Target Audience</h3>
                  <div className="flex flex-wrap gap-2">
                    {summary.target_audience?.map((item: string, idx: number) => (
                      <span key={idx} className="px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 text-xs font-semibold">
                        {item}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="glass-card rounded-2xl p-6 border border-white/5 bg-[#111827]/20">
                  <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">Core Problem</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    {summary.problem_statement}
                  </p>
                </div>
              </div>
            </div>

            {/* Market Insights card */}
            <div className="glass-card rounded-2xl p-6 border border-white/5 bg-[#111827]/20 mt-6">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">Market Insight & Trends</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h4 className="text-xs font-semibold text-emerald-400 mb-2 uppercase tracking-wide">Opportunities</h4>
                  <ul className="list-disc pl-5 text-xs text-slate-400 space-y-1.5">
                    {market.opportunities?.map((opp: string, idx: number) => (
                      <li key={idx}>{opp}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-rose-400 mb-2 uppercase tracking-wide">Key Pain Points</h4>
                  <ul className="list-disc pl-5 text-xs text-slate-400 space-y-1.5">
                    {market.pain_points?.map((pain: string, idx: number) => (
                      <li key={idx}>{pain}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Business Model Canvas */}
        {activeTab === 'canvas' && (
          <div className="space-y-4">
            <div className="text-xs text-slate-500 font-mono mb-4">
              Tip: Click the Edit button on a block to customize items.
            </div>
            
            {/* 9 Box BMC Grid */}
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              {/* Col 1 */}
              <div className="flex flex-col gap-4">
                {/* Key Partners */}
                <div className="glass-card rounded-xl p-5 border border-white/5 bg-[#111827]/20 min-h-[220px] flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-start mb-3">
                      <h4 className="text-xs font-bold text-white uppercase tracking-wider">Key Partners</h4>
                      {editingCanvasKey !== 'key_partners' && (
                        <button onClick={() => handleEditCanvas('key_partners', canvas.key_partners?.items || [])} className="text-slate-500 hover:text-emerald-400">
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    {editingCanvasKey === 'key_partners' ? (
                      <textarea
                        value={canvasEditValue}
                        onChange={(e) => setCanvasEditValue(e.target.value)}
                        className="w-full h-32 p-2 bg-slate-900 border border-white/10 rounded text-xs text-white focus:outline-none resize-none"
                      />
                    ) : (
                      <ul className="list-disc pl-4 text-xs text-slate-400 space-y-1">
                        {canvas.key_partners?.items?.map((item: string, idx: number) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                  {editingCanvasKey === 'key_partners' && (
                    <div className="flex gap-2 justify-end mt-2">
                      <button onClick={() => setEditingCanvasKey(null)} className="p-1 rounded bg-white/5 border border-white/10 text-slate-400 hover:text-white">
                        <X className="w-3 h-3" />
                      </button>
                      <button onClick={() => handleSaveCanvas('key_partners')} className="p-1 rounded bg-emerald-500 text-slate-900">
                        <Save className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Key Resources */}
                <div className="glass-card rounded-xl p-5 border border-white/5 bg-[#111827]/20 min-h-[220px] flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-start mb-3">
                      <h4 className="text-xs font-bold text-white uppercase tracking-wider">Key Resources</h4>
                      {editingCanvasKey !== 'key_resources' && (
                        <button onClick={() => handleEditCanvas('key_resources', canvas.key_resources?.items || [])} className="text-slate-500 hover:text-emerald-400">
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    {editingCanvasKey === 'key_resources' ? (
                      <textarea
                        value={canvasEditValue}
                        onChange={(e) => setCanvasEditValue(e.target.value)}
                        className="w-full h-32 p-2 bg-slate-900 border border-white/10 rounded text-xs text-white focus:outline-none resize-none"
                      />
                    ) : (
                      <ul className="list-disc pl-4 text-xs text-slate-400 space-y-1">
                        {canvas.key_resources?.items?.map((item: string, idx: number) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                  {editingCanvasKey === 'key_resources' && (
                    <div className="flex gap-2 justify-end mt-2">
                      <button onClick={() => setEditingCanvasKey(null)} className="p-1 rounded bg-white/5 border border-white/10 text-slate-400 hover:text-white">
                        <X className="w-3 h-3" />
                      </button>
                      <button onClick={() => handleSaveCanvas('key_resources')} className="p-1 rounded bg-emerald-500 text-slate-900">
                        <Save className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Col 2 */}
              <div className="flex flex-col gap-4">
                {/* Key Activities */}
                <div className="glass-card rounded-xl p-5 border border-white/5 bg-[#111827]/20 min-h-[220px] flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-start mb-3">
                      <h4 className="text-xs font-bold text-white uppercase tracking-wider">Key Activities</h4>
                      {editingCanvasKey !== 'key_activities' && (
                        <button onClick={() => handleEditCanvas('key_activities', canvas.key_activities?.items || [])} className="text-slate-500 hover:text-emerald-400">
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    {editingCanvasKey === 'key_activities' ? (
                      <textarea
                        value={canvasEditValue}
                        onChange={(e) => setCanvasEditValue(e.target.value)}
                        className="w-full h-32 p-2 bg-slate-900 border border-white/10 rounded text-xs text-white focus:outline-none resize-none"
                      />
                    ) : (
                      <ul className="list-disc pl-4 text-xs text-slate-400 space-y-1">
                        {canvas.key_activities?.items?.map((item: string, idx: number) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                  {editingCanvasKey === 'key_activities' && (
                    <div className="flex gap-2 justify-end mt-2">
                      <button onClick={() => setEditingCanvasKey(null)} className="p-1 rounded bg-white/5 border border-white/10 text-slate-400 hover:text-white">
                        <X className="w-3 h-3" />
                      </button>
                      <button onClick={() => handleSaveCanvas('key_activities')} className="p-1 rounded bg-emerald-500 text-slate-900">
                        <Save className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Channels */}
                <div className="glass-card rounded-xl p-5 border border-white/5 bg-[#111827]/20 min-h-[220px] flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-start mb-3">
                      <h4 className="text-xs font-bold text-white uppercase tracking-wider">Channels</h4>
                      {editingCanvasKey !== 'channels' && (
                        <button onClick={() => handleEditCanvas('channels', canvas.channels?.items || [])} className="text-slate-500 hover:text-emerald-400">
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    {editingCanvasKey === 'channels' ? (
                      <textarea
                        value={canvasEditValue}
                        onChange={(e) => setCanvasEditValue(e.target.value)}
                        className="w-full h-32 p-2 bg-slate-900 border border-white/10 rounded text-xs text-white focus:outline-none resize-none"
                      />
                    ) : (
                      <ul className="list-disc pl-4 text-xs text-slate-400 space-y-1">
                        {canvas.channels?.items?.map((item: string, idx: number) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                  {editingCanvasKey === 'channels' && (
                    <div className="flex gap-2 justify-end mt-2">
                      <button onClick={() => setEditingCanvasKey(null)} className="p-1 rounded bg-white/5 border border-white/10 text-slate-400 hover:text-white">
                        <X className="w-3 h-3" />
                      </button>
                      <button onClick={() => handleSaveCanvas('channels')} className="p-1 rounded bg-emerald-500 text-slate-900">
                        <Save className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Col 3: Value Propositions */}
              <div className="glass-card rounded-xl p-5 border border-white/5 bg-[#111827]/20 min-h-[456px] flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-start mb-3">
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider">Value Propositions</h4>
                    {editingCanvasKey !== 'value_propositions' && (
                      <button onClick={() => handleEditCanvas('value_propositions', canvas.value_propositions?.items || [])} className="text-slate-500 hover:text-emerald-400">
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  {editingCanvasKey === 'value_propositions' ? (
                    <textarea
                      value={canvasEditValue}
                      onChange={(e) => setCanvasEditValue(e.target.value)}
                      className="w-full h-80 p-2 bg-slate-900 border border-white/10 rounded text-xs text-white focus:outline-none resize-none"
                    />
                  ) : (
                    <ul className="list-disc pl-4 text-xs text-slate-400 space-y-2">
                      {canvas.value_propositions?.items?.map((item: string, idx: number) => (
                        <li key={idx} className="leading-relaxed">{item}</li>
                      ))}
                    </ul>
                  )}
                </div>
                {editingCanvasKey === 'value_propositions' && (
                  <div className="flex gap-2 justify-end mt-2">
                    <button onClick={() => setEditingCanvasKey(null)} className="p-1 rounded bg-white/5 border border-white/10 text-slate-400 hover:text-white">
                      <X className="w-3 h-3" />
                    </button>
                    <button onClick={() => handleSaveCanvas('value_propositions')} className="p-1 rounded bg-emerald-500 text-slate-900">
                      <Save className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>

              {/* Col 4 */}
              <div className="flex flex-col gap-4">
                {/* Customer Relationships */}
                <div className="glass-card rounded-xl p-5 border border-white/5 bg-[#111827]/20 min-h-[220px] flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-start mb-3">
                      <h4 className="text-xs font-bold text-white uppercase tracking-wider">Relationships</h4>
                      {editingCanvasKey !== 'customer_relationships' && (
                        <button onClick={() => handleEditCanvas('customer_relationships', canvas.customer_relationships?.items || [])} className="text-slate-500 hover:text-emerald-400">
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    {editingCanvasKey === 'customer_relationships' ? (
                      <textarea
                        value={canvasEditValue}
                        onChange={(e) => setCanvasEditValue(e.target.value)}
                        className="w-full h-32 p-2 bg-slate-900 border border-white/10 rounded text-xs text-white focus:outline-none resize-none"
                      />
                    ) : (
                      <ul className="list-disc pl-4 text-xs text-slate-400 space-y-1">
                        {canvas.customer_relationships?.items?.map((item: string, idx: number) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                  {editingCanvasKey === 'customer_relationships' && (
                    <div className="flex gap-2 justify-end mt-2">
                      <button onClick={() => setEditingCanvasKey(null)} className="p-1 rounded bg-white/5 border border-white/10 text-slate-400 hover:text-white">
                        <X className="w-3 h-3" />
                      </button>
                      <button onClick={() => handleSaveCanvas('customer_relationships')} className="p-1 rounded bg-emerald-500 text-slate-950">
                        <Save className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Cost Structure */}
                <div className="glass-card rounded-xl p-5 border border-white/5 bg-[#111827]/20 min-h-[220px] flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-start mb-3">
                      <h4 className="text-xs font-bold text-white uppercase tracking-wider">Cost Structure</h4>
                      {editingCanvasKey !== 'cost_structure' && (
                        <button onClick={() => handleEditCanvas('cost_structure', canvas.cost_structure?.items || [])} className="text-slate-500 hover:text-emerald-400">
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    {editingCanvasKey === 'cost_structure' ? (
                      <textarea
                        value={canvasEditValue}
                        onChange={(e) => setCanvasEditValue(e.target.value)}
                        className="w-full h-32 p-2 bg-slate-900 border border-white/10 rounded text-xs text-white focus:outline-none resize-none"
                      />
                    ) : (
                      <ul className="list-disc pl-4 text-xs text-slate-400 space-y-1">
                        {canvas.cost_structure?.items?.map((item: string, idx: number) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                  {editingCanvasKey === 'cost_structure' && (
                    <div className="flex gap-2 justify-end mt-2">
                      <button onClick={() => setEditingCanvasKey(null)} className="p-1 rounded bg-white/5 border border-white/10 text-slate-400 hover:text-white">
                        <X className="w-3 h-3" />
                      </button>
                      <button onClick={() => handleSaveCanvas('cost_structure')} className="p-1 rounded bg-emerald-500 text-slate-900">
                        <Save className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Col 5 */}
              <div className="flex flex-col gap-4">
                {/* Customer Segments */}
                <div className="glass-card rounded-xl p-5 border border-white/5 bg-[#111827]/20 min-h-[220px] flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-start mb-3">
                      <h4 className="text-xs font-bold text-white uppercase tracking-wider">Customer Segments</h4>
                      {editingCanvasKey !== 'customer_segments' && (
                        <button onClick={() => handleEditCanvas('customer_segments', canvas.customer_segments?.items || [])} className="text-slate-500 hover:text-emerald-400">
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    {editingCanvasKey === 'customer_segments' ? (
                      <textarea
                        value={canvasEditValue}
                        onChange={(e) => setCanvasEditValue(e.target.value)}
                        className="w-full h-32 p-2 bg-slate-900 border border-white/10 rounded text-xs text-white focus:outline-none resize-none"
                      />
                    ) : (
                      <ul className="list-disc pl-4 text-xs text-slate-400 space-y-1">
                        {canvas.customer_segments?.items?.map((item: string, idx: number) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                  {editingCanvasKey === 'customer_segments' && (
                    <div className="flex gap-2 justify-end mt-2">
                      <button onClick={() => setEditingCanvasKey(null)} className="p-1 rounded bg-white/5 border border-white/10 text-slate-400 hover:text-white">
                        <X className="w-3 h-3" />
                      </button>
                      <button onClick={() => handleSaveCanvas('customer_segments')} className="p-1 rounded bg-emerald-500 text-slate-900">
                        <Save className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Revenue Streams */}
                <div className="glass-card rounded-xl p-5 border border-white/5 bg-[#111827]/20 min-h-[220px] flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-start mb-3">
                      <h4 className="text-xs font-bold text-white uppercase tracking-wider">Revenue Streams</h4>
                      {editingCanvasKey !== 'revenue_streams' && (
                        <button onClick={() => handleEditCanvas('revenue_streams', canvas.revenue_streams?.items || [])} className="text-slate-500 hover:text-emerald-400">
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    {editingCanvasKey === 'revenue_streams' ? (
                      <textarea
                        value={canvasEditValue}
                        onChange={(e) => setCanvasEditValue(e.target.value)}
                        className="w-full h-32 p-2 bg-slate-900 border border-white/10 rounded text-xs text-white focus:outline-none resize-none"
                      />
                    ) : (
                      <ul className="list-disc pl-4 text-xs text-slate-400 space-y-1">
                        {canvas.revenue_streams?.items?.map((item: string, idx: number) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                  {editingCanvasKey === 'revenue_streams' && (
                    <div className="flex gap-2 justify-end mt-2">
                      <button onClick={() => setEditingCanvasKey(null)} className="p-1 rounded bg-white/5 border border-white/10 text-slate-400 hover:text-white">
                        <X className="w-3 h-3" />
                      </button>
                      <button onClick={() => handleSaveCanvas('revenue_streams')} className="p-1 rounded bg-emerald-500 text-slate-900">
                        <Save className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Bottom Section - Text Summaries */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
              <div className="glass-card rounded-2xl p-6 border border-white/5 bg-[#111827]/20">
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-3">Revenue Model</h4>
                <p className="text-slate-300 text-xs leading-relaxed">{strategy.revenue_model}</p>
              </div>
              <div className="glass-card rounded-2xl p-6 border border-white/5 bg-[#111827]/20">
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-3">Pricing Strategy</h4>
                <p className="text-slate-300 text-xs leading-relaxed">{strategy.pricing_strategy}</p>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Branding */}
        {activeTab === 'branding' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Left Column: Color Swatches */}
              <div className="space-y-6">
                <div className="glass-card rounded-2xl p-6 border border-white/5 bg-[#111827]/20">
                  <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">Brand Colors</h3>
                  <div className="grid grid-cols-3 gap-3">
                    {branding.brand_colors?.map((color: string, idx: number) => (
                      <div key={idx} className="flex flex-col items-center">
                        <div 
                          className="w-12 h-12 rounded-xl shadow-lg border border-white/10 mb-2 relative group flex items-center justify-center cursor-pointer"
                          style={{ backgroundColor: color }}
                          onClick={() => handleCopyToClipboard(color, `color-${idx}`)}
                        >
                          <Copy className="w-4 h-4 text-white opacity-0 group-hover:opacity-100 transition-opacity drop-shadow-md" />
                        </div>
                        <span className="text-[10px] font-mono text-slate-400">{color}</span>
                        {copiedText === `color-${idx}` && (
                          <span className="text-[9px] text-emerald-400 font-semibold mt-1">Copied!</span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="glass-card rounded-2xl p-6 border border-white/5 bg-[#111827]/20">
                  <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-3">Brand Personality</h3>
                  <p className="text-xs text-slate-400 italic">
                    "{branding.brand_personality}"
                  </p>
                </div>
              </div>

              {/* Right Column: Logo prompt and Landing Copy */}
              <div className="md:col-span-2 space-y-6">
                <div className="glass-card rounded-2xl p-6 border border-white/5 bg-[#111827]/20">
                  <div className="flex justify-between items-start gap-4 mb-4">
                    <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-emerald-400" />
                      Logo Generation Prompt (Imagen/Midjourney)
                    </h3>
                    <button 
                      onClick={() => handleCopyToClipboard(branding.logo_prompt, 'logo-prompt')}
                      className="p-1 rounded hover:bg-white/5 border border-transparent hover:border-white/10 text-slate-400 hover:text-white transition-all flex items-center gap-1 text-[10px] font-mono"
                    >
                      {copiedText === 'logo-prompt' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      Copy Prompt
                    </button>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-900 border border-white/5 font-mono text-xs text-slate-300 leading-relaxed">
                    {branding.logo_prompt}
                  </div>
                </div>

                {/* Web Copy Preview */}
                <div className="glass-card rounded-2xl p-6 border border-white/5 bg-[#111827]/20">
                  <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">Landing Page Copy</h3>
                  <div className="space-y-4">
                    <div>
                      <span className="text-[10px] font-semibold text-slate-500 uppercase font-mono block">Hero Headline</span>
                      <h4 className="text-lg font-extrabold text-white mt-1">
                        {branding.landing_page_copy?.hero_headline || 'Your Pantry on Autopilot'}
                      </h4>
                    </div>
                    <div>
                      <span className="text-[10px] font-semibold text-slate-500 uppercase font-mono block">Hero Subheadline</span>
                      <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                        {branding.landing_page_copy?.hero_subheadline}
                      </p>
                    </div>
                    <div>
                      <span className="text-[10px] font-semibold text-slate-500 uppercase font-mono block">CTA Button</span>
                      <span className="inline-block px-4 py-2 mt-2 bg-emerald-500 text-slate-900 text-xs font-bold rounded-lg shadow shadow-emerald-500/10">
                        {branding.landing_page_copy?.cta_button || 'Get Started'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 4: Pitch Deck */}
        {activeTab === 'pitch' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Left Column: Elevator Pitch & Ask */}
              <div className="space-y-6">
                <div className="glass-card rounded-2xl p-6 border border-white/5 bg-[#111827]/20">
                  <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-3">Elevator Pitch</h3>
                  <p className="text-xs text-slate-300 leading-relaxed italic">
                    "{pitch.elevator_pitch}"
                  </p>
                </div>

                <div className="glass-card rounded-2xl p-6 border border-white/5 bg-[#111827]/20">
                  <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Investment Ask</h3>
                  <span className="text-2xl font-black text-emerald-400 font-mono tracking-tight block">
                    {pitch.investment_ask}
                  </span>
                </div>
              </div>

              {/* Right Column: Slide Viewer Mockup */}
              <div className="md:col-span-2">
                <div className="glass-card rounded-2xl border border-white/5 bg-slate-950/40 p-6 flex flex-col justify-between min-h-[320px]">
                  {/* Header info */}
                  <div className="flex justify-between items-center pb-3 border-b border-white/5 mb-4">
                    <span className="text-[10px] font-semibold text-slate-500 uppercase font-mono">Slide {pitchSlideIdx + 1} of {slides.length}</span>
                    <span className="text-[10px] font-semibold text-emerald-400 uppercase font-mono">{branding.startup_name} Pitch</span>
                  </div>

                  {/* Slide Content */}
                  <div className="flex-1 flex flex-col justify-center py-6">
                    {slides[pitchSlideIdx] ? (
                      <div className="space-y-4">
                        <h3 className="text-xl font-bold text-white tracking-tight">
                          {slides[pitchSlideIdx].title}
                        </h3>
                        <ul className="list-disc pl-5 text-sm text-slate-400 space-y-2">
                          {slides[pitchSlideIdx].content?.map((bullet: string, bulletIdx: number) => (
                            <li key={bulletIdx} className="leading-relaxed">{bullet}</li>
                          ))}
                        </ul>
                      </div>
                    ) : (
                      <div className="text-slate-500 italic text-center">No slides outlines generated.</div>
                    )}
                  </div>

                  {/* Footer controls */}
                  <div className="flex justify-between items-center pt-4 border-t border-white/5 mt-4">
                    <button
                      disabled={pitchSlideIdx === 0}
                      onClick={() => setPitchSlideIdx(prev => Math.max(0, prev - 1))}
                      className="p-1.5 rounded-lg border border-white/10 bg-white/5 text-slate-300 disabled:opacity-30 enabled:hover:bg-white/10"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <div className="flex gap-1.5">
                      {slides.map((_: any, idx: number) => (
                        <div
                          key={idx}
                          onClick={() => setPitchSlideIdx(idx)}
                          className={`w-2 h-2 rounded-full cursor-pointer transition-all ${
                            pitchSlideIdx === idx ? 'bg-emerald-400 w-4' : 'bg-slate-700 hover:bg-slate-600'
                          }`}
                        />
                      ))}
                    </div>
                    <button
                      disabled={pitchSlideIdx === slides.length - 1}
                      onClick={() => setPitchSlideIdx(prev => Math.min(slides.length - 1, prev + 1))}
                      className="p-1.5 rounded-lg border border-white/10 bg-white/5 text-slate-300 disabled:opacity-30 enabled:hover:bg-white/10"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
