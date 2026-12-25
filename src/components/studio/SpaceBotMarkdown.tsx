import React, { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Sparkles, Terminal } from 'lucide-react';

interface SpaceBotMarkdownProps {
  content: string;
  animateReveal?: boolean;
  onRevealTick?: () => void;
}

type Block =
  | { type: 'code'; language: string; code: string }
  | { type: 'heading'; level: 1 | 2 | 3; text: string }
  | { type: 'blockquote'; text: string }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: string[] }
  | { type: 'hr' }
  | { type: 'paragraph'; text: string };

function parseBlocks(markdown: string): Block[] {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const blocks: Block[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Fenced code block
    const codeMatch = trimmed.match(/^```([\w-]*)\s*$/);
    if (codeMatch) {
      const language = (codeMatch[1] || 'code').toLowerCase();
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1; // skip closing fence
      blocks.push({ type: 'code', language, code: codeLines.join('\n') });
      continue;
    }

    // Horizontal rule
    if (/^([-*_]){3,}$/.test(trimmed)) {
      blocks.push({ type: 'hr' });
      i += 1;
      continue;
    }

    // Heading
    const headingMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      const level = Math.min(3, headingMatch[1].length) as 1 | 2 | 3;
      blocks.push({ type: 'heading', level, text: headingMatch[2].trim() });
      i += 1;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i += 1;
      }
      blocks.push({ type: 'blockquote', text: quoteLines.join(' ').trim() });
      continue;
    }

    // Unordered list
    if (/^([-*•])\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^([-*•])\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^([-*•])\s+/, ''));
        i += 1;
      }
      blocks.push({ type: 'ul', items });
      continue;
    }

    // Ordered list
    if (/^\d+[.)]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+[.)]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+[.)]\s+/, ''));
        i += 1;
      }
      blocks.push({ type: 'ol', items });
      continue;
    }

    // Paragraph (combine contiguous non-special lines)
    const paraLines: string[] = [trimmed];
    i += 1;
    while (i < lines.length) {
      const next = lines[i].trim();
      if (
        !next ||
        next.startsWith('```') ||
        next.startsWith('#') ||
        next.startsWith('>') ||
        /^([-*•])\s+/.test(next) ||
        /^\d+[.)]\s+/.test(next) ||
        /^([-*_]){3,}$/.test(next)
      ) {
        break;
      }
      paraLines.push(next);
      i += 1;
    }
    blocks.push({ type: 'paragraph', text: paraLines.join(' ') });
  }

  return blocks;
}

