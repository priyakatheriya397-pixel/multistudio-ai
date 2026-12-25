import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  BrainCircuit,
  CheckCircle2,
  FlaskConical,
  HelpCircle,
  Loader2,
  RotateCw,
  Send,
  Trophy,
  XCircle,
} from 'lucide-react';

type LabTool = 'assistant' | 'quiz' | 'study';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

interface SummaryResult {
  title: string;
  overview: string;
  takeaways: string[];
  keyTerms: { term: string; meaning: string }[];
}

interface FlashcardResult {
  topicTitle: string;
  cards: { front: string; back: string }[];
}

interface PracticeResult {
  topicTitle: string;
  items: { marks: string; question: string; answer: string }[];
}

interface AiSmartLabViewProps {
  housePoints: number;
  onAwardPoints: (points: number, reason: string) => void;
}

const SUBJECTS = ['General', 'Physics', 'Mathematics', 'Computer Science', 'ATL Robotics', 'Chemistry'];

const STARTER_PROMPTS = [
  'Explain Ohm’s Law with an everyday example',
  'Suggest 3 smart ATL Robotics projects for Tech Fest',
  'How do Python loops work? Show a quick snippet',
  'Tips to prepare for CBSE Class X Board Maths',
];

const QUIZ_TOPICS = [
  'Space & Astrophysics',
  'Electricity & Magnetism',
  'Python & Algorithms',
  'ATL Robotics & Sensors',
  'Organic Chemistry Basics',
  'Human Physiology',
];

