import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Brain, TrendingUp, Cpu, Palette, Presentation, Terminal, AlertCircle } from 'lucide-react';
import { startupService, authService } from '../services/api';

const AGENTS = [
  { id: 'analyzing', name: 'Idea Analyzer', icon: Brain },
  { id: 'researching', name: 'Market Researcher', icon: TrendingUp },
  { id: 'strategizing', name: 'Business Strategist', icon: Cpu },
  { id: 'branding', name: 'Branding Agent', icon: Palette },
  { id: 'pitching', name: 'Pitch Deck Agent', icon: Presentation }
];

export default function Processing() {
  const { id } = useParams<{ id: string }>();
  const [startup, setStartup] = useState<any>(null);
  const [logs, setLogs] = useState<any[]>([]);
  const [currentStep, setCurrentStep] = useState<string>('pending');
  const [error, setError] = useState('');
  const terminalEndRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!authService.isAuthenticated()) {
      navigate('/login');
      return;
    }

    if (!id) return;

    let eventSource: EventSource | null = null;

    const setupConnection = async () => {
      try {
        // 1. Fetch current startup data
        const startupData = await startupService.get(id);
        setStartup(startupData);
        setCurrentStep(startupData.status);

        // 2. Fetch existing logs
        const initialLogs = await startupService.getLogs(id);
        setLogs(initialLogs);

        // 3. Check if already completed or failed
        if (startupData.status === 'completed') {
          setTimeout(() => {
            navigate(`/blueprint/${id}`);
          }, 1500);
          return;
        } else if (startupData.status === 'failed') {
          setError('Co-founding session failed. Check logs for details.');
          return;
        }

        // 4. Open EventSource for streaming logs and status
        const token = localStorage.getItem('token') || '';
        const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';
        
        eventSource = new EventSource(`${API_URL}/startups/${id}/stream?token_query=${encodeURIComponent(token)}`);

        eventSource.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);

            if (data.type === 'log') {
              const mappedLog = {
                timestamp: data.timestamp,
                agent_name: data.agent_name || data.agent,
                log_level: data.log_level || data.level,
                message: data.message
              };
              setLogs((prev) => {
                const exists = prev.some(
                  (item) => item.timestamp === mappedLog.timestamp && item.message === mappedLog.message
                );
                if (exists) return prev;
                return [...prev, mappedLog];
              });
            } else if (data.type === 'status') {
              setCurrentStep(data.status);
            } else if (data.type === 'done') {
              setCurrentStep(data.status);
              if (data.status === 'completed') {
                setTimeout(() => {
                  navigate(`/blueprint/${id}`);
                }, 1500);
              } else if (data.status === 'failed') {
                setError('Co-founding session failed. Check logs for details.');
              }
              eventSource?.close();
            } else if (data.type === 'timeout') {
              setError('Connection timed out. Please refresh the page to check status.');
              eventSource?.close();
            } else if (data.type === 'error') {
              setError(data.message || 'Error streaming logs.');
              eventSource?.close();
            }
          } catch (err) {
            console.error('Error parsing SSE event data:', err);
          }
        };

        eventSource.onerror = (err) => {
          console.error('EventSource error:', err);
          setError('Live connection closed. Real-time updates paused.');
          eventSource?.close();
        };

      } catch (err: any) {
        console.error(err);
        setError('Connection lost or invalid blueprint ID.');
      }
    };

    setupConnection();

    return () => {
      if (eventSource) {
        eventSource.close();
      }
    };
  }, [id, navigate]);

  useEffect(() => {
    // Scroll to bottom of logs
    terminalEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  const getStepStatus = (stepId: string) => {
    const statusOrder = ['pending', 'analyzing', 'researching', 'strategizing', 'branding', 'pitching', 'completed'];
    const currentIdx = statusOrder.indexOf(currentStep);
    const stepIdx = statusOrder.indexOf(stepId);

    if (currentStep === 'failed') return 'failed';
    if (currentStep === 'completed' || stepIdx < currentIdx) return 'completed';
    if (stepId === currentStep) return 'active';
    return 'pending';
  };

  return (
    <div className="min-h-screen bg-[#0B0F19] text-slate-100 py-16 px-6 relative overflow-hidden flex flex-col justify-center">
      <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] rounded-full bg-emerald-500/5 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] rounded-full bg-blue-500/5 blur-[120px] pointer-events-none" />

      <div className="max-w-4xl mx-auto w-full relative z-10 flex-1 flex flex-col">
        {/* Title */}
        <div className="text-center mb-10">
          <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight">Co-Founder Agent Execution</h1>
          <p className="text-sm text-slate-400 mt-2">
            Specialized agents are collaborating to build your startup blueprint
          </p>
        </div>

        {error && (
          <div className="p-4 mb-6 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-400 text-sm flex items-center gap-2">
            <AlertCircle className="w-5 h-5" />
            {error}
          </div>
        )}

        {/* Process Flow Graph */}
        <div className="glass-card rounded-2xl p-6 border border-white/5 bg-[#111827]/30 mb-8">
          <h3 className="text-xs font-semibold text-slate-400 mb-6 uppercase tracking-wider">
            Agent Pipelines
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4 relative">
            {AGENTS.map((agent, index) => {
              const status = getStepStatus(agent.id);
              const AgentIcon = agent.icon;

              return (
                <div key={agent.id} className="relative flex flex-col items-center">
                  <div
                    className={`w-12 h-12 rounded-xl flex items-center justify-center border transition-all ${
                      status === 'completed'
                        ? 'bg-emerald-500/10 border-emerald-500 text-emerald-400 shadow-md shadow-emerald-500/15'
                        : status === 'active'
                        ? 'bg-amber-500/10 border-amber-500 text-amber-400 animate-pulse shadow-md shadow-amber-500/15'
                        : status === 'failed'
                        ? 'bg-rose-500/10 border-rose-500 text-rose-400'
                        : 'bg-white/5 border-white/10 text-slate-500'
                    }`}
                  >
                    <AgentIcon className="w-5 h-5" />
                  </div>
                  <span className={`text-[11px] font-semibold mt-3 ${
                    status === 'active' ? 'text-amber-400' : status === 'completed' ? 'text-emerald-400' : 'text-slate-400'
                  }`}>
                    {agent.name}
                  </span>
                  <span className="text-[10px] text-slate-500 mt-1 capitalize">{status === 'active' ? 'processing' : status}</span>
                  
                  {/* Connector Line for larger screens */}
                  {index < AGENTS.length - 1 && (
                    <div className="hidden md:block absolute top-6 left-[70%] w-[60%] h-[1px] bg-white/10 z-[-1]" />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Console Terminal Log */}
        <div className="glass-card rounded-2xl border border-white/5 bg-slate-950/80 shadow-2xl flex-1 flex flex-col min-h-[350px] overflow-hidden">
          {/* Terminal bar */}
          <div className="px-4 py-3 bg-[#0F172A] border-b border-white/5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Terminal className="w-4 h-4 text-emerald-400" />
              <span className="text-xs text-slate-300 font-mono">agent-console.log</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full bg-slate-700" />
              <div className="w-2.5 h-2.5 rounded-full bg-slate-700" />
              <div className="w-2.5 h-2.5 rounded-full bg-slate-700" />
            </div>
          </div>

          {/* Terminal stdout area */}
          <div className="flex-1 p-6 font-mono text-xs overflow-y-auto space-y-2.5 max-h-[350px]">
            {logs.length === 0 ? (
              <div className="text-slate-500 italic animate-pulse">Initializing sandbox, starting stdio MCP connection parameters...</div>
            ) : (
              logs.map((log, index) => (
                <div key={index} className="flex gap-2 leading-relaxed">
                  <span className="text-slate-500">[{new Date(log.timestamp).toLocaleTimeString()}]</span>
                  <span className={`font-semibold ${
                    log.agent_name.includes('Analyzer') ? 'text-purple-400' :
                    log.agent_name.includes('Research') ? 'text-blue-400' :
                    log.agent_name.includes('Strategy') ? 'text-amber-400' :
                    log.agent_name.includes('Branding') ? 'text-pink-400' : 'text-emerald-400'
                  }`}>
                    {log.agent_name}:
                  </span>
                  <span className={`${
                    log.log_level === 'ERROR' ? 'text-rose-400' : 'text-slate-300'
                  }`}>
                    {log.message}
                  </span>
                </div>
              ))
            )}
            <div ref={terminalEndRef} />
          </div>
        </div>

        {currentStep === 'completed' && (
          <div className="text-center mt-6 text-xs text-emerald-400 font-medium animate-pulse">
            Blueprint finalized. Redirecting to Business Summary...
          </div>
        )}
      </div>
    </div>
  );
}
