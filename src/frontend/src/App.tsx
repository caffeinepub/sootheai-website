import { Progress } from "@/components/ui/progress";
import { Toaster } from "@/components/ui/sonner";
import { Textarea } from "@/components/ui/textarea";
import {
  AlertCircle,
  BookOpen,
  Bookmark,
  Bot,
  Brain,
  Briefcase,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock,
  Download,
  Github,
  GraduationCap,
  Heart,
  Info,
  LifeBuoy,
  Lock,
  LogIn,
  LogOut,
  Mail,
  Menu,
  MessageCircleHeart,
  MessageSquare,
  Mic,
  Moon,
  Plus,
  Search,
  Send,
  Share2,
  Shield,
  ShieldCheck,
  SmilePlus,
  Sparkles,
  Star,
  Sun,
  Trash2,
  TrendingUp,
  Twitter,
  Upload,
  User,
  UserPlus,
  X,
  Zap,
} from "lucide-react";
import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { toast } from "sonner";
import { useActor } from "./hooks/useActor";
import SootheAISellableWebsite from "./pages/SootheAISellableWebsite";

// ─── Constants ────────────────────────────────────────────────────────────────
const APP_KEY = "sootheai_pro_v3";
const VERSION = "3.0.0";
const FREE_MSG_LIMIT = 150;
const USAGE_KEY = "sootheai_message_count";
const SUBSCRIBED_KEY = "sootheai_subscribed";
const MAX_SESSIONS = 100;
const MAX_MESSAGES_PER_SESSION = 200;
const AUTO_SAVE_DEBOUNCE = 1000;

const JOURNAL_KEY = "sootheai_journal_v1";

type ChatMode = "general" | "student" | "employee" | "therapy";

const modeStarterPrompts: Record<ChatMode, string[]> = {
  general: [
    "I feel stuck and unmotivated lately.",
    "I had a fight with my friend and I don't know what to say.",
    "I'm overthinking my future and feeling anxious.",
    "I feel lonely even when people are around me.",
    "Work stress is overwhelming me.",
    "I don't know how to set boundaries.",
    "I'm struggling with self-doubt.",
    "I feel burned out and exhausted.",
  ],
  student: [
    "I'm overwhelmed with exams.",
    "I can't focus on studying.",
    "I'm burnt out from school.",
    "Managing exam anxiety.",
    "Imposter syndrome at university.",
    "Struggling with deadlines.",
    "Feeling pressure from my parents.",
    "I can't keep up with my coursework.",
  ],
  employee: [
    "I'm burnt out at work.",
    "Work-life balance struggles.",
    "Dealing with workplace stress.",
    "Deadline pressure is overwhelming me.",
    "My manager doesn't appreciate me.",
    "I feel like I'm always behind.",
    "Toxic workplace dynamics.",
    "I'm scared to speak up at work.",
  ],
  therapy: [
    "I want to reflect on my emotions.",
    "Help me with CBT exercises.",
    "Guide me through breathing.",
    "Exploring my thought patterns.",
    "I want to understand my triggers.",
    "Help me practice mindfulness.",
    "I need to work through a difficult memory.",
    "Talk me through grounding techniques.",
  ],
};

const modeMeta: Record<
  ChatMode,
  { label: string; description: string; systemContext: string }
> = {
  general: {
    label: "General",
    description: "General emotional support",
    systemContext:
      "You are SootheAI, a compassionate emotional wellness companion. Provide empathetic, structured support.",
  },
  student: {
    label: "Student",
    description: "Student stress support",
    systemContext:
      "You are SootheAI, supporting a student dealing with academic stress, exam pressure, or burnout. Offer empathetic guidance tailored to student challenges like deadlines, focus, and academic anxiety.",
  },
  employee: {
    label: "Employee",
    description: "Employee mental wellness",
    systemContext:
      "You are SootheAI, supporting a professional dealing with workplace stress, burnout, or work-life balance issues. Offer empathetic guidance for workplace mental health and professional wellbeing.",
  },
  therapy: {
    label: "Therapy",
    description: "Therapy assistant mode",
    systemContext:
      "You are SootheAI, acting as a supportive therapy assistant. Guide the user through CBT-inspired reflection, breathing exercises, mindfulness practices, and structured emotional exploration. Always recommend professional therapy for clinical concerns.",
  },
};

interface JournalEntry {
  id: string;
  text: string;
  aiResponse: string;
  mood: string;
  timestamp: string;
}

const _starterPrompts = [
  "I feel stuck and unmotivated lately.",
  "I had a fight with my friend and I don't know what to say.",
  "I'm overthinking my future and feeling anxious.",
  "I feel lonely even when people are around me.",
  "Work stress is overwhelming me.",
  "I don't know how to set boundaries.",
  "I'm struggling with self-doubt.",
  "I feel burned out and exhausted.",
];

const moodColors: Record<string, string> = {
  Anxious: "from-orange-400 to-red-400",
  Low: "from-blue-400 to-indigo-500",
  Lonely: "from-slate-400 to-slate-500",
  Conflicted: "from-amber-400 to-yellow-400",
  Frustrated: "from-red-400 to-pink-500",
  Exhausted: "from-gray-400 to-slate-500",
  Reflective: "from-violet-400 to-purple-500",
  Welcome: "from-violet-400 to-sky-400",
};

const wellnessTips = [
  "Take 3 slow breaths before responding to stress.",
  "Name your emotion out loud — it reduces intensity.",
  "Progress over perfection, always.",
  "Rest is productive. Recovery is a skill.",
  "One small step forward still counts.",
];

// ─── Utilities ────────────────────────────────────────────────────────────────
function uid(): string {
  return `${Math.random().toString(36).slice(2)}${Date.now().toString(36)}${performance.now().toString(36).replace(".", "")}`;
}

