import { useState, useRef, useEffect, useCallback } from 'react';

export function useVoiceRecorder({ onRecordingComplete, language = 'hi-IN' }) {
  const [isRecording, setIsRecording] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [hasMicrophonePermission, setHasMicrophonePermission] = useState(null);

  const mediaRecorderRef = useRef(null);
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const animFrameRef = useRef(null);
  const timerRef = useRef(null);
  const chunksRef = useRef([]);
  const recognitionRef = useRef(null);
  const liveTranscriptRef = useRef('');

  // Setup Web Speech Recognition for live interim visual feedback
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = language || 'hi-IN';

      recognition.onresult = (event) => {
        let currentTranscript = '';
        for (let i = 0; i < event.results.length; ++i) {
          currentTranscript += event.results[i][0].transcript;
        }
        liveTranscriptRef.current = currentTranscript;
        setLiveTranscript(currentTranscript);
      };

      recognition.onerror = (err) => {
        console.warn('Speech recognition warning:', err);
      };

      recognitionRef.current = recognition;
    }
  }, [language]);

  const updateAudioMeter = useCallback(() => {
    if (!analyserRef.current) return;
    const array = new Uint8Array(analyserRef.current.frequencyBinCount);
    analyserRef.current.getByteFrequencyData(array);

    // Calculate average volume level
    let values = 0;
    const length = array.length;
    for (let i = 0; i < length; i++) {
      values += array[i];
    }
    const average = values / length;
    const normalized = Math.min(100, Math.round((average / 128) * 100));
    setAudioLevel(normalized);

    animFrameRef.current = requestAnimationFrame(updateAudioMeter);
  }, []);

  const startRecording = async () => {
    try {
      chunksRef.current = [];
      liveTranscriptRef.current = '';
      setLiveTranscript('');
      setRecordingDuration(0);

      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        } 
      });

      setHasMicrophonePermission(true);

      // Web Audio API for waveform/sound meter
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);

      audioContextRef.current = audioCtx;
      analyserRef.current = analyser;

      // MediaRecorder for capturing audio blob
      let mimeType = 'audio/webm';
      if (!MediaRecorder.isTypeSupported('audio/webm')) {
        if (MediaRecorder.isTypeSupported('audio/mp4')) {
          mimeType = 'audio/mp4';
        } else {
          mimeType = '';
        }
      }

      const mediaRecorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(chunksRef.current, { type: mimeType || 'audio/webm' });
        // Stop all audio tracks
        stream.getTracks().forEach(track => track.stop());
        if (audioCtx.state !== 'closed') {
          audioCtx.close();
        }
        cancelAnimationFrame(animFrameRef.current);
        clearInterval(timerRef.current);
        setAudioLevel(0);

        if (onRecordingComplete) {
          onRecordingComplete(audioBlob, liveTranscriptRef.current);
        }
      };

      mediaRecorder.start(200); // 200ms slice
      setIsRecording(true);

      // Start live visualizer
      updateAudioMeter();

      // Start duration counter
      const startTime = Date.now();
      timerRef.current = setInterval(() => {
        setRecordingDuration(Math.floor((Date.now() - startTime) / 1000));
      }, 500);

      // Start speech recognition
      if (recognitionRef.current) {
        try {
          recognitionRef.current.lang = language || 'hi-IN';
          recognitionRef.current.start();
        } catch (e) {
          console.warn('Recognition already active:', e);
        }
      }

    } catch (err) {
      console.error('Error accessing microphone:', err);
      setHasMicrophonePermission(false);
      alert('माइक्रोफ़ोन की अनुमति नहीं मिली। कृपया ब्राउज़र में माइक्रोफ़ोन की अनुमति दें। (Microphone access denied)');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        // ignore
      }
    }
  };

  const toggleRecording = () => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  return {
    isRecording,
    audioLevel,
    liveTranscript,
    recordingDuration,
    hasMicrophonePermission,
    startRecording,
    stopRecording,
    toggleRecording
  };
}
