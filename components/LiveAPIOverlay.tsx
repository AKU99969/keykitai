
import React, { useEffect, useRef, useState, useCallback } from 'react';
// Fix: Add Blob import. LiveSession is not an exported type from the library, so we define a minimal one.
import { GoogleGenAI, LiveServerMessage, Modality, Blob } from '@google/genai';
import { Model } from '../types';
import { encode, decode, decodeAudioData } from '../utils/media';
import { CloseIcon, MicrophoneIcon } from './Icons';

// Fix: Add type definition for window.webkitAudioContext for cross-browser compatibility.
declare global {
  interface Window {
    webkitAudioContext: typeof AudioContext;
  }
}

// Fix: Add a minimal type for the live session object as it's not exported.
interface LiveSession {
    sendRealtimeInput(params: { media: Blob }): void;
    close(): void;
}


interface LiveAPIOverlayProps {
  getGeminiInstance: () => GoogleGenAI;
  onClose: () => void;
}

enum SessionState {
  IDLE,
  CONNECTING,
  CONNECTED,
  ERROR,
  CLOSED,
}

// Fix: Add helper function for correct audio encoding as per documentation.
function createBlob(data: Float32Array): Blob {
    const l = data.length;
    const int16 = new Int16Array(l);
    for (let i = 0; i < l; i++) {
        int16[i] = data[i] * 32768;
    }
    return {
        data: encode(new Uint8Array(int16.buffer)),
        // The supported audio MIME type is 'audio/pcm'.
        mimeType: 'audio/pcm;rate=16000',
    };
}

