import { motion } from "framer-motion";
import { Link } from "wouter";
import { SiOpenai, SiAnthropic, SiGoogle, SiPerplexity } from "react-icons/si";
import { BrainCircuit, Zap, Globe, Lock } from "lucide-react";

const engines = [
  { label: "GPT-4o", color: "#10b981", glow: "rgba(16,185,129,0.3)", icon: SiOpenai, desc: "OpenAI's flagship" },
  { label: "Claude 3.5", color: "#f97316", glow: "rgba(249,115,22,0.3)", icon: SiAnthropic, desc: "Anthropic's best" },
  { label: "Gemini 2.0", color: "#3b82f6", glow: "rgba(59,130,246,0.3)", icon: SiGoogle, desc: "Google's multimodal" },
  { label: "Perplexity", color: "#06b6d4", glow: "rgba(6,182,212,0.3)", icon: SiPerplexity, desc: "Real-time search" },
];

const features = [
  { icon: Zap, title: "Instant Engine Switching", desc: "Switch between GPT-4o, Claude, Gemini, and Perplexity mid-conversation without losing context." },
  { icon: Globe, title: "Real-Time Search Mode", desc: "Activate Search Mode to pull current web data for up-to-date answers via Perplexity or Gemini." },
  { icon: Lock, title: "Secure & Private", desc: "All chats are tied to your account. Your conversation history stays private and encrypted." },
];

export default function Landing() {
  return (
    <div className="min-h-[100dvh] w-full bg-black text-white overflow-x-hidden">
      <nav className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-8 py-4 border-b border-white/8 backdrop-blur-md bg-black/60">
        <div className="flex items-center gap-2">
          <BrainCircuit className="w-5 h-5 text-emerald-400" />
          <span className="font-bold text-white text-base">OpenBrain</span>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/sign-in">
            <button className="px-4 py-1.5 text-sm text-white/60 hover:text-white transition-colors">Sign In</button>
          </Link>
          <Link href="/sign-up">
            <button className="px-4 py-1.5 text-sm font-medium rounded-lg text-black transition-all" style={{ background: "#10b981", boxShadow: "0 0 16px rgba(16,185,129,0.4)" }}>
              Get Started
            </button>
          </Link>
        </div>
      </nav>

      <div className="pt-36 pb-20 px-6 flex flex-col items-center text-center">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="space-y-6 max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 text-xs font-medium mb-2">
            <Zap className="w-3 h-3" /> 4 AI Engines. One Interface.
          </div>
          <h1 className="text-5xl md:text-7xl font-bold tracking-tight leading-tight">
            One brain.<br />
            <span style={{ color: "#10b981", filter: "drop-shadow(0 0 20px rgba(16,185,129,0.5))" }}>All engines.</span>
          </h1>
          <p className="text-lg text-white/50 max-w-xl mx-auto">
            Switch between GPT-4o, Claude 3.5, Gemini 2.0, and Perplexity with a single click. Built for power users who demand the best of every model.
          </p>
          <div className="flex gap-3 justify-center pt-2">
            <Link href="/sign-up">
              <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }} className="px-8 py-3 rounded-xl font-semibold text-black text-sm" style={{ background: "#10b981", boxShadow: "0 0 30px rgba(16,185,129,0.4)" }} data-testid="button-hero-start">
                Start for free
              </motion.button>
            </Link>
            <Link href="/sign-in">
              <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }} className="px-8 py-3 rounded-xl font-medium text-white/70 text-sm border border-white/10 bg-white/5 hover:bg-white/8 transition-all">
                Sign In
              </motion.button>
            </Link>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.6 }} className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-3 w-full max-w-2xl">
          {engines.map((eng, i) => {
            const Icon = eng.icon;
            return (
              <motion.div key={eng.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 + i * 0.08 }} className="flex flex-col items-center gap-3 p-4 rounded-2xl border border-white/8 bg-white/3 backdrop-blur-md" whileHover={{ boxShadow: `0 0 24px ${eng.glow}`, borderColor: `${eng.color}40` } as any}>
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: eng.glow }}>
                  <Icon className="w-5 h-5" style={{ color: eng.color }} />
                </div>
                <div className="text-center">
                  <p className="text-xs font-semibold text-white">{eng.label}</p>
                  <p className="text-[10px] text-white/35">{eng.desc}</p>
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      </div>

      <div className="py-20 px-6">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-2xl font-bold text-center mb-12 text-white/80">Everything you need in one place</h2>
          <div className="grid md:grid-cols-3 gap-6">
            {features.map((f, i) => {
              const Icon = f.icon;
              return (
                <motion.div key={f.title} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }} className="p-5 rounded-2xl border border-white/8 bg-white/3">
                  <Icon className="w-5 h-5 text-emerald-400 mb-3" />
                  <h3 className="text-sm font-semibold text-white mb-2">{f.title}</h3>
                  <p className="text-xs text-white/40 leading-relaxed">{f.desc}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="py-20 px-6 text-center">
        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="max-w-lg mx-auto space-y-4">
          <h2 className="text-3xl font-bold text-white">Ready to explore?</h2>
          <p className="text-white/40 text-sm">Sign up free and start chatting with all 4 engines instantly.</p>
          <Link href="/sign-up">
            <button className="mt-4 px-10 py-3 rounded-xl font-semibold text-black text-sm inline-block" style={{ background: "#10b981", boxShadow: "0 0 30px rgba(16,185,129,0.4)" }}>
              Get Started Free
            </button>
          </Link>
        </motion.div>
      </div>

      <div className="py-8 px-6 border-t border-white/8 text-center text-xs text-white/20">
        <div className="flex items-center justify-center gap-2 mb-2">
          <BrainCircuit className="w-4 h-4" />
          <span className="font-medium">OpenBrain</span>
        </div>
        <p>Powered by OpenRouter</p>
      </div>
    </div>
  );
}
