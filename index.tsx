
import React, { useState, useEffect, useMemo } from 'react';
import { createRoot } from 'react-dom/client';
import { 
  Upload, 
  Video, 
  Link as LinkIcon,
  Sparkles, 
  Loader2, 
  Trash2, 
  Search, 
  ChevronRight,
  Library,
  Plus,
  ExternalLink,
  Info,
  Key,
  AlertCircle,
  HelpCircle,
  Zap,
  ShieldCheck,
  MousePointer2,
  FileVideo,
  ArrowRight,
  Copy,
  Check,
  Globe,
  Settings,
  Monitor,
  Download
} from 'lucide-react';
import { analyzeReel, analyzeReelByUrl } from './services/geminiService';
import { ReelAnalysis, AnalysisStatus } from './types';
import AnalysisResult from './components/AnalysisResult';

declare global {
  interface AIStudio {
    hasSelectedApiKey: () => Promise<boolean>;
    openSelectKey: () => Promise<void>;
  }
  interface Window {
    aistudio?: AIStudio;
  }
}

const App = () => {
  const [status, setStatus] = useState<AnalysisStatus>('idle');
  const [history, setHistory] = useState<ReelAnalysis[]>([]);
  const [currentAnalysis, setCurrentAnalysis] = useState<ReelAnalysis | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [inputTab, setInputTab] = useState<'upload' | 'link'>('upload');
  const [urlInput, setUrlInput] = useState('');
  const [showHelper, setShowHelper] = useState(false);
  const [hasKey, setHasKey] = useState<boolean>(false);
  const [codeCopied, setCodeCopied] = useState(false);

  useEffect(() => {
    checkKey();
    const params = new URLSearchParams(window.location.search);
    const sharedUrl = params.get('url');
    if (sharedUrl && /instagram\.com\/(reel|reels|p)\//.test(sharedUrl)) {
      setUrlInput(sharedUrl);
      setInputTab('link');
      handleUrlSubmit(sharedUrl);
    }

    const saved = localStorage.getItem('reelmind_history');
    if (saved) {
      try {
        setHistory(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to parse history", e);
      }
    }
  }, []);

  const checkKey = async () => {
    try {
      const selected = await window.aistudio?.hasSelectedApiKey();
      setHasKey(!!selected);
    } catch (e) {
      setHasKey(false);
    }
  };

  const handleSelectKey = async () => {
    await window.aistudio?.openSelectKey();
    setHasKey(true);
  };

  const saveToHistory = (analysis: ReelAnalysis) => {
    setHistory(prev => {
      const newHistory = [analysis, ...prev].slice(0, 100);
      localStorage.setItem('reelmind_history', JSON.stringify(newHistory));
      return newHistory;
    });
  };

  const deleteFromHistory = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const newHistory = history.filter(h => h.id !== id);
    setHistory(newHistory);
    localStorage.setItem('reelmind_history', JSON.stringify(newHistory));
    if (currentAnalysis?.id === id) setCurrentAnalysis(null);
  };

  const sanitizeUrl = (url: string) => {
    try {
      const u = new URL(url);
      return `${u.origin}${u.pathname}`;
    } catch (e) {
      return url;
    }
  };

  const handleUrlSubmit = async (urlToProcess?: string) => {
    let targetUrl = urlToProcess || urlInput;
    const isInstagramUrl = /instagram\.com\/(reel|reels|p)\//.test(targetUrl);
    
    if (!isInstagramUrl) {
      setError("Please provide a valid Instagram URL.");
      return;
    }

    targetUrl = sanitizeUrl(targetUrl);
    if (!hasKey) await handleSelectKey();

    setStatus('analyzing');
    setError(null);

    try {
      const result = await analyzeReelByUrl(targetUrl);
      
      if (result.summary.includes("inconclusive")) {
         setError(result.summary);
         setStatus('error');
         return;
      }

      const newAnalysis: ReelAnalysis = {
        id: crypto.randomUUID(),
        timestamp: Date.now(),
        fileName: "Reel Link Analysis",
        sourceUrl: targetUrl,
        ...result
      };
      setCurrentAnalysis(newAnalysis);
      saveToHistory(newAnalysis);
      setStatus('success');
      setUrlInput('');
    } catch (err: any) {
      setError(err.message || "Link analysis failed.");
      setStatus('error');
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []) as File[];
    if (files.length === 0) return;

    if (!hasKey) await handleSelectKey();

    setStatus('analyzing');
    setError(null);

    try {
      const file = files[0];
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve((reader.result as string).split(',')[1]);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      const result = await analyzeReel(base64, file.type);
      const newAnalysis: ReelAnalysis = {
        id: crypto.randomUUID(),
        timestamp: Date.now(),
        fileName: file.name,
        ...result
      };
      setCurrentAnalysis(newAnalysis);
      saveToHistory(newAnalysis);
      setStatus('success');
    } catch (err: any) {
      setError(err.message || "Analysis failed.");
      setStatus('error');
    }
  };

  const copyBookmarklet = () => {
    navigator.clipboard.writeText(downloadBookmarkletCode);
    setCodeCopied(true);
    setTimeout(() => setCodeCopied(false), 2000);
  };

  const filteredHistory = useMemo(() => {
    return history.filter(item => {
      const contentStr = (item.summary + item.category + item.fileName).toLowerCase();
      return contentStr.includes(searchTerm.toLowerCase()) && (selectedCategory === 'All' || item.category === selectedCategory);
    });
  }, [history, searchTerm, selectedCategory]);

  const categories = useMemo(() => ['All', ...Array.from(new Set(history.map(h => h.category)))], [history]);

  // Simplified and more robust bookmarklet that copies the URL then opens the downloader
  const downloadBookmarkletCode = `javascript:(function(){const u=window.location.href;if(!u.includes('instagram.com')){alert('Click this while watching a Reel!');return;}const temp=document.createElement('input');document.body.appendChild(temp);temp.value=u;temp.select();document.execCommand('copy');document.body.removeChild(temp);alert('Link copied to clipboard! Now paste it on the downloader site.');window.open('https://snapinsta.to','_blank');})();`;

  const isInputView = status === 'analyzing' || status === 'error' || (!currentAnalysis && status === 'idle');

  return (
    <div className="min-h-screen flex flex-col p-4 md:p-8 max-w-7xl mx-auto">
      <header className="w-full mb-10 flex flex-col md:flex-row justify-between items-center gap-6">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 instagram-gradient rounded-xl flex items-center justify-center shadow-lg shadow-pink-500/20">
            <Sparkles className="text-white" size={24} />
          </div>
          <div>
            <h1 className="text-3xl font-black tracking-tighter text-white">REELMIND</h1>
            <p className="text-slate-400 text-sm font-medium">Capture Knowledge from Instagram</p>
          </div>
        </div>

        <div className="flex items-center gap-4 bg-slate-800/50 p-1.5 rounded-full border border-slate-700">
          <button 
            onClick={handleSelectKey}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-all flex items-center gap-2 ${hasKey ? 'text-emerald-400' : 'bg-amber-600 text-white'}`}
          >
            <Key size={14} /> {hasKey ? 'API Key Active' : 'Set API Key'}
          </button>
          <div className="w-px h-4 bg-slate-700" />
          <button 
            onClick={() => { setCurrentAnalysis(null); setStatus('idle'); setError(null); }}
            className={`px-6 py-2 rounded-full text-sm font-semibold transition-all flex items-center gap-2 ${!currentAnalysis && status === 'idle' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400'}`}
          >
            <Plus size={16} /> New Library Item
          </button>
        </div>
      </header>

      <main className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-6">
          {isInputView ? (
            <div className="space-y-6">
              <div className="glass-card rounded-3xl p-1 transition-all">
                <div className="flex p-1 gap-1">
                  <button 
                    onClick={() => { setInputTab('upload'); setError(null); }}
                    className={`flex-1 py-4 rounded-2xl text-sm font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-all ${inputTab === 'upload' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}
                  >
                    <ShieldCheck size={18} className={inputTab === 'upload' ? 'text-white' : 'text-slate-600'} />
                    Reliable Vision
                  </button>
                  <button 
                    onClick={() => { setInputTab('link'); setError(null); }}
                    className={`flex-1 py-4 rounded-2xl text-sm font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-all ${inputTab === 'link' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}
                  >
                    <LinkIcon size={18} className={inputTab === 'link' ? 'text-white' : 'text-slate-600'} />
                    Quick Link
                  </button>
                </div>

                <div className="p-8 md:p-14 flex flex-col items-center justify-center min-h-[500px]">
                  {status === 'analyzing' ? (
                    <div className="text-center">
                      <div className="w-24 h-24 rounded-full bg-indigo-500/10 text-indigo-400 flex items-center justify-center mx-auto mb-8 animate-pulse border-2 border-indigo-500/20">
                        <Loader2 className="animate-spin" size={40} />
                      </div>
                      <h2 className="text-3xl font-black mb-2 uppercase tracking-tighter text-white">Extracting Knowledge...</h2>
                      <p className="text-slate-400 text-sm max-w-xs mx-auto">Gemini is watching and transcribing the content for your library.</p>
                    </div>
                  ) : inputTab === 'upload' ? (
                    <div className="w-full max-w-xl text-center">
                      <div className="w-20 h-20 rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center mx-auto mb-6 border border-emerald-500/20">
                        <Video size={32} />
                      </div>
                      <h2 className="text-2xl font-black mb-2 text-white">Vision Mode</h2>
                      <p className="text-slate-400 text-sm mb-8 leading-relaxed">
                        Instagram blocks metadata search. Use the video file directly for 100% accuracy.
                      </p>
                      
                      <div className="flex flex-col gap-6">
                        <label className="cursor-pointer instagram-gradient px-12 py-6 rounded-2xl font-black text-xl hover:scale-[1.03] transition-all shadow-2xl active:scale-95 flex items-center justify-center gap-3 text-white uppercase tracking-wider">
                          <Upload size={24} />
                          Select Reel File
                          <input type="file" className="hidden" accept="video/*" onChange={handleFileUpload} />
                        </label>

                        <div className="relative pt-6">
                          <div className="absolute inset-0 flex items-center" aria-hidden="true">
                            <div className="w-full border-t border-slate-800"></div>
                          </div>
                          <div className="relative flex justify-center text-xs uppercase font-black tracking-widest">
                            <span className="bg-[#1e293b] px-4 text-slate-500">Video download help</span>
                          </div>
                        </div>

                        <div className={`mt-2 bg-slate-900/40 border border-slate-800 rounded-3xl overflow-hidden transition-all duration-500 ${showHelper ? 'max-h-[1500px]' : 'max-h-16'}`}>
                          <button 
                            onClick={() => setShowHelper(!showHelper)}
                            className="w-full flex items-center justify-between p-5 text-sm font-bold text-slate-300 hover:text-white transition-colors"
                          >
                            <span className="flex items-center gap-2 uppercase tracking-widest text-[11px] font-black">
                              <Settings size={16} className="text-indigo-400" />
                              Manual Download Center
                            </span>
                            <ChevronRight size={18} className={`transition-transform duration-300 ${showHelper ? 'rotate-90' : ''}`} />
                          </button>
                          
                          <div className="p-8 pt-4 space-y-8 text-left border-t border-slate-800/50">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                              <div className="space-y-4">
                                <h4 className="text-[10px] font-black uppercase tracking-widest text-indigo-400 flex items-center gap-2">
                                  <ShieldCheck size={14} /> Method 1: The Bookmark
                                </h4>
                                <div className="p-4 bg-slate-800/40 border border-slate-700/50 rounded-xl space-y-4">
                                  <p className="text-[11px] text-slate-400 leading-relaxed">
                                    A bookmarklet is a tiny tool that lives in your browser bar.
                                  </p>
                                  <ol className="text-[10px] text-slate-500 space-y-3 list-decimal list-inside">
                                    <li>Right-click your Bookmark Bar -> <strong>Add Page</strong>.</li>
                                    <li>Name it <code>Save Reel</code>.</li>
                                    <li>Click Copy below and paste into the <strong>URL</strong> field:</li>
                                  </ol>
                                  <button 
                                    onClick={copyBookmarklet}
                                    className={`w-full py-3 rounded-lg border flex items-center justify-center gap-2 transition-all font-black uppercase tracking-widest text-[10px] ${codeCopied ? 'bg-emerald-600 border-emerald-500 text-white' : 'bg-slate-700 border-slate-600 text-slate-300 hover:bg-slate-600'}`}
                                  >
                                    {codeCopied ? <Check size={12} /> : <Copy size={12} />}
                                    {codeCopied ? 'Bookmark Code Copied' : 'Copy Bookmark Code'}
                                  </button>
                                </div>
                              </div>

                              <div className="space-y-4">
                                <h4 className="text-[10px] font-black uppercase tracking-widest text-emerald-400 flex items-center gap-2">
                                  <Globe size={14} /> Method 2: Manual Direct
                                </h4>
                                <div className="space-y-3">
                                  <p className="text-[11px] text-slate-400 leading-relaxed">
                                    If you can't add bookmarks, use these direct links. <strong>Snapinsta.to</strong> is recommended for DNS stability:
                                  </p>
                                  <div className="grid grid-cols-1 gap-2">
                                    <a href="https://snapinsta.to" target="_blank" className="flex items-center justify-between p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-lg text-[11px] text-emerald-400 hover:bg-emerald-500/20 transition-all font-black uppercase tracking-wider">
                                      Open Snapinsta.to <ExternalLink size={14} />
                                    </a>
                                    <a href="https://saveig.app/en/download-instagram-reels" target="_blank" className="flex items-center justify-between p-3 bg-slate-800/50 border border-slate-700 rounded-lg text-[10px] text-slate-300 hover:bg-slate-800 transition-all font-bold">
                                      Alt: SaveIG.app <ExternalLink size={12} />
                                    </a>
                                    <a href="https://igdownloader.app" target="_blank" className="flex items-center justify-between p-3 bg-slate-800/50 border border-slate-700 rounded-lg text-[10px] text-slate-300 hover:bg-slate-800 transition-all font-bold">
                                      Alt: IGDownloader <ExternalLink size={12} />
                                    </a>
                                  </div>
                                </div>
                              </div>
                            </div>
                            
                            <div className="p-5 bg-indigo-500/10 border border-indigo-500/20 rounded-2xl flex gap-4">
                               <div className="w-10 h-10 rounded-full bg-indigo-500/20 flex items-center justify-center flex-shrink-0">
                                  <ArrowRight size={20} className="text-indigo-400" />
                               </div>
                               <div>
                                 <h5 className="text-[10px] font-black uppercase tracking-widest text-indigo-400 mb-1">Simple Workflow</h5>
                                 <p className="text-[11px] text-slate-400 leading-relaxed">
                                   1. Copy the Reel URL from Instagram.<br/>
                                   2. Paste it into <strong>Snapinsta.to</strong> above and click Download.<br/>
                                   3. Save the resulting MP4 file to your computer.<br/>
                                   4. Drag that file here to <strong>ReelMind</strong>.
                                 </p>
                               </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="w-full max-w-md text-center">
                      <div className="w-20 h-20 rounded-full bg-slate-800 text-slate-400 flex items-center justify-center mx-auto mb-6 border border-slate-700">
                        <LinkIcon size={32} />
                      </div>
                      <h2 className="text-2xl font-black mb-2 text-white">Quick Link Analysis</h2>
                      <p className="text-slate-400 text-sm mb-8">Best for viral or highly-indexed public content.</p>
                      
                      <div className="flex flex-col gap-3">
                        <input 
                          type="text" 
                          placeholder="Paste Instagram URL..."
                          value={urlInput}
                          onChange={(e) => setUrlInput(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && handleUrlSubmit()}
                          className="w-full bg-slate-900 border border-slate-700 rounded-2xl py-4 px-6 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all shadow-inner font-medium"
                        />
                        <button 
                          onClick={() => handleUrlSubmit()}
                          disabled={!urlInput}
                          className="instagram-gradient py-4 rounded-2xl font-black text-lg hover:scale-[1.01] transition-all shadow-xl active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed uppercase tracking-wider"
                        >
                          Scan via Search
                        </button>
                      </div>

                      {error && (
                        <div className="mt-8 p-6 bg-slate-900/80 border border-amber-500/20 rounded-2xl text-left border-l-4 border-l-amber-500">
                           <div className="flex items-center gap-3 text-amber-500 mb-3">
                              <AlertCircle size={20} className="flex-shrink-0" />
                              <span className="font-black text-xs uppercase tracking-widest">Why did this fail?</span>
                           </div>
                           <p className="text-slate-300 text-sm leading-relaxed mb-6">
                             Instagram blocks search bots from seeing most Reel data. Use **Vision Mode** to let Gemini watch the video directly.
                           </p>
                           <button 
                             onClick={() => setInputTab('upload')}
                             className="w-full py-4 bg-emerald-600 text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-emerald-500 transition-all flex items-center justify-center gap-2 shadow-xl shadow-emerald-500/20"
                           >
                             <Upload size={14} /> Switch to Vision Mode
                           </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            currentAnalysis && <AnalysisResult analysis={currentAnalysis} />
          )}
        </div>

        <div className="lg:col-span-4 space-y-6">
          <div className="space-y-4">
            <h3 className="text-xs font-black uppercase tracking-[0.2em] text-slate-500 flex items-center gap-2">
              <Library size={14} /> Knowledge Library
            </h3>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
              <input 
                type="text" 
                placeholder="Search your insights..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-slate-800/50 border border-slate-700 rounded-xl py-2 pl-10 pr-4 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
              />
            </div>
            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
              {categories.map(cat => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider whitespace-nowrap transition-all border ${
                    selectedCategory === cat ? 'bg-indigo-600 border-indigo-500 text-white' : 'bg-slate-800 border-slate-700 text-slate-500'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
          
          <div className="space-y-3 max-h-[600px] overflow-y-auto pr-2 custom-scrollbar">
            {filteredHistory.length === 0 ? (
              <div className="p-12 text-center bg-slate-800/10 rounded-2xl border border-slate-800 border-dashed">
                <p className="text-slate-600 text-xs font-medium italic">Empty library</p>
              </div>
            ) : (
              filteredHistory.map((item) => (
                <div 
                  key={item.id}
                  onClick={() => { setCurrentAnalysis(item); setStatus('success'); }}
                  className={`group p-4 rounded-2xl border transition-all cursor-pointer relative ${
                    currentAnalysis?.id === item.id ? 'bg-indigo-600/10 border-indigo-500' : 'bg-slate-800/40 border-slate-700/50 hover:bg-slate-800/60'
                  }`}
                >
                  <div className="flex justify-between items-start mb-2">
                    <span className="text-[9px] font-black uppercase tracking-widest text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded">
                      {item.category}
                    </span>
                    <button onClick={(e) => deleteFromHistory(item.id, e)} className="opacity-0 group-hover:opacity-100 p-1 hover:text-red-400 text-slate-500 transition-all">
                      <Trash2 size={14} />
                    </button>
                  </div>
                  <h4 className="text-slate-200 font-black text-xs line-clamp-1 group-hover:text-white uppercase">
                    {item.fileName.replace(/\.[^/.]+$/, "")}
                  </h4>
                  <p className="text-slate-500 text-[11px] line-clamp-2 leading-relaxed mt-1">{item.summary}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </main>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #334155; border-radius: 10px; }
        .scrollbar-hide::-webkit-scrollbar { display: none; }
      `}</style>
    </div>
  );
};

const root = createRoot(document.getElementById('root')!);
root.render(<App />);
