import React, { useState } from 'react';
import { Sparkles, Send, X, CheckCircle2, AlertTriangle } from 'lucide-react';
import { aiApi, tasksApi } from '../../api/endpoints';
import { formatCurrency } from '@nihi/shared';
import toast from 'react-hot-toast';
import { extractErrorMessage } from '../../api/client';

interface AiAssistantDrawerProps {
  eventId?: string;
  eventTitle?: string;
  onTasksAdded?: () => void;
}

export const AiAssistantDrawer: React.FC<AiAssistantDrawerProps> = ({
  eventId,
  eventTitle,
  onTasksAdded,
}) => {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<'chat' | 'budget' | 'tasks' | 'invite' | 'summary'>('chat');
  const [messages, setMessages] = useState<{ role: 'user' | 'assistant'; content: string }[]>([
    {
      role: 'assistant',
      content: eventTitle
        ? `Hello! I'm NiHi AI. Ask me about budgeting, vendor strategy, checklists, or invitations for **${eventTitle}**. (Advisory only — bookings and payments always require your confirmation.)`
        : "Hello! I'm NiHi AI. Ask me anything about event planning, budgeting, or timelines.",
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [budgetSuggestions, setBudgetSuggestions] = useState<
    { category: string; label: string; percentage: number; suggestedMinor: number }[]
  >([]);
  const [budgetNarrative, setBudgetNarrative] = useState('');
  const [generatedTasks, setGeneratedTasks] = useState<
    { title: string; description: string; priority: string; dueDate: string }[]
  >([]);
  const [invitationText, setInvitationText] = useState('');
  const [summaryData, setSummaryData] = useState<{ summary: string; risks: string[] } | null>(null);
  const [isSimulated, setIsSimulated] = useState(false);

  const sendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;
    const nextMessages = [...messages, { role: 'user' as const, content: input.trim() }];
    setMessages(nextMessages);
    setInput('');
    setLoading(true);
    try {
      const res = await aiApi.chat(nextMessages, eventId);
      setIsSimulated(res.data.isSimulated);
      setMessages([...nextMessages, { role: 'assistant', content: res.data.content }]);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const loadBudgetSuggestions = async () => {
    setLoading(true);
    try {
      const res = await aiApi.suggestBudget({ eventId });
      setIsSimulated(res.data.isSimulated);
      setBudgetSuggestions(res.data.suggestions);
      setBudgetNarrative(res.data.narrative);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const loadGeneratedTasks = async () => {
    setLoading(true);
    try {
      const res = await aiApi.generateTasks({ eventId });
      setIsSimulated(res.data.isSimulated);
      setGeneratedTasks(res.data.tasks);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const importTasksToEvent = async () => {
    if (!eventId || generatedTasks.length === 0) return;
    setLoading(true);
    try {
      for (const t of generatedTasks) {
        await tasksApi.create({
          eventId,
          title: t.title,
          description: t.description,
          priority: t.priority,
          dueDate: t.dueDate,
        });
      }
      toast.success(`Added ${generatedTasks.length} tasks to your checklist`);
      onTasksAdded?.();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const loadInvitation = async (tone: 'warm' | 'formal') => {
    if (!eventId) return;
    setLoading(true);
    try {
      const res = await aiApi.generateInvitation({ eventId, tone });
      setIsSimulated(res.data.isSimulated);
      setInvitationText(res.data.content);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const loadSummary = async () => {
    if (!eventId) return;
    setLoading(true);
    try {
      const res = await aiApi.eventSummary(eventId);
      setIsSimulated(res.data.isSimulated);
      setSummaryData({ summary: res.data.summary, risks: res.data.risks });
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-6 right-6 z-40 inline-flex items-center gap-2 rounded-full bg-navy-900 px-4 py-3 text-sm font-semibold text-ivory-50 shadow-xl ring-2 ring-gold-400/50 transition hover:bg-navy-800"
      >
        <Sparkles className="h-4 w-4 text-gold-400" />
        NiHi AI Advisor
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex justify-end bg-navy-950/40 backdrop-blur-xs">
          <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-surface-200 bg-navy-950 px-5 py-4 text-ivory-50">
              <div className="flex items-center gap-2.5">
                <Sparkles className="h-5 w-5 text-gold-400" />
                <div>
                  <h3 className="text-sm font-semibold">NiHi Planning Advisor</h3>
                  <p className="text-[11px] text-ivory-200/70">
                    {isSimulated ? 'Deterministic Planning Engine' : 'Advisory AI Assistant'}
                  </p>
                </div>
              </div>
              <button onClick={() => setOpen(false)} className="rounded-lg p-1 hover:bg-navy-800">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex gap-1 overflow-x-auto border-b border-surface-200 bg-surface-50 px-3 py-2 text-xs">
              {(['chat', 'budget', 'tasks', ...(eventId ? ['invite', 'summary'] : [])] as const).map(t => (
                <button
                  key={t}
                  onClick={() => {
                    setTab(t as typeof tab);
                    if (t === 'budget' && budgetSuggestions.length === 0) loadBudgetSuggestions();
                    if (t === 'tasks' && generatedTasks.length === 0) loadGeneratedTasks();
                    if (t === 'summary' && !summaryData) loadSummary();
                  }}
                  className={`rounded-md px-2.5 py-1.5 font-medium capitalize transition ${
                    tab === t ? 'bg-navy-900 text-white' : 'text-slate-600 hover:bg-surface-200/60'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              {tab === 'chat' && (
                <div className="space-y-3">
                  {messages.map((m, idx) => (
                    <div
                      key={idx}
                      className={`rounded-xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                        m.role === 'user'
                          ? 'ml-8 bg-navy-900 text-ivory-50'
                          : 'mr-4 border border-surface-200 bg-surface-50 text-navy-950'
                      }`}
                    >
                      {m.content}
                    </div>
                  ))}
                </div>
              )}

              {tab === 'budget' && (
                <div className="space-y-3">
                  <p className="text-xs text-slate-600">{budgetNarrative || 'Generating budget guidance...'}</p>
                  {budgetSuggestions.map(s => (
                    <div key={s.category} className="flex items-center justify-between rounded-lg border border-surface-200 p-3">
                      <div>
                        <p className="text-xs font-semibold text-navy-950">{s.label}</p>
                        <p className="text-[11px] text-slate-500">{s.percentage}% of budget</p>
                      </div>
                      <span className="text-sm font-semibold text-navy-900">
                        {formatCurrency(s.suggestedMinor)}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {tab === 'tasks' && (
                <div className="space-y-3">
                  {eventId && generatedTasks.length > 0 && (
                    <button onClick={importTasksToEvent} disabled={loading} className="btn-gold w-full text-xs">
                      <CheckCircle2 className="h-4 w-4" /> Add All to Event Checklist
                    </button>
                  )}
                  {generatedTasks.map((t, i) => (
                    <div key={i} className="rounded-lg border border-surface-200 p-3">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold text-navy-950">{t.title}</p>
                        <span className="rounded bg-ivory-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-gold-700">
                          {t.priority}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">{t.description}</p>
                    </div>
                  ))}
                </div>
              )}

              {tab === 'invite' && eventId && (
                <div className="space-y-3">
                  <div className="flex gap-2">
                    <button onClick={() => loadInvitation('warm')} className="btn-secondary flex-1 text-xs">
                      Warm Tone
                    </button>
                    <button onClick={() => loadInvitation('formal')} className="btn-secondary flex-1 text-xs">
                      Formal Tone
                    </button>
                  </div>
                  {invitationText && (
                    <div className="rounded-xl border border-surface-200 bg-ivory-50 p-4 text-xs whitespace-pre-wrap text-navy-950">
                      {invitationText}
                    </div>
                  )}
                </div>
              )}

              {tab === 'summary' && eventId && summaryData && (
                <div className="space-y-3">
                  <div className="rounded-xl border border-surface-200 bg-surface-50 p-4 text-xs leading-relaxed text-navy-950">
                    {summaryData.summary}
                  </div>
                  {summaryData.risks.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-amber-800">Attention Flags</p>
                      {summaryData.risks.map((r, i) => (
                        <div key={i} className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-900">
                          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          <span>{r}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {tab === 'chat' && (
              <form onSubmit={sendChat} className="flex gap-2 border-t border-surface-200 p-3">
                <input
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  placeholder="Ask about budget, timeline, or vendors..."
                  className="input-field text-xs"
                />
                <button type="submit" disabled={loading} className="btn-primary px-3">
                  <Send className="h-4 w-4" />
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
};
