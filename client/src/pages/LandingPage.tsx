import React from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, ArrowRight, Brain, TrendingUp, Cpu, Palette, Presentation, Zap } from 'lucide-react';
import { motion } from 'framer-motion';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#0B0F19] bg-grid-pattern relative overflow-hidden">
      {/* Background Glows */}
      <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] rounded-full bg-emerald-500/10 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] rounded-full bg-blue-500/10 blur-[120px] pointer-events-none" />

      {/* Header */}
      <nav className="max-w-7xl mx-auto px-6 py-6 flex justify-between items-center relative z-10 border-b border-white/5">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-400 to-emerald-600 flex items-center justify-center font-bold text-white shadow-lg shadow-emerald-500/25">
            F
          </div>
          <span className="text-xl font-bold tracking-tight bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
            ForgeX <span className="text-emerald-400">AI</span>
          </span>
        </div>
        <div className="flex items-center gap-4">
          <Link to="/login" className="text-sm font-medium text-slate-400 hover:text-white transition-colors">
            Sign In
          </Link>
          <Link to="/register" className="px-4 py-2 text-sm font-medium text-white bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl transition-all hover:border-emerald-500/30">
            Get Started
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="max-w-7xl mx-auto px-6 pt-24 pb-20 text-center relative z-10">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold mb-8 hover:bg-emerald-500/15 cursor-default"
        >
          <Sparkles className="w-3.5 h-3.5" />
          Kaggle AI Agents Capstone Project
        </motion.div>

        <motion.h1 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="text-5xl md:text-7xl font-extrabold tracking-tight max-w-4xl mx-auto leading-tight mb-6"
        >
          Your AI Startup <br />
          <span className="bg-gradient-to-r from-emerald-400 via-teal-300 to-blue-500 bg-clip-text text-transparent glow-text-green">
            Co-Founding Team
          </span>
        </motion.h1>

        <motion.p 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="text-lg md:text-xl text-slate-400 max-w-2xl mx-auto mb-10 leading-relaxed"
        >
          Submit any raw startup idea and watch our five specialized AI agents research, build, brand, and design your entire investor-ready blueprint.
        </motion.p>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-20"
        >
          <Link to="/register" className="w-full sm:w-auto px-8 py-4 bg-emerald-500 hover:bg-emerald-600 text-slate-900 font-semibold rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 transition-all hover:scale-102">
            Start Co-Founding Now <ArrowRight className="w-4 h-4" />
          </Link>
          <a href="#agents" className="w-full sm:w-auto px-8 py-4 bg-slate-900 hover:bg-slate-800 border border-white/5 rounded-xl text-slate-300 font-medium transition-colors">
            Meet the Agents
          </a>
        </motion.div>

        {/* Product UI Mockup */}
        <motion.div 
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.4 }}
          className="relative max-w-5xl mx-auto rounded-2xl overflow-hidden border border-white/10 shadow-2xl shadow-emerald-500/5 bg-[#111827]/80 backdrop-blur-md p-6"
        >
          <div className="flex items-center gap-2 mb-4 pb-4 border-b border-white/5">
            <div className="w-3 h-3 rounded-full bg-rose-500/80" />
            <div className="w-3 h-3 rounded-full bg-amber-500/80" />
            <div className="w-3 h-3 rounded-full bg-emerald-500/80" />
            <span className="text-xs text-slate-500 ml-4 font-mono">https://forgex.ai/dashboard</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-left">
            <div className="p-4 rounded-xl bg-white/5 border border-white/5">
              <span className="text-xs text-emerald-400 font-mono">01. Idea Analyzer</span>
              <h3 className="font-semibold text-white mt-1 mb-2">Value Proposition</h3>
              <p className="text-xs text-slate-400">Generates problem statements, target audiences, and core elevator pitches dynamically.</p>
            </div>
            <div className="p-4 rounded-xl bg-white/5 border border-white/5">
              <span className="text-xs text-emerald-400 font-mono">02. Business Strategy</span>
              <h3 className="font-semibold text-white mt-1 mb-2">Interactive Canvas</h3>
              <p className="text-xs text-slate-400">Maps out your 9 building blocks including revenue modeling and pricing matrixes.</p>
            </div>
            <div className="p-4 rounded-xl bg-white/5 border border-white/5">
              <span className="text-xs text-emerald-400 font-mono">03. Branding Pack</span>
              <h3 className="font-semibold text-white mt-1 mb-2">Colors & Assets</h3>
              <p className="text-xs text-slate-400">Creates name options, custom color schemes, logo instructions, and landing copy.</p>
            </div>
          </div>
        </motion.div>
      </main>

      {/* Agents Section */}
      <section id="agents" className="max-w-7xl mx-auto px-6 py-24 border-t border-white/5 relative z-10">
        <h2 className="text-3xl font-bold text-center mb-4 text-white">Five Collaborating AI Founders</h2>
        <p className="text-slate-400 text-center max-w-xl mx-auto mb-16">
          Powered by the Google Agent Development Kit (ADK), our agents use specialized skills to analyze, design, and plan your business.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
          {/* Idea Analyzer */}
          <div className="p-6 rounded-2xl bg-white/5 border border-white/5 hover:border-emerald-500/20 transition-all group">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-400 mb-4 group-hover:scale-110 transition-transform">
              <Brain className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-semibold text-white mb-2">Analyzer</h3>
            <p className="text-xs text-slate-400">Extracts summaries, targets, and refines the core value proposition of your idea.</p>
          </div>

          {/* Market Researcher */}
          <div className="p-6 rounded-2xl bg-white/5 border border-white/5 hover:border-emerald-500/20 transition-all group">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-400 mb-4 group-hover:scale-110 transition-transform">
              <TrendingUp className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-semibold text-white mb-2">Researcher</h3>
            <p className="text-xs text-slate-400">Queries the web search MCP tool to identify market shifts, competitor pain points, and trends.</p>
          </div>

          {/* Business Strategist */}
          <div className="p-6 rounded-2xl bg-white/5 border border-white/5 hover:border-emerald-500/20 transition-all group">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-400 mb-4 group-hover:scale-110 transition-transform">
              <Cpu className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-semibold text-white mb-2">Strategist</h3>
            <p className="text-xs text-slate-400">Builds financial projections and generates a standard 9-part Business Model Canvas.</p>
          </div>

          {/* Branding Agent */}
          <div className="p-6 rounded-2xl bg-white/5 border border-white/5 hover:border-emerald-500/20 transition-all group">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-400 mb-4 group-hover:scale-110 transition-transform">
              <Palette className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-semibold text-white mb-2">Branding</h3>
            <p className="text-xs text-slate-400">Suggests startup names, color palettes, vector logo prompts, and landing web copy.</p>
          </div>

          {/* Pitch Deck Agent */}
          <div className="p-6 rounded-2xl bg-white/5 border border-white/5 hover:border-emerald-500/20 transition-all group">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-400 mb-4 group-hover:scale-110 transition-transform">
              <Presentation className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-semibold text-white mb-2">Pitch Deck</h3>
            <p className="text-xs text-slate-400">Aggregates all components into a modular slide deck outline and elevator pitch for fundraising.</p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="max-w-7xl mx-auto px-6 py-10 border-t border-white/5 relative z-10 text-center text-xs text-slate-500">
        &copy; {new Date().getFullYear()} ForgeX AI. Developed for the Google × Kaggle AI Agents Hackathon.
      </footer>
    </div>
  );
}