function renderInline(text: string): React.ReactNode[] {
  // Tokenize **bold**, `code`, and *italic* safely into React nodes
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*\n]+\*)/g;
  const parts = text.split(pattern);

  return parts.map((part, idx) => {
    if (!part) return null;
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong
          key={idx}
          className="font-semibold text-transparent bg-clip-text bg-gradient-to-r from-cyan-200 via-white to-amber-200"
        >
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 mx-0.5 rounded-md font-mono text-[12px] bg-cyan-500/12 border border-cyan-400/25 text-cyan-200"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={idx} className="italic text-violet-200">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

const CodeBlockCard: React.FC<{ language: string; code: string }> = ({ language, code }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="my-3 rounded-xl overflow-hidden border border-slate-700/80 bg-[#050810] shadow-[0_12px_32px_rgba(0,0,0,0.45)]">
      <div className="flex items-center justify-between gap-3 px-3.5 py-2 bg-[#0c1322] border-b border-slate-700/60">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-400/80" />
            <span className="w-2.5 h-2.5 rounded-full bg-amber-300/80" />
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/80" />
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] font-mono font-medium uppercase tracking-wider text-slate-300 ml-1 truncate">
            <Terminal size={11} className="text-cyan-300 shrink-0" />
            {language || 'code'}
          </span>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-slate-800/90 hover:bg-slate-700/90 border border-slate-600/60 text-slate-200 hover:text-cyan-200 transition-colors cursor-pointer shrink-0"
        >
          {copied ? (
            <>
              <Check size={12} className="text-emerald-400" />
              <span className="text-emerald-300">Copied</span>
            </>
          ) : (
            <>
              <Copy size={12} />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre className="p-3.5 overflow-x-auto text-[12.5px] leading-[1.6] font-mono text-slate-100 studio-scroll">
        <code>{code}</code>
      </pre>
    </div>
  );
};

export const SpaceBotMarkdown: React.FC<SpaceBotMarkdownProps> = ({
  content,
  animateReveal = false,
  onRevealTick,
}) => {
  const [visibleChars, setVisibleChars] = useState<number>(() =>
    animateReveal ? 0 : content.length
  );

  useEffect(() => {
    if (!animateReveal) {
      setVisibleChars(content.length);
      return;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setVisibleChars(content.length);
      return;
    }

    setVisibleChars(0);
    // Adaptive speed so short answers feel snappy (~0.7s) and long ones finish cleanly (~1.8s)
    const step = Math.max(3, Math.ceil(content.length / 46));
    let count = 0;
    const timer = window.setInterval(() => {
      count += step;
      if (count >= content.length) {
        setVisibleChars(content.length);
        onRevealTick?.();
        window.clearInterval(timer);
      } else {
        setVisibleChars(count);
        onRevealTick?.();
      }
    }, 24);

    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [content, animateReveal]);

  const displayedText = visibleChars >= content.length ? content : content.slice(0, visibleChars);
  const blocks = useMemo(() => parseBlocks(displayedText), [displayedText]);
  const isTyping = animateReveal && visibleChars < content.length;

  return (
    <div className="space-y-4 text-[18px] sm:text-[19.5px] leading-[1.72] text-slate-100 w-full">
      {blocks.map((block, index) => {
        if (block.type === 'code') {
          return <CodeBlockCard key={index} language={block.language} code={block.code} />;
        }

        if (block.type === 'heading') {
          if (block.level === 1) {
            return (
              <h2
                key={index}
                className="font-display text-[26px] sm:text-[30px] font-bold tracking-[-0.02em] leading-[1.2] text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-violet-200 to-amber-200 pt-1 pb-2 border-b border-cyan-400/25"
              >
                {renderInline(block.text)}
              </h2>
            );
          }
          if (block.level === 2) {
            return (
              <h3
                key={index}
                className="font-display text-[24px] sm:text-[26px] font-bold tracking-[-0.015em] leading-[1.25] text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-white to-amber-200 pt-2"
              >
                {renderInline(block.text)}
              </h3>
            );
          }
          return (
            <h4
              key={index}
              className="font-display text-[20px] sm:text-[22px] font-bold text-cyan-200 pt-1"
            >
              {renderInline(block.text)}
            </h4>
          );
        }

        if (block.type === 'blockquote') {
          return (
            <div
              key={index}
              className="my-3 px-5 py-3.5 rounded-r-xl border-l-4 border-cyan-400 bg-gradient-to-r from-cyan-500/14 via-violet-500/10 to-amber-400/10 text-[17px] sm:text-[18.5px] text-slate-50 flex items-start gap-3"
            >
              <Sparkles size={18} className="text-amber-300 shrink-0 mt-1" aria-hidden="true" />
              <div className="leading-relaxed">{renderInline(block.text)}</div>
            </div>
          );
        }

        if (block.type === 'ul') {
          return (
            <ul key={index} className="space-y-2.5 pl-1">
              {block.items.map((item, idx) => (
                <li key={idx} className="flex items-start gap-3.5">
                  <span
                    aria-hidden="true"
                    className="mt-[11px] w-2.5 h-2.5 rounded-[2px] rotate-45 shrink-0 bg-gradient-to-br from-cyan-300 via-violet-400 to-amber-300 shadow-[0_0_10px_rgba(34,211,238,0.7)]"
                  />
                  <span className="min-w-0 flex-1">{renderInline(item)}</span>
                </li>
              ))}
            </ul>
          );
        }

        if (block.type === 'ol') {
          return (
            <ol key={index} className="space-y-2.5 pl-0.5">
              {block.items.map((item, idx) => (
                <li key={idx} className="flex items-start gap-3.5">
                  <span
                    aria-hidden="true"
                    className="mt-1 w-7 h-7 rounded-lg shrink-0 inline-flex items-center justify-center text-[14px] font-bold tabular-nums bg-gradient-to-br from-cyan-400/20 to-violet-500/20 border border-cyan-400/40 text-cyan-200"
                  >
                    {idx + 1}
                  </span>
                  <span className="min-w-0 flex-1">{renderInline(item)}</span>
                </li>
              ))}
            </ol>
          );
        }

        if (block.type === 'hr') {
          return (
            <hr
              key={index}
              className="my-3 border-0 h-[1px] bg-gradient-to-r from-cyan-400/40 via-violet-400/35 to-transparent"
            />
          );
        }

        return (
          <p key={index} className="text-slate-100 leading-[1.72]">
            {renderInline(block.text)}
          </p>
        );
      })}
      {isTyping && (
        <span
          aria-hidden="true"
          className="inline-block w-2 h-5 align-middle ml-1 rounded-sm bg-cyan-300 animate-pulse"
        />
      )}
    </div>
  );
};
