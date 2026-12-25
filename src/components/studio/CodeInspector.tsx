import React, { useMemo, useState } from 'react';
import { Check, Copy, Edit3, Eye, Play } from 'lucide-react';
import { getTokenColor, tokenizeCodeLine } from '../../studio/syntaxHighlight';

interface CodeInspectorProps {
  code: string;
  onChangeCode: (nextCode: string) => void;
  onApplyCode: () => void;
  onCopy: () => void;
  copied: boolean;
}

export const CodeInspector: React.FC<CodeInspectorProps> = ({
  code,
  onChangeCode,
  onApplyCode,
  onCopy,
  copied,
}) => {
  const [editing, setEditing] = useState(false);

  const lines = useMemo(() => code.split('\n'), [code]);

  return (
    <div className="flex flex-col h-full bg-[#070b14] text-slate-200 min-h-[380px]">
      {/* Inspector sub-toolbar */}
      <div className="flex items-center justify-between gap-2 px-3.5 py-2 border-b border-slate-400/12 bg-[#0a1020]">
        <div className="flex items-center gap-2 text-[12px] font-mono text-slate-400 truncate">
          <span className="text-cyan-300 font-medium">index.html</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{lines.length} lines</span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {editing ? (
            <button
              type="button"
              onClick={() => {
                onApplyCode();
                setEditing(false);
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[12px] font-medium bg-cyan-400/15 text-cyan-200 border border-cyan-400/35 hover:bg-cyan-400/25 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Play size={12} />
              Run
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => setEditing((v) => !v)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[12px] font-medium text-slate-300 border border-slate-400/20 hover:border-slate-300/40 hover:text-white transition-colors whitespace-nowrap cursor-pointer"
          >
            {editing ? <Eye size={12} /> : <Edit3 size={12} />}
            {editing ? 'Highlight' : 'Edit'}
          </button>

          <button
            type="button"
            onClick={onCopy}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[12px] font-medium text-slate-300 border border-slate-400/20 hover:border-cyan-400/40 hover:text-cyan-200 transition-colors whitespace-nowrap cursor-pointer"
          >
            {copied ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      </div>

      {/* Body: highlighted view or editable textarea */}
      {editing ? (
        <textarea
          value={code}
          onChange={(e) => onChangeCode(e.target.value)}
          spellCheck={false}
          aria-label="Editable HTML source code"
          className="flex-1 w-full p-4 bg-[#070b14] text-[12.5px] leading-[1.6] font-mono text-slate-200 resize-none outline-none studio-scroll min-h-[340px]"
        />
      ) : (
        <div className="flex-1 overflow-auto studio-scroll p-3 text-[12px] leading-[1.6] font-mono">
          <table className="w-full border-collapse">
            <tbody>
              {lines.map((line, idx) => {
                const tokens = tokenizeCodeLine(line);
                return (
                  <tr key={idx} className="hover:bg-slate-800/30">
                    <td className="select-none pr-3 text-right align-top text-slate-600 tabular-nums w-10">
                      {idx + 1}
                    </td>
                    <td className="whitespace-pre align-top">
                      {line.length === 0 ? (
                        '\u00A0'
                      ) : (
                        tokens.map((tok, tIdx) => (
                          <span key={tIdx} style={{ color: getTokenColor(tok.type) }}>
                            {tok.text}
                          </span>
                        ))
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
