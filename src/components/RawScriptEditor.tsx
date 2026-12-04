import React, { useState } from 'react';
import { FileText, ArrowRight, Copy, Check } from 'lucide-react';
import { CharacterVoice, DialogueLine } from '../types';

interface RawScriptEditorProps {
  characters: CharacterVoice[];
  lines: DialogueLine[];
  onSyncBackToTimeline: (rawText: string) => void;
  onCancel: () => void;
}

export const RawScriptEditor: React.FC<RawScriptEditorProps> = ({
  characters,
  lines,
  onSyncBackToTimeline,
  onCancel,
}) => {
  const initialText = lines
    .map((l) => {
      const speaker = characters.find((c) => c.id === l.speakerId)?.name || 'Speaker';
      return `${speaker}: ${l.text}`;
    })
    .join('\n\n');

  const [rawText, setRawText] = useState(initialText);
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(rawText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-zinc-900/80 rounded-2xl border border-zinc-800 p-3.5 sm:p-5 shadow-2xl backdrop-blur-md mb-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3 pb-3 border-b border-zinc-800">
        <div className="flex items-start sm:items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center flex-shrink-0">
            <FileText className="w-4 h-4 text-indigo-400" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">
              Raw Script & Screenplay Mode
            </h3>
            <p className="text-xs text-zinc-400">
              Edit the whole script in plain screenplay format. Lines starting with "Name:" map to speakers.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          <button
            onClick={handleCopy}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-zinc-300 hover:text-white bg-zinc-800 rounded-lg transition"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Copy Script'}</span>
          </button>
          <button
            onClick={onCancel}
            className="px-3 py-1.5 text-xs text-zinc-400 hover:text-white transition"
          >
            Back to Timeline
          </button>
        </div>
      </div>

      <textarea
        rows={12}
        value={rawText}
        onChange={(e) => setRawText(e.target.value)}
        placeholder="Speaker: Dialogue text..."
        className="w-full bg-zinc-950 font-mono text-xs text-white p-3.5 sm:p-4 rounded-xl border border-zinc-800 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 leading-relaxed"
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mt-3">
        <span className="text-[11px] text-zinc-500">
          Tip: You can use tags like &lt;gasp&gt;, &lt;sigh&gt;, &lt;laugh&gt;, &lt;breath&gt;, |yeah|, |mhm|, [whisper], [shout].
        </span>

        <button
          onClick={() => onSyncBackToTimeline(rawText)}
          className="w-full sm:w-auto flex items-center justify-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs rounded-xl shadow-md transition"
        >
          <span>Sync Back to Timeline</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
