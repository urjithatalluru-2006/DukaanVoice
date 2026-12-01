import React, { useState } from 'react';
import { Mic, MicOff, Sparkles, Volume2, Send } from 'lucide-react';
import { getStrings } from '../config/i18n';

export default function VoiceOrb({
  language = 'hi-IN',
  isRecording,
  audioLevel,
  liveTranscript,
  recordingDuration,
  onToggleRecording,
  isProcessing,
  lastSpokenResponse,
  lastTranscript,
  onProcessTextCommand
}) {
  const [manualInput, setManualInput] = useState('');
  const t = getStrings(language);

  const handleManualSubmit = (e) => {
    e.preventDefault();
    if (!manualInput.trim() || isProcessing) return;
    onProcessTextCommand(manualInput.trim());
    setManualInput('');
  };

  const handleChipClick = (promptText) => {
    if (isProcessing) return;
    onProcessTextCommand(promptText);
  };

  const ringScale = isRecording ? 1 + (audioLevel / 100) * 0.45 : 1;

  return (
    <div className="w-full glass-panel-accent rounded-3xl p-6 lg:p-8 shadow-2xl relative overflow-hidden transition-all">
      {/* Decorative ambient gradients */}
      <div 
        className="absolute -top-24 -left-24 w-72 h-72 rounded-full bg-orange-500/20 blur-3xl pointer-events-none transition-all duration-300"
        style={{ transform: `scale(${ringScale * 1.1})` }}
      />
      <div 
        className="absolute -bottom-24 -right-24 w-72 h-72 rounded-full bg-amber-500/15 blur-3xl pointer-events-none transition-all duration-300"
        style={{ transform: `scale(${ringScale * 1.1})` }}
      />

      <div className="relative z-10 flex flex-col items-center text-center">
        
        {/* Top Header Badge */}
        <div className="inline-flex items-center space-x-2 bg-orange-500/10 border border-orange-500/20 px-3.5 py-1 rounded-full text-xs font-semibold text-orange-400 mb-6">
          <Sparkles className="w-3.5 h-3.5 animate-spin" />
          <span>{t.voiceBadge}</span>
        </div>

        {/* The Central Glowing Voice Orb */}
        <div className="relative my-4 flex items-center justify-center">
          
          {/* Animated Ripple Waves when recording */}
          {isRecording && (
            <>
              <div 
                className="absolute w-36 h-36 rounded-full bg-orange-500/20 animate-ping"
                style={{ animationDuration: '1.4s' }}
              />
              <div 
                className="absolute w-44 h-44 rounded-full border border-orange-500/30 animate-pulse"
                style={{ transform: `scale(${ringScale})` }}
              />
            </>
          )}

          {/* Interactive Mic Button */}
          <button
            type="button"
            onClick={onToggleRecording}
            disabled={isProcessing}
            title={isRecording ? "Stop Recording" : "Tap to Speak"}
            className={`relative flex items-center justify-center w-28 h-28 lg:w-32 lg:h-32 rounded-full shadow-2xl transition-all duration-300 cursor-pointer focus:outline-none ${
              isRecording
                ? 'bg-gradient-to-tr from-red-600 via-rose-500 to-orange-500 text-white shadow-red-500/50 scale-105 ring-8 ring-red-500/20'
                : isProcessing
                ? 'bg-gradient-to-tr from-amber-600 to-yellow-500 text-white animate-pulse ring-4 ring-amber-500/30'
                : 'bg-gradient-to-tr from-orange-600 via-orange-500 to-amber-500 text-white hover:scale-105 hover:shadow-orange-500/40 ring-4 ring-orange-500/20 shadow-orange-500/30'
            }`}
          >
            {isRecording ? (
              <MicOff className="w-12 h-12 animate-bounce" />
            ) : isProcessing ? (
              <Sparkles className="w-12 h-12 animate-spin" />
            ) : (
              <Mic className="w-12 h-12 transition-transform group-hover:scale-110" />
            )}

            {/* Timer Badge during recording */}
            {isRecording && (
              <span className="absolute -bottom-2 bg-slate-950 text-red-400 border border-red-500/40 font-mono text-xs px-2.5 py-0.5 rounded-full font-bold shadow-lg">
                00:{recordingDuration < 10 ? `0${recordingDuration}` : recordingDuration}
              </span>
            )}
          </button>
        </div>

        {/* Live Audio Frequency Meter Bars */}
        {isRecording && (
          <div className="flex items-center space-x-1 h-8 my-3">
            {[40, 70, 95, 60, 85, 100, 75, 45, 90, 65, 80, 50].map((h, i) => (
              <div
                key={i}
                className="w-1 bg-gradient-to-t from-orange-500 to-amber-300 rounded-full transition-all duration-75"
                style={{
                  height: `${Math.max(6, (audioLevel / 100) * h)}px`,
                  opacity: 0.4 + (audioLevel / 100) * 0.6
                }}
              />
            ))}
          </div>
        )}

        {/* Voice Status Heading */}
        <div className="mt-3">
          <h2 className="text-lg lg:text-xl font-bold text-slate-100 font-hindi">
            {isRecording
              ? t.listeningTitle
              : isProcessing
              ? t.processingTitle
              : t.idleTitle}
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            {isRecording ? t.listeningHint : t.idleHint}
          </p>
        </div>

        {/* Real-time Interim Live Transcript Pill */}
        {(liveTranscript || isRecording) && (
          <div className="mt-4 w-full max-w-xl bg-slate-900/90 border border-orange-500/30 rounded-2xl p-3 shadow-inner text-left animate-fadeIn">
            <div className="flex items-center justify-between text-[11px] text-orange-400 font-medium mb-1">
              <span className="flex items-center space-x-1.5">
                <span className="w-2 h-2 rounded-full bg-red-500 animate-ping inline-block" />
                <span>{t.liveSpeechLabel}</span>
              </span>
              <span>{t.keepSpeaking}</span>
            </div>
            <p className="text-sm text-slate-100 font-semibold font-hindi min-h-[24px]">
              {liveTranscript || '...'}
            </p>
          </div>
        )}

        {/* Last Audio Spoken Response Banner */}
        {lastSpokenResponse && !isRecording && (
          <div className="mt-4 w-full max-w-2xl bg-gradient-to-r from-emerald-950/40 via-slate-900/90 to-emerald-950/40 border border-emerald-500/30 rounded-2xl p-3.5 text-left flex items-start space-x-3 shadow-lg">
            <div className="p-2 bg-emerald-500/20 text-emerald-400 rounded-xl mt-0.5 shrink-0">
              <Volume2 className="w-5 h-5 animate-pulse" />
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider">
                  {t.spokenResponseLabel}
                </span>
                {lastTranscript && (
                  <span className="text-[10px] text-slate-400 italic">
                    {t.commandLabel} "{lastTranscript}"
                  </span>
                )}
              </div>
              <p className="text-sm text-emerald-100 font-medium mt-0.5 font-hindi">
                {lastSpokenResponse}
              </p>
            </div>
          </div>
        )}

        {/* Quick Voice Prompt Suggestions */}
        <div className="mt-6 w-full">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2.5">
            {t.tryCommands}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {t.quickPrompts.map((p, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleChipClick(p.label)}
                disabled={isProcessing || isRecording}
                className="group inline-flex items-center space-x-1.5 bg-slate-900/80 hover:bg-orange-500/20 border border-slate-700/80 hover:border-orange-500/40 text-slate-300 hover:text-orange-300 rounded-xl px-3 py-1.5 text-xs transition-all cursor-pointer"
              >
                <span className="font-hindi font-medium">{p.label}</span>
                <span className="text-[10px] text-slate-500 group-hover:text-orange-400/80">({p.desc})</span>
              </button>
            ))}
          </div>
        </div>

        {/* Text Input Fallback Bar */}
        <form onSubmit={handleManualSubmit} className="mt-5 w-full max-w-xl flex items-center space-x-2">
          <div className="relative flex-1">
            <input
              type="text"
              value={manualInput}
              onChange={(e) => setManualInput(e.target.value)}
              placeholder={t.inputPlaceholder}
              disabled={isProcessing}
              className="w-full bg-slate-900/90 border border-slate-700 focus:border-orange-500 rounded-xl px-4 py-2.5 text-xs sm:text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-orange-500/30 transition-all font-hindi"
            />
          </div>
          <button
            type="submit"
            disabled={!manualInput.trim() || isProcessing}
            className="px-4 py-2.5 bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 disabled:opacity-50 text-white rounded-xl text-xs sm:text-sm font-semibold transition-all shadow-md shadow-orange-600/20 flex items-center space-x-1 cursor-pointer"
          >
            <span>{t.sendBtn}</span>
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>

      </div>
    </div>
  );
}
