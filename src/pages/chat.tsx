import { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { useUser } from "@clerk/react";
import {
  useListChats,
  useCreateChat,
  useDeleteChat,
  useListMessages,
  useSendMessage,
  getListChatsQueryKey,
  getListMessagesQueryKey,
  getGetChatStatsQueryKey,
  type Engine,
} from "@/lib/api";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Plus, Send, Trash2, Search, BrainCircuit, Settings, ChevronLeft, ChevronRight, Globe } from "lucide-react";
import { SiOpenai, SiAnthropic, SiGoogle, SiPerplexity } from "react-icons/si";
import { cn } from "@/lib/utils";
import { format, isToday, isYesterday, subDays, isAfter } from "date-fns";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";

interface EngineConfig {
  label: string;
  color: string;
  glow: string;
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
  description: string;
}

const ENGINE_CONFIG: Record<Engine, EngineConfig> = {
  "gpt-4o": { label: "GPT-4o", color: "#10b981", glow: "rgba(16,185,129,0.3)", icon: SiOpenai, description: "OpenAI's most capable model" },
  "claude-3-5": { label: "Claude 3.5", color: "#f97316", glow: "rgba(249,115,22,0.3)", icon: SiAnthropic, description: "Anthropic's intelligent assistant" },
  "gemini-2-0": { label: "Gemini 2.0", color: "#3b82f6", glow: "rgba(59,130,246,0.3)", icon: SiGoogle, description: "Google's multimodal AI" },
  "perplexity": { label: "Perplexity", color: "#06b6d4", glow: "rgba(6,182,212,0.3)", icon: SiPerplexity, description: "Real-time web search AI" },
};

const ENGINES: Engine[] = ["gpt-4o", "claude-3-5", "gemini-2-0", "perplexity"];

function groupChatsByDate(chats: any[]) {
  const now = new Date();
  const sevenDaysAgo = subDays(now, 7);
  const today: any[] = [], yesterday: any[] = [], lastWeek: any[] = [], older: any[] = [];
  for (const chat of chats) {
    const d = new Date(chat.updatedAt);
    if (isToday(d)) today.push(chat);
    else if (isYesterday(d)) yesterday.push(chat);
    else if (isAfter(d, sevenDaysAgo)) lastWeek.push(chat);
    else older.push(chat);
  }
  const groups: { label: string; chats: any[] }[] = [];
  if (today.length > 0) groups.push({ label: "Today", chats: today });
  if (yesterday.length > 0) groups.push({ label: "Yesterday", chats: yesterday });
  if (lastWeek.length > 0) groups.push({ label: "Last 7 Days", chats: lastWeek });
  if (older.length > 0) groups.push({ label: "Older", chats: older });
  return groups;
}

function TypewriterText({ content, done }: { content: string; done: boolean }) {
  const [displayed, setDisplayed] = useState(done ? content : "");
  useEffect(() => {
    if (done) { setDisplayed(content); return; }
    setDisplayed(""); let i = 0;
    const interval = setInterval(() => {
      if (i < content.length) { setDisplayed(content.slice(0, i + 1)); i++; }
      else clearInterval(interval);
    }, 8);
    return () => clearInterval(interval);
  }, [content, done]);
  return <span className="whitespace-pre-wrap">{displayed}</span>;
}

function BorderPulse({ active, color }: { active: boolean; color: string }) {
  if (!active) return null;
  return (
    <motion.div
      className="absolute inset-0 rounded-xl pointer-events-none z-10"
      animate={{ boxShadow: [`0 0 0px 0px ${color}`, `0 0 12px 4px ${color}`, `0 0 6px 2px ${color}`, `0 0 16px 6px ${color}`, `0 0 0px 0px ${color}`] }}
      transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
    />
  );
}