export function AiSmartLabView({ housePoints, onAwardPoints }: AiSmartLabViewProps) {
  const [tool, setTool] = useState<LabTool>('assistant');

  // AI Assistant state
  const [subject, setSubject] = useState('General');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Welcome to the JPS Rudrapur AI Smart Lab. Ask me about Physics, Maths, Python, Chemistry, ATL Robotics, or Tech Fest project ideas.',
    },
  ]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  // Quiz state
  const [quizTopic, setQuizTopic] = useState('ATL Robotics & Sensors');
  const [quizDifficulty, setQuizDifficulty] = useState<'Foundation' | 'Intermediate' | 'Olympiad'>('Intermediate');
  const [quizTitle, setQuizTitle] = useState('');
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizLoading, setQuizLoading] = useState(false);
  const [quizError, setQuizError] = useState<string | null>(null);
  const [pointsAwardedForQuiz, setPointsAwardedForQuiz] = useState(false);

  // Study Tools state
  const [studyMode, setStudyMode] = useState<'summary' | 'flashcards' | 'questions'>('summary');
  const [studyInput, setStudyInput] = useState('');
  const [studyLoading, setStudyLoading] = useState(false);
  const [studyError, setStudyError] = useState<string | null>(null);
  const [summaryData, setSummaryData] = useState<SummaryResult | null>(null);
  const [flashcardData, setFlashcardData] = useState<FlashcardResult | null>(null);
  const [practiceData, setPracticeData] = useState<PracticeResult | null>(null);
  const [flippedCards, setFlippedCards] = useState<Record<number, boolean>>({});
  const [openAnswers, setOpenAnswers] = useState<Record<number, boolean>>({});

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, chatLoading]);

  const sendChat = async (overrideText?: string) => {
    const text = (overrideText ?? chatInput).trim();
    if (!text || chatLoading) return;
    setChatError(null);
    const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: 'user', text };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setChatInput('');
    setChatLoading(true);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject,
          messages: nextHistory.map((m) => ({ role: m.role, text: m.text })),
        }),
      });
      const data = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok || !data.reply) {
        throw new Error(data.error || 'Could not reach the AI assistant.');
      }
      setMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: 'assistant', text: data.reply! },
      ]);
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Network error.');
    } finally {
      setChatLoading(false);
    }
  };

  const generateQuiz = async () => {
    if (!quizTopic.trim() || quizLoading) return;
    setQuizError(null);
    setQuizLoading(true);
    setQuizQuestions([]);
    setQuizAnswers({});
    setQuizSubmitted(false);
    setPointsAwardedForQuiz(false);

    try {
      const res = await fetch('/api/ai/quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: quizTopic.trim(),
          difficulty: quizDifficulty,
          count: 5,
        }),
      });
      const data = (await res.json()) as { title?: string; questions?: QuizQuestion[]; error?: string };
      if (!res.ok || !Array.isArray(data.questions)) {
        throw new Error(data.error || 'Unable to generate quiz right now.');
      }
      setQuizTitle(data.title || `${quizTopic} Quiz`);
      setQuizQuestions(data.questions);
    } catch (err) {
      setQuizError(err instanceof Error ? err.message : 'Failed to generate quiz.');
    } finally {
      setQuizLoading(false);
    }
  };

  const submitQuiz = () => {
    if (quizQuestions.length === 0) return;
    setQuizSubmitted(true);
    const correctCount = quizQuestions.reduce(
      (acc, q, idx) => acc + (quizAnswers[idx] === q.correctIndex ? 1 : 0),
      0
    );
    if (!pointsAwardedForQuiz && correctCount > 0) {
      setPointsAwardedForQuiz(true);
      onAwardPoints(correctCount * 10, `AI Quiz: ${correctCount}/${quizQuestions.length} correct`);
    }
  };

  const runStudyTool = async () => {
    if (!studyInput.trim() || studyLoading) return;
    setStudyError(null);
    setStudyLoading(true);
    setSummaryData(null);
    setFlashcardData(null);
    setPracticeData(null);
    setFlippedCards({});
    setOpenAnswers({});

    try {
      const res = await fetch('/api/ai/study', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: studyMode,
          content: studyInput.trim(),
        }),
      });
      const data = (await res.json()) as {
        mode?: string;
        data?: SummaryResult | FlashcardResult | PracticeResult;
        error?: string;
      };
      if (!res.ok || !data.data) {
        throw new Error(data.error || 'Study tool request failed.');
      }
      if (data.mode === 'flashcards') setFlashcardData(data.data as FlashcardResult);
      else if (data.mode === 'questions') setPracticeData(data.data as PracticeResult);
      else setSummaryData(data.data as SummaryResult);
    } catch (err) {
      setStudyError(err instanceof Error ? err.message : 'Request failed.');
    } finally {
      setStudyLoading(false);
    }
  };

  const quizScore = quizQuestions.reduce(
    (acc, q, idx) => acc + (quizAnswers[idx] === q.correctIndex ? 1 : 0),
    0
  );

  return (
    <div className="fixed inset-0 z-20 flex items-start justify-center bg-[#040b18]/68 backdrop-blur-md pt-28 lg:pt-24 pb-4 px-3 sm:px-6 overflow-y-auto jps-scroll">
      <div className="animate-panel-in w-full max-w-[1220px] jps-glass-panel rounded-2xl overflow-hidden flex flex-col min-h-[600px] lg:h-[calc(100vh-118px)]">
        {/* Header Bar */}
        <div className="px-5 py-4 border-b border-[#2c4f82]/55 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
              AI Smart Lab
            </h1>
            <p className="text-xs sm:text-sm text-[#a6c5eb]">
              Powered by live server-side Gemini AI · Tutor, Science Quiz Generator &amp; Revision Studio
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#050e1f]/85 border border-[#2a4a78]/70">
              {[
                { id: 'assistant' as const, label: 'AI Assistant', icon: BrainCircuit },
                { id: 'quiz' as const, label: 'Science Quiz', icon: FlaskConical },
                { id: 'study' as const, label: 'Study Tools', icon: BookOpen },
              ].map((t) => {
                const Icon = t.icon;
                const active = tool === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTool(t.id)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#1d4ed8] text-white'
                        : 'text-[#b5d0f2] hover:text-white'
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 ${active ? 'text-[#fde68a]' : 'text-[#38bdf8]'}`} />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="px-3 py-1.5 rounded-xl bg-[#0d2447] border border-[#2c5288] text-xs text-[#dbeafe] tabular-nums flex items-center gap-1.5">
              <Trophy className="w-3.5 h-3.5 text-[#f4c663]" />
              <span>{housePoints} House Pts</span>
            </div>
          </div>
        </div>

        {/* =====================================================
            1. AI SCHOOL ASSISTANT
           ===================================================== */}
        {tool === 'assistant' && (
          <div className="flex-1 flex flex-col lg:flex-row min-h-0">
            {/* Sidebar subjects & quick prompts */}
            <aside className="lg:w-[270px] shrink-0 p-4 border-b lg:border-b-0 lg:border-r border-[#2c4f82]/50 flex flex-col gap-4 overflow-y-auto jps-scroll">
              <div>
                <h2 className="text-xs font-semibold text-[#9cc6f4] mb-2">Focus Subject</h2>
                <div className="grid grid-cols-2 gap-1.5">
                  {SUBJECTS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSubject(s)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-medium text-left cursor-pointer transition-colors truncate ${
                        subject === s
                          ? 'bg-[#f4c663] text-[#091830]'
                          : 'bg-[#0c2142] text-[#c7dcf5] hover:bg-[#15315f] border border-[#284b7d]/60'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <h2 className="text-xs font-semibold text-[#9cc6f4] mb-2">Try Asking</h2>
                <div className="flex flex-col gap-1.5">
                  {STARTER_PROMPTS.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => sendChat(p)}
                      disabled={chatLoading}
                      className="px-3 py-2 rounded-xl bg-[#0b1f3e] hover:bg-[#13305e] border border-[#274b7d]/60 text-xs text-[#dbeafe] text-left leading-snug cursor-pointer transition-colors disabled:opacity-50"
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            </aside>

            {/* Chat stream */}
            <div className="flex-1 flex flex-col min-h-[380px] lg:min-h-0">
              <div className="flex-1 p-4 sm:p-5 overflow-y-auto jps-scroll flex flex-col gap-3">
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`max-w-[88%] sm:max-w-[78%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                      m.role === 'user'
                        ? 'self-end bg-gradient-to-r from-[#1d4ed8] to-[#0284c7] text-white'
                        : 'self-start jps-glass-card text-[#eaf2ff]'
                    }`}
                  >
                    <div className={`text-[11px] mb-1 ${m.role === 'user' ? 'text-[#dbeafe]' : 'text-[#f4c663]'}`}>
                      {m.role === 'user' ? 'You' : `JPS AI Mentor · ${subject}`}
                    </div>
                    {m.text}
                  </div>
                ))}

                {chatLoading && (
                  <div className="self-start jps-glass-card rounded-2xl px-4 py-3 text-sm text-[#b8d3f2] flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-[#38bdf8]" />
                    <span>Thinking through your question...</span>
                  </div>
                )}

                {chatError && (
                  <div className="self-stretch rounded-xl bg-[#3d141c]/90 border border-[#b91c1c]/60 px-4 py-3 text-xs text-[#fecaca] flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{chatError}</span>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendChat();
                }}
                className="p-3 sm:p-4 border-t border-[#2c4f82]/50 flex items-center gap-2"
              >
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder={`Ask your JPS AI Mentor about ${subject}...`}
                  className="flex-1 px-4 py-2.5 rounded-xl bg-[#07152c] border border-[#2f568f] text-sm text-white placeholder-[#7fa3cc] focus:outline-none focus:border-[#38bdf8]"
                />
                <button
                  type="submit"
                  disabled={chatLoading || !chatInput.trim()}
                  className="px-4 py-2.5 rounded-xl bg-[#f4c663] hover:bg-[#f8d483] text-[#08152a] text-sm font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0 transition-colors"
                >
                  <Send className="w-4 h-4" />
                  <span className="hidden sm:inline">Send</span>
                </button>
              </form>
            </div>
          </div>
        )}

        {/* =====================================================
            2. AI SCIENCE & TECH QUIZ
           ===================================================== */}
        {tool === 'quiz' && (
          <div className="flex-1 p-4 sm:p-6 overflow-y-auto jps-scroll flex flex-col gap-5">
            {/* Controls */}
            <div className="jps-glass-card rounded-2xl p-4 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label htmlFor="quiz-topic" className="block text-xs font-medium text-[#a6c5eb] mb-1.5">
                    Quiz Topic
                  </label>
                  <input
                    id="quiz-topic"
                    type="text"
                    value={quizTopic}
                    onChange={(e) => setQuizTopic(e.target.value)}
                    placeholder="e.g. Newton's Laws, Python Lists, Photosynthesis"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#07152c] border border-[#2f568f] text-sm text-white placeholder-[#7fa3cc] focus:outline-none focus:border-[#38bdf8]"
                  />
                </div>
                <div>
                  <label htmlFor="quiz-diff" className="block text-xs font-medium text-[#a6c5eb] mb-1.5">
                    Difficulty
                  </label>
                  <select
                    id="quiz-diff"
                    value={quizDifficulty}
                    onChange={(e) => setQuizDifficulty(e.target.value as 'Foundation' | 'Intermediate' | 'Olympiad')}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#07152c] border border-[#2f568f] text-sm text-white focus:outline-none focus:border-[#38bdf8]"
                  >
                    <option value="Foundation">Foundation</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Olympiad">Olympiad</option>
                  </select>
                </div>
              </div>

              <button
                type="button"
                onClick={generateQuiz}
                disabled={quizLoading || !quizTopic.trim()}
                className="px-5 py-2.5 rounded-xl bg-[#f4c663] hover:bg-[#f8d483] text-[#08152a] text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                {quizLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <FlaskConical className="w-4 h-4" />}
                <span>{quizLoading ? 'Generating Quiz...' : 'Generate 5-Question Quiz'}</span>
              </button>
            </div>

            {/* Topic quick picks */}
            <div className="flex flex-wrap items-center gap-2">
              {QUIZ_TOPICS.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setQuizTopic(t)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
                    quizTopic === t
                      ? 'bg-[#1d4ed8] border-[#60a5fa] text-white'
                      : 'bg-[#0b1f3e] border-[#294c7e] text-[#c7dcf5] hover:bg-[#14305e]'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            {quizError && (
              <div className="rounded-xl bg-[#3d141c]/90 border border-[#b91c1c]/60 px-4 py-3 text-xs text-[#fecaca] flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{quizError}</span>
              </div>
            )}

            {quizQuestions.length === 0 && !quizLoading && !quizError && (
              <div className="jps-glass-card rounded-2xl p-8 text-center text-[#b8d3f2]">
                <HelpCircle className="w-8 h-8 mx-auto text-[#38bdf8] mb-2" />
                <p className="text-sm font-medium text-white">Ready to challenge your knowledge?</p>
                <p className="text-xs text-[#9ec4ee] mt-1">
                  Pick any STEM topic above and click Generate. Every right answer awards +10 House Points.
                </p>
              </div>
            )}

            {quizQuestions.length > 0 && (
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-lg font-semibold text-white" style={{ fontFamily: 'var(--font-display)' }}>
                    {quizTitle}
                  </h2>
                  {quizSubmitted && (
                    <span className="text-sm font-semibold text-[#f4c663] tabular-nums">
                      Score: {quizScore} / {quizQuestions.length} · +{quizScore * 10} House Points
                    </span>
                  )}
                </div>

                {quizQuestions.map((q, qi) => {
                  const chosen = quizAnswers[qi];
                  return (
                    <div key={qi} className="jps-glass-card rounded-2xl p-4 sm:p-5">
                      <p className="text-sm sm:text-[15px] font-semibold text-white leading-snug">
                        {qi + 1}. {q.question}
                      </p>
                      <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {q.options.map((opt, oi) => {
                          const selected = chosen === oi;
                          const isCorrect = q.correctIndex === oi;
                          let cls =
                            'bg-[#0a1d3b] hover:bg-[#13305e] border-[#2c4f82] text-[#dbeafe]';
                          if (quizSubmitted) {
                            if (isCorrect) {
                              cls = 'bg-[#0f3a2e] border-[#34d399] text-[#ecfdf5]';
                            } else if (selected && !isCorrect) {
                              cls = 'bg-[#451722] border-[#f87171] text-[#fee2e2]';
                            } else {
                              cls = 'bg-[#081730] border-[#20385c] text-[#8baad1]';
                            }
                          } else if (selected) {
                            cls = 'bg-[#1d4ed8] border-[#60a5fa] text-white';
                          }

                          return (
                            <button
                              key={oi}
                              type="button"
                              disabled={quizSubmitted}
                              onClick={() => setQuizAnswers((prev) => ({ ...prev, [qi]: oi }))}
                              className={`px-3.5 py-2.5 rounded-xl border text-left text-xs sm:text-sm flex items-center justify-between gap-2 cursor-pointer transition-colors disabled:cursor-default ${cls}`}
                            >
                              <span>{opt}</span>
                              {quizSubmitted && isCorrect && (
                                <CheckCircle2 className="w-4 h-4 text-[#34d399] shrink-0" />
                              )}
                              {quizSubmitted && selected && !isCorrect && (
                                <XCircle className="w-4 h-4 text-[#f87171] shrink-0" />
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {quizSubmitted && (
                        <p className="mt-3 text-xs text-[#fde68a] bg-[#0a2142] border border-[#2c5288] rounded-xl px-3.5 py-2">
                          {q.explanation}
                        </p>
                      )}
                    </div>
                  );
                })}

                {!quizSubmitted ? (
                  <button
                    type="button"
                    onClick={submitQuiz}
                    disabled={Object.keys(quizAnswers).length < quizQuestions.length}
                    className="self-end px-6 py-2.5 rounded-xl bg-[#f4c663] hover:bg-[#f8d483] text-[#08152a] text-sm font-semibold cursor-pointer disabled:opacity-50"
                  >
                    Submit Quiz ({Object.keys(quizAnswers).length}/{quizQuestions.length} answered)
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={generateQuiz}
                    className="self-end px-5 py-2.5 rounded-xl bg-[#1d4ed8] hover:bg-[#2563eb] text-white text-sm font-semibold flex items-center gap-2 cursor-pointer"
                  >
                    <RotateCw className="w-4 h-4" />
                    <span>Try Another Quiz</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* =====================================================
            3. SMART STUDY TOOLS
           ===================================================== */}
        {tool === 'study' && (
          <div className="flex-1 p-4 sm:p-6 overflow-y-auto jps-scroll flex flex-col gap-5">
            <div className="jps-glass-card rounded-2xl p-4 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#a6c5eb]">Select Study Output</span>
                <div className="flex items-center gap-1 p-1 rounded-xl bg-[#050e1f]/85 border border-[#2a4a78]/70">
                  {[
                    { id: 'summary' as const, label: 'Revision Summary' },
                    { id: 'flashcards' as const, label: 'Flashcards' },
                    { id: 'questions' as const, label: 'Exam Questions' },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setStudyMode(m.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                        studyMode === m.id ? 'bg-[#f4c663] text-[#091830]' : 'text-[#b5d0f2] hover:text-white'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <textarea
                value={studyInput}
                onChange={(e) => setStudyInput(e.target.value)}
                rows={4}
                placeholder="Enter a chapter topic (e.g. 'Laws of Motion & Friction') or paste your classroom notes..."
                className="w-full px-4 py-3 rounded-xl bg-[#07152c] border border-[#2f568f] text-sm text-white placeholder-[#7fa3cc] focus:outline-none focus:border-[#38bdf8] resize-none"
              />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {['Electromagnetic Induction', 'Photosynthesis Calvin Cycle', 'SQL Joins & Normalization'].map((sample) => (
                    <button
                      key={sample}
                      type="button"
                      onClick={() => setStudyInput(sample)}
                      className="px-2.5 py-1 rounded-lg bg-[#0b1f3e] hover:bg-[#14305e] border border-[#294c7e] text-[11px] text-[#bfd9f8] cursor-pointer"
                    >
                      {sample}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={runStudyTool}
                  disabled={studyLoading || !studyInput.trim()}
                  className="px-5 py-2 rounded-xl bg-[#1d4ed8] hover:bg-[#2563eb] text-white text-sm font-semibold flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {studyLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <BookOpen className="w-4 h-4 text-[#fde68a]" />}
                  <span>{studyLoading ? 'Preparing...' : 'Generate Study Aid'}</span>
                </button>
              </div>
            </div>

            {studyError && (
              <div className="rounded-xl bg-[#3d141c]/90 border border-[#b91c1c]/60 px-4 py-3 text-xs text-[#fecaca] flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{studyError}</span>
              </div>
            )}

            {/* Revision Summary Output */}
            {summaryData && (
              <div className="jps-glass-card rounded-2xl p-5 flex flex-col gap-4">
                <div>
                  <h2 className="text-lg font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
                    {summaryData.title}
                  </h2>
                  <p className="mt-1.5 text-sm text-[#dbeafe] leading-relaxed">{summaryData.overview}</p>
                </div>

                <div>
                  <h3 className="text-xs font-semibold text-[#f4c663] mb-2">Key Takeaways</h3>
                  <ul className="space-y-1.5 text-sm text-[#e6f0fc] list-disc pl-5">
                    {(summaryData.takeaways ?? []).map((pt, i) => (
                      <li key={i}>{pt}</li>
                    ))}
                  </ul>
                </div>

                {summaryData.keyTerms?.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 pt-2 border-t border-[#2b4f82]/50">
                    {summaryData.keyTerms.map((kt, i) => (
                      <div key={i} className="rounded-xl bg-[#07162e] border border-[#284a7c] p-3">
                        <div className="text-xs font-semibold text-[#38bdf8]">{kt.term}</div>
                        <div className="text-xs text-[#c7dcf5] mt-1 leading-relaxed">{kt.meaning}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Flashcards Output */}
            {flashcardData && (
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
                    {flashcardData.topicTitle}
                  </h2>
                  <span className="text-xs text-[#9ec4ee]">Click any card to flip</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {(flashcardData.cards ?? []).map((card, i) => {
                    const flipped = Boolean(flippedCards[i]);
                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setFlippedCards((prev) => ({ ...prev, [i]: !prev[i] }))}
                        className={`min-h-[140px] rounded-2xl p-4 text-left border transition-colors cursor-pointer flex flex-col justify-between ${
                          flipped
                            ? 'bg-[#0f2f54] border-[#38bdf8] text-white'
                            : 'jps-glass-card hover:bg-[#14305e] text-[#eaf2ff]'
                        }`}
                      >
                        <span className="text-[11px] font-medium text-[#f4c663]">
                          {flipped ? 'Answer' : `Card ${i + 1} · Prompt`}
                        </span>
                        <p className="text-sm font-medium leading-relaxed mt-2">
                          {flipped ? card.back : card.front}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Practice Exam Questions Output */}
            {practiceData && (
              <div className="flex flex-col gap-3">
                <h2 className="text-lg font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
                  {practiceData.topicTitle}
                </h2>
                {(practiceData.items ?? []).map((item, i) => {
                  const open = Boolean(openAnswers[i]);
                  return (
                    <div key={i} className="jps-glass-card rounded-2xl p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="text-xs text-[#f4c663] mb-1">
                            Question {i + 1} · {item.marks}
                          </div>
                          <p className="text-sm font-semibold text-white leading-snug">{item.question}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setOpenAnswers((prev) => ({ ...prev, [i]: !prev[i] }))}
                          className="px-3 py-1.5 rounded-lg bg-[#163461] hover:bg-[#1f4785] text-xs font-medium text-white shrink-0 cursor-pointer"
                        >
                          {open ? 'Hide Answer' : 'View Answer'}
                        </button>
                      </div>
                      {open && (
                        <p className="mt-3 pt-3 border-t border-[#294c7e] text-sm text-[#dbeafe] leading-relaxed">
                          {item.answer}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
