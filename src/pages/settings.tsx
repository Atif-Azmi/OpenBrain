import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { motion } from "framer-motion";
import { useUser, useClerk } from "@clerk/react";
import { useGetUserSettings, useUpdateUserSettings, getGetUserSettingsQueryKey, type Engine } from "@/lib/api";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Save, BrainCircuit, CheckCircle, Wifi, LogOut } from "lucide-react";
import { SiOpenai, SiAnthropic, SiGoogle, SiPerplexity } from "react-icons/si";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

const ENGINE_CONFIG = {
  "gpt-4o": { label: "GPT-4o", color: "#10b981", glow: "rgba(16,185,129,0.3)", icon: SiOpenai, desc: "OpenAI's flagship reasoning model" },
  "claude-3-5": { label: "Claude 3.5", color: "#f97316", glow: "rgba(249,115,22,0.3)", icon: SiAnthropic, desc: "Anthropic's intelligent assistant" },
  "gemini-2-0": { label: "Gemini 2.0", color: "#3b82f6", glow: "rgba(59,130,246,0.3)", icon: SiGoogle, desc: "Google's multimodal AI model" },
  "perplexity": { label: "Perplexity", color: "#06b6d4", glow: "rgba(6,182,212,0.3)", icon: SiPerplexity, desc: "Real-time web search AI" },
};

const ENGINES = Object.keys(ENGINE_CONFIG) as Engine[];

