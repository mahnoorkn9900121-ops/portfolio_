import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Bot,
  Check,
  Copy,
  Maximize2,
  MessageSquare,
  Minimize2,
  RefreshCw,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  groundedTopics?: string[];
}

interface PortfolioChatbotProps {
  displayName?: string;
  hasBottomBanner?: boolean;
  externalOpenSignal?: number;
  sessionId?: string;
  visitorId?: string;
}

const STARTER_PROMPTS = [
  "Tell me about Mahnoor's best projects.",
  'What AI skills and tools does she use?',
  'Which Python and data projects has she built?',
  'Show her live web deployments.',
  'What makes her portfolio stand out?',
  'How does she build AI-powered web apps?',
  'Is Mahnoor available for internships or roles?',
  'How can I contact or hire Mahnoor?',
];

function renderFormattedText(text: string): React.ReactNode {
  const lines = text.split('\n');
  const tokenRegex = /(https?:\/\/[^\s)]+|mailto:[^\s)]+|\*\*[^*]+\*\*)/g;

  return lines.map((line, lineIdx) => {
    const parts = line.split(tokenRegex);
    return (
      <React.Fragment key={`line-${lineIdx}`}>
        {parts.map((part, partIdx) => {
          if (part.startsWith('https://') || part.startsWith('http://')) {
            return (
              <a
                key={`part-${partIdx}`}
                href={part}
                target="_blank"
                rel="noopener noreferrer"
                className="underline decoration-[#0EA5E9]/70 underline-offset-2 hover:text-[#0284C7] dark:hover:text-[#7DD3FC]"
              >
                {part}
              </a>
            );
          }
          if (part.startsWith('mailto:')) {
            return (
              <a
                key={`part-${partIdx}`}
                href={part}
                className="underline decoration-[#0EA5E9]/70 underline-offset-2 hover:text-[#0284C7] dark:hover:text-[#7DD3FC]"
              >
                {part.replace(/^mailto:/, '')}
              </a>
            );
          }
          if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
            return (
              <strong key={`part-${partIdx}`} className="font-semibold">
                {part.slice(2, -2)}
              </strong>
            );
          }
          return <React.Fragment key={`part-${partIdx}`}>{part}</React.Fragment>;
        })}
        {lineIdx < lines.length - 1 && <br />}
      </React.Fragment>
    );
  });
}

