import React, { useState, useEffect } from 'react';
import { X, Key, Sparkles, CheckCircle, Volume2, Shield, Info } from 'lucide-react';
import { getApiUrl } from '../config/api';

export default function SettingsModal({
  isOpen,
  onClose,
  onSaveConfig,
  currentStatus
}) {
  const [apiKey, setApiKey] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [testResult, setTestResult] = useState('');

  if (!isOpen) return null;

  const handleSave = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    setTestResult('');
    try {
      const res = await fetch(getApiUrl('/api/config'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ gemini_api_key: apiKey.trim() })
      });
      const data = await res.json();
      if (data.success) {
        setTestResult('Google Gemini API Key सफलतापूर्वक सुरक्षित की गई! (Key saved)');
        onSaveConfig();
      }
    } catch (e) {
      setTestResult('Error saving API Key');
    } finally {
      setIsSaving(false);
    }
  };

  const testTTSAudio = async () => {
    try {
      const res = await fetch(getApiUrl('/api/tts'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: 'नमस्कार, दुकान वॉयस गूगल जेमिनी AI इंजन सक्रिय और तैयार है!',
          language_code: 'hi-IN'
        })
      });
      const data = await res.json();
      if (data.audio_base64) {
        const audio = new Audio(data.audio_base64);
        audio.play();
        setTestResult('ध्वनि बज रही है... (Audio playing)');
      } else {
        // Browser speech synthesis fallback
        if ('speechSynthesis' in window) {
          const u = new SpeechSynthesisUtterance('नमस्कार, दुकान वॉयस गूगल जेमिनी इंजन तैयार है');
          u.lang = 'hi-IN';
          window.speechSynthesis.speak(u);
          setTestResult('ब्राउज़र स्पीच बज रही है... (Playing speech)');
        }
      }
    } catch (e) {
      alert('Audio test error: ' + e);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
      <div className="glass-panel border border-slate-700 rounded-3xl p-6 lg:p-8 w-full max-w-lg shadow-2xl relative">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white rounded-full bg-slate-900 border border-slate-800 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center space-x-2.5 mb-4">
          <div className="p-2.5 bg-orange-500/20 text-orange-400 rounded-2xl border border-orange-500/30">
            <Key className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-100">
              Google Gemini API विन्यास (Configuration)
            </h3>
            <p className="text-xs text-slate-400">
              Multimodal Voice & Multilingual Kirana AI Settings
            </p>
          </div>
        </div>

        {/* Info Banner */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3.5 mb-5 text-xs text-slate-300 space-y-1.5">
          <div className="flex items-center space-x-2 text-amber-400 font-semibold">
            <Info className="w-4 h-4" />
            <span>Google Gemini 2.5 / 2.0 Multimodal Architecture</span>
          </div>
          <p className="text-slate-400">
            DukaanVoice uses Google Gemini API via <code className="text-amber-300">GEMINI_API_KEY</code>:
          </p>
          <ul className="list-disc pl-4 space-y-0.5 text-slate-400 text-[11px]">
            <li><strong>Audio Understanding</strong>: Gemini 2.5 Flash processes native microphone audio.</li>
            <li><strong>Intelligent Extraction</strong>: Accurately identifies Hindi/Hinglish products, quantities & prices.</li>
            <li><strong>Local Safety Fallback</strong>: Seamless instant offline processing if no key is set.</li>
          </ul>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Google Gemini API Key (GEMINI_API_KEY):
            </label>
            <div className="relative">
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="उदा. AIzaSy..."
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-xs text-slate-100 placeholder-slate-600 focus:outline-none focus:border-orange-500 font-mono"
              />
            </div>
            <p className="text-[10px] text-slate-500 mt-1">
              Key is loaded securely on the backend via <code className="text-slate-400">os.getenv("GEMINI_API_KEY")</code> and never sent to frontend bundles.
            </p>
          </div>

          {testResult && (
            <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-400 font-medium">
              {testResult}
            </div>
          )}

          <div className="flex items-center space-x-2 pt-2">
            <button
              type="button"
              onClick={testTTSAudio}
              className="py-2.5 px-3 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 rounded-xl text-xs font-semibold transition-all flex items-center space-x-1.5 cursor-pointer"
            >
              <Volume2 className="w-4 h-4 text-orange-400" />
              <span>ऑडियो टेस्ट (Test Voice)</span>
            </button>

            <button
              type="submit"
              disabled={isSaving}
              className="flex-1 py-2.5 px-4 bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-orange-600/30 cursor-pointer"
            >
              {isSaving ? 'सेव हो रहा है...' : 'सुरक्षित करें (Save Key)'}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}