export default function SettingsPage() {
  const [, setLocation] = useLocation();
  const { user } = useUser();
  const { signOut } = useClerk();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: settings } = useGetUserSettings();
  const updateSettings = useUpdateUserSettings();

  const [preferredEngine, setPreferredEngine] = useState<Engine>("gpt-4o");
  const [searchDefault, setSearchDefault] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (settings) { setPreferredEngine(settings.preferredEngine as Engine); setSearchDefault(settings.searchModeDefault); }
  }, [settings]);

  const handleSave = async () => {
    await updateSettings.mutateAsync({ data: { preferredEngine, searchModeDefault: searchDefault } });
    queryClient.invalidateQueries({ queryKey: getGetUserSettingsQueryKey() });
    setSaved(true);
    toast({ title: "Settings saved", description: "Your preferences have been updated." });
    setTimeout(() => setSaved(false), 2000);
  };

  const handleSignOut = async () => { await signOut(); setLocation("/"); };
  const primaryEngine = ENGINE_CONFIG[preferredEngine];

  return (
    <div className="min-h-[100dvh] bg-black text-white">
      <div className="sticky top-0 z-10 flex items-center gap-3 px-6 py-4 border-b" style={{ borderColor: "rgba(255,255,255,0.08)", background: "rgba(0,0,0,0.9)", backdropFilter: "blur(12px)" }}>
        <button onClick={() => setLocation("/chat")} className="p-1.5 rounded-lg text-white/40 hover:text-white hover:bg-white/10 transition-all"><ArrowLeft className="w-4 h-4" /></button>
        <div className="flex items-center gap-2">
          <BrainCircuit className="w-5 h-5" style={{ color: primaryEngine.color }} />
          <h1 className="text-base font-bold">Settings</h1>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-6 py-8 space-y-6">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass-card rounded-2xl p-6">
          <h2 className="text-xs font-semibold text-white/40 uppercase tracking-wider mb-4">Profile</h2>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              {user?.imageUrl ? <img src={user.imageUrl} alt="avatar" className="w-12 h-12 rounded-full object-cover border border-white/10" /> : <div className="w-12 h-12 rounded-full flex items-center justify-center text-lg font-bold" style={{ background: primaryEngine.color }}>{user?.firstName?.[0] || user?.emailAddresses?.[0]?.emailAddress?.[0] || "U"}</div>}
              <div>
                <p className="font-semibold text-white">{user?.firstName ? `${user.firstName} ${user.lastName || ""}`.trim() : user?.emailAddresses?.[0]?.emailAddress || "User"}</p>
                <p className="text-sm text-white/40">{user?.emailAddresses?.[0]?.emailAddress}</p>
              </div>
            </div>
            <button onClick={handleSignOut} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-white/40 hover:text-red-400 hover:bg-red-500/10 border border-white/8 transition-all"><LogOut className="w-3.5 h-3.5" />Sign out</button>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="rounded-2xl p-5 border" style={{ borderColor: "rgba(16,185,129,0.3)", background: "rgba(16,185,129,0.06)" }}>
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: "rgba(16,185,129,0.2)" }}><Wifi className="w-4 h-4 text-emerald-400" /></div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-0.5">
                <p className="text-sm font-semibold text-emerald-400">All Engines Connected</p>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              </div>
              <p className="text-xs text-white/40">GPT-4o, Claude 3.5, Gemini 2.0, and Perplexity are ready. No API key required.</p>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-4 gap-2">
            {ENGINES.map((eng) => {
              const cfg = ENGINE_CONFIG[eng]; const Icon = cfg.icon;
              return (
                <div key={eng} className="flex flex-col items-center gap-1.5 p-2 rounded-xl" style={{ background: "rgba(255,255,255,0.04)" }}>
                  <Icon className="w-4 h-4" style={{ color: cfg.color }} />
                  <span className="text-[10px] text-white/50">{cfg.label}</span>
                  <CheckCircle className="w-3 h-3 text-emerald-400" />
                </div>
              );
            })}
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass-card rounded-2xl p-6">
          <h2 className="text-xs font-semibold text-white/40 uppercase tracking-wider mb-4">Default Engine</h2>
          <div className="grid grid-cols-2 gap-2">
            {ENGINES.map((eng) => {
              const cfg = ENGINE_CONFIG[eng]; const Icon = cfg.icon; const isSelected = preferredEngine === eng;
              return (
                <button key={eng} onClick={() => setPreferredEngine(eng)} className={cn("flex items-center gap-3 p-3 rounded-xl border text-left transition-all", isSelected ? "border-white/20 bg-white/10" : "border-white/8 bg-white/3 hover:bg-white/5")} style={isSelected ? { boxShadow: `0 0 14px ${cfg.glow}` } : {}}>
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: isSelected ? cfg.glow : "rgba(255,255,255,0.05)" }}><Icon className="w-4 h-4" style={{ color: isSelected ? cfg.color : "rgba(255,255,255,0.4)" }} /></div>
                  <div className="min-w-0 flex-1">
                    <p className={cn("text-sm font-medium truncate", isSelected ? "text-white" : "text-white/50")}>{cfg.label}</p>
                    <p className="text-[10px] text-white/30 truncate">{cfg.desc}</p>
                  </div>
                  {isSelected && <CheckCircle className="w-4 h-4 flex-shrink-0" style={{ color: cfg.color }} />}
                </button>
              );
            })}
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="glass-card rounded-2xl p-6 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-xs font-semibold text-white/40 uppercase tracking-wider mb-1">Search Mode Default</h2>
            <p className="text-xs text-white/30 leading-relaxed">When enabled, new chats start in Search Mode using live web data.</p>
          </div>
          <button onClick={() => setSearchDefault(!searchDefault)} className={cn("relative inline-flex h-6 w-11 items-center rounded-full transition-colors flex-shrink-0", searchDefault ? "bg-cyan-500" : "bg-white/15")}>
            <span className={cn("inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform", searchDefault ? "translate-x-6" : "translate-x-1")} />
          </button>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <Button onClick={handleSave} disabled={updateSettings.isPending || saved} className="w-full h-11 font-semibold border-0" style={{ background: saved ? "rgba(16,185,129,0.15)" : primaryEngine.color, boxShadow: saved ? "none" : `0 0 24px ${primaryEngine.glow}`, color: saved ? "#10b981" : "black" }}>
            {saved ? <span className="flex items-center gap-2"><CheckCircle className="w-4 h-4" /> Saved</span> : <span className="flex items-center gap-2"><Save className="w-4 h-4" />{updateSettings.isPending ? "Saving..." : "Save Preferences"}</span>}
          </Button>
        </motion.div>
      </div>
    </div>
  );
}