export default function ChatPage() {
  const params = useParams<{ chatId?: string }>();
  const chatId = params.chatId ? parseInt(params.chatId) : null;
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { user } = useUser();
  const { toast } = useToast();

  const [selectedEngine, setSelectedEngine] = useState<Engine>("gpt-4o");
  const [searchMode, setSearchMode] = useState(false);
  const [inputValue, setInputValue] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [lastMessageIndex, setLastMessageIndex] = useState(-1);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const { data: chats = [] } = useListChats();
  const { data: messages = [] } = useListMessages(chatId!, { query: { enabled: chatId !== null } });
  const createChat = useCreateChat();
  const deleteChat = useDeleteChat();
  const sendMessage = useSendMessage();

  const currentChat = chats.find((c) => c.id === chatId);
  const engineConfig = ENGINE_CONFIG[selectedEngine];

  useEffect(() => {
    if (currentChat) { setSelectedEngine(currentChat.engine as Engine); setSearchMode(currentChat.searchMode); }
  }, [currentChat?.id]);

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages.length]);

  const handleNewChat = useCallback(async () => {
    const chat = await createChat.mutateAsync({ data: { engine: selectedEngine, searchMode } });
    queryClient.invalidateQueries({ queryKey: getListChatsQueryKey() });
    setLocation(`/chat/${chat.id}`);
  }, [selectedEngine, searchMode, createChat, queryClient, setLocation]);

  const handleDeleteChat = useCallback(async (id: number, e: React.MouseEvent) => {
    e.stopPropagation(); e.preventDefault();
    await deleteChat.mutateAsync({ id });
    queryClient.invalidateQueries({ queryKey: getListChatsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetChatStatsQueryKey() });
    if (chatId === id) setLocation("/chat");
  }, [deleteChat, queryClient, chatId, setLocation]);

  const handleSend = useCallback(async () => {
    const content = inputValue.trim();
    if (!content || sendMessage.isPending) return;
    let activeChatId = chatId;
    if (!activeChatId) {
      const newChat = await createChat.mutateAsync({ data: { engine: selectedEngine, searchMode, title: content.slice(0, 60) } });
      queryClient.invalidateQueries({ queryKey: getListChatsQueryKey() });
      activeChatId = newChat.id;
      setLocation(`/chat/${newChat.id}`);
    }
    setInputValue("");
    setLastMessageIndex(messages.length + 1);
    await sendMessage.mutateAsync({ id: activeChatId, data: { content, engine: selectedEngine, searchMode } });
    queryClient.invalidateQueries({ queryKey: getListMessagesQueryKey(activeChatId) });
    queryClient.invalidateQueries({ queryKey: getListChatsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetChatStatsQueryKey() });
  }, [inputValue, chatId, selectedEngine, searchMode, sendMessage, createChat, messages.length, queryClient, setLocation]);

  const handleKeyDown = (e: React.KeyboardEvent) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); } };
  const chatGroups = groupChatsByDate(chats);
  const accentColor = ENGINE_CONFIG[selectedEngine].color;
  const accentGlow = ENGINE_CONFIG[selectedEngine].glow;

  return (
    <div className="flex h-[100dvh] w-full bg-black overflow-hidden">
      {/* Sidebar */}
      <motion.div animate={{ width: sidebarOpen ? 260 : 0 }} className="relative flex-shrink-0 overflow-hidden" transition={{ duration: 0.2, ease: "easeInOut" }}>
        <div className="h-full w-[260px] flex flex-col border-r" style={{ borderColor: "rgba(255,255,255,0.08)", background: "hsl(0 0% 4%)" }}>
          <div className="flex items-center justify-between p-4 border-b" style={{ borderColor: "rgba(255,255,255,0.08)" }}>
            <div className="flex items-center gap-2">
              <BrainCircuit className="w-5 h-5" style={{ color: accentColor }} />
              <span className="font-bold text-base tracking-tight text-white">OpenBrain</span>
            </div>
          </div>
          <div className="p-3">
            <Button onClick={handleNewChat} className="w-full justify-start gap-2 text-sm font-medium rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 text-white transition-all" variant="ghost" data-testid="button-new-chat">
              <Plus className="w-4 h-4" /> New Chat
            </Button>
          </div>
          <ScrollArea className="flex-1 px-2">
            <AnimatePresence>
              {chatGroups.map((group) => (
                <div key={group.label} className="mb-3">
                  <p className="text-xs font-medium text-white/30 uppercase tracking-wider px-2 py-1">{group.label}</p>
                  {group.chats.map((chat) => {
                    const cfg = ENGINE_CONFIG[chat.engine as Engine];
                    const isActive = chat.id === chatId;
                    return (
                      <motion.div key={chat.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} className="relative group">
                        <button onClick={() => setLocation(`/chat/${chat.id}`)} className={cn("w-full text-left px-2 py-2 rounded-lg text-sm transition-all flex items-center gap-2 relative", isActive ? "bg-white/10 text-white" : "text-white/60 hover:bg-white/5 hover:text-white")} style={isActive ? { boxShadow: `inset 2px 0 0 ${cfg?.color || accentColor}` } : {}}>
                          {cfg && <cfg.icon className="w-3 h-3 flex-shrink-0" style={{ color: cfg.color }} />}
                          <span className="truncate flex-1 text-xs">{chat.title}</span>
                        </button>
                        <button onClick={(e) => handleDeleteChat(chat.id, e)} className="absolute right-1 top-1/2 -translate-y-1/2 p-1 rounded opacity-0 group-hover:opacity-100 transition-opacity text-white/30 hover:text-red-400">
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </motion.div>
                    );
                  })}
                </div>
              ))}
            </AnimatePresence>
            {chats.length === 0 && <p className="text-xs text-white/20 text-center py-6 px-4">No chats yet. Start a conversation above.</p>}
          </ScrollArea>
          <div className="p-3 border-t flex items-center justify-between" style={{ borderColor: "rgba(255,255,255,0.08)" }}>
            <div className="flex items-center gap-2 min-w-0">
              {user?.imageUrl ? (
                <img src={user.imageUrl} alt="avatar" className="w-7 h-7 rounded-full object-cover border border-white/10" />
              ) : (
                <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white" style={{ background: accentColor }}>
                  {user?.firstName?.[0] || user?.emailAddresses?.[0]?.emailAddress?.[0] || "U"}
                </div>
              )}
              <span className="text-xs text-white/60 truncate">{user?.firstName || user?.emailAddresses?.[0]?.emailAddress || "User"}</span>
            </div>
            <Link href="/settings"><button className="p-1.5 rounded-lg text-white/40 hover:text-white hover:bg-white/10 transition-all"><Settings className="w-4 h-4" /></button></Link>
          </div>
        </div>
      </motion.div>

      {/* Sidebar Toggle */}
      <button onClick={() => setSidebarOpen(!sidebarOpen)} className="absolute top-1/2 -translate-y-1/2 z-50 w-5 h-10 flex items-center justify-center text-white/30 hover:text-white transition-all" style={{ left: sidebarOpen ? "244px" : "0px" }}>
        {sidebarOpen ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
      </button>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0 h-full">
        {/* Top Bar */}
        <div className="flex items-center gap-3 px-4 py-3 border-b flex-shrink-0" style={{ borderColor: "rgba(255,255,255,0.08)", background: "rgba(0,0,0,0.8)" }}>
          <div className="flex items-center gap-1 rounded-xl border border-white/10 p-1 bg-white/5">
            {ENGINES.map((eng) => {
              const cfg = ENGINE_CONFIG[eng];
              const Icon = cfg.icon;
              const isSelected = selectedEngine === eng;
              return (
                <button key={eng} onClick={() => { setSelectedEngine(eng); if (eng === "perplexity") setSearchMode(true); else setSearchMode(false); }} className={cn("flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all", isSelected ? "text-white" : "text-white/40 hover:text-white/70")} style={isSelected ? { background: cfg.glow, color: cfg.color, boxShadow: `0 0 12px ${cfg.glow}` } : {}}>
                  <Icon className="w-3.5 h-3.5" /><span className="hidden sm:inline">{cfg.label}</span>
                </button>
              );
            })}
          </div>
          <button onClick={() => setSearchMode(!searchMode)} className={cn("flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-all", searchMode ? "border-cyan-500/50 text-cyan-400 bg-cyan-500/10" : "border-white/10 text-white/40 hover:text-white/70")}>
            {searchMode ? <Globe className="w-3.5 h-3.5" /> : <Search className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{searchMode ? "Search ON" : "Search"}</span>
          </button>
          <div className="flex-1" />
          {currentChat && <span className="text-xs text-white/30 truncate max-w-[200px]">{currentChat.title}</span>}
        </div>

        {/* Messages */}
        <ScrollArea className="flex-1 px-4 py-4">
          {!chatId ? (
            <div className="h-full flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
                <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto" style={{ background: engineConfig.glow, boxShadow: `0 0 30px ${engineConfig.glow}` }}>
                  <engineConfig.icon className="w-8 h-8" style={{ color: engineConfig.color }} />
                </div>
                <h2 className="text-2xl font-bold text-white">How can I help you today?</h2>
                <p className="text-white/40 text-sm max-w-sm">{searchMode ? "Search mode is ON — I'll use real-time web data to answer your questions." : `You're chatting with ${engineConfig.label}. ${engineConfig.description}.`}</p>
                <div className="flex flex-wrap gap-2 justify-center mt-4">
                  {["Explain quantum computing", "Write a Python script", "What happened today?", "Draft an email"].map((prompt) => (
                    <button key={prompt} onClick={() => setInputValue(prompt)} className="px-3 py-1.5 rounded-lg text-xs border border-white/10 bg-white/5 text-white/60 hover:text-white hover:bg-white/10 transition-all">{prompt}</button>
                  ))}
                </div>
              </motion.div>
            </div>
          ) : (
            <div className="max-w-3xl mx-auto space-y-4 pb-4">
              <AnimatePresence>
                {messages.map((msg, i) => {
                  const isUser = msg.role === "user";
                  const msgEngine = (msg.engine as Engine) || selectedEngine;
                  const cfg = ENGINE_CONFIG[msgEngine] || engineConfig;
                  const isLastAssistant = !isUser && i === messages.length - 1;
                  const isNew = i >= lastMessageIndex && isLastAssistant;
                  return (
                    <motion.div key={msg.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className={cn("flex gap-3", isUser ? "justify-end" : "justify-start")}>
                      {!isUser && <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 mt-1" style={{ background: cfg.glow }}><cfg.icon className="w-4 h-4" style={{ color: cfg.color }} /></div>}
                      <div className={cn("max-w-[80%] rounded-xl px-4 py-3 text-sm leading-relaxed", isUser ? "bg-white/10 text-white border border-white/10 rounded-br-sm" : "bg-white/5 text-white/90 border border-white/8 rounded-bl-sm")}>
                        {isUser ? <span className="whitespace-pre-wrap">{msg.content}</span> : <TypewriterText content={msg.content} done={!isNew} />}
                        <div className="mt-1 text-right"><span className="text-white/20 text-[10px]">{format(new Date(msg.createdAt), "HH:mm")}</span></div>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
              {sendMessage.isPending && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-3 justify-start">
                  <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: engineConfig.glow }}><engineConfig.icon className="w-4 h-4" style={{ color: engineConfig.color }} /></div>
                  <div className="bg-white/5 border border-white/8 rounded-xl rounded-bl-sm px-4 py-3">
                    <div className="flex items-center gap-1">
                      {[0, 1, 2].map((i) => (<motion.div key={i} className="w-1.5 h-1.5 rounded-full bg-white/40" animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2 }} />))}
                    </div>
                  </div>
                </motion.div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </ScrollArea>

        {/* Input Area */}
        <div className="p-4 flex-shrink-0" style={{ background: "rgba(0,0,0,0.8)" }}>
          <div className="max-w-3xl mx-auto relative">
            <BorderPulse active={sendMessage.isPending} color={accentColor} />
            <div className="relative rounded-xl border transition-all duration-300" style={{ borderColor: sendMessage.isPending ? accentColor : "rgba(255,255,255,0.12)", boxShadow: sendMessage.isPending ? `0 0 20px ${accentGlow}` : "none", background: "rgba(255,255,255,0.04)" }}>
              <Textarea ref={textareaRef} value={inputValue} onChange={(e) => setInputValue(e.target.value)} onKeyDown={handleKeyDown} placeholder={`Message ${engineConfig.label}...`} className="min-h-[52px] max-h-[200px] resize-none bg-transparent border-0 text-white placeholder:text-white/25 text-sm focus-visible:ring-0 focus-visible:ring-offset-0 pr-12 py-3.5" data-testid="input-message" rows={1} />
              <button onClick={handleSend} disabled={!inputValue.trim() || sendMessage.isPending} className="absolute right-3 bottom-3 w-8 h-8 rounded-lg flex items-center justify-center transition-all disabled:opacity-30" style={{ background: inputValue.trim() ? accentColor : "rgba(255,255,255,0.1)" }} data-testid="button-send">
                <Send className="w-4 h-4 text-black" />
              </button>
            </div>
            <p className="text-center text-[10px] text-white/15 mt-2">Press Enter to send · Shift+Enter for new line</p>
          </div>
        </div>
      </div>
    </div>
  );
}
