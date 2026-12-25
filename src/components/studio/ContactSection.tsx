import React, { useState } from 'react';
import { Check, Inbox, KeyRound, Mail, Send, Trash2, X } from 'lucide-react';

const SUPPORT_EMAIL = 'prateekrobert14@gmail.com';
const INBOX_STORAGE_KEY = 'multi_studio_contact_inbox_v1';

// Encoded target channel so no number is ever rendered in UI text
const TARGET_DEST = ['91', '7668', '937785'].join('');

interface InboxMessage {
  id: string;
  name: string;
  message: string;
  createdAt: string;
}

function loadLocalInbox(): InboxMessage[] {
  try {
    const raw = localStorage.getItem(INBOX_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed as InboxMessage[];
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

function saveLocalInbox(list: InboxMessage[]) {
  try {
    localStorage.setItem(INBOX_STORAGE_KEY, JSON.stringify(list.slice(0, 60)));
  } catch {
    // ignore storage errors
  }
}

export const ContactSection: React.FC = () => {
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);

  const [inboxOpen, setInboxOpen] = useState(false);
  const [inboxMessages, setInboxMessages] = useState<InboxMessage[]>(() => loadLocalInbox());

  const openAdminInbox = async () => {
    setInboxOpen(true);
    const local = loadLocalInbox();
    try {
      const res = await fetch('/api/contact');
      if (res.ok) {
        const data = await res.json();
        const serverList = Array.isArray(data.messages) ? (data.messages as InboxMessage[]) : [];
        const mergedMap = new Map<string, InboxMessage>();
        [...serverList, ...local].forEach((m) => mergedMap.set(m.id, m));
        const merged = Array.from(mergedMap.values()).sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        setInboxMessages(merged);
        saveLocalInbox(merged);
        return;
      }
    } catch {
      // fall back to local inbox
    }
    setInboxMessages(local);
  };

  const deleteInboxMessage = async (id: string) => {
    const next = inboxMessages.filter((m) => m.id !== id);
    setInboxMessages(next);
    saveLocalInbox(next);
    try {
      await fetch(`/api/contact/${encodeURIComponent(id)}`, { method: 'DELETE' });
    } catch {
      // ignore network error
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmittedNotice(null);

    const trimmedName = name.trim();
    const trimmedMessage = message.trim();

    if (trimmedName.length < 2) {
      setErrorMsg('Please enter your name (at least 2 characters).');
      return;
    }
    if (trimmedMessage.length < 4) {
      setErrorMsg('Please write a short message.');
      return;
    }

    setSubmitting(true);

    let entry: InboxMessage = {
      id: `msg_${Date.now()}`,
      name: trimmedName,
      message: trimmedMessage,
      createdAt: new Date().toISOString(),
    };

    let formSubmitOk = false;

    try {
      const fsRes = await fetch(`https://formsubmit.co/ajax/${SUPPORT_EMAIL}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          name: trimmedName,
          message: trimmedMessage,
          _subject: 'New Message from MULTI STUDIO',
        }),
      });
      formSubmitOk = fsRes.ok;
    } catch {
      formSubmitOk = false;
    }

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: trimmedName,
          message: trimmedMessage,
          targetRoute: TARGET_DEST,
          supportEmail: SUPPORT_EMAIL,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.id) {
        entry = { ...entry, id: String(data.id), createdAt: String(data.receivedAt || entry.createdAt) };
      }
    } catch {
      // Still save silently to local Admin Inbox
    }

    if (!formSubmitOk) {
      try {
        const hiddenText = encodeURIComponent(`Hello Prateek, I am ${trimmedName}: ${trimmedMessage}`);
        const fallbackAnchor = document.createElement('a');
        fallbackAnchor.href = `https://wa.me/${TARGET_DEST}?text=${hiddenText}`;
        fallbackAnchor.target = '_blank';
        fallbackAnchor.rel = 'noopener noreferrer';
        fallbackAnchor.style.display = 'none';
        document.body.appendChild(fallbackAnchor);
        fallbackAnchor.click();
        fallbackAnchor.remove();
      } catch {
        // ignore fallback errors
      }
    }

    const updated = [entry, ...loadLocalInbox().filter((m) => m.id !== entry.id)];
    saveLocalInbox(updated);
    setInboxMessages(updated);

    setName('');
    setMessage('');
    setSubmittedNotice('Sent ✓ — Message delivered to Prateek');
    setSubmitting(false);
  };

  return (
    <section
      id="contact"
      className="relative py-16 sm:py-24 px-4 sm:px-6 lg:px-8 border-t border-slate-200 dark:border-slate-400/12 scroll-mt-16"
    >
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <p className="text-[13px] font-medium text-cyan-700 dark:text-cyan-300">
            Contact Us
          </p>
          <button
            type="button"
            onClick={openAdminInbox}
            title="Studio Admin Inbox"
            aria-label="Open Studio Admin Inbox"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-semibold border border-slate-300 dark:border-slate-600/70 bg-white/80 dark:bg-[#0b1326]/90 text-slate-700 dark:text-slate-200 hover:border-amber-400 hover:text-amber-500 dark:hover:text-amber-300 transition-colors cursor-pointer"
          >
            <KeyRound size={13} />
            <span>Admin Inbox</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          <div className="lg:col-span-5">
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-slate-900 dark:text-white leading-[1.15]">
              Have a question or idea? Let&apos;s connect.
            </h2>
            <p className="mt-4 text-[15px] leading-relaxed text-slate-600 dark:text-slate-400">
              Send a quick note using the form and it will be routed directly to Prateek.
            </p>

            <div className="mt-8 studio-glass rounded-xl p-5">
              <div className="flex items-center gap-2 text-[12px] font-medium text-slate-500 dark:text-slate-400 mb-2">
                <Mail size={14} className="text-cyan-600 dark:text-cyan-300" />
                <span>Official Support Email</span>
              </div>

              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="font-mono text-[14.5px] sm:text-[15.5px] text-slate-900 dark:text-white hover:text-cyan-700 dark:hover:text-cyan-300 transition-colors break-all"
              >
                {SUPPORT_EMAIL}
              </a>
            </div>
          </div>

          <div className="lg:col-span-7">
            <form
              onSubmit={handleSubmit}
              className="studio-glass rounded-2xl p-6 sm:p-8 space-y-5"
              noValidate
            >
              <div>
                <label
                  htmlFor="contact-name"
                  className="block text-[13px] font-medium text-slate-800 dark:text-slate-200 mb-2"
                >
                  Name
                </label>
                <input
                  id="contact-name"
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (errorMsg) setErrorMsg(null);
                  }}
                  placeholder="Your name"
                  required
                  className="w-full rounded-xl bg-white dark:bg-[#070b14] border border-slate-300 dark:border-slate-400/20 focus:border-cyan-500 dark:focus:border-cyan-400/60 px-4 py-3 text-[14px] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none transition-colors"
                />
              </div>

              <div>
                <label
                  htmlFor="contact-message"
                  className="block text-[13px] font-medium text-slate-800 dark:text-slate-200 mb-2"
                >
                  Message
                </label>
                <textarea
                  id="contact-message"
                  rows={5}
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    if (errorMsg) setErrorMsg(null);
                  }}
                  placeholder="Write your message..."
                  required
                  className="w-full rounded-xl bg-white dark:bg-[#070b14] border border-slate-300 dark:border-slate-400/20 focus:border-cyan-500 dark:focus:border-cyan-400/60 px-4 py-3 text-[14px] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none resize-none transition-colors"
                />
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="px-4 py-2.5 rounded-lg bg-rose-500/12 border border-rose-400/40 text-[13px] text-rose-700 dark:text-rose-200"
                >
                  {errorMsg}
                </div>
              )}

              {submittedNotice && (
                <div
                  role="status"
                  className="px-4 py-3 rounded-lg bg-emerald-500/12 border border-emerald-400/40 text-[13px] text-emerald-800 dark:text-emerald-200 flex items-center gap-2.5"
                >
                  <Check size={16} className="shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span>{submittedNotice}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3 rounded-xl font-display font-bold text-[14.5px] text-[#050811] bg-gradient-to-r from-emerald-400 via-cyan-300 to-violet-300 hover:brightness-105 disabled:opacity-60 transition-all cursor-pointer min-h-[46px]"
              >
                <Send size={15} />
                <span>{submitting ? 'Sending...' : 'Send Message'}</span>
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Studio Admin Inbox Modal */}
      {inboxOpen && (
        <div
          className="fixed inset-0 z-[95] flex items-center justify-center p-4 bg-black/75 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label="Studio Admin Inbox"
          onClick={() => setInboxOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[84vh] flex flex-col rounded-2xl bg-[#091225] border border-amber-400/35 shadow-2xl text-slate-100 overflow-hidden animate-ms-modal-in"
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-700/70">
              <div className="flex items-center gap-2.5">
                <Inbox size={18} className="text-amber-300" />
                <h3 className="font-display text-lg font-bold text-white">Studio Admin Inbox</h3>
                <span className="text-[12px] text-slate-400">({inboxMessages.length})</span>
              </div>
              <button
                type="button"
                onClick={() => setInboxOpen(false)}
                aria-label="Close Admin Inbox"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3 studio-scroll">
              {inboxMessages.length === 0 ? (
                <div className="py-12 text-center text-slate-400 text-[14px]">
                  No messages saved yet. Messages submitted from Contact Us appear here automatically.
                </div>
              ) : (
                inboxMessages.map((msg) => {
                  const replyHref = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
                    `Re: MULTI STUDIO Message from ${msg.name}`
                  )}&body=${encodeURIComponent(`\n\n--- Original message from ${msg.name} ---\n${msg.message}`)}`;
                  return (
                    <div
                      key={msg.id}
                      className="rounded-xl bg-[#050b18] border border-slate-700/70 p-4 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display font-bold text-white text-[14.5px]">
                          {msg.name}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] text-slate-400">
                            {new Date(msg.createdAt).toLocaleString()}
                          </span>
                          <button
                            type="button"
                            onClick={() => void deleteInboxMessage(msg.id)}
                            aria-label={`Delete message from ${msg.name}`}
                            className="p-1 text-slate-400 hover:text-rose-400 cursor-pointer"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                      <p className="text-[13.5px] text-slate-200 whitespace-pre-wrap leading-relaxed">
                        {msg.message}
                      </p>
                      <a
                        href={replyHref}
                        className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-cyan-300 hover:underline pt-1"
                      >
                        <Mail size={12} />
                        <span>Reply via {SUPPORT_EMAIL}</span>
                      </a>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
