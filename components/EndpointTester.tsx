
import React, { useState, useRef, useEffect } from 'react';
import { TesterState, DetectionLanguage } from '../types';

interface AudioPreset {
  id: string;
  name: string;
  language: DetectionLanguage;
  url: string;
}

const AUDIO_PRESETS: AudioPreset[] = [
  {
    id: 'sample-1',
    name: 'Challenge Sample (Drive)',
    language: 'English',
    url: 'https://drive.google.com/uc?export=download&id=1n2RsLy-jfY025IbbaRQMex-KVgePG3zV'
  },
  {
    id: 'sample-2',
    name: 'Hindi Voice Test',
    language: 'Hindi',
    url: 'https://www.learningcontainer.com/wp-content/uploads/2020/02/Kalimba.mp3'
  }
];

const EndpointTester: React.FC = () => {
  const [state, setState] = useState<TesterState>({
    url: '',
    apiKey: '',
    description: 'Endpoint Validation Test',
    audioUrl: '',
    audioFile: null,
    mode: 'file',
    language: 'English',
    loading: false,
    progress: '',
    response: null,
    error: null,
  });

  const [touched, setTouched] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Field validation helpers
  const isUrlMode = state.mode === 'url';
  const errors = {
    url: touched && !state.url,
    apiKey: touched && !state.apiKey,
    audio: touched && (isUrlMode ? !state.audioUrl : !state.audioFile)
  };

  useEffect(() => {
    if (state.mode === 'file' && state.audioFile) {
      const url = URL.createObjectURL(state.audioFile);
      setPreviewUrl(url);
      return () => URL.revokeObjectURL(url);
    } else if (state.mode === 'url' && state.audioUrl) {
      setPreviewUrl(state.audioUrl);
    } else {
      setPreviewUrl(null);
    }
  }, [state.audioFile, state.audioUrl, state.mode]);

  const fetchAsBase64 = async (url: string): Promise<string> => {
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error('CORS or Network error. Use a direct download link.');
      const blob = await response.blob();
      return fileToBase64(blob);
    } catch (err: any) {
      throw new Error(`Remote fetch failed: ${err.message}. Ensure the link is a direct file download.`);
    }
  };

  const fileToBase64 = (file: Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = (reader.result as string).split(',')[1];
        resolve(base64String);
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setState(prev => ({ ...prev, audioFile: e.target.files![0], error: null }));
    }
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const onDragLeave = () => {
    setIsDragging(false);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (file.type.includes('mpeg') || file.name.endsWith('.mp3')) {
        setState(prev => ({ ...prev, audioFile: file, mode: 'file', error: null }));
      } else {
        setState(prev => ({ ...prev, error: 'Format rejection: Only .mp3 files permitted.' }));
      }
    }
  };

  const selectPreset = (preset: AudioPreset) => {
    setState(prev => ({
      ...prev,
      mode: 'url',
      audioUrl: preset.url,
      language: preset.language,
      error: null
    }));
  };

  const handleTest = async () => {
    setTouched(true);
    
    // Check local validation before attempting any network activity
    if (!state.url || !state.apiKey || (isUrlMode ? !state.audioUrl : !state.audioFile)) {
      // We don't set state.error here to avoid "Fault" styling for simple missing input
      return;
    }

    setState(prev => ({ ...prev, loading: true, error: null, response: null, progress: 'Preparing payload...' }));
    const startTime = performance.now();

    try {
      let base64Data = '';
      if (isUrlMode) {
        setState(prev => ({ ...prev, progress: 'Fetching remote signal...' }));
        base64Data = await fetchAsBase64(state.audioUrl);
      } else if (state.audioFile) {
        setState(prev => ({ ...prev, progress: 'Encoding local bitstream...' }));
        base64Data = await fileToBase64(state.audioFile);
      }
      
      setState(prev => ({ ...prev, progress: 'Transmitting packet...' }));

      const response = await fetch(state.url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': state.apiKey,
        },
        body: JSON.stringify({
          language: state.language,
          audioFormat: 'mp3',
          audioBase64: base64Data,
        }),
      });

      const duration = (performance.now() - startTime).toFixed(0);
      const data = await response.json();

      setState(prev => ({
        ...prev,
        loading: false,
        progress: '',
        response: {
          status: response.status,
          latency: `${duration}ms`,
          body: data,
        }
      }));
    } catch (err: any) {
      setState(prev => ({
        ...prev,
        loading: false,
        progress: '',
        error: `${err.message}`
      }));
    }
  };

  const languages: DetectionLanguage[] = ['Tamil', 'English', 'Hindi', 'Malayalam', 'Telugu'];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-in fade-in duration-500">
      {/* Configuration Column */}
      <div className="lg:col-span-5 space-y-6">
        <div className="flex items-center gap-2">
          <div className="w-1 h-6 bg-emerald-500 rounded-full"></div>
          <h2 className="text-lg font-semibold uppercase tracking-widest text-slate-300">Environment Setup</h2>
        </div>

        <div className="space-y-4 bg-slate-900 p-6 rounded-2xl border border-slate-800 shadow-xl">
          {/* Endpoint URL Input */}
          <div className="flex flex-col gap-1">
            <div className="flex justify-between items-center">
              <label className="text-[10px] font-bold text-slate-500 uppercase">1. API Endpoint</label>
              {errors.url && <span className="text-[9px] text-red-500 font-bold uppercase animate-pulse">Required</span>}
            </div>
            <input 
              type="text" 
              placeholder="https://your-api-domain.com/api/voice-detection"
              value={state.url}
              onChange={e => {
                setState(p => ({ ...p, url: e.target.value }));
                if (e.target.value) setTouched(false);
              }}
              className={`bg-slate-800 border text-slate-100 rounded-lg p-3 text-sm focus:ring-1 focus:ring-emerald-500 outline-none transition-all ${errors.url ? 'border-red-500/50 bg-red-500/5' : 'border-slate-700'}`}
            />
            <p className="text-[9px] text-slate-600 mt-0.5">The URL of the API you have deployed.</p>
          </div>

          {/* API Key Input */}
          <div className="flex flex-col gap-1">
            <div className="flex justify-between items-center">
              <label className="text-[10px] font-bold text-slate-500 uppercase">2. Access Key (x-api-key)</label>
              {errors.apiKey && <span className="text-[9px] text-red-500 font-bold uppercase animate-pulse">Required</span>}
            </div>
            <input 
              type="password" 
              placeholder="Your secret authorization key"
              value={state.apiKey}
              onChange={e => {
                setState(p => ({ ...p, apiKey: e.target.value }));
                if (e.target.value) setTouched(false);
              }}
              className={`bg-slate-800 border text-slate-100 rounded-lg p-3 text-sm focus:ring-1 focus:ring-emerald-500 outline-none font-mono transition-all ${errors.apiKey ? 'border-red-500/50 bg-red-500/5' : 'border-slate-700'}`}
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-bold text-slate-500 uppercase">3. Target Language</label>
            <select 
              value={state.language}
              onChange={e => setState(p => ({ ...p, language: e.target.value as DetectionLanguage }))}
              className="bg-slate-800 border-slate-700 border text-slate-100 rounded-lg p-3 text-sm focus:ring-1 focus:ring-emerald-500 outline-none appearance-none cursor-pointer"
            >
              {languages.map(l => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>

          <div className="space-y-4 pt-4 border-t border-slate-800">
            <div className="flex items-center justify-between">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">4. Payload Transmission</label>
              <div className="flex bg-slate-950 rounded-lg p-1 border border-slate-800 shadow-inner">
                <button 
                  onClick={() => setState(p => ({ ...p, mode: 'file' }))}
                  className={`px-4 py-1.5 text-[10px] font-bold uppercase rounded-md transition-all ${state.mode === 'file' ? 'bg-emerald-600 text-white shadow-md' : 'text-slate-500 hover:text-slate-300'}`}
                >
                  Local
                </button>
                <button 
                  onClick={() => setState(p => ({ ...p, mode: 'url' }))}
                  className={`px-4 py-1.5 text-[10px] font-bold uppercase rounded-md transition-all ${state.mode === 'url' ? 'bg-emerald-600 text-white shadow-md' : 'text-slate-500 hover:text-slate-300'}`}
                >
                  Remote
                </button>
              </div>
            </div>

            {state.mode === 'file' ? (
              <div 
                onDragOver={onDragOver}
                onDragLeave={onDragLeave}
                onDrop={onDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`group relative border-2 border-dashed rounded-2xl p-10 flex flex-col items-center justify-center gap-4 transition-all duration-300 cursor-pointer ${
                  isDragging ? 'border-emerald-500 bg-emerald-500/10 scale-[1.02]' : 
                  errors.audio ? 'border-red-500/30 bg-red-500/5' : 'border-slate-800 hover:border-slate-600 bg-slate-950/40 hover:bg-slate-950/60'
                }`}
              >
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleFileChange} 
                  accept=".mp3" 
                  className="hidden" 
                />
                
                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-all shadow-xl ${state.audioFile ? 'bg-emerald-500 text-slate-950 rotate-3' : 'bg-slate-800 text-slate-500 group-hover:text-emerald-400 group-hover:bg-slate-700'}`}>
                  {state.audioFile ? (
                    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  ) : (
                    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                    </svg>
                  )}
                </div>

                <div className="text-center space-y-1">
                  <p className={`text-sm font-bold ${errors.audio ? 'text-red-400 animate-pulse' : 'text-slate-200'}`}>
                    {state.audioFile ? state.audioFile.name : 'Drop Audio Signature'}
                  </p>
                  <p className="text-[10px] text-slate-500 uppercase tracking-widest font-mono">
                    {state.audioFile ? `${(state.audioFile.size / 1024 / 1024).toFixed(2)} MB` : 'MP3 Format // 10MB Limit'}
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <input 
                  type="text" 
                  placeholder="Paste direct download URL (MP3)"
                  value={state.audioUrl}
                  onChange={e => {
                    setState(p => ({ ...p, audioUrl: e.target.value }));
                    if (e.target.value) setTouched(false);
                  }}
                  className={`w-full bg-slate-800 border text-slate-100 rounded-lg p-3 text-sm focus:ring-1 focus:ring-emerald-500 outline-none transition-all ${errors.audio ? 'border-red-500/50 bg-red-500/5' : 'border-slate-700'}`}
                />
                
                {/* Sample Presets Library */}
                <div className="space-y-2">
                  <span className="text-[9px] font-bold text-slate-600 uppercase tracking-widest">Sample Library</span>
                  <div className="flex flex-wrap gap-2">
                    {AUDIO_PRESETS.map(preset => (
                      <button
                        key={preset.id}
                        onClick={() => {
                          selectPreset(preset);
                          setTouched(false);
                        }}
                        className={`text-[10px] px-3 py-1.5 rounded-md border font-mono transition-all ${
                          state.audioUrl === preset.url 
                            ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400' 
                            : 'bg-slate-800/50 border-slate-700 text-slate-500 hover:text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        {preset.name}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
            
            {/* Audio Previewer */}
            {previewUrl && (
              <div className="bg-slate-950/80 rounded-xl p-4 border border-slate-800 animate-in slide-in-from-top-2">
                <div className="flex items-center justify-between mb-2">
                   <span className="text-[9px] font-bold text-emerald-500 uppercase tracking-tighter">Signal Preview</span>
                   <button 
                    onClick={() => setState(p => ({ ...p, audioFile: null, audioUrl: '' }))}
                    className="text-slate-600 hover:text-red-400 transition-colors"
                   >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                   </button>
                </div>
                <audio 
                  controls 
                  src={previewUrl} 
                  className="w-full h-8 opacity-70 hover:opacity-100 transition-opacity" 
                />
              </div>
            )}
          </div>

          <button
            onClick={handleTest}
            disabled={state.loading}
            className={`w-full py-5 font-black uppercase tracking-[0.2em] text-sm rounded-2xl transition-all flex items-center justify-center gap-3 mt-4 shadow-lg active:scale-[0.98] group ${
              (touched && (errors.url || errors.apiKey || errors.audio)) 
                ? 'bg-slate-800 text-slate-500 border border-red-500/20' 
                : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-950/20'
            }`}
          >
            {state.loading ? (
              <div className="flex items-center gap-3">
                 <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <span>{state.progress || 'Syncing...'}</span>
              </div>
            ) : (
              <>
                <svg className="w-5 h-5 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
                {touched && (errors.url || errors.apiKey || errors.audio) ? 'Config Incomplete' : 'Deploy Payload'}
              </>
            )}
          </button>
        </div>
      </div>

      {/* Result Column */}
      <div className="lg:col-span-7 space-y-4">
        <div className="flex items-center gap-2 mb-2">
          <div className="w-1 h-6 bg-emerald-500 rounded-full"></div>
          <h2 className="text-lg font-semibold uppercase tracking-widest text-slate-300">Live Telemetry</h2>
        </div>

        <div className="bg-slate-950 rounded-2xl border border-slate-800 p-8 min-h-[640px] font-mono text-sm relative flex flex-col shadow-inner overflow-hidden">
          <div className="absolute inset-0 opacity-[0.02] pointer-events-none" style={{ backgroundImage: 'linear-gradient(#10b981 1px, transparent 1px), linear-gradient(90deg, #10b981 1px, transparent 1px)', backgroundSize: '40px 40px' }}></div>
          
          {state.error && (
            <div className="relative z-10 bg-red-500/5 border-l-4 border-red-500 p-5 rounded-r-lg text-red-400 mb-6 animate-in slide-in-from-top-4 duration-300 shadow-lg">
              <div className="flex items-center gap-3 mb-1">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <span className="font-bold uppercase tracking-widest text-xs">[COMMUNICATION_FAULT]</span>
              </div>
              <p className="text-xs opacity-90">{state.error}</p>
            </div>
          )}

          {state.response ? (
            <div className="relative z-10 space-y-6 animate-in slide-in-from-right-8 duration-500 flex flex-col flex-1">
              <div className="flex justify-between items-center text-[10px] border-b border-slate-800/50 pb-4">
                <div className="flex gap-4">
                  <div className="flex flex-col">
                    <span className="text-slate-600 uppercase font-black">Status</span>
                    <span className={`font-bold ${state.response.status < 300 ? 'text-emerald-400' : 'text-red-400'}`}>
                      HTTP_{state.response.status}
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-slate-600 uppercase font-black">Latency</span>
                    <span className="text-slate-400 font-bold">{state.response.latency}</span>
                  </div>
                </div>
                <div className="text-right">
                   <div className="text-slate-600 uppercase font-black">Ref_Node</div>
                   <div className="text-slate-400 font-bold">NODE_0x{Math.floor(Math.random()*1000).toString(16).toUpperCase()}</div>
                </div>
              </div>

              {state.response.body?.classification && (
                 <div className="bg-slate-900/40 p-6 rounded-2xl border border-slate-800/80 backdrop-blur-md shadow-2xl space-y-6">
                    <div className="grid grid-cols-2 gap-8">
                      <div className="space-y-1">
                        <div className="text-[10px] text-slate-500 uppercase tracking-widest font-black">Classification</div>
                        <div className={`text-2xl font-black tracking-tight ${state.response.body.classification === 'AI_GENERATED' ? 'text-amber-500' : 'text-emerald-500'}`}>
                          {state.response.body.classification}
                        </div>
                      </div>
                      <div className="space-y-1">
                        <div className="text-[10px] text-slate-500 uppercase tracking-widest font-black">Confidence</div>
                        <div className="text-2xl font-black text-slate-100">
                          {(state.response.body.confidenceScore * 100).toFixed(2)}%
                        </div>
                      </div>
                    </div>

                    {state.response.body.explanation && (
                      <div className="pt-4 border-t border-slate-800/50">
                        <div className="text-[10px] text-slate-500 uppercase mb-2 tracking-widest font-black">AI Reasoning Log</div>
                        <p className="text-sm text-slate-400 italic leading-relaxed font-serif pl-4 border-l-2 border-emerald-500/30">
                          "{state.response.body.explanation}"
                        </p>
                      </div>
                    )}
                 </div>
              )}

              <div className="flex-1 bg-slate-900/80 rounded-2xl p-6 overflow-auto border border-slate-800/50 scrollbar-thin scrollbar-thumb-slate-700 backdrop-blur-sm shadow-inner">
                <div className="flex justify-between items-center mb-4">
                  <span className="text-[10px] text-emerald-500/40 uppercase font-black tracking-[0.3em]">Raw Response Stream</span>
                  <button 
                    onClick={() => navigator.clipboard.writeText(JSON.stringify(state.response.body, null, 2))}
                    className="text-[10px] text-slate-500 hover:text-emerald-400 transition-colors uppercase font-bold bg-slate-800 px-3 py-1 rounded-md"
                  >
                    Copy JSON
                  </button>
                </div>
                <pre className="text-emerald-400/90 leading-relaxed text-[11px] font-mono whitespace-pre-wrap">
                  {JSON.stringify(state.response.body, null, 2)}
                </pre>
              </div>
            </div>
          ) : !state.loading && (
            <div className="relative z-10 flex-1 flex flex-col items-center justify-center text-slate-600 py-12">
               <div className="max-w-xs text-center space-y-8">
                  <div className="relative group">
                    <svg className="w-24 h-24 mx-auto opacity-10 group-hover:opacity-20 transition-opacity" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={0.5} d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z" />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <div className="w-12 h-12 border border-emerald-500/10 rounded-full animate-ping"></div>
                    </div>
                  </div>
                  
                  <div className="space-y-3">
                    <h3 className="text-xs font-black uppercase tracking-[0.4em] text-slate-500">Standby Mode</h3>
                    <p className="text-[11px] leading-relaxed text-slate-600 font-medium">Configure destination node and source payload to initiate detection protocols.</p>
                  </div>

                  <div className="text-[10px] font-mono text-left bg-slate-900/30 p-5 rounded-2xl border border-slate-800 shadow-xl space-y-3">
                    <div className="text-emerald-500/30 mb-2 font-black tracking-widest">// PROTOCOL_INFO</div>
                    <div className="flex gap-3">
                      <span className="text-slate-700 w-16 uppercase font-bold">Verb</span>
                      <span className="text-slate-500">POST_REQ</span>
                    </div>
                    <div className="flex gap-3">
                      <span className="text-slate-700 w-16 uppercase font-bold">Enc</span>
                      <span className="text-slate-500">BASE64_UTF8</span>
                    </div>
                    <div className="flex gap-3">
                      <span className="text-slate-700 w-16 uppercase font-bold">Lim</span>
                      <span className="text-slate-500">MAX_10MB</span>
                    </div>
                  </div>
               </div>
            </div>
          )}

          {state.loading && (
            <div className="relative z-10 flex-1 flex flex-col items-center justify-center space-y-10">
              <div className="relative w-32 h-32">
                <div className="absolute inset-0 border-[3px] border-emerald-500/5 rounded-full"></div>
                <div className="absolute inset-0 border-t-[3px] border-emerald-500 rounded-full animate-[spin_0.8s_linear_infinite]"></div>
                <div className="absolute inset-6 border border-emerald-500/10 rounded-full animate-pulse"></div>
                <div className="absolute inset-0 flex items-center justify-center">
                   <span className="text-[10px] font-black text-emerald-500/50 animate-pulse uppercase tracking-tighter">Syncing</span>
                </div>
              </div>
              <div className="text-center space-y-2">
                <div className="text-sm text-emerald-400 font-black animate-pulse tracking-[0.3em] uppercase">{state.progress || 'Processing'}</div>
                <div className="text-[10px] text-slate-600 font-mono tracking-widest">ENCRYPTING_SECURE_PAYLOAD...</div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default EndpointTester;