export const PortfolioChatbot: React.FC<PortfolioChatbotProps> = ({
  displayName = 'Mahnoor',
  hasBottomBanner = false,
  externalOpenSignal = 0,
  sessionId,
  visitorId,
}) => {
  const [open, setOpen] = useState(() => externalOpenSignal > 0);
  const [expanded, setExpanded] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'model',
      text: `Hi! I'm ${displayName}'s RAG-grounded AI Assistant. Ask me about her Python & Pandas projects, AI chatbots, live Vercel deployments, or remote collaboration & hiring availability.`,
    },
  ]);

  const scrollEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (externalOpenSignal > 0) {
      setOpen(true);
    }
  }, [externalOpenSignal]);

  useEffect(() => {
    if (!open) return;
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading, open]);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => inputRef.current?.focus(), 120);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const handleCopyMessage = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleSend = async (customText?: string) => {
    const trimmed = (customText ?? input).trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const historyForApi = messages
      .filter((m) => m.id !== 'welcome')
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg]);
    if (!customText) setInput('');
    setError(null);
    setLastFailedPrompt(null);
    setLoading(true);

    const streamModelId = `model-${Date.now()}`;

    try {
      const response = await fetch('/api/chat/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: historyForApi,
          sessionId,
          visitorId,
        }),
      });

      const contentType = response.headers.get('content-type') || '';

      if (response.ok && contentType.includes('text/event-stream') && response.body) {
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let accumulatedText = '';
        let groundedTopics: string[] = [];
        let addedPlaceholder = false;

        const upsertStreamMessage = (nextText: string) => {
          setMessages((prev) => {
            if (!addedPlaceholder) {
              addedPlaceholder = true;
              return [
                ...prev,
                {
                  id: streamModelId,
                  role: 'model',
                  text: nextText,
                  groundedTopics,
                },
              ];
            }
            return prev.map((m) =>
              m.id === streamModelId
                ? { ...m, text: nextText, groundedTopics }
                : m
            );
          });
        };

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const blocks = buffer.split('\n\n');
          buffer = blocks.pop() || '';

          for (const block of blocks) {
            const lines = block.split('\n');
            let eventName = 'message';
            let dataLine = '';
            for (const line of lines) {
              if (line.startsWith('event:')) {
                eventName = line.slice(6).trim();
              } else if (line.startsWith('data:')) {
                dataLine += line.slice(5).trim();
              }
            }
            if (!dataLine) continue;
            try {
              const parsed = JSON.parse(dataLine) as {
                text?: string;
                delta?: string;
                reply?: string;
                groundedTopics?: string[];
                error?: string;
              };
              const piece = parsed.text ?? parsed.delta ?? '';
              if (eventName === 'meta' && Array.isArray(parsed.groundedTopics)) {
                groundedTopics = parsed.groundedTopics;
              } else if (eventName === 'delta' && piece) {
                accumulatedText += piece;
                upsertStreamMessage(accumulatedText);
              } else if (eventName === 'done') {
                if (parsed.reply && !accumulatedText) {
                  accumulatedText = parsed.reply;
                }
                if (Array.isArray(parsed.groundedTopics)) {
                  groundedTopics = parsed.groundedTopics;
                }
                if (accumulatedText) {
                  upsertStreamMessage(accumulatedText);
                }
              } else if (eventName === 'error') {
                throw new Error(parsed.error || 'AI streaming interrupted.');
              }
            } catch (parseErr) {
              if (parseErr instanceof Error && eventName === 'error') {
                throw parseErr;
              }
            }
          }
        }

        if (!accumulatedText.trim()) {
          throw new Error('No reply received from the AI assistant.');
        }
      } else {
        const fallbackRes = response.ok
          ? response
          : await fetch('/api/chat', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                message: trimmed,
                history: historyForApi,
                sessionId,
                visitorId,
              }),
            });

        const payload = (await fallbackRes.json().catch(() => ({}))) as {
          reply?: string;
          groundedTopics?: string[];
          error?: string;
        };

        if (!fallbackRes.ok || !payload.reply) {
          throw new Error(
            payload.error || 'Unable to get a response from the AI assistant.'
          );
        }

        setMessages((prev) => [
          ...prev,
          {
            id: streamModelId,
            role: 'model',
            text: payload.reply!,
            groundedTopics: payload.groundedTopics,
          },
        ]);
      }
    } catch (err) {
      setLastFailedPrompt(trimmed);
      setError(
        err instanceof Error
          ? err.message
          : 'Network error while reaching the AI assistant.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setError(null);
    setLastFailedPrompt(null);
    setMessages([
      {
        id: 'welcome',
        role: 'model',
        text: `Hi! I'm ${displayName}'s RAG-grounded AI Assistant. Ask me about her Python & Pandas projects, AI chatbots, live Vercel deployments, or remote collaboration & hiring availability.`,
      },
    ]);
  };

  return (
    <div
      className={`fixed right-3 sm:right-6 z-40 transition-all duration-200 ${
        hasBottomBanner ? 'bottom-32 sm:bottom-28' : 'bottom-3 sm:bottom-6'
      }`}
    >
      <AnimatePresence>
        {open && (
          <motion.section
            role="dialog"
            aria-label="AI Portfolio Chatbot"
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.96 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className={`studio-card mb-3 flex flex-col overflow-hidden rounded-2xl border border-slate-200 shadow-2xl dark:border-sky-500/30 dark:shadow-[0_24px_64px_rgba(0,0,0,0.85)] ${
              expanded
                ? 'h-[80dvh] max-h-[calc(100dvh-5.5rem)] w-[calc(100vw-1.5rem)] sm:w-[540px]'
                : 'h-[min(500px,calc(100dvh-6rem))] max-h-[calc(100dvh-5.5rem)] w-[calc(100vw-1.5rem)] sm:w-[400px]'
            }`}
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/90 px-4 py-3 dark:border-sky-500/20 dark:bg-[#0B121F]">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0284C7] text-white shadow-sm dark:bg-[#0EA5E9]">
                  <Bot className="h-4.5 w-4.5" />
                </div>
                <div className="min-w-0">
                  <h3 className="truncate font-display text-sm font-bold text-[#0F172A] dark:text-white">
                    Portfolio AI Assistant
                  </h3>
                  <p className="truncate text-[11px] text-slate-600 dark:text-slate-400">
                    Grounded in {displayName}&apos;s live data
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setExpanded((prev) => !prev)}
                  title={expanded ? 'Compact view' : 'Expand chat window'}
                  aria-label={expanded ? 'Compact chat window' : 'Expand chat window'}
                  className="hidden sm:inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:border-[#0284C7] hover:text-[#0284C7] dark:border-white/10 dark:bg-[#111A2B] dark:text-slate-300 dark:hover:border-[#38BDF8] dark:hover:text-[#38BDF8]"
                >
                  {expanded ? (
                    <Minimize2 className="h-3.5 w-3.5" />
                  ) : (
                    <Maximize2 className="h-3.5 w-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  title="Clear chat & start new"
                  aria-label="Clear chat conversation"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:border-[#0284C7] hover:text-[#0284C7] dark:border-white/10 dark:bg-[#111A2B] dark:text-slate-300 dark:hover:border-[#38BDF8] dark:hover:text-[#38BDF8]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close AI Chatbot"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:border-[#0284C7] hover:text-[#0284C7] dark:border-white/10 dark:bg-[#111A2B] dark:text-slate-300 dark:hover:border-[#38BDF8] dark:hover:text-[#38BDF8]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Messages Thread */}
            <div className="flex-1 space-y-3.5 overflow-y-auto bg-white/85 p-4 dark:bg-[#070B13]/95">
              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                const isCopied = copiedId === msg.id;
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed ${
                        isUser
                          ? 'rounded-br-sm bg-[#0284C7] text-white dark:bg-[#0EA5E9]'
                          : 'rounded-bl-sm border border-slate-200 bg-slate-50 text-[#0F172A] dark:border-sky-500/20 dark:bg-[#0F1726] dark:text-slate-100'
                      }`}
                    >
                      {renderFormattedText(msg.text)}
                    </div>

                    {!isUser && msg.id !== 'welcome' && (
                      <div className="mt-1 flex max-w-[88%] flex-wrap items-center gap-2 px-1">
                        <button
                          type="button"
                          onClick={() => handleCopyMessage(msg.id, msg.text)}
                          className="inline-flex items-center gap-1 font-mono text-[10px] text-slate-600 transition-colors hover:text-[#0284C7] dark:text-slate-400 dark:hover:text-[#7DD3FC]"
                        >
                          {isCopied ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-500" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                        {msg.groundedTopics && msg.groundedTopics.length > 0 && (
                          <span className="truncate font-mono text-[10px] text-slate-600 dark:text-slate-400">
                            · Grounded: {msg.groundedTopics.slice(0, 2).join(', ')}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Suggested Prompts on Fresh Thread */}
              {messages.length === 1 && !loading && (
                <div className="pt-1">
                  <p className="mb-2 flex items-center gap-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    <Sparkles className="h-3 w-3 text-[#0284C7] dark:text-[#38BDF8]" />
                    <span>Suggested portfolio questions</span>
                  </p>
                  <div className="flex max-h-48 flex-col gap-1.5 overflow-y-auto pr-1">
                    {STARTER_PROMPTS.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => handleSend(prompt)}
                        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-left text-xs font-medium text-slate-700 transition-colors hover:border-[#0284C7] hover:text-[#0284C7] dark:border-sky-500/20 dark:bg-[#0D1522] dark:text-slate-200 dark:hover:border-[#38BDF8] dark:hover:text-[#7DD3FC]"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {loading && (
                <div className="flex justify-start">
                  <div className="inline-flex items-center gap-1.5 rounded-2xl rounded-bl-sm border border-slate-200 bg-slate-50 px-3.5 py-2.5 dark:border-sky-500/20 dark:bg-[#0F1726]">
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#0284C7] dark:bg-[#38BDF8]" />
                    <span
                      className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#0EA5E9] dark:bg-[#38BDF8]"
                      style={{ animationDelay: '120ms' }}
                    />
                    <span
                      className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#14B8A6] dark:bg-[#2DD4BF]"
                      style={{ animationDelay: '240ms' }}
                    />
                  </div>
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="flex flex-col gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 dark:border-red-500/30 dark:bg-red-950/40 dark:text-red-200"
                >
                  <div className="flex items-start gap-2">
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#DC2626] dark:text-[#EF4444]" />
                    <span>{error}</span>
                  </div>
                  {lastFailedPrompt && (
                    <button
                      type="button"
                      onClick={() => handleSend(lastFailedPrompt)}
                      className="inline-flex w-fit items-center gap-1.5 rounded-lg bg-[#DC2626] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#B91C1C]"
                    >
                      <RefreshCw className="h-3 w-3" />
                      <span>Retry</span>
                    </button>
                  )}
                </div>
              )}

              <div ref={scrollEndRef} />
            </div>

            {/* Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="flex items-end gap-2 border-t border-slate-200 bg-slate-50/90 p-3 dark:border-sky-500/20 dark:bg-[#0B121F]"
            >
              <label htmlFor="portfolio-ai-input" className="sr-only">
                Ask AI Assistant
              </label>
              <textarea
                id="portfolio-ai-input"
                ref={inputRef}
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                placeholder="Ask about projects, Python/AI skills, or hiring..."
                className="max-h-24 min-h-[42px] flex-1 resize-none rounded-xl border border-slate-200 bg-white px-3 py-2 text-base sm:text-sm text-[#0F172A] placeholder:text-slate-500 focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16] dark:text-white dark:placeholder:text-slate-400 dark:focus:border-[#38BDF8]"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                aria-label="Send message"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0284C7] text-white transition-colors hover:bg-[#0369A1] disabled:opacity-45 dark:bg-[#0EA5E9] dark:hover:bg-[#0284C7]"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Floating Toggle Button */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          aria-label={open ? 'Close AI Chatbot' : 'Open AI Chatbot'}
          className="inline-flex h-12 items-center gap-2 rounded-full border border-sky-500/40 bg-[#0284C7] px-4.5 text-sm font-semibold text-white shadow-xl shadow-sky-600/25 transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#0369A1] dark:border-[#38BDF8]/60 dark:bg-[#0EA5E9] dark:text-white dark:shadow-[0_12px_32px_rgba(14,165,233,0.38)] dark:hover:bg-[#0284C7] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#06090F]"
        >
          {open ? (
            <>
              <X className="h-4 w-4" />
              <span>Close Chat</span>
            </>
          ) : (
            <>
              <MessageSquare className="h-4 w-4" />
              <span>AI Assistant</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
