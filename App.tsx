
import React, { useState, useCallback, useEffect } from 'react';
import { AudioFeatures, Classification, ExplanationResult } from './types';
import FeatureControl from './components/FeatureControl';
import ForensicChart from './components/ForensicChart';
import EndpointTester from './components/EndpointTester';
import { generateForensicJustification } from './services/geminiService';

const STORAGE_KEY_FEATURES = 'audio_forensics_last_features';
const STORAGE_KEY_CLASSIFICATION = 'audio_forensics_last_classification';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'assistant' | 'tester'>('assistant');
  const [features, setFeatures] = useState<AudioFeatures>({
    pauseEntropy: 1.25,
    pitchJitter: 0.84,
    shimmer: 1.12,
    silenceNoiseVariance: 0.0045,
    prosodyDrift: 2.1,
    language: 'English (US)',
  });

  const [classification, setClassification] = useState<Classification>(Classification.AUTHENTIC);
  const [result, setResult] = useState<ExplanationResult>({ text: '', loading: false });
  const [hasSavedData, setHasSavedData] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY_FEATURES);
    setHasSavedData(!!saved);
  }, []);

  const updateFeature = useCallback((key: keyof AudioFeatures, val: any) => {
    setFeatures(prev => ({ ...prev, [key]: val }));
  }, []);

  const handleLoadLast = () => {
    const savedFeatures = localStorage.getItem(STORAGE_KEY_FEATURES);
    const savedClassification = localStorage.getItem(STORAGE_KEY_CLASSIFICATION);
    
    if (savedFeatures && savedClassification) {
      try {
        setFeatures(JSON.parse(savedFeatures));
        setClassification(savedClassification as Classification);
        setResult({ text: 'Last profile restored.', loading: false });
      } catch (e) {
        console.error("Failed to parse saved data", e);
      }
    }
  };

  const handleGenerate = async () => {
    setResult({ text: '', loading: true });
    localStorage.setItem(STORAGE_KEY_FEATURES, JSON.stringify(features));
    localStorage.setItem(STORAGE_KEY_CLASSIFICATION, classification);
    setHasSavedData(true);

    try {
      const justification = await generateForensicJustification(features, classification);
      setResult({ text: justification, loading: false });
    } catch (err: any) {
      setResult({ text: '', loading: false, error: err.message });
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 md:py-12">
      <header className="mb-8 text-center">
        <h1 className="text-3xl md:text-4xl font-bold text-slate-50 mb-2 flex items-center justify-center gap-3">
          <svg className="w-10 h-10 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
          </svg>
          Voice Detection Lab
        </h1>
        <p className="text-slate-400 max-w-2xl mx-auto text-xs md:text-sm uppercase tracking-[0.2em] font-light">
          Forensic Justification & Endpoint Validation Suite
        </p>
      </header>

      {/* Navigation Tabs */}
      <div className="flex justify-center mb-10">
        <div className="bg-slate-900 p-1 rounded-xl border border-slate-800 flex shadow-2xl relative z-10">
          <button
            onClick={() => setActiveTab('assistant')}
            className={`px-8 py-2.5 rounded-lg text-xs font-bold transition-all uppercase tracking-widest ${activeTab === 'assistant' ? 'bg-emerald-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}
          >
            Assistant
          </button>
          <button
            onClick={() => setActiveTab('tester')}
            className={`px-8 py-2.5 rounded-lg text-xs font-bold transition-all uppercase tracking-widest ${activeTab === 'tester' ? 'bg-emerald-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}
          >
            Tester
          </button>
        </div>
      </div>

      <div className="relative">
        {activeTab === 'assistant' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-in fade-in slide-in-from-left-4 duration-500">
            {/* Features Sidebar */}
            <div className="lg:col-span-4 space-y-4">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className="w-1 h-6 bg-emerald-500 rounded-full"></div>
                  <h2 className="text-sm font-bold uppercase tracking-widest text-slate-400">Analysis Inputs</h2>
                </div>
                {hasSavedData && (
                  <button 
                    onClick={handleLoadLast}
                    className="text-[9px] uppercase tracking-tighter text-slate-500 hover:text-emerald-400 flex items-center gap-1 transition-colors border border-slate-800 px-2 py-1 rounded bg-slate-900/50"
                  >
                    Restore
                  </button>
                )}
              </div>

              <div className="flex flex-col gap-2 p-3 bg-slate-900 rounded-lg border border-slate-800 shadow-sm">
                <label className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Language Context</label>
                <select 
                  value={features.language} 
                  onChange={(e) => updateFeature('language', e.target.value)}
                  className="bg-slate-800 border-none text-slate-100 text-sm rounded-md p-2 focus:ring-1 focus:ring-emerald-500 outline-none"
                >
                  <option>English (US)</option>
                  <option>English (UK)</option>
                  <option>Spanish</option>
                  <option>French</option>
                  <option>Mandarin</option>
                  <option>German</option>
                  <option>Neutral / Other</option>
                </select>
              </div>
              
              <FeatureControl label="Pause Entropy" value={features.pauseEntropy} min={0} max={5} step={0.01} onChange={(v) => updateFeature('pauseEntropy', v)} />
              <FeatureControl label="Pitch Jitter" value={features.pitchJitter} min={0} max={5} step={0.01} unit="%" onChange={(v) => updateFeature('pitchJitter', v)} />
              <FeatureControl label="Amplitude Shimmer" value={features.shimmer} min={0} max={5} step={0.01} unit="%" onChange={(v) => updateFeature('shimmer', v)} />
              <FeatureControl label="Silence Var." value={features.silenceNoiseVariance} min={0} max={1} step={0.0001} onChange={(v) => updateFeature('silenceNoiseVariance', v)} />
              <FeatureControl label="Prosody Drift" value={features.prosodyDrift} min={0} max={10} step={0.1} onChange={(v) => updateFeature('prosodyDrift', v)} />
            </div>

            {/* Main Content Area */}
            <div className="lg:col-span-8 space-y-6">
              <section className="bg-slate-900 rounded-2xl p-6 border border-slate-800 shadow-xl">
                <div className="flex items-center gap-2 mb-6">
                  <div className="w-1 h-6 bg-emerald-500 rounded-full"></div>
                  <h2 className="text-sm font-bold uppercase tracking-widest text-slate-400">Forensic Verdict</h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {Object.values(Classification).map((type) => (
                    <button
                      key={type}
                      onClick={() => setClassification(type)}
                      className={`px-4 py-3 rounded-xl border transition-all duration-200 text-xs font-bold uppercase tracking-wider ${
                        classification === type
                          ? 'bg-emerald-500/10 border-emerald-500 text-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.1)]'
                          : 'bg-slate-800/50 border-slate-700 text-slate-500 hover:bg-slate-800 hover:border-slate-600'
                      }`}
                    >
                      {type.split(' / ')[0]}
                    </button>
                  ))}
                </div>
              </section>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                <ForensicChart features={features} />
                <div className="space-y-6">
                  <button
                    onClick={handleGenerate}
                    disabled={result.loading}
                    className="w-full py-4 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-600 text-white text-sm font-black uppercase tracking-[0.2em] rounded-xl transition-all shadow-lg shadow-emerald-900/20 active:scale-[0.98] flex items-center justify-center gap-2"
                  >
                    {result.loading ? 'Processing...' : 'Generate Justification'}
                  </button>
                  <div className="bg-slate-900 rounded-xl p-8 border border-slate-800 min-h-[180px] flex flex-col justify-center relative overflow-hidden shadow-inner">
                    <div className="absolute top-0 right-0 p-3 opacity-20">
                      <span className="text-[9px] text-slate-400 font-mono tracking-tighter">SECURE_LOG_V2</span>
                    </div>
                    {result.error && <div className="text-red-400 text-xs bg-red-400/10 p-3 rounded border border-red-500/20 font-mono">{result.error}</div>}
                    {result.text ? (
                      <div className="animate-in fade-in slide-in-from-bottom-2 duration-500">
                        <p className="text-emerald-100/90 leading-relaxed font-medium italic border-l-2 border-emerald-500 pl-4 text-sm">"{result.text}"</p>
                      </div>
                    ) : !result.loading && (
                      <p className="text-slate-600 text-xs text-center italic font-mono">Awaiting feature input sequence...</p>
                    )}
                    {result.loading && (
                      <div className="flex flex-col items-center gap-3">
                        <div className="h-1 w-32 bg-slate-800 rounded-full overflow-hidden">
                          <div className="h-full bg-emerald-500 animate-[loading_1.5s_infinite_linear]"></div>
                        </div>
                        <span className="text-[10px] text-slate-500 font-mono tracking-widest animate-pulse">DERIVING_JUSTIFICATION</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <EndpointTester />
        )}
      </div>

      <footer className="mt-16 pt-8 border-t border-slate-900/50 text-center text-slate-600 text-[10px] font-mono tracking-widest uppercase">
        <p>© Forensic Analytical Hub // System Integrity Verified</p>
        <p className="mt-1 opacity-40">Encryption Node: AD-X102 // End-to-End Validation Protocol Active</p>
      </footer>

      <style>{`
        @keyframes loading {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }
      `}</style>
    </div>
  );
};

export default App;