export const LiveAPIOverlay: React.FC<LiveAPIOverlayProps> = ({ getGeminiInstance, onClose }) => {
  const [sessionState, setSessionState] = useState<SessionState>(SessionState.IDLE);
  const [currentTranscription, setCurrentTranscription] = useState<{ user: string, model: string }>({ user: '', model: '' });
  const [history, setHistory] = useState<Array<{ type: 'user' | 'model', text: string }>>([]);
  
  const turnTranscriptionRef = useRef({ user: '', model: '' });
  // Fix: Use the defined LiveSession type instead of 'any'.
  const sessionRef = useRef<LiveSession | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const mediaStreamSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  // Fix: Add ref to track audio sources for interruption.
  const audioSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());

  const cleanup = useCallback(() => {
    if (sessionRef.current) {
      sessionRef.current.close();
      sessionRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (scriptProcessorRef.current) {
        scriptProcessorRef.current.disconnect();
        scriptProcessorRef.current = null;
    }
    if(mediaStreamSourceRef.current) {
        mediaStreamSourceRef.current.disconnect();
        mediaStreamSourceRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close().catch(console.error);
      audioContextRef.current = null;
    }
    if (outputAudioContextRef.current && outputAudioContextRef.current.state !== 'closed') {
      outputAudioContextRef.current.close().catch(console.error);
      outputAudioContextRef.current = null;
    }
    // Fix: Stop any playing audio on cleanup.
    audioSourcesRef.current.forEach(source => source.stop());
    audioSourcesRef.current.clear();
    setSessionState(SessionState.CLOSED);
  }, []);

  const startSession = useCallback(async () => {
    if (sessionState !== SessionState.IDLE && sessionState !== SessionState.CLOSED) return;

    setSessionState(SessionState.CONNECTING);
    setHistory([]);
    setCurrentTranscription({user: '', model: ''});
    turnTranscriptionRef.current = { user: '', model: '' };

    try {
      const ai = getGeminiInstance();
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const sessionPromise = ai.live.connect({
        model: Model.LIVE,
        config: {
          responseModalities: [Modality.AUDIO],
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' }}},
        },
        callbacks: {
          onopen: () => {
             setSessionState(SessionState.CONNECTED);
             audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 16000 });
             outputAudioContextRef.current = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 24000 });
             nextStartTimeRef.current = 0;

             mediaStreamSourceRef.current = audioContextRef.current.createMediaStreamSource(stream);
             scriptProcessorRef.current = audioContextRef.current.createScriptProcessor(4096, 1, 1);

             scriptProcessorRef.current.onaudioprocess = (event) => {
                 const inputData = event.inputBuffer.getChannelData(0);
                 // Fix: Use createBlob helper function for encoding.
                 const pcmBlob = createBlob(inputData);
                 // CRITICAL: Rely on sessionPromise to resolve before sending data to avoid race conditions.
                 sessionPromise.then(session => session.sendRealtimeInput({ media: pcmBlob }));
             };
             mediaStreamSourceRef.current.connect(scriptProcessorRef.current);
             scriptProcessorRef.current.connect(audioContextRef.current.destination);
          },
          onmessage: async (message: LiveServerMessage) => {
              if (message.serverContent?.inputTranscription) {
                const text = message.serverContent.inputTranscription.text;
                turnTranscriptionRef.current.user += text;
                setCurrentTranscription(prev => ({...prev, user: prev.user + text}));
              }
              if (message.serverContent?.outputTranscription) {
                 const text = message.serverContent.outputTranscription.text;
                 turnTranscriptionRef.current.model += text;
                 setCurrentTranscription(prev => ({...prev, model: prev.model + text}));
              }
              if (message.serverContent?.turnComplete) {
                const newHistoryEntries = [];
                if (turnTranscriptionRef.current.user.trim()) {
                    newHistoryEntries.push({ type: 'user', text: turnTranscriptionRef.current.user.trim() });
                }
                if (turnTranscriptionRef.current.model.trim()) {
                    newHistoryEntries.push({ type: 'model', text: turnTranscriptionRef.current.model.trim() });
                }
                if (newHistoryEntries.length > 0) {
                    setHistory(prev => [...prev, ...newHistoryEntries]);
                }
                turnTranscriptionRef.current = { user: '', model: '' };
                setCurrentTranscription({ user: '', model: '' });
              }

              const audioData = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
              if (audioData && outputAudioContextRef.current) {
                  const ctx = outputAudioContextRef.current;
                  nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);
                  const audioBuffer = await decodeAudioData(decode(audioData), ctx, 24000, 1);
                  const source = ctx.createBufferSource();
                  source.buffer = audioBuffer;
                  source.connect(ctx.destination);
                  
                  // Fix: Track audio source for interruption.
                  audioSourcesRef.current.add(source);
                  source.addEventListener('ended', () => {
                      audioSourcesRef.current.delete(source);
                  });

                  source.start(nextStartTimeRef.current);
                  nextStartTimeRef.current = nextStartTimeRef.current + audioBuffer.duration;
              }

              // Fix: Handle interruption messages from the server.
              if (message.serverContent?.interrupted) {
                  for (const source of audioSourcesRef.current.values()) {
                      source.stop();
                  }
                  audioSourcesRef.current.clear();
                  nextStartTimeRef.current = 0;
              }
          },
          onerror: (e: ErrorEvent) => {
              console.error('Live session error:', e);
              setSessionState(SessionState.ERROR);
              cleanup();
          },
          onclose: () => {
              cleanup();
          },
        },
      });
      sessionRef.current = await sessionPromise;
    } catch (error) {
      console.error('Failed to start live session:', error);
      setSessionState(SessionState.ERROR);
      cleanup();
    }
  }, [getGeminiInstance, cleanup, sessionState]);

  useEffect(() => {
    startSession();
    return () => cleanup();
    // This effect should only run once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const getStatusText = () => {
    switch (sessionState) {
        case SessionState.CONNECTING: return "Bağlanıyor...";
        case SessionState.CONNECTED: return "Dinliyorum... Konuşmaya başlayın.";
        case SessionState.ERROR: return "Hata oluştu. Lütfen tekrar deneyin.";
        case SessionState.CLOSED: return "Bağlantı kapandı.";
        default: return "Canlı sohbet başlatılıyor.";
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 z-50 flex items-center justify-center backdrop-blur-sm">
      <div className="bg-[#1e1f20] rounded-xl shadow-2xl w-full max-w-2xl h-[80vh] flex flex-col p-6 border border-gray-700">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-white">Canlı Sohbet</h2>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-gray-700">
            <CloseIcon />
          </button>
        </div>
        <div className="flex-1 bg-gray-900/50 rounded-lg p-4 overflow-y-auto mb-4 space-y-4">
            {history.map((item, i) => (
                <div key={i} className={`flex ${item.type === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <p className={`p-3 rounded-lg max-w-[80%] ${item.type === 'user' ? 'bg-blue-600 text-white' : 'bg-gray-700 text-gray-200'}`}>
                        {item.text}
                    </p>
                </div>
            ))}
             <div className="text-gray-400">
                {currentTranscription.user && <p><strong>Siz:</strong> {currentTranscription.user}</p>}
                {currentTranscription.model && <p><strong>Model:</strong> {currentTranscription.model}</p>}
             </div>
        </div>
        <div className="flex flex-col items-center justify-center text-center p-4 bg-gray-800 rounded-lg">
           {sessionState === SessionState.CONNECTED && (
             <div className="wave-animation my-2">
                 <span></span><span></span><span></span><span></span><span></span>
             </div>
           )}
           {sessionState !== SessionState.CONNECTED && <MicrophoneIcon className="w-8 h-8 text-gray-400 my-2"/>}
           <p className="text-gray-300">{getStatusText()}</p>
        </div>
      </div>
    </div>
  );
};
