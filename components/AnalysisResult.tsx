
import React from 'react';
import { ReelAnalysis } from '../types';
import { CheckCircle, Info, Link, List, Hash, Download, Copy, Check, Search, ExternalLink, Zap, Video } from 'lucide-react';

interface Props {
  analysis: ReelAnalysis;
}

const AnalysisResult: React.FC<Props> = ({ analysis }) => {
  const [copied, setCopied] = React.useState(false);

  const copyToClipboard = () => {
    const text = `
# ${analysis.category}: ${analysis.fileName}
## Summary
${analysis.summary}
## Action Items
${analysis.todos.map(t => `- [ ] ${t}`).join('\n')}
## Key Takeaways
${analysis.takeaways.map(t => `- ${t}`).join('\n')}
    `;
    navigator.clipboard.writeText(text.trim());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const isLink = !!analysis.sourceUrl;

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="glass-card rounded-3xl p-8 relative overflow-hidden border-slate-700/50 shadow-2xl">
        <div className="flex justify-between items-start border-b border-slate-700 pb-6 mb-8">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <span className="px-3 py-1 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded-full text-[10px] font-black uppercase tracking-widest flex items-center gap-1">
                {isLink ? <Link size={10} /> : <Video size={10} />}
                {isLink ? 'Link Scanned' : 'Vision Analyzed'}
              </span>
              <span className="text-slate-600 font-black text-[10px] uppercase tracking-widest">•</span>
              <span className="text-slate-400 font-black text-[10px] uppercase tracking-widest">{analysis.category}</span>
            </div>
            <h2 className="text-3xl font-black text-white uppercase tracking-tighter line-clamp-1">Intelligence Report</h2>
          </div>
          <div className="flex gap-2">
            <button 
              onClick={copyToClipboard}
              className="p-3 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl text-slate-300 transition-all active:scale-90"
            >
              {copied ? <Check size={18} className="text-emerald-400" /> : <Copy size={18} />}
            </button>
          </div>
        </div>

        <div className="space-y-10">
          <section>
            <div className="flex items-center gap-2 text-indigo-400 mb-4">
              <Zap size={18} />
              <h3 className="text-xs font-black uppercase tracking-[0.2em]">The Insight</h3>
            </div>
            <p className="text-slate-200 leading-relaxed text-xl font-medium italic">
              "{analysis.summary}"
            </p>
          </section>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <section className="bg-emerald-500/5 p-8 rounded-3xl border border-emerald-500/10">
              <div className="flex items-center gap-2 text-emerald-400 mb-6">
                <CheckCircle size={20} />
                <h3 className="text-xs font-black uppercase tracking-widest">Execution Steps</h3>
              </div>
              <ul className="space-y-4">
                {analysis.todos.length > 0 ? analysis.todos.map((todo, i) => (
                  <li key={i} className="flex items-start gap-4 text-slate-300 text-sm leading-relaxed group">
                    <div className="mt-1 flex-shrink-0 w-5 h-5 rounded-md border border-emerald-500/20 bg-emerald-500/10 flex items-center justify-center text-[10px] font-black text-emerald-400">
                      {i + 1}
                    </div>
                    {todo}
                  </li>
                )) : <li className="text-slate-600 italic">No actions found.</li>}
              </ul>
            </section>

            <section className="bg-amber-500/5 p-8 rounded-3xl border border-amber-500/10">
              <div className="flex items-center gap-2 text-amber-400 mb-6">
                <List size={20} />
                <h3 className="text-xs font-black uppercase tracking-widest">Core Nuggets</h3>
              </div>
              <ul className="space-y-4">
                {analysis.takeaways.length > 0 ? analysis.takeaways.map((item, i) => (
                  <li key={i} className="flex items-start gap-3 text-slate-300 text-sm leading-relaxed">
                    <span className="text-amber-500 font-black">•</span>
                    {item}
                  </li>
                )) : <li className="text-slate-600 italic">No nuggets found.</li>}
              </ul>
            </section>
          </div>

          {analysis.resources.length > 0 && (
            <section className="bg-sky-500/5 p-6 rounded-3xl border border-sky-500/10">
              <div className="flex items-center gap-2 text-sky-400 mb-4">
                <Hash size={18} />
                <h3 className="text-xs font-black uppercase tracking-widest">Resources</h3>
              </div>
              <div className="flex flex-wrap gap-2">
                {analysis.resources.map((resource, i) => (
                  <span key={i} className="px-4 py-2 bg-slate-900 border border-slate-800 rounded-xl text-slate-400 text-xs font-bold">
                    {resource}
                  </span>
                ))}
              </div>
            </section>
          )}

          {analysis.groundingSources && analysis.groundingSources.length > 0 && (
            <div className="pt-8 border-t border-slate-800">
              <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-600 mb-4 flex items-center gap-2">
                <Search size={14} /> Source Verifications
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {analysis.groundingSources.map((source, i) => (
                  <a key={i} href={source.uri} target="_blank" className="p-3 bg-slate-900/50 border border-slate-800 rounded-xl hover:border-indigo-500/30 transition-all flex items-center justify-between group">
                    <span className="text-[11px] text-slate-500 group-hover:text-slate-300 truncate pr-4">{source.title}</span>
                    <ExternalLink size={12} className="text-slate-700" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AnalysisResult;