function nowLabel(): string {
  return new Date().toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

function detectMood(text: string): string {
  const t = text.toLowerCase();
  const patterns: Array<{ test: RegExp; mood: string }> = [
    {
      test: /(anxious|anxiety|overthinking|worry|future|panic|stress)/,
      mood: "Anxious",
    },
    { test: /(sad|cry|hurt|down|empty|depressed|grieving|loss)/, mood: "Low" },
    {
      test: /(lonely|alone|ignored|isolated|disconnected)/,
      mood: "Lonely",
    },
    {
      test: /(fight|argument|conflict|friend|relationship|betrayed|drama)/,
      mood: "Conflicted",
    },
    {
      test: /(angry|mad|frustrated|annoyed|raging|furious)/,
      mood: "Frustrated",
    },
    {
      test: /(tired|exhausted|burnout|overwhelmed|drained|burned out)/,
      mood: "Exhausted",
    },
  ];
  for (const { test, mood } of patterns) {
    if (test.test(t)) return mood;
  }
  return "Reflective";
}

// ─── Response Templates ───────────────────────────────────────────────────────
const _responseTemplates: Record<
  string,
  { theme: string; replies: string[]; steps: string[] }
> = {
  welcome: {
    theme: "Welcome",
    replies: [
      "You don't need perfect words. Just start with what happened, how you feel, and what you'd like to improve.",
      "I'm here to help you think clearly. What's weighing on your mind right now?",
      "No judgment, just clarity. Share what's happening and how it's making you feel.",
    ],
    steps: ["What happened?", "How do you feel?", "What do you want?"],
  },
  anxious: {
    theme: "Anxiety / Overthinking",
    replies: [
      "Anxiety often comes from trying to control the uncontrollable. Focus on what you can influence today.",
      "Your mind is protecting you, but overthinking creates more fear than clarity. Let's break it down.",
      "Future worries feel real now, but most never happen. What can you control in the next 24 hours?",
    ],
    steps: [
      "Name your specific fear in one sentence.",
      "List what you can control today.",
      "Take 1 small action right now.",
    ],
  },
  low: {
    theme: "Sadness / Emotional Pain",
    replies: [
      "Sadness is often a signal that something meaningful needs care. You don't have to force yourself to feel okay.",
      "When things feel heavy, the first step is reducing pressure — not solving everything at once.",
      "It's okay to not be okay. What's the one thing hurting most right now?",
    ],
    steps: [
      "Name what is hurting most right now.",
      "Remove one source of pressure for today.",
      "Choose one grounding action: water, walking, journaling, or rest.",
    ],
  },
  lonely: {
    theme: "Loneliness",
    replies: [
      "Feeling lonely doesn't always mean nobody cares. Often it means your need for deeper connection isn't being met.",
      "Loneliness signals a gap between the connection you need and what you currently have. That's fixable.",
      "The most effective step out of loneliness is intentional connection — not silent waiting for others to notice.",
    ],
    steps: [
      "Reach out to one trusted person honestly today.",
      "Ask for a real conversation, not just small talk.",
      "Plan one voice or in-person interaction this week.",
    ],
  },
  conflicted: {
    theme: "Conflict / Hurt",
    replies: [
      "Conflict grows when both people focus on being right instead of being understood. Start with impact, not blame.",
      "A hurt that goes unexpressed becomes resentment. Naming it clearly is the first step to resolving it.",
      "Most conflicts aren't about the event itself — they're about a need that wasn't acknowledged.",
    ],
    steps: [
      "State what happened without exaggeration.",
      "Explain how it affected you using calm language.",
      "Ask for one constructive next step.",
    ],
  },
  frustrated: {
    theme: "Anger / Frustration",
    replies: [
      "Anger often points to a boundary, expectation, or need that feels violated. Identifying it reduces its power.",
      "The useful move is to slow the reaction, identify the trigger, and respond in a way that protects your goals.",
      "Your frustration is valid data — it's telling you something important. What boundary was crossed?",
    ],
    steps: [
      "Pause before replying or deciding anything important.",
      "Identify what boundary or expectation was crossed.",
      "Choose a response that is firm and clear, not impulsive.",
    ],
  },
  exhausted: {
    theme: "Burnout / Exhaustion",
    replies: [
      "Exhaustion is your nervous system signaling that the pace is unsustainable. This needs rest, not more pushing.",
      "Burnout doesn't come from working hard — it comes from working without recovery. What can you let go of today?",
      "When you're depleted, clarity goes first. Rest isn't laziness — it's maintenance for your most important tool.",
    ],
    steps: [
      "Identify one thing you can cancel or postpone today.",
      "Schedule at least 20 minutes of uninterrupted rest.",
      "Name one boundary you need to protect this week.",
    ],
  },
  general: {
    theme: "General Emotional Stress",
    replies: [
      "When emotions feel heavy, clarity usually comes from structure. Separate the facts from your feelings.",
      "You don't have to solve everything right now. What's the single most pressing thing you can address today?",
      "Confusion is often just several things piled together. Let's untangle them one at a time.",
    ],
    steps: [
      "List the facts without interpretation.",
      "Name one or two emotions honestly.",
      "Choose the smallest useful next action.",
    ],
  },
};

// ─── Types ────────────────────────────────────────────────────────────────────
interface Message {
  id: string;
  role: "user" | "assistant";
  text: string;
  time: string;
  read?: boolean;
  theme?: string;
  steps?: string[];
}
interface Session {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  mood: string;
  messageCount: number;
  starred: boolean;
  messages: Message[];
}
interface AppUser {
  id: string;
  name: string;
  email: string;
}
interface StoredUser extends AppUser {
  password: string;
}
interface AppState {
  currentUser: AppUser | null;
  users: StoredUser[];
  sessions: Session[];
  activeSessionId: string | null;
  anonymousMode: boolean;
  settings: {
    theme: "dark" | "light";
    notifications: boolean;
    autoSave: boolean;
  };
  stats: { totalSessions: number; totalMessages: number };
  version: string;
}

function createMessage(
  role: "user" | "assistant",
  text: string,
  meta: Partial<Message> = {},
): Message {
  return {
    id: uid(),
    role,
    text: text.trim(),
    time: nowLabel(),
    read: role === "assistant",
    ...meta,
  };
}

function createSession(title = "New Reflection"): Session {
  return {
    id: uid(),
    title: title.length > 50 ? `${title.slice(0, 47)}...` : title,
    createdAt: nowLabel(),
    updatedAt: nowLabel(),
    mood: "Reflective",
    messageCount: 1,
    starred: false,
    messages: [
      createMessage(
        "assistant",
        "👋 Hi! I'm SootheAI. Share what's on your mind — no judgment, just clear thinking. What happened? How do you feel? What do you want?",
        {
          theme: "Welcome",
          steps: ["What happened?", "How do you feel?", "What do you want?"],
        },
      ),
    ],
  };
}

const DEFAULT_STATE: AppState = {
  currentUser: null,
  users: [],
  sessions: [createSession("Welcome to SootheAI ✨")],
  activeSessionId: null,
  anonymousMode: false,
  settings: { theme: "dark", notifications: true, autoSave: true },
  stats: { totalSessions: 1, totalMessages: 1 },
  version: VERSION,
};

// ─── useLocalStorage Hook ─────────────────────────────────────────────────────
function useLocalStorage(
  key: string,
  initialValue: AppState,
): [AppState, (newValue: AppState | ((prev: AppState) => AppState)) => void] {
  const [value, setValueInternal] = useState<AppState>(() => {
    try {
      const item = localStorage.getItem(key);
      if (item) {
        const parsed = JSON.parse(item) as AppState;
        if (parsed.version !== VERSION) {
          console.log(`Migrating data to v${VERSION}`);
          return { ...initialValue, ...parsed, version: VERSION };
        }
        return parsed;
      }
    } catch (e) {
      console.error("Storage load error:", e);
    }
    return initialValue;
  });

  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const save = useCallback(
    (newValueOrUpdater: AppState | ((prev: AppState) => AppState)) => {
      setValueInternal((prev) => {
        const newValue =
          typeof newValueOrUpdater === "function"
            ? newValueOrUpdater(prev)
            : newValueOrUpdater;

        if (timeoutRef.current) clearTimeout(timeoutRef.current);

        timeoutRef.current = setTimeout(() => {
          try {
            const cleaned: AppState = {
              ...newValue,
              version: VERSION,
              sessions: (newValue.sessions || [])
                .map((s) => ({
                  ...s,
                  messages: s.messages.slice(-MAX_MESSAGES_PER_SESSION),
                }))
                .slice(0, MAX_SESSIONS),
            };
            localStorage.setItem(key, JSON.stringify(cleaned));
          } catch (e) {
            console.error("Storage save error:", e);
            try {
              sessionStorage.setItem(key, JSON.stringify(newValue));
            } catch {
              /* noop */
            }
          }
        }, AUTO_SAVE_DEBOUNCE);

        return newValue;
      });
    },
    [key],
  );

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  return [value, save];
}

// ─── Error Boundary ───────────────────────────────────────────────────────────
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error("App Error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-gradient-to-br from-red-900/50 to-slate-900 flex items-center justify-center p-8">
          <div className="max-w-md text-center space-y-6">
            <AlertCircle className="h-24 w-24 text-red-400 mx-auto" />
            <div>
              <h1 className="text-3xl font-black text-white mb-2">
                Something went wrong
              </h1>
              <p className="text-slate-400">
                We’ve encountered an unexpected error.
              </p>
            </div>
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="w-full bg-gradient-to-r from-emerald-500 to-teal-600 rounded-2xl py-4 font-bold text-lg text-white shadow-xl hover:shadow-2xl transition-all"
              >
                Reload App
              </button>
              <button
                type="button"
                onClick={() => {
                  window.location.href = "/";
                }}
                className="w-full border border-white/20 bg-white/5 rounded-2xl py-4 font-semibold text-white hover:bg-white/10 transition-all"
              >
                Go Home
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function SootheAIWebsite() {
  // ─── State (exact names from spec) ──────────────────────────────────────
  const [mobileOpen, setMobileOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showTips, setShowTips] = useState(true);
  const [chatMode, setChatMode] = useState<ChatMode>("general");
  const [activeView, setActiveView] = useState<"chat" | "journal">("chat");
  const [journalText, setJournalText] = useState("");
  const [journalSearch, setJournalSearch] = useState("");
  const [isJournalLoading, setIsJournalLoading] = useState(false);
  const [journals, setJournals] = useState<JournalEntry[]>(() => {
    try {
      const stored = localStorage.getItem(JOURNAL_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });
  const [msgCount, setMsgCount] = useState<number>(() =>
    Number.parseInt(localStorage.getItem(USAGE_KEY) ?? "0", 10),
  );
  const [isSubscribed, setIsSubscribed] = useState<boolean>(
    () => localStorage.getItem(SUBSCRIBED_KEY) === "true",
  );
  const [showPaywall, setShowPaywall] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [isUpgrading, setIsUpgrading] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  // Auth form fields
  const [authName, setAuthName] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authError, setAuthError] = useState("");

  // ─── Refs ───────────────────────────────────────────────────────────────
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const productRef = useRef<HTMLDivElement>(null);

  // ─── Actor ──────────────────────────────────────────────────────────────
  const { actor } = useActor();

  // ─── Storage ────────────────────────────────────────────────────────────
  const [appState, setAppState] = useLocalStorage(APP_KEY, DEFAULT_STATE);

  // ─── PWA Service Worker Registration ────────────────────────────────
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(console.error);
    }
  }, []);

  // ─── Payment URL Handling ────────────────────────────────────────────
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("payment") === "success") {
      localStorage.setItem(SUBSCRIBED_KEY, "true");
      setIsSubscribed(true);
      toast.success("Welcome to SootheAI Pro! Unlimited messages unlocked. 🎉");
      params.delete("payment");
      const newUrl =
        window.location.pathname +
        (params.toString() ? `?${params.toString()}` : "");
      window.history.replaceState({}, "", newUrl);
    } else if (params.get("payment") === "cancelled") {
      toast.info("Payment cancelled. You can upgrade anytime.");
      params.delete("payment");
      const newUrl =
        window.location.pathname +
        (params.toString() ? `?${params.toString()}` : "");
      window.history.replaceState({}, "", newUrl);
    }
  }, []);

  // Scroll chat to bottom
  // biome-ignore lint/correctness/useExhaustiveDependencies: intentional scroll trigger
  useLayoutEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [appState.activeSessionId, isLoading]);

  // ─── Derived State ──────────────────────────────────────────────────────
  const resolvedActiveId = useMemo(
    () => appState.activeSessionId || appState.sessions[0]?.id || null,
    [appState.activeSessionId, appState.sessions],
  );

  const activeSession = useMemo(
    () => appState.sessions.find((s) => s.id === resolvedActiveId) ?? null,
    [appState.sessions, resolvedActiveId],
  );

  const moodSummary = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const s of appState.sessions) {
      counts[s.mood] = (counts[s.mood] ?? 0) + 1;
    }
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [appState.sessions]);

  const totalMessages = useMemo(
    () => appState.sessions.reduce((acc, s) => acc + s.messages.length, 0),
    [appState.sessions],
  );

  const tipIndex = useMemo(
    () => appState.sessions.length % wellnessTips.length,
    [appState.sessions.length],
  );

  const filteredSessions = useMemo(
    () =>
      appState.sessions.filter(
        (s) =>
          s.title.toLowerCase().includes(search.toLowerCase()) ||
          s.mood.toLowerCase().includes(search.toLowerCase()),
      ),
    [appState.sessions, search],
  );

  const isDark = theme === "dark";
  const currentYear = new Date().getFullYear();

  // ─── Handlers (exact names from spec) ───────────────────────────────
  const setActiveSession = useCallback(
    (id: string) => {
      setAppState((prev) => ({ ...prev, activeSessionId: id }));
      setSearch("");
    },
    [setAppState],
  );

  const createNewSession = useCallback(
    (title = "New Reflection") => {
      const s = createSession(title);
      setAppState((prev) => ({
        ...prev,
        sessions: [s, ...prev.sessions],
        activeSessionId: s.id,
        stats: {
          ...prev.stats,
          totalSessions: prev.stats.totalSessions + 1,
        },
      }));
      setMessage("");
    },
    [setAppState],
  );

  const deleteSession = useCallback(
    (id: string) => {
      if (appState.sessions.length <= 1) return;
      if (!confirm("Delete this session? This action cannot be undone."))
        return;
      setAppState((prev) => {
        const sessions = prev.sessions.filter((s) => s.id !== id);
        const activeSessionId =
          prev.activeSessionId === id
            ? (sessions[0]?.id ?? null)
            : prev.activeSessionId;
        return { ...prev, sessions, activeSessionId };
      });
    },
    [appState.sessions.length, setAppState],
  );

  const toggleStar = useCallback(
    (id: string) => {
      setAppState((prev) => ({
        ...prev,
        sessions: prev.sessions.map((s) =>
          s.id === id ? { ...s, starred: !s.starred } : s,
        ),
      }));
    },
    [setAppState],
  );

  const exportData = useCallback(() => {
    const data = JSON.stringify(appState, null, 2);
    const blob = new Blob([data], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sootheai-export-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [appState]);

  const importData = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const data = JSON.parse(event.target?.result as string) as {
            sessions?: Session[];
          };
          if (confirm(`Import ${data.sessions?.length ?? 0} sessions?`)) {
            setAppState((prev) => ({
              ...prev,
              sessions: [...(data.sessions ?? []), ...prev.sessions].slice(
                0,
                MAX_SESSIONS,
              ),
            }));
          }
        } catch {
          alert("Invalid file format");
        }
        if (fileInputRef.current) fileInputRef.current.value = "";
      };
      reader.readAsText(file);
    },
    [setAppState],
  );

  const submitMessage = useCallback(
    async (customText?: string) => {
      const text = (customText ?? message).trim();
      if (!text || !resolvedActiveId || isLoading) return;

      // Check free message limit
      if (!isSubscribed && msgCount >= FREE_MSG_LIMIT) {
        setShowPaywall(true);
        return;
      }

      setIsLoading(true);
      const userMsg = createMessage("user", text);
      if (!customText) setMessage("");

      // Optimistic UI update
      setAppState((prev) => ({
        ...prev,
        sessions: prev.sessions.map((s) => {
          if (s.id !== resolvedActiveId) return s;
          const isFirst =
            s.messages.filter((m) => m.role === "user").length === 0;
          return {
            ...s,
            title: isFirst ? `${text.slice(0, 40)}...` : s.title,
            updatedAt: nowLabel(),
            messages: [...s.messages, userMsg],
          };
        }),
      }));

      // Call OpenAI via backend canister
      const modePrefix =
        chatMode !== "general"
          ? `[Mode: ${modeMeta[chatMode].label}] ${modeMeta[chatMode].systemContext}\n\nUser message: `
          : "";
      const textWithMode = modePrefix ? modePrefix + text : text;
      const aiReply = actor
        ? await (actor as any).sendMessage(textWithMode)
        : "I'm not connected yet. Please try again in a moment.";
      const detectedMood = detectMood(text);
      const aiMsg = createMessage("assistant", aiReply);

      setAppState((prev) => ({
        ...prev,
        sessions: prev.sessions.map((s) =>
          s.id === resolvedActiveId
            ? {
                ...s,
                mood: detectedMood,
                updatedAt: nowLabel(),
                messageCount: s.messages.length + 1,
                messages: [...s.messages, aiMsg],
              }
            : s,
        ),
        stats: {
          ...prev.stats,
          totalMessages: prev.stats.totalMessages + 1,
        },
      }));

      // Increment usage counter
      if (!isSubscribed) {
        const newCount = msgCount + 1;
        setMsgCount(newCount);
        localStorage.setItem(USAGE_KEY, String(newCount));
        if (newCount >= FREE_MSG_LIMIT) {
          setShowPaywall(true);
        }
      }

      setIsLoading(false);
    },
    [
      message,
      resolvedActiveId,
      isLoading,
      setAppState,
      actor,
      isSubscribed,
      msgCount,
      chatMode,
    ],
  );

  const submitJournalEntry = useCallback(async () => {
    const text = journalText.trim();
    if (!text || isJournalLoading) return;

    if (!isSubscribed && msgCount >= FREE_MSG_LIMIT) {
      setShowPaywall(true);
      return;
    }

    setIsJournalLoading(true);
    const mood = detectMood(text);
    const journalPrompt = `The user just wrote this journal entry. Please respond with a short (2-3 sentences), reflective, empathetic insight that validates their feelings and offers a gentle perspective.\n\nJournal entry: ${text}`;

    const aiResponse = actor
      ? await (actor as any).sendMessage(journalPrompt)
      : "Thank you for sharing this reflection. Writing about your experiences is a powerful step toward self-awareness and healing.";

    if (!isSubscribed) {
      const newCount = msgCount + 1;
      setMsgCount(newCount);
      localStorage.setItem(USAGE_KEY, String(newCount));
      if (newCount >= FREE_MSG_LIMIT) setShowPaywall(true);
    }

    const entry: JournalEntry = {
      id: uid(),
      text,
      aiResponse,
      mood,
      timestamp: nowLabel(),
    };

    setJournals((prev) => {
      const updated = [entry, ...prev];
      localStorage.setItem(JOURNAL_KEY, JSON.stringify(updated));
      return updated;
    });
    setJournalText("");
    setIsJournalLoading(false);
    toast.success("Journal entry saved!");
  }, [journalText, isJournalLoading, isSubscribed, msgCount, actor]);

  const handleAuth = useCallback(() => {
    setAuthError("");
    if (authMode === "signup") {
      if (!authName.trim() || !authEmail.trim() || !authPassword.trim()) {
        setAuthError("Please fill in all fields.");
        return;
      }
      const newUser: StoredUser = {
        id: uid(),
        name: authName.trim(),
        email: authEmail.trim(),
        password: authPassword,
      };
      setAppState((prev) => ({
        ...prev,
        currentUser: {
          id: newUser.id,
          name: newUser.name,
          email: newUser.email,
        },
        users: [...prev.users, newUser],
      }));
    } else {
      if (!authEmail.trim() || !authPassword.trim()) {
        setAuthError("Please fill in all fields.");
        return;
      }
      const found = appState.users.find(
        (u) => u.email === authEmail.trim() && u.password === authPassword,
      );
      if (!found) {
        setAuthError("Invalid credentials. Try signing up.");
        return;
      }
      setAppState((prev) => ({
        ...prev,
        currentUser: { id: found.id, name: found.name, email: found.email },
      }));
    }
    setAuthOpen(false);
    setAuthName("");
    setAuthEmail("");
    setAuthPassword("");
  }, [
    authMode,
    authName,
    authEmail,
    authPassword,
    appState.users,
    setAppState,
  ]);

  const logout = useCallback(() => {
    setAppState((prev) => ({ ...prev, currentUser: null }));
  }, [setAppState]);

  const handleUpgrade = useCallback(async () => {
    if (!actor) {
      toast.error("Unable to connect. Please try again.");
      return;
    }
    setIsUpgrading(true);
    try {
      const successUrl = `${window.location.href.split("?")[0]}?payment=success`;
      const cancelUrl = `${window.location.href.split("?")[0]}?payment=cancelled`;
      const sessionUrl = await actor.createCheckoutSession(
        [
          {
            productName: "SootheAI Pro",
            productDescription: "Unlimited AI emotional support messages",
            priceInCents: BigInt(999),
            quantity: BigInt(1),
            currency: "usd",
          },
        ],
        successUrl,
        cancelUrl,
      );
      window.location.href = sessionUrl;
    } catch (err) {
      console.error(err);
      toast.error("Failed to start checkout. Please try again.");
      setIsUpgrading(false);
    }
  }, [actor]);

  // ─── Render ─────────────────────────────────────────────────────────────────
  if (window.location.pathname === "/sellable") {
    return <SootheAISellableWebsite />;
  }
  return (
    <ErrorBoundary>
      <Toaster richColors position="top-right" />
      <div
        className={`min-h-screen font-body transition-colors duration-300 ${
          isDark ? "bg-slate-950 text-white" : "bg-slate-50 text-slate-900"
        }`}
      >
        {/* Hidden file input for import */}
        <input
          ref={fileInputRef}
          type="file"
          accept=".json"
          className="hidden"
          onChange={importData}
          data-ocid="sidebar.upload_button"
        />

        {/* Loading Overlay */}
        {isLoading && (
          <div
            data-ocid="chat.loading_state"
            className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 backdrop-blur-sm"
          >
            <div
              className={`flex flex-col items-center space-y-4 p-8 border rounded-2xl backdrop-blur-xl ${
                isDark
                  ? "bg-slate-900/95 border-white/10"
                  : "bg-white/95 border-slate-200"
              }`}
            >
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-violet-400" />
              <div
                className={`text-sm ${
                  isDark ? "text-slate-400" : "text-slate-500"
                }`}
              >
                Thinking clearly...
              </div>
            </div>
          </div>
        )}

        {/* Paywall Modal */}
        {showPaywall && (
          <div
            data-ocid="paywall.modal"
            className="fixed inset-0 z-[200] flex items-center justify-center px-4"
            style={{
              background: "rgba(0,0,0,0.80)",
              backdropFilter: "blur(12px)",
            }}
          >
            <div className="w-full max-w-md rounded-[28px] p-8 border border-white/10 bg-slate-900/98 animate-slide-in-scale">
              {/* Header */}
              <div className="text-center mb-6">
                <div className="w-14 h-14 rounded-2xl bg-violet-500/15 border border-violet-500/20 flex items-center justify-center mx-auto mb-4">
                  <Zap size={24} className="text-violet-400" />
                </div>
                <h2 className="font-display font-bold text-2xl text-white mb-2">
                  You've used your {FREE_MSG_LIMIT} free messages
                </h2>
                <p className="text-slate-400 text-sm leading-relaxed">
                  Upgrade to SootheAI Pro for unlimited emotional support,
                  whenever you need it.
                </p>
              </div>

              {/* Features */}
              <div className="space-y-3 mb-7">
                {[
                  {
                    icon: <MessageSquare size={15} />,
                    text: "Unlimited messages, anytime",
                  },
                  {
                    icon: <Zap size={15} />,
                    text: "Priority responses from our AI",
                  },
                  {
                    icon: <Bookmark size={15} />,
                    text: "Full session history preserved",
                  },
                ].map((f) => (
                  <div key={f.text} className="flex items-center gap-3">
                    <div className="w-7 h-7 rounded-xl bg-violet-500/15 text-violet-400 flex items-center justify-center shrink-0">
                      {f.icon}
                    </div>
                    <span className="text-sm text-slate-300">{f.text}</span>
                    <CheckCircle2
                      size={14}
                      className="text-emerald-400 ml-auto shrink-0"
                    />
                  </div>
                ))}
              </div>

              {/* Price */}
              <div className="rounded-2xl bg-violet-500/10 border border-violet-500/20 p-4 mb-6 text-center">
                <p className="text-3xl font-bold font-display text-white">
                  .99
                  <span className="text-lg text-slate-400 font-normal">
                    /month
                  </span>
                </p>
                <p className="text-xs text-slate-500 mt-1">Cancel anytime</p>
              </div>

              {/* Actions */}
              <div className="space-y-3">
                <button
                  type="button"
                  data-ocid="paywall.confirm_button"
                  onClick={handleUpgrade}
                  disabled={isUpgrading}
                  className="w-full py-3.5 rounded-2xl font-semibold text-sm text-white transition-all disabled:opacity-60 flex items-center justify-center gap-2"
                  style={{
                    background:
                      "linear-gradient(135deg, oklch(0.55 0.22 293), oklch(0.50 0.20 260))",
                  }}
                >
                  {isUpgrading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Redirecting to checkout...
                    </>
                  ) : (
                    <>
                      <Zap size={15} />
                      Upgrade Now — .99/mo
                    </>
                  )}
                </button>
                <button
                  type="button"
                  data-ocid="paywall.cancel_button"
                  onClick={() => setShowPaywall(false)}
                  className="w-full py-3 rounded-2xl text-sm text-slate-500 hover:text-slate-300 transition-colors"
                >
                  Maybe Later
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Auth Modal */}
        {authOpen && (
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center px-4"
            style={{
              background: "rgba(0,0,0,0.75)",
              backdropFilter: "blur(8px)",
            }}
          >
            <div
              data-ocid="auth.modal"
              className={`w-full max-w-sm rounded-[28px] p-8 animate-slide-in-scale ${
                isDark
                  ? "bg-slate-900/95 border border-white/10"
                  : "bg-white border border-slate-200"
              }`}
            >
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-2">
                  <MessageCircleHeart size={20} className="text-violet-400" />
                  <span className="font-display font-bold text-lg text-gradient">
                    SootheAI.io
                  </span>
                </div>
                <button
                  type="button"
                  data-ocid="auth.close_button"
                  onClick={() => setAuthOpen(false)}
                  className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all ${
                    isDark
                      ? "text-slate-400 hover:text-white hover:bg-white/10"
                      : "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                  }`}
                >
                  <X size={16} />
                </button>
              </div>

              {/* Auth Tabs */}
              <div
                className={`flex rounded-xl p-1 mb-6 ${
                  isDark ? "bg-white/6" : "bg-slate-100"
                }`}
              >
                <button
                  type="button"
                  data-ocid="auth.login_tab"
                  onClick={() => setAuthMode("login")}
                  className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all ${
                    authMode === "login"
                      ? "bg-violet-500/30 text-violet-200"
                      : isDark
                        ? "text-slate-400 hover:text-white"
                        : "text-slate-500 hover:text-slate-900"
                  }`}
                >
                  Login
                </button>
                <button
                  type="button"
                  data-ocid="auth.signup_tab"
                  onClick={() => setAuthMode("signup")}
                  className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all ${
                    authMode === "signup"
                      ? "bg-violet-500/30 text-violet-200"
                      : isDark
                        ? "text-slate-400 hover:text-white"
                        : "text-slate-500 hover:text-slate-900"
                  }`}
                >
                  Sign Up
                </button>
              </div>

              <div className="space-y-3">
                {authMode === "signup" && (
                  <div className="relative">
                    <User
                      size={14}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                    />
                    <input
                      data-ocid="auth.name_input"
                      type="text"
                      placeholder="Your name"
                      value={authName}
                      onChange={(e) => setAuthName(e.target.value)}
                      className={`w-full border rounded-xl pl-9 pr-4 py-2.5 text-sm placeholder-slate-500 focus:outline-none focus:border-violet-500/50 transition-colors ${
                        isDark
                          ? "bg-white/5 border-white/10 text-white"
                          : "bg-slate-50 border-slate-200 text-slate-900"
                      }`}
                    />
                  </div>
                )}
                <div className="relative">
                  <Mail
                    size={14}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                  />
                  <input
                    data-ocid="auth.email_input"
                    type="email"
                    placeholder="Email address"
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    className={`w-full border rounded-xl pl-9 pr-4 py-2.5 text-sm placeholder-slate-500 focus:outline-none focus:border-violet-500/50 transition-colors ${
                      isDark
                        ? "bg-white/5 border-white/10 text-white"
                        : "bg-slate-50 border-slate-200 text-slate-900"
                    }`}
                  />
                </div>
                <div className="relative">
                  <Lock
                    size={14}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                  />
                  <input
                    data-ocid="auth.password_input"
                    type="password"
                    placeholder="Password"
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleAuth()}
                    className={`w-full border rounded-xl pl-9 pr-4 py-2.5 text-sm placeholder-slate-500 focus:outline-none focus:border-violet-500/50 transition-colors ${
                      isDark
                        ? "bg-white/5 border-white/10 text-white"
                        : "bg-slate-50 border-slate-200 text-slate-900"
                    }`}
                  />
                </div>
              </div>

              {authError && (
                <p
                  data-ocid="auth.error_state"
                  className="text-xs text-rose-400 mt-3"
                >
                  {authError}
                </p>
              )}

              <button
                type="button"
                data-ocid="auth.submit_button"
                onClick={handleAuth}
                className="w-full mt-5 py-2.5 rounded-xl text-sm font-semibold text-white transition-all hover:opacity-90"
                style={{
                  background:
                    "linear-gradient(135deg, oklch(0.55 0.22 293), oklch(0.50 0.20 260))",
                }}
              >
                {authMode === "login" ? "Sign in" : "Create account"}
              </button>
            </div>
          </div>
        )}

        {/* ── Header ── */}
        <header
          className={`sticky top-0 z-50 backdrop-blur-xl border-b ${
            isDark
              ? "bg-slate-950/85 border-white/10"
              : "bg-white/85 border-slate-200"
          }`}
        >
          <div className="flex items-center justify-between px-5 md:px-10 h-14">
            {/* Logo */}
            <div className="flex items-center gap-2.5">
              <div
                className={`w-8 h-8 rounded-2xl flex items-center justify-center ${
                  isDark ? "bg-white/10" : "bg-violet-50"
                }`}
              >
                <MessageCircleHeart size={16} className="text-violet-400" />
              </div>
              <div>
                <span className="font-display font-bold text-base text-gradient">
                  SootheAI.io
                </span>
                <p
                  className={`text-xs leading-none hidden sm:block ${
                    isDark ? "text-slate-400" : "text-slate-500"
                  }`}
                >
                  v{VERSION} · Mental Clarity Engine
                </p>
              </div>
            </div>

            {/* Center nav */}
            <nav
              className={`hidden items-center gap-6 text-sm md:flex ${
                isDark ? "text-slate-300" : "text-slate-600"
              }`}
            >
              <a
                data-ocid="nav.features_link"
                href="#features"
                className="hover:text-violet-400 transition-colors"
              >
                Features
              </a>
              <button
                type="button"
                data-ocid="nav.journal_link"
                onClick={() => {
                  setActiveView("journal");
                  productRef.current?.scrollIntoView({ behavior: "smooth" });
                }}
                className="hover:text-violet-400 transition-colors"
              >
                Journal
              </button>
              <a
                data-ocid="nav.product_link"
                href="#product"
                className="hover:text-violet-400 transition-colors"
              >
                Product
              </a>
              <a
                data-ocid="nav.safety_link"
                href="#safety"
                className="hover:text-violet-400 transition-colors"
              >
                Safety
              </a>
            </nav>

            {/* Right actions */}
            <div className="flex items-center gap-2">
              {/* Export */}
              <button
                type="button"
                data-ocid="header.export_button"
                onClick={exportData}
                title="Export data"
                className={`hidden sm:flex w-8 h-8 rounded-xl items-center justify-center transition-all ${
                  isDark
                    ? "text-slate-400 hover:text-white hover:bg-white/10"
                    : "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                }`}
              >
                <Download size={15} />
              </button>
              {/* Import */}
              <button
                type="button"
                data-ocid="header.import_button"
                onClick={() => fileInputRef.current?.click()}
                title="Import sessions"
                className={`hidden sm:flex w-8 h-8 rounded-xl items-center justify-center transition-all ${
                  isDark
                    ? "text-slate-400 hover:text-white hover:bg-white/10"
                    : "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                }`}
              >
                <Upload size={15} />
              </button>
              {/* Theme Toggle */}
              <button
                type="button"
                data-ocid="header.theme_toggle"
                onClick={() =>
                  setTheme((t) => (t === "dark" ? "light" : "dark"))
                }
                title={`Switch to ${isDark ? "light" : "dark"} mode`}
                className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all ${
                  isDark
                    ? "text-slate-400 hover:text-white hover:bg-white/10"
                    : "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                }`}
              >
                {isDark ? <Sun size={15} /> : <Moon size={15} />}
              </button>
              {/* New Session */}
              <button
                type="button"
                data-ocid="header.new_session.button"
                onClick={() => createNewSession()}
                className={`hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-semibold transition-all ${
                  isDark
                    ? "bg-white/10 text-white hover:bg-white/20"
                    : "bg-slate-100 text-slate-900 hover:bg-slate-200"
                }`}
              >
                <Plus size={13} /> New
              </button>
              {/* Auth */}
              {appState.currentUser ? (
                <div className="flex items-center gap-2">
                  <div
                    className={`hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl text-sm ${
                      isDark
                        ? "bg-white/5 text-slate-300"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    <User size={12} className="text-violet-400" />
                    {appState.currentUser.name}
                  </div>
                  <button
                    type="button"
                    data-ocid="header.logout_button"
                    onClick={logout}
                    className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all ${
                      isDark
                        ? "text-slate-400 hover:text-rose-400 hover:bg-rose-500/10"
                        : "text-slate-500 hover:text-rose-500 hover:bg-rose-50"
                    }`}
                  >
                    <LogOut size={14} />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  data-ocid="header.login_button"
                  onClick={() => {
                    setAuthMode("login");
                    setAuthOpen(true);
                  }}
                  className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-sm font-semibold text-white transition-all hover:opacity-90"
                  style={{
                    background:
                      "linear-gradient(135deg, oklch(0.55 0.22 293), oklch(0.50 0.20 260))",
                  }}
                >
                  <LogIn size={13} /> Login
                </button>
              )}
              {/* Mobile menu */}
              <button
                type="button"
                data-ocid="nav.mobile_menu_button"
                onClick={() => setMobileOpen((v) => !v)}
                className="md:hidden"
              >
                {mobileOpen ? <X size={20} /> : <Menu size={20} />}
              </button>
            </div>
          </div>

          {/* Mobile nav */}
          {mobileOpen && (
            <div
              className={`border-t px-5 py-4 md:hidden flex flex-col gap-3 text-sm ${
                isDark
                  ? "border-white/10 text-slate-300"
                  : "border-slate-200 text-slate-600"
              }`}
            >
              <button
                type="button"
                data-ocid="nav.mobile_features_link"
                onClick={() => {
                  document
                    .getElementById("features")
                    ?.scrollIntoView({ behavior: "smooth" });
                  setMobileOpen(false);
                }}
              >
                Features
              </button>
              <button
                type="button"
                data-ocid="nav.mobile_product_link"
                onClick={() => {
                  document
                    .getElementById("product")
                    ?.scrollIntoView({ behavior: "smooth" });
                  setMobileOpen(false);
                }}
              >
                Product
              </button>
              <button
                type="button"
                data-ocid="nav.mobile_safety_link"
                onClick={() => {
                  document
                    .getElementById("safety")
                    ?.scrollIntoView({ behavior: "smooth" });
                  setMobileOpen(false);
                }}
              >
                Safety
              </button>
              <button
                type="button"
                data-ocid="nav.mobile_journal_link"
                onClick={() => {
                  setActiveView("journal");
                  productRef.current?.scrollIntoView({ behavior: "smooth" });
                  setMobileOpen(false);
                }}
                className="text-violet-400"
              >
                Journal
              </button>
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  data-ocid="mobile.export_button"
                  onClick={exportData}
                  className={`flex items-center gap-1.5 text-xs px-3 py-2 rounded-xl ${
                    isDark
                      ? "bg-white/5 text-slate-300"
                      : "bg-slate-100 text-slate-700"
                  }`}
                >
                  <Download size={12} /> Export
                </button>
                <button
                  type="button"
                  data-ocid="mobile.import_button"
                  onClick={() => fileInputRef.current?.click()}
                  className={`flex items-center gap-1.5 text-xs px-3 py-2 rounded-xl ${
                    isDark
                      ? "bg-white/5 text-slate-300"
                      : "bg-slate-100 text-slate-700"
                  }`}
                >
                  <Upload size={12} /> Import
                </button>
              </div>
            </div>
          )}
        </header>

        {/* ── Hero ── */}
        <section
          className={`relative overflow-hidden border-b ${
            isDark ? "border-white/10" : "border-slate-200"
          }`}
        >
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                "radial-gradient(circle at top left, rgba(168,85,247,0.18) 0%, transparent 28%), radial-gradient(circle at top right, rgba(59,130,246,0.14) 0%, transparent 22%), radial-gradient(circle at bottom, rgba(16,185,129,0.12) 0%, transparent 28%)",
            }}
          />
          <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-6 py-16 lg:grid-cols-2 lg:px-8 lg:py-24">
            <div>
              <div
                className={`mb-5 inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm backdrop-blur ${
                  isDark
                    ? "border-violet-300/20 bg-white/10 text-violet-200"
                    : "border-violet-300/40 bg-violet-50 text-violet-700"
                }`}
              >
                <Zap className="h-4 w-4" /> Emotional clarity, structured
                replies, private reflection
              </div>
              <h1
                className={`text-5xl font-black leading-tight tracking-tight md:text-6xl font-display ${
                  isDark ? "text-white" : "text-slate-900"
                }`}
              >
                SootheAI gives people a calm place to share
                <span className="block bg-gradient-to-r from-violet-400 via-sky-300 to-emerald-300 bg-clip-text text-transparent">
                  problems, emotions, and real-life stress
                </span>
              </h1>
              <p
                className={`mt-6 max-w-2xl text-lg leading-8 ${
                  isDark ? "text-slate-300" : "text-slate-600"
                }`}
              >
                An AI wellness companion where users talk through what’s on
                their mind and receive thoughtful, logical guidance — with saved
                chat history, private sessions, and a reflective dashboard.
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                {(
                  [
                    [Heart, "Emotion-aware"],
                    [Brain, "Logical guidance"],
                    [ShieldCheck, "Private by design"],
                  ] as [typeof Heart, string][]
                ).map(([Icon, label]) => (
                  <div
                    key={label}
                    className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm ring-1 ${
                      isDark
                        ? "bg-white/10 text-slate-200 ring-white/10"
                        : "bg-slate-100 text-slate-700 ring-slate-200"
                    }`}
                  >
                    <Icon className="h-4 w-4 text-violet-400" /> {label}
                  </div>
                ))}
              </div>

              <div className="mt-10 flex flex-wrap gap-4">
                <button
                  type="button"
                  data-ocid="hero.primary_button"
                  onClick={() =>
                    productRef.current?.scrollIntoView({ behavior: "smooth" })
                  }
                  className="flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold bg-white text-slate-900 shadow-lg hover:bg-slate-100 transition-all hover:scale-105"
                >
                  Open Product <ChevronRight size={14} />
                </button>
                <button
                  type="button"
                  data-ocid="hero.signup_button"
                  onClick={() => {
                    setAuthMode("signup");
                    setAuthOpen(true);
                  }}
                  className={`flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold border transition-all ${
                    isDark
                      ? "border-white/20 bg-white/5 text-white hover:bg-white/10"
                      : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <UserPlus size={14} /> Create Account
                </button>
              </div>
            </div>

            {/* Hero chat preview */}
            <div
              className={`rounded-[30px] p-3 shadow-2xl ${
                isDark
                  ? "border border-white/10 bg-white/5"
                  : "border border-slate-200 bg-white"
              }`}
            >
              <div
                className={`rounded-[24px] p-5 ${
                  isDark
                    ? "bg-slate-900/80 ring-1 ring-white/10"
                    : "bg-slate-50 ring-1 ring-slate-200"
                }`}
              >
                <div className="flex items-start gap-3 justify-end mb-5">
                  <div className="bg-violet-600/30 text-violet-100 text-sm px-4 py-3 rounded-2xl rounded-tr-sm max-w-[85%]">
                    I feel overwhelmed and confused. I keep thinking I am
                    falling behind in life.
                  </div>
                  <div className="w-8 h-8 rounded-full bg-violet-500/20 flex items-center justify-center shrink-0">
                    <User size={14} className="text-violet-400" />
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-emerald-500/20 flex items-center justify-center shrink-0">
                    <Bot size={14} className="text-emerald-400" />
                  </div>
                  <div
                    className={`rounded-2xl rounded-tl-sm px-4 py-3 text-sm max-w-[85%] ${
                      isDark
                        ? "bg-white/5 border border-white/10 text-slate-300"
                        : "bg-white border border-slate-200 text-slate-700"
                    }`}
                  >
                    <span className="inline-block mb-1 text-xs font-semibold text-emerald-400">
                      Anxiety / Overthinking
                    </span>
                    <br />
                    Feeling behind is often a comparison problem — your mind is
                    measuring progress against an imagined ideal, not reality.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── Features ── */}
        <section
          id="features"
          data-ocid="features.section"
          className="py-20 px-5 md:px-10"
        >
          <div className="max-w-5xl mx-auto">
            <div className="text-center mb-14">
              <p className="text-xs font-semibold tracking-widest uppercase text-violet-400 mb-3">
                Core product features
              </p>
              <h2
                className={`font-display font-bold text-3xl md:text-4xl ${
                  isDark ? "text-white" : "text-slate-900"
                }`}
              >
                Built like a real startup product
              </h2>
            </div>
            <div className="grid md:grid-cols-3 gap-5">
              {[
                {
                  icon: Brain,
                  title: "Logical emotional support",
                  desc: "People share problems, emotions, and confusion. SootheAI replies with understanding plus structured thinking.",
                  color: "violet",
                  ocid: "features.card.1",
                },
                {
                  icon: ShieldCheck,
                  title: "Anonymous mode",
                  desc: "Users can reflect privately without creating pressure. Great for a calm, low-friction first experience.",
                  color: "sky",
                  ocid: "features.card.2",
                },
                {
                  icon: Bookmark,
                  title: "Chat history saved",
                  desc: "Every session is saved like a personal reflection journal so users can return to earlier thoughts later.",
                  color: "emerald",
                  ocid: "features.card.3",
                },
              ].map(({ icon: Icon, title, desc, color, ocid }) => {
                const iconColorMap: Record<string, string> = {
                  violet:
                    "bg-violet-500/15 border-violet-500/25 text-violet-300",
                  sky: "bg-sky-500/15 border-sky-500/25 text-sky-300",
                  emerald:
                    "bg-emerald-500/15 border-emerald-500/25 text-emerald-300",
                };
                return (
                  <div
                    key={ocid}
                    data-ocid={ocid}
                    className={`p-7 rounded-[28px] border transition-all duration-300 ${
                      isDark
                        ? "bg-white/5 border-white/10 hover:bg-white/8"
                        : "bg-white border-slate-200 hover:shadow-lg"
                    }`}
                  >
                    <div
                      className={`w-11 h-11 rounded-2xl flex items-center justify-center mb-5 border ${
                        iconColorMap[color]
                      }`}
                    >
                      <Icon size={20} />
                    </div>
                    <h3
                      className={`font-display font-bold text-lg mb-2 ${
                        isDark ? "text-white" : "text-slate-900"
                      }`}
                    >
                      {title}
                    </h3>
                    <p
                      className={`text-sm leading-relaxed ${
                        isDark ? "text-slate-400" : "text-slate-500"
                      }`}
                    >
                      {desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ── Product Section ── */}
        <section
          id="product"
          ref={productRef}
          className={`py-20 px-5 md:px-10 relative overflow-hidden border-y ${
            isDark ? "border-white/10" : "border-slate-200"
          }`}
        >
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                "radial-gradient(ellipse at center top, oklch(0.55 0.22 293 / 0.07) 0%, transparent 60%)",
            }}
          />
          <div className="relative z-10 max-w-7xl mx-auto">
            {/* Header row */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
              <div>
                <p className="text-xs font-semibold tracking-widest uppercase text-violet-400 mb-1">
                  Full product preview
                </p>
                <h2
                  className={`font-display font-bold text-2xl md:text-3xl ${
                    isDark ? "text-white" : "text-slate-900"
                  }`}
                >
                  Login, sessions, and saved chat history
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  data-ocid="product.new_session.button"
                  onClick={() => createNewSession()}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold bg-white text-slate-900 hover:bg-slate-100 transition-all"
                >
                  <Plus size={14} /> New session
                </button>
                <button
                  type="button"
                  data-ocid="product.anonymous_toggle"
                  onClick={() =>
                    setAppState((prev) => ({
                      ...prev,
                      anonymousMode: !prev.anonymousMode,
                    }))
                  }
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold border transition-all ${
                    appState.anonymousMode
                      ? "border-violet-500/40 text-violet-300"
                      : isDark
                        ? "border-white/15 text-slate-300"
                        : "border-slate-300 text-slate-600"
                  } ${isDark ? "bg-white/5" : "bg-white"}`}
                >
                  <Lock size={14} />
                  {appState.anonymousMode ? "Anonymous on" : "Anonymous off"}
                </button>
              </div>
            </div>

            {/* WhatsApp-style Chat Layout */}
            {activeView === "chat" ? (
              <div
                className="flex"
                style={{ height: "calc(100vh - 160px)", minHeight: "600px" }}
              >
                {/* ── WA Sidebar ── */}
                <div
                  className="flex flex-col shrink-0 border-r border-white/8"
                  style={{ width: "360px", background: "#111b21" }}
                >
                  {/* Sidebar header */}
                  <div
                    className="flex items-center justify-between px-4 py-3"
                    style={{ background: "#202c33" }}
                  >
                    {/* User avatar + name */}
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-violet-500/30 flex items-center justify-center shrink-0">
                        <User size={18} className="text-violet-300" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-white leading-tight">
                          {appState.anonymousMode
                            ? "Anonymous"
                            : (appState.currentUser?.name ?? "Anonymous")}
                        </p>
                        <p className="text-[10px] text-slate-400 truncate max-w-[140px]">
                          {appState.currentUser?.email ?? "No account"}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        data-ocid="sidebar.new_session.button"
                        onClick={() => createNewSession()}
                        className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-all"
                        title="New session"
                      >
                        <Plus size={18} />
                      </button>
                      {appState.currentUser ? (
                        <button
                          type="button"
                          data-ocid="sidebar.logout_button"
                          onClick={logout}
                          className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-all"
                          title="Logout"
                        >
                          <LogOut size={16} />
                        </button>
                      ) : (
                        <button
                          type="button"
                          data-ocid="sidebar.login_button"
                          onClick={() => {
                            setAuthMode("login");
                            setAuthOpen(true);
                          }}
                          className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-all"
                          title="Login"
                        >
                          <LogIn size={16} />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Search bar */}
                  <div className="px-3 py-2" style={{ background: "#111b21" }}>
                    <div
                      className="relative flex items-center rounded-full"
                      style={{ background: "#202c33" }}
                    >
                      <Search
                        size={15}
                        className="absolute left-3 text-slate-400"
                      />
                      <input
                        data-ocid="sidebar.search_input"
                        type="text"
                        placeholder="Search or start new chat"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full bg-transparent text-sm text-white placeholder-slate-500 py-2 pl-9 pr-4 focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Session list */}
                  <div className="flex-1 overflow-y-auto">
                    {filteredSessions.length === 0 && (
                      <div
                        data-ocid="sidebar.sessions.empty_state"
                        className="text-xs text-center py-8 text-slate-600"
                      >
                        No sessions found
                      </div>
                    )}
                    {filteredSessions.map((s, i) => {
                      const isActive = s.id === resolvedActiveId;
                      const lastMsg = s.messages[s.messages.length - 1];
                      const avatarLetter = s.title.charAt(0).toUpperCase();
                      return (
                        <button
                          type="button"
                          key={s.id}
                          data-ocid={`sidebar.session.item.${i + 1}`}
                          onClick={() => setActiveSession(s.id)}
                          className="group w-full flex items-center gap-3 px-4 py-3 border-b border-white/5 text-left transition-colors"
                          style={{
                            background: isActive ? "#2a3942" : "transparent",
                          }}
                          onMouseEnter={(e) => {
                            if (!isActive)
                              (
                                e.currentTarget as HTMLButtonElement
                              ).style.background = "#202c33";
                          }}
                          onMouseLeave={(e) => {
                            if (!isActive)
                              (
                                e.currentTarget as HTMLButtonElement
                              ).style.background = "transparent";
                          }}
                        >
                          {/* Avatar circle */}
                          <div
                            className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 text-white font-bold text-lg bg-gradient-to-br ${moodColors[s.mood] ?? moodColors.Reflective}`}
                          >
                            {avatarLetter}
                          </div>
                          {/* Content */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between">
                              <p className="text-sm font-medium text-white truncate max-w-[160px]">
                                {s.starred && (
                                  <Star
                                    size={10}
                                    className="inline mr-1 text-amber-400 fill-amber-400"
                                  />
                                )}
                                {s.title}
                              </p>
                              <span className="text-[10px] text-slate-400 shrink-0 ml-1">
                                {s.createdAt}
                              </span>
                            </div>
                            <div className="flex items-center justify-between mt-0.5">
                              <p className="text-xs text-slate-400 truncate max-w-[170px]">
                                {lastMsg
                                  ? lastMsg.text.slice(0, 40) +
                                    (lastMsg.text.length > 40 ? "…" : "")
                                  : "No messages yet"}
                              </p>
                              <div className="flex items-center gap-0.5 shrink-0 ml-1">
                                <button
                                  type="button"
                                  data-ocid={`sidebar.session.star.${i + 1}`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleStar(s.id);
                                  }}
                                  className="w-5 h-5 rounded flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white/10"
                                >
                                  <Star
                                    size={11}
                                    className={
                                      s.starred
                                        ? "text-amber-400 fill-amber-400"
                                        : "text-slate-500"
                                    }
                                  />
                                </button>
                                <button
                                  type="button"
                                  data-ocid={`sidebar.session.delete_button.${i + 1}`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    deleteSession(s.id);
                                  }}
                                  className="w-5 h-5 rounded flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white/10"
                                >
                                  <Trash2
                                    size={11}
                                    className="text-slate-500 hover:text-rose-400"
                                  />
                                </button>
                              </div>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* ── Chat Panel ── */}
                <div
                  className="flex-1 flex flex-col relative overflow-hidden"
                  style={{ background: "#0b141a" }}
                >
                  {!activeSession ? (
                    <div
                      data-ocid="chat.empty_state"
                      className="flex-1 flex flex-col items-center justify-center gap-4"
                      style={{ color: "#8696a0" }}
                    >
                      <div
                        className="w-24 h-24 rounded-full flex items-center justify-center"
                        style={{ background: "#202c33" }}
                      >
                        <MessageSquare size={40} style={{ color: "#00a884" }} />
                      </div>
                      <div className="text-center">
                        <p className="text-xl font-semibold text-white mb-1">
                          SootheAI
                        </p>
                        <p className="text-sm" style={{ color: "#8696a0" }}>
                          Select a session to continue or start a new one
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => createNewSession()}
                        className="flex items-center gap-2 px-5 py-2.5 rounded-full text-white font-semibold transition-all hover:opacity-90"
                        style={{ background: "#00a884" }}
                      >
                        <Plus size={16} /> New Session
                      </button>
                    </div>
                  ) : (
                    <>
                      {/* Chat Header */}
                      <div
                        className="flex items-center gap-3 px-4 py-2.5 shrink-0"
                        style={{ background: "#202c33" }}
                      >
                        {/* Bot avatar */}
                        <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 bg-gradient-to-br from-teal-500 to-emerald-600">
                          <Bot size={18} className="text-white" />
                        </div>
                        {/* Name + status */}
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-white leading-tight">
                            SootheAI
                            {activeSession.starred && (
                              <Star
                                size={10}
                                className="inline ml-1 text-amber-400 fill-amber-400"
                              />
                            )}
                          </p>
                          <div className="flex items-center gap-1.5">
                            <div
                              className="w-2 h-2 rounded-full"
                              style={{ background: "#00a884" }}
                            />
                            <span
                              className="text-[11px]"
                              style={{ color: "#8696a0" }}
                            >
                              {activeSession.title}
                            </span>
                          </div>
                        </div>
                        {/* Action icons */}
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            data-ocid="chat.share_button"
                            onClick={() =>
                              navigator.clipboard?.writeText(
                                window.location.href,
                              )
                            }
                            title="Copy link"
                            className="w-9 h-9 rounded-full flex items-center justify-center transition-all hover:bg-white/10"
                            style={{ color: "#aebac1" }}
                          >
                            <Share2 size={18} />
                          </button>
                          <button
                            type="button"
                            data-ocid="chat.info_button"
                            onClick={() => setShowStats((v) => !v)}
                            title="Session info"
                            className="w-9 h-9 rounded-full flex items-center justify-center transition-all hover:bg-white/10"
                            style={{ color: "#aebac1" }}
                          >
                            <Info size={18} />
                          </button>
                        </div>
                      </div>

                      {/* Mode selector chips */}
                      <div
                        className="flex items-center gap-1.5 px-4 py-2 overflow-x-auto shrink-0 border-b border-white/5"
                        style={{ background: "#0b141a" }}
                      >
                        {(
                          ["general", "student", "employee", "therapy"] as const
                        ).map((mode) => (
                          <button
                            type="button"
                            key={mode}
                            data-ocid={`chat.mode.${mode}`}
                            onClick={() => setChatMode(mode)}
                            className="shrink-0 flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold border transition-all"
                            style={
                              chatMode === mode
                                ? {
                                    background: "#00a884",
                                    borderColor: "#00a884",
                                    color: "#fff",
                                  }
                                : {
                                    background: "transparent",
                                    borderColor: "#3b4a54",
                                    color: "#8696a0",
                                  }
                            }
                          >
                            {mode === "general" && (
                              <MessageCircleHeart size={10} />
                            )}
                            {mode === "student" && <GraduationCap size={10} />}
                            {mode === "employee" && <Briefcase size={10} />}
                            {mode === "therapy" && <Heart size={10} />}
                            {modeMeta[mode].label}
                          </button>
                        ))}
                      </div>

                      {/* Messages area */}
                      <div
                        className="flex-1 overflow-y-auto px-4 py-4 space-y-1"
                        style={{
                          background: "#0b141a",
                          backgroundImage:
                            "radial-gradient(circle, #1a2634 1px, transparent 1px)",
                          backgroundSize: "24px 24px",
                        }}
                      >
                        {/* Starter prompts when session is new */}
                        {activeSession.messages.length <= 1 && (
                          <div className="flex flex-wrap gap-2 justify-center py-4">
                            {modeStarterPrompts[chatMode]
                              .slice(0, 4)
                              .map((p, i) => (
                                <button
                                  type="button"
                                  key={p}
                                  data-ocid={`chat.prompt.button.${i + 1}`}
                                  onClick={() => submitMessage(p)}
                                  className="text-xs px-3 py-1.5 rounded-full border transition-all hover:bg-white/10"
                                  style={{
                                    borderColor: "#00a884",
                                    color: "#00a884",
                                    background: "transparent",
                                  }}
                                >
                                  {p}
                                </button>
                              ))}
                          </div>
                        )}

                        {activeSession.messages.map((msg, idx) => {
                          const prevMsg =
                            idx > 0 ? activeSession.messages[idx - 1] : null;
                          const isFirstInGroup =
                            !prevMsg || prevMsg.role !== msg.role;
                          const isUser = msg.role === "user";
                          return (
                            <div
                              key={msg.id}
                              className={`flex ${isUser ? "justify-end" : "justify-start"} ${isFirstInGroup ? "mt-3" : "mt-0.5"}`}
                            >
                              {/* Bot avatar only for first in group */}
                              {!isUser && isFirstInGroup && (
                                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-teal-500 to-emerald-600 flex items-center justify-center shrink-0 mr-2 mt-1">
                                  <Bot size={13} className="text-white" />
                                </div>
                              )}
                              {!isUser && !isFirstInGroup && (
                                <div className="w-9" />
                              )}

                              {/* Bubble */}
                              <div
                                className={`flex flex-col ${isUser ? "items-end" : "items-start"} max-w-[75%]`}
                              >
                                {msg.role === "assistant" &&
                                  msg.theme &&
                                  isFirstInGroup && (
                                    <span
                                      className={`inline-block text-[10px] px-2 py-0.5 rounded-full mb-1 bg-gradient-to-r ${moodColors[msg.theme === "Welcome" ? "Welcome" : detectMood(msg.text)] ?? moodColors.Reflective} text-white`}
                                    >
                                      {msg.theme}
                                    </span>
                                  )}
                                <div
                                  className={`px-3 py-2 text-sm text-white ${isUser ? "rounded-2xl rounded-tr-sm" : "rounded-2xl rounded-tl-sm"}`}
                                  style={{
                                    background: isUser ? "#005c4b" : "#202c33",
                                  }}
                                >
                                  {msg.text}
                                  {msg.role === "assistant" && msg.steps && (
                                    <div className="mt-2 space-y-1.5">
                                      {msg.steps.map((step, si) => (
                                        <div
                                          key={step}
                                          className="flex items-start gap-2 text-xs text-slate-400"
                                        >
                                          <span className="w-4 h-4 rounded-full bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0 text-[10px] font-bold mt-0.5">
                                            {si + 1}
                                          </span>
                                          {step}
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                  <div
                                    className={`flex items-center gap-1 mt-1 ${isUser ? "justify-end" : "justify-end"}`}
                                  >
                                    <span
                                      className="text-[10px]"
                                      style={{
                                        color: isUser ? "#7ed4c4" : "#8696a0",
                                      }}
                                    >
                                      {msg.time}
                                    </span>
                                    {isUser && (
                                      <span
                                        className="text-[11px]"
                                        style={{ color: "#53bdeb" }}
                                      >
                                        ✓✓
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>

                              {/* User avatar only for first in group */}
                              {isUser && isFirstInGroup && (
                                <div className="w-7 h-7 rounded-full bg-violet-500/30 flex items-center justify-center shrink-0 ml-2 mt-1">
                                  <User size={13} className="text-violet-300" />
                                </div>
                              )}
                              {isUser && !isFirstInGroup && (
                                <div className="w-9" />
                              )}
                            </div>
                          );
                        })}
                        <div ref={messagesEndRef} />
                      </div>

                      {/* Usage Counter */}
                      {!isSubscribed && (
                        <div
                          className="px-4 py-1.5 shrink-0"
                          style={{ background: "#0b141a" }}
                        >
                          <div className="flex items-center justify-between text-[10px] mb-1">
                            <span
                              className={
                                msgCount >= FREE_MSG_LIMIT
                                  ? "text-red-400"
                                  : msgCount >= FREE_MSG_LIMIT * 0.8
                                    ? "text-amber-400"
                                    : "text-slate-500"
                              }
                            >
                              {msgCount} / {FREE_MSG_LIMIT} free messages
                            </span>
                            <button
                              type="button"
                              data-ocid="usage.upgrade_button"
                              onClick={() => setShowPaywall(true)}
                              className="font-semibold transition-colors"
                              style={{ color: "#00a884" }}
                            >
                              Upgrade ✦
                            </button>
                          </div>
                          <div
                            className="h-0.5 rounded-full overflow-hidden"
                            style={{ background: "#202c33" }}
                          >
                            <div
                              className={`h-full rounded-full transition-all ${msgCount >= FREE_MSG_LIMIT ? "bg-red-500" : msgCount >= FREE_MSG_LIMIT * 0.8 ? "bg-amber-500" : ""}`}
                              style={{
                                width: `${Math.min(100, (msgCount / FREE_MSG_LIMIT) * 100)}%`,
                                ...(msgCount < FREE_MSG_LIMIT * 0.8
                                  ? { background: "#00a884" }
                                  : {}),
                              }}
                            />
                          </div>
                        </div>
                      )}
                      {isSubscribed && (
                        <div
                          className="px-4 py-1 shrink-0"
                          style={{ background: "#0b141a" }}
                        >
                          <p className="text-[10px] text-emerald-400">
                            ✓ Unlimited messages — SootheAI Pro
                          </p>
                        </div>
                      )}

                      {/* Input Bar */}
                      <div
                        className="flex items-center gap-2 px-3 py-2 shrink-0"
                        style={{ background: "#202c33" }}
                      >
                        <button
                          type="button"
                          className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-all hover:bg-white/10"
                          style={{ color: "#aebac1" }}
                        >
                          <SmilePlus size={22} />
                        </button>
                        <input
                          data-ocid="chat.textarea"
                          type="text"
                          value={message}
                          onChange={(e) => setMessage(e.target.value)}
                          placeholder="Message"
                          className="flex-1 rounded-full px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none"
                          style={{ background: "#2a3942" }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              submitMessage();
                            } else if (
                              e.key === "Enter" &&
                              (e.metaKey || e.ctrlKey)
                            ) {
                              e.preventDefault();
                              submitMessage();
                            }
                          }}
                        />
                        {message.trim() ? (
                          <button
                            type="button"
                            data-ocid="chat.send_button"
                            onClick={() => submitMessage()}
                            disabled={!message.trim() || isLoading}
                            className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-all disabled:opacity-50 hover:opacity-90"
                            style={{ background: "#00a884" }}
                          >
                            <Send size={18} className="text-white" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-all hover:bg-white/10"
                            style={{ color: "#aebac1" }}
                          >
                            <Mic size={22} />
                          </button>
                        )}
                      </div>
                    </>
                  )}

                  {/* Stats slide-in panel */}
                  {showStats && (
                    <div
                      data-ocid="stats.panel"
                      className="absolute right-0 top-0 h-full w-72 flex flex-col overflow-y-auto z-10 border-l border-white/10"
                      style={{ background: "#111b21" }}
                    >
                      {/* Panel header */}
                      <div
                        className="flex items-center justify-between px-4 py-3 shrink-0 border-b border-white/8"
                        style={{ background: "#202c33" }}
                      >
                        <p className="text-sm font-semibold text-white">
                          Session Info
                        </p>
                        <button
                          type="button"
                          data-ocid="stats.close_button"
                          onClick={() => setShowStats(false)}
                          className="w-7 h-7 rounded-full flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-all"
                        >
                          <X size={15} />
                        </button>
                      </div>
                      <div className="p-4 flex flex-col gap-4 flex-1">
                        {/* Current mood */}
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-widest mb-2 text-slate-500">
                            <SmilePlus
                              size={10}
                              className="inline mr-1 opacity-70"
                            />
                            Current mood
                          </p>
                          <span
                            className={`text-sm px-3 py-1.5 rounded-xl bg-gradient-to-r ${activeSession ? (moodColors[activeSession.mood] ?? moodColors.Reflective) : moodColors.Reflective} text-white`}
                          >
                            {activeSession?.mood ?? "Reflective"}
                          </span>
                        </div>

                        {/* Stats grid */}
                        <div className="grid grid-cols-2 gap-3">
                          <div className="rounded-2xl p-3 text-center bg-white/5">
                            <p className="text-2xl font-bold text-white">
                              {appState.sessions.length}
                            </p>
                            <p className="text-[10px] mt-0.5 text-slate-500">
                              Sessions
                            </p>
                          </div>
                          <div className="rounded-2xl p-3 text-center bg-white/5">
                            <p className="text-2xl font-bold text-white">
                              {totalMessages}
                            </p>
                            <p className="text-[10px] mt-0.5 text-slate-500">
                              Messages
                            </p>
                          </div>
                        </div>

                        {/* Progress */}
                        <div className="rounded-2xl p-3 bg-white/5">
                          <div className="flex items-center justify-between mb-2">
                            <p className="text-[10px] uppercase tracking-widest text-slate-500">
                              <TrendingUp
                                size={10}
                                className="inline mr-1 opacity-70"
                              />
                              Habit
                            </p>
                            <span className="text-[10px] text-slate-500">
                              {Math.min(appState.sessions.length, 5)}/5
                            </span>
                          </div>
                          <Progress
                            value={Math.min(
                              100,
                              (appState.sessions.length / 5) * 100,
                            )}
                            className="h-1.5"
                          />
                          <p className="text-xs text-slate-400 mt-2">
                            {appState.sessions.length >= 5
                              ? "🌟 Building strong reflection habits!"
                              : `${5 - appState.sessions.length} more sessions to build a habit`}
                          </p>
                        </div>

                        {/* Starred sessions */}
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-widest mb-2 text-slate-500">
                            Starred
                          </p>
                          {appState.sessions.filter((s) => s.starred).length ===
                          0 ? (
                            <p className="text-xs text-slate-600">
                              No starred sessions yet
                            </p>
                          ) : (
                            <div className="space-y-1">
                              {appState.sessions
                                .filter((s) => s.starred)
                                .slice(0, 3)
                                .map((s) => (
                                  <button
                                    type="button"
                                    key={s.id}
                                    onClick={() => {
                                      setActiveSession(s.id);
                                      setShowStats(false);
                                    }}
                                    className="w-full text-left text-xs px-2 py-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-all"
                                  >
                                    <Star
                                      size={9}
                                      className="inline mr-1 text-amber-400 fill-amber-400"
                                    />
                                    {s.title.slice(0, 28)}
                                    {s.title.length > 28 ? "..." : ""}
                                  </button>
                                ))}
                            </div>
                          )}
                        </div>

                        {/* Wellness tip */}
                        {showTips && (
                          <div
                            className="border border-violet-500/20 rounded-2xl p-4"
                            style={{ background: "rgba(139,92,246,0.1)" }}
                          >
                            <div className="flex items-center justify-between mb-2">
                              <div className="flex items-center gap-1.5">
                                <Sparkles
                                  size={13}
                                  className="text-violet-400"
                                />
                                <p className="text-[10px] font-semibold text-violet-400 uppercase tracking-widest">
                                  Tip
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => setShowTips(false)}
                                className="text-violet-400/50 hover:text-violet-400 transition-colors"
                              >
                                <X size={10} />
                              </button>
                            </div>
                            <p className="text-xs text-violet-200 leading-relaxed">
                              {wellnessTips[tipIndex]}
                            </p>
                          </div>
                        )}

                        {/* Session info */}
                        <div className="rounded-2xl p-3 bg-white/5">
                          <p className="text-[10px] uppercase tracking-widest mb-1 text-slate-500">
                            <CalendarDays
                              size={10}
                              className="inline mr-1 opacity-70"
                            />
                            This session
                          </p>
                          <p className="text-sm font-bold text-white">
                            {activeSession?.messages.length ?? 0} messages
                          </p>
                          <p className="text-[10px] mt-0.5 text-slate-500">
                            {activeSession?.updatedAt ?? "—"}
                          </p>
                        </div>

                        {/* Mood patterns */}
                        {moodSummary.length > 0 && (
                          <div>
                            <p className="text-[10px] font-semibold uppercase tracking-widest mb-2 text-slate-600">
                              Mood patterns
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                              {moodSummary.map(([mood, count]) => (
                                <span
                                  key={mood}
                                  className={`text-[10px] px-2 py-0.5 rounded-full bg-gradient-to-r ${moodColors[mood] ?? moodColors.Reflective} text-white`}
                                >
                                  {mood} {count}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Export / Import */}
                        <div className="space-y-2">
                          <button
                            type="button"
                            data-ocid="stats.export_button"
                            onClick={exportData}
                            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold border border-white/10 text-slate-300 hover:bg-white/10 transition-all bg-white/5"
                          >
                            <Download size={13} /> Export data
                          </button>
                          <button
                            type="button"
                            data-ocid="stats.import_button"
                            onClick={() => fileInputRef.current?.click()}
                            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold border border-white/10 text-slate-300 hover:bg-white/10 transition-all bg-white/5"
                          >
                            <Upload size={13} /> Import sessions
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              /* ── Journal View ── */
              <div className="grid lg:grid-cols-[1fr_380px] gap-4">
                {/* Journal editor */}
                <div
                  className={`rounded-[28px] flex flex-col gap-4 p-6 border min-h-[640px] ${isDark ? "bg-slate-900/70 border-white/10" : "bg-white border-slate-200"}`}
                >
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-9 h-9 rounded-2xl bg-violet-500/15 border border-violet-500/20 flex items-center justify-center">
                      <BookOpen size={16} className="text-violet-400" />
                    </div>
                    <div>
                      <h3
                        className={`font-display font-bold text-base ${isDark ? "text-white" : "text-slate-900"}`}
                      >
                        New Journal Entry
                      </h3>
                      <p
                        className={`text-xs ${isDark ? "text-slate-500" : "text-slate-400"}`}
                      >
                        Write freely — AI will reflect back an insight
                      </p>
                    </div>
                  </div>

                  <Textarea
                    data-ocid="journal.textarea"
                    value={journalText}
                    onChange={(e) => setJournalText(e.target.value)}
                    placeholder="What's on your mind today? How are you feeling? What happened? Write as much or as little as you'd like..."
                    className={`flex-1 min-h-[300px] resize-none text-sm border rounded-2xl p-4 placeholder-slate-500 focus-visible:ring-violet-500/40 ${isDark ? "bg-white/4 border-white/10 text-white" : "bg-slate-50 border-slate-200 text-slate-900"}`}
                  />

                  <div className="flex items-center justify-between">
                    <span
                      className={`text-xs ${isDark ? "text-slate-600" : "text-slate-400"}`}
                    >
                      {journalText.length} characters
                    </span>
                    <button
                      type="button"
                      data-ocid="journal.submit_button"
                      onClick={submitJournalEntry}
                      disabled={!journalText.trim() || isJournalLoading}
                      className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white transition-all disabled:opacity-40 hover:opacity-90"
                      style={{
                        background:
                          "linear-gradient(135deg, oklch(0.55 0.22 293), oklch(0.50 0.20 260))",
                      }}
                    >
                      {isJournalLoading ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />{" "}
                          Reflecting...
                        </>
                      ) : (
                        <>
                          <Sparkles size={14} /> Save & Reflect
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Journal history */}
                <div
                  className={`rounded-[28px] flex flex-col gap-4 p-5 border h-[640px] overflow-hidden ${isDark ? "bg-slate-900/70 border-white/10" : "bg-white border-slate-200"}`}
                >
                  <div>
                    <h3
                      className={`font-display font-bold text-sm mb-3 ${isDark ? "text-white" : "text-slate-900"}`}
                    >
                      Past Entries
                    </h3>
                    <div className="relative">
                      <Search
                        size={12}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                      />
                      <input
                        data-ocid="journal.search_input"
                        type="text"
                        placeholder="Search entries..."
                        value={journalSearch}
                        onChange={(e) => setJournalSearch(e.target.value)}
                        className={`w-full border rounded-xl pl-8 pr-3 py-2 text-xs placeholder-slate-600 focus:outline-none focus:border-violet-500/40 ${isDark ? "bg-white/5 border-white/10 text-white" : "bg-slate-50 border-slate-200 text-slate-900"}`}
                      />
                    </div>
                  </div>

                  <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                    {journals.filter(
                      (j) =>
                        !journalSearch ||
                        j.text
                          .toLowerCase()
                          .includes(journalSearch.toLowerCase()),
                    ).length === 0 ? (
                      <div
                        data-ocid="journal.empty_state"
                        className={`text-xs text-center py-8 flex flex-col items-center gap-3 ${isDark ? "text-slate-600" : "text-slate-400"}`}
                      >
                        <BookOpen size={28} className="opacity-30" />
                        {journals.length === 0
                          ? "No journal entries yet. Write your first entry!"
                          : "No entries match your search."}
                      </div>
                    ) : (
                      journals
                        .filter(
                          (j) =>
                            !journalSearch ||
                            j.text
                              .toLowerCase()
                              .includes(journalSearch.toLowerCase()),
                        )
                        .map((entry, i) => (
                          <div
                            key={entry.id}
                            data-ocid={`journal.item.${i + 1}`}
                            className={`rounded-2xl p-4 border transition-all ${isDark ? "bg-white/4 border-white/8 hover:border-white/15" : "bg-slate-50 border-slate-200 hover:border-slate-300"}`}
                          >
                            <div className="flex items-center gap-2 mb-2">
                              <span
                                className={`text-[10px] px-2 py-0.5 rounded-full bg-gradient-to-r ${moodColors[entry.mood] ?? moodColors.Reflective} text-white`}
                              >
                                {entry.mood}
                              </span>
                              <span
                                className={`text-[10px] ${isDark ? "text-slate-600" : "text-slate-400"}`}
                              >
                                {entry.timestamp}
                              </span>
                            </div>
                            <p
                              className={`text-xs leading-relaxed mb-3 line-clamp-3 ${isDark ? "text-slate-300" : "text-slate-700"}`}
                            >
                              {entry.text}
                            </p>
                            {entry.aiResponse && (
                              <div
                                className={`rounded-xl p-3 border-l-2 border-violet-500/40 ${isDark ? "bg-violet-500/8" : "bg-violet-50"}`}
                              >
                                <div className="flex items-center gap-1 mb-1">
                                  <Bot size={10} className="text-violet-400" />
                                  <span className="text-[10px] font-semibold text-violet-400">
                                    SootheAI Reflection
                                  </span>
                                </div>
                                <p
                                  className={`text-xs leading-relaxed line-clamp-3 ${isDark ? "text-slate-400" : "text-slate-600"}`}
                                >
                                  {entry.aiResponse}
                                </p>
                              </div>
                            )}
                          </div>
                        ))
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* ── Safety Section ── */}
        <section
          id="safety"
          data-ocid="safety.section"
          className="py-20 px-5 md:px-10"
        >
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-12">
              <p className="text-xs font-semibold tracking-widest uppercase text-emerald-400 mb-3">
                Safety first
              </p>
              <h2
                className={`font-display font-bold text-3xl md:text-4xl ${
                  isDark ? "text-white" : "text-slate-900"
                }`}
              >
                Built with your wellbeing in mind
              </h2>
              <p
                className={`mt-4 text-base leading-7 max-w-2xl mx-auto ${
                  isDark ? "text-slate-400" : "text-slate-500"
                }`}
              >
                SootheAI is a reflection and clarity tool, not a replacement for
                professional mental health support.
              </p>
            </div>
            <div className="grid md:grid-cols-2 gap-5">
              {[
                {
                  icon: Shield,
                  title: "Not a therapist",
                  desc: "SootheAI offers structured thinking support. For clinical mental health concerns, please consult a licensed professional.",
                  ocid: "safety.card.1",
                },
                {
                  icon: Lock,
                  title: "Data stays local",
                  desc: "All your sessions are stored only in your browser. Nothing is sent to external servers without your consent.",
                  ocid: "safety.card.2",
                },
                {
                  icon: LifeBuoy,
                  title: "Crisis resources",
                  desc: "If you're in crisis, please contact a crisis line. In the US: 988 Suicide & Crisis Lifeline (call or text 988).",
                  ocid: "safety.card.3",
                },
                {
                  icon: CheckCircle2,
                  title: "Anonymous by default",
                  desc: "You can use SootheAI without creating an account. Your privacy is respected from the first message.",
                  ocid: "safety.card.4",
                },
              ].map(({ icon: Icon, title, desc, ocid }) => (
                <div
                  key={ocid}
                  data-ocid={ocid}
                  className={`flex gap-4 p-6 rounded-[24px] border ${
                    isDark
                      ? "bg-white/3 border-white/8"
                      : "bg-white border-slate-200"
                  }`}
                >
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/25 text-emerald-400 flex items-center justify-center shrink-0">
                    <Icon size={18} />
                  </div>
                  <div>
                    <h3
                      className={`font-semibold text-sm mb-1 ${
                        isDark ? "text-white" : "text-slate-900"
                      }`}
                    >
                      {title}
                    </h3>
                    <p
                      className={`text-xs leading-relaxed ${
                        isDark ? "text-slate-400" : "text-slate-500"
                      }`}
                    >
                      {desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── How It Works ── */}
        <section
          className={`py-20 px-5 md:px-10 border-t ${
            isDark ? "border-white/10" : "border-slate-200"
          }`}
        >
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-12">
              <p className="text-xs font-semibold tracking-widest uppercase text-violet-400 mb-3">
                How it works
              </p>
              <h2
                className={`font-display font-bold text-3xl md:text-4xl ${
                  isDark ? "text-white" : "text-slate-900"
                }`}
              >
                Three steps to clarity
              </h2>
            </div>
            <div className="grid md:grid-cols-3 gap-6">
              {[
                {
                  step: "01",
                  title: "Share what's happening",
                  desc: "Type out what's on your mind — a situation, a feeling, or a conflict. No perfect words needed.",
                },
                {
                  step: "02",
                  title: "Receive structured guidance",
                  desc: "SootheAI identifies your emotional state and responds with logical, empathetic steps forward.",
                },
                {
                  step: "03",
                  title: "Reflect and grow",
                  desc: "Your sessions are saved as a journal. Return to see patterns, track moods, and build clarity over time.",
                },
              ].map(({ step, title, desc }) => (
                <div key={step} className="relative">
                  <div className="text-5xl font-black font-display bg-gradient-to-r from-violet-400/30 to-sky-400/30 bg-clip-text text-transparent mb-4">
                    {step}
                  </div>
                  <h3
                    className={`font-semibold text-base mb-2 ${
                      isDark ? "text-white" : "text-slate-900"
                    }`}
                  >
                    {title}
                  </h3>
                  <p
                    className={`text-sm leading-relaxed ${
                      isDark ? "text-slate-400" : "text-slate-500"
                    }`}
                  >
                    {desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Who It's For ── */}
        <section
          data-ocid="who.section"
          className={`py-20 px-5 md:px-10 border-t ${isDark ? "border-white/10" : "border-slate-200"}`}
        >
          <div className="max-w-5xl mx-auto">
            <div className="text-center mb-12">
              <p className="text-xs font-semibold tracking-widest uppercase text-violet-400 mb-3">
                Made for everyone
              </p>
              <h2
                className={`font-display font-bold text-3xl md:text-4xl ${isDark ? "text-white" : "text-slate-900"}`}
              >
                Who It's For
              </h2>
              <p
                className={`mt-4 text-base max-w-2xl mx-auto ${isDark ? "text-slate-400" : "text-slate-500"}`}
              >
                SootheAI is designed to meet you wherever you are — in school,
                at work, or on your healing journey.
              </p>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                {
                  icon: GraduationCap,
                  title: "Students",
                  desc: "Exam stress, burnout, and focus issues — SootheAI helps students navigate academic pressure with empathy.",
                  color: "from-violet-500/20 to-purple-500/20",
                  border: "border-violet-500/20",
                  iconColor: "text-violet-400",
                  ocid: "who.students.card",
                  mode: "student" as const,
                },
                {
                  icon: Briefcase,
                  title: "Employees",
                  desc: "Workplace burnout, deadline stress, and work-life balance — tailored support for professionals.",
                  color: "from-sky-500/20 to-blue-500/20",
                  border: "border-sky-500/20",
                  iconColor: "text-sky-400",
                  ocid: "who.employees.card",
                  mode: "employee" as const,
                },
                {
                  icon: Heart,
                  title: "Therapy Support",
                  desc: "CBT-inspired reflection, guided exercises, and structured emotional support for deeper healing.",
                  color: "from-rose-500/20 to-pink-500/20",
                  border: "border-rose-500/20",
                  iconColor: "text-rose-400",
                  ocid: "who.therapy.card",
                  mode: "therapy" as const,
                },
                {
                  icon: BookOpen,
                  title: "Journaling",
                  desc: "AI-powered journaling with retention — write, reflect, and grow with every entry.",
                  color: "from-emerald-500/20 to-teal-500/20",
                  border: "border-emerald-500/20",
                  iconColor: "text-emerald-400",
                  ocid: "who.journaling.card",
                  mode: null,
                },
              ].map(
                ({
                  icon: Icon,
                  title,
                  desc,
                  color,
                  border,
                  iconColor,
                  ocid,
                  mode,
                }) => (
                  <button
                    type="button"
                    key={ocid}
                    data-ocid={ocid}
                    onClick={() => {
                      if (mode) {
                        setChatMode(mode);
                        setActiveView("chat");
                      } else {
                        setActiveView("journal");
                      }
                      productRef.current?.scrollIntoView({
                        behavior: "smooth",
                      });
                    }}
                    className={`text-left rounded-[24px] p-6 border bg-gradient-to-br transition-all hover:-translate-y-1 hover:shadow-xl ${
                      isDark
                        ? `bg-white/3 ${border} ${color} hover:border-opacity-40`
                        : "bg-white border-slate-200 hover:border-slate-300 shadow-sm hover:shadow-md"
                    }`}
                  >
                    <div
                      className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-5 border bg-gradient-to-br ${color} ${border}`}
                    >
                      <Icon size={22} className={iconColor} />
                    </div>
                    <h3
                      className={`font-display font-bold text-base mb-2 ${isDark ? "text-white" : "text-slate-900"}`}
                    >
                      {title}
                    </h3>
                    <p
                      className={`text-sm leading-relaxed ${isDark ? "text-slate-400" : "text-slate-500"}`}
                    >
                      {desc}
                    </p>
                    <div
                      className={`mt-4 flex items-center gap-1 text-xs font-semibold ${iconColor}`}
                    >
                      Try it <ChevronRight size={12} />
                    </div>
                  </button>
                ),
              )}
            </div>
          </div>
        </section>

        {/* ── About APR United ── */}
        <section
          data-ocid="about.section"
          className={`py-20 px-5 md:px-10 ${
            isDark
              ? "bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900 border-t border-white/5"
              : "bg-gradient-to-br from-slate-50 via-white to-slate-100 border-t border-slate-200"
          }`}
        >
          <div className="max-w-5xl mx-auto">
            {/* Header */}
            <div className="text-center mb-14">
              <img
                src="/assets/uploads/ChatGPT-Image-Mar-17-2026-03_38_47-PM-1.png"
                alt="APR United"
                className="h-16 mx-auto mb-6 object-contain"
              />
              <h2
                className={`text-3xl md:text-4xl font-black tracking-tight mb-3 ${
                  isDark ? "text-white" : "text-slate-900"
                }`}
              >
                Built by{" "}
                <span className="bg-gradient-to-r from-violet-400 to-sky-400 bg-clip-text text-transparent">
                  APR United
                </span>
              </h2>
              <p
                className={`text-base ${
                  isDark ? "text-slate-400" : "text-slate-500"
                }`}
              >
                The company behind SootheAI.io
              </p>
            </div>

            {/* Founder Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              {[
                {
                  name: "Prashant Thakur",
                  role: "CEO, APR United",
                  initials: "PT",
                  color: "from-violet-500 to-purple-600",
                },
                {
                  name: "Ankit Singh",
                  role: "MD, APR United",
                  initials: "AS",
                  color: "from-sky-500 to-blue-600",
                },
                {
                  name: "Raj Patwa",
                  role: "Vice President, APR United",
                  initials: "RP",
                  color: "from-emerald-500 to-teal-600",
                },
              ].map(({ name, role, initials, color }) => (
                <div
                  key={name}
                  className={`rounded-2xl p-6 flex flex-col items-center text-center gap-4 border transition-all hover:-translate-y-1 ${
                    isDark
                      ? "bg-white/5 border-white/10 hover:border-white/20"
                      : "bg-white border-slate-200 hover:border-slate-300 shadow-sm hover:shadow-md"
                  }`}
                >
                  <div
                    className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${color} flex items-center justify-center shadow-lg`}
                  >
                    <span className="text-white text-xl font-black tracking-tight">
                      {initials}
                    </span>
                  </div>
                  <div>
                    <p
                      className={`font-bold text-base ${
                        isDark ? "text-white" : "text-slate-900"
                      }`}
                    >
                      {name}
                    </p>
                    <p
                      className={`text-sm mt-0.5 ${
                        isDark ? "text-slate-400" : "text-slate-500"
                      }`}
                    >
                      {role}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Footer ── */}
        <footer
          className={`border-t py-8 px-5 md:px-10 ${
            isDark
              ? "border-white/10 bg-slate-950"
              : "border-slate-200 bg-slate-50"
          }`}
        >
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <div
                className={`w-7 h-7 rounded-xl flex items-center justify-center ${
                  isDark ? "bg-white/10" : "bg-violet-50"
                }`}
              >
                <MessageCircleHeart size={14} className="text-violet-400" />
              </div>
              <span
                className={`text-sm font-bold ${
                  isDark ? "text-white" : "text-slate-900"
                }`}
              >
                SootheAI.io
              </span>
            </div>

            {/* Social links */}
            <div className="flex items-center gap-3">
              <a
                href="https://github.com"
                target="_blank"
                rel="noopener noreferrer"
                className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all ${
                  isDark
                    ? "text-slate-500 hover:text-white hover:bg-white/10"
                    : "text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                }`}
              >
                <Github size={14} />
              </a>
              <a
                href="https://twitter.com"
                target="_blank"
                rel="noopener noreferrer"
                className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all ${
                  isDark
                    ? "text-slate-500 hover:text-white hover:bg-white/10"
                    : "text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                }`}
              >
                <Twitter size={14} />
              </a>
            </div>

            <p
              className={`text-xs text-center ${
                isDark ? "text-slate-600" : "text-slate-400"
              }`}
            >
              © {currentYear} SootheAI.io · Made by{" "}
              <span className="inline-flex items-center gap-1.5 font-semibold text-violet-400">
                <img
                  src="/assets/uploads/ChatGPT-Image-Mar-17-2026-03_38_47-PM-1.png"
                  alt="APR United"
                  className="h-5 object-contain"
                />
                APR United
              </span>
            </p>
            <div
              className={`flex items-center gap-4 text-xs ${
                isDark ? "text-slate-600" : "text-slate-400"
              }`}
            >
              <span>v{VERSION}</span>
              <span
                className={`px-2 py-1 rounded-lg ${
                  isDark
                    ? "bg-emerald-500/10 text-emerald-400"
                    : "bg-emerald-50 text-emerald-600"
                }`}
              >
                All data local
              </span>
            </div>
          </div>
        </footer>
      </div>
    </ErrorBoundary>
  );
}
