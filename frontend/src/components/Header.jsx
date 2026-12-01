import React from 'react';
import { Volume2, VolumeX, Sparkles, Settings, Store, Globe } from 'lucide-react';
import { LANGUAGES, getStrings } from '../config/i18n';

export default function Header({ 
  geminiConfigured, 
  activeLanguage, 
  onLanguageChange, 
  soundEnabled, 
  onToggleSound, 
  onOpenSettings,
  isProcessing
}) {
  const t = getStrings(activeLanguage);

  return (
    <header className="sticky top-0 z-40 w-full glass-panel border-b border-slate-800 px-4 lg:px-8 py-3.5 transition-all">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
        
        {/* Brand / Logo */}
        <div className="flex items-center space-x-3.5">
          <div className="relative flex items-center justify-center w-11 h-11 rounded-2xl bg-gradient-to-tr from-orange-600 via-amber-500 to-yellow-400 shadow-lg shadow-orange-500/20 ring-2 ring-orange-500/30">
            <Store className="w-6 h-6 text-white" />
            <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-emerald-500 border-2 border-slate-900"></span>
            </span>
          </div>

          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-xl lg:text-2xl font-black tracking-tight bg-gradient-to-r from-orange-400 via-amber-200 to-white bg-clip-text text-transparent">
                DukaanVoice
              </h1>
              <span className="text-xs px-2 py-0.5 rounded-full font-bold bg-orange-500/20 text-orange-400 border border-orange-500/30 font-hindi">
                दुकान वॉयस
              </span>
            </div>
            <p className="text-xs text-slate-400 hidden sm:block">
              {t.subtitle}
            </p>
          </div>
        </div>

        {/* Center / Gemini AI Engine status badge */}
        <div className="hidden xl:flex items-center space-x-2 bg-slate-900/80 px-3 py-1.5 rounded-full border border-slate-800 text-xs text-slate-300">
          <Sparkles className="w-4 h-4 text-amber-400 animate-pulse" />
          <span>Powered by</span>
          <span className="font-semibold text-amber-300">Google Gemini API</span>
          <span className="text-slate-500">•</span>
          <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold ${
            geminiConfigured ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
          }`}>
            {geminiConfigured ? 'Gemini 2.5 Active' : 'Smart Hybrid Mode'}
          </span>
        </div>

        {/* Right Action Controls */}
        <div className="flex items-center space-x-2 sm:space-x-3">
          
          {/* Quick Language Switcher Buttons (Desktop / Tablet) */}
          <div className="hidden md:flex items-center bg-slate-900/90 border border-slate-700/80 rounded-xl p-1 space-x-1" role="group" aria-label="Language switcher">
            <Globe className="w-3.5 h-3.5 text-orange-400 ml-1.5 mr-0.5 shrink-0" />
            {LANGUAGES.map((l) => {
              const active = activeLanguage === l.code;
              return (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => onLanguageChange(l.code)}
                  title={l.label}
                  className={`px-2 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    active
                      ? 'bg-orange-500 text-white shadow-sm shadow-orange-500/40'
                      : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800'
                  }`}
                >
                  {l.short}
                </button>
              );
            })}
          </div>

          {/* Mobile / Full Language Dropdown */}
          <div className="relative md:hidden">
            <select
              aria-label="Select Language"
              value={activeLanguage}
              onChange={(e) => onLanguageChange(e.target.value)}
              className="bg-slate-900 border border-slate-700 hover:border-orange-500/50 text-slate-200 text-xs rounded-xl px-3 py-2 pr-7 appearance-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-orange-500/40 transition-colors"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code} className="bg-slate-900 text-slate-100">
                  {l.label}
                </option>
              ))}
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-slate-400">
              <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 20 20">
                <path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" />
              </svg>
            </div>
          </div>

          {/* Sound Mute/Unmute */}
          <button
            type="button"
            onClick={onToggleSound}
            title={soundEnabled ? "Mute Voice Audio Feedback" : "Enable Voice Audio Feedback"}
            className={`p-2 rounded-xl border transition-all cursor-pointer ${
              soundEnabled 
                ? 'bg-slate-900 border-slate-700 text-orange-400 hover:bg-orange-500/10' 
                : 'bg-slate-900 border-slate-800 text-slate-500 hover:bg-slate-800'
            }`}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          {/* Settings / API Key */}
          <button
            type="button"
            onClick={onOpenSettings}
            title="Configure Google Gemini API Key"
            className="p-2 rounded-xl bg-slate-900 border border-slate-700 hover:border-orange-500/50 text-slate-300 hover:text-white transition-all cursor-pointer"
          >
            <Settings className="w-4 h-4" />
          </button>

        </div>
      </div>
    </header>
  );
}
