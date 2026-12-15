import { useEffect, useRef, useState } from 'react';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import {
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Download,
  Loader2,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Terminal,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  DesktopEnvironmentId,
  DiagnosticCommandId,
  DisplayProtocol,
} from '../data/linuxStackData';
import { buildKernelAvatar } from '../three/buildKernelAvatar';
import {
  AssistantDesktopAction,
  AvatarMood,
  CameraPresetId,
  resolveDesktopActionEffect,
  runQuickOsCommand,
  validateAvatarModelFile,
  VOICE_OPTIONS,
  VoiceOption,
} from '../utils/avatarAssistantLogic';
import { getDesktopEnvironment, resolveEffectiveProtocol } from '../utils/stackSimulation';
import { AvatarSceneStage, UploadedModelPayload } from './AvatarSceneStage';

interface ChatTurn {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  actionNote?: string | null;
}

interface AvatarDesktopViewProps {
  selectedDesktopId: DesktopEnvironmentId;
  onChangeDesktopId: (id: DesktopEnvironmentId) => void;
  selectedProtocol: DisplayProtocol;
  onChangeProtocol: (protocol: DisplayProtocol) => void;
  onOpenStackSimulator: () => void;
}

type DockTab = 'chat' | 'avatar' | 'shell';
type AudioEngineMode = 'gemini-tts' | 'browser-tts' | 'muted';

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function AvatarDesktopView({
  selectedDesktopId,
  onChangeDesktopId,
  selectedProtocol,
  onChangeProtocol,
  onOpenStackSimulator,
}: AvatarDesktopViewProps) {
  const activeDesktop = getDesktopEnvironment(selectedDesktopId);
  const { protocol: effectiveProtocol } = resolveEffectiveProtocol(
    selectedDesktopId,
    selectedProtocol
  );

  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [dockTab, setDockTab] = useState<DockTab>('chat');
  const [showTranscriptDrawer, setShowTranscriptDrawer] = useState(false);

  // Avatar state
  const [mood, setMood] = useState<AvatarMood>('ready');
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('portrait');
  const [customModel, setCustomModel] = useState<UploadedModelPayload | null>(null);
  const [modelError, setModelError] = useState<string | null>(null);
  const [clipNames, setClipNames] = useState<string[]>([]);
  const [selectedClipName, setSelectedClipName] = useState<string>('');

  // Voice & Chat state
  const [audioMode, setAudioMode] = useState<AudioEngineMode>('gemini-tts');
  const [voiceName, setVoiceName] = useState<VoiceOption>('Kore');
  const [inputText, setInputText] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [assistantError, setAssistantError] = useState<string | null>(null);

  const [messages, setMessages] = useState<ChatTurn[]>([
    {
      id: 'welcome-1',
      role: 'assistant',
      text: `AvatarOS ready on ${activeDesktop.name} (${effectiveProtocol}). Ask me to inspect your Linux stack, run system commands, or upload your own .glb character model.`,
    },
  ]);

  const [shellOutput, setShellOutput] = useState<string>(() =>
    runQuickOsCommand(
      'os-release',
      activeDesktop.name,
      activeDesktop.windowSystem,
      effectiveProtocol,
      'Kernel Companion'
    )
  );
  const [lastCommandLabel, setLastCommandLabel] = useState('cat /etc/os-release');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const speechLevelRef = useRef<number>(0);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const activeAudioElRef = useRef<HTMLAudioElement | null>(null);
  const rafMeterRef = useRef<number>(0);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  const activeAvatarName = customModel ? customModel.name : 'Kernel Companion (Built-In)';
  const latestAssistantTurn =
    [...messages].reverse().find((m) => m.role === 'assistant') ?? messages[0];

  const stopAllAudioPlayback = () => {
    cancelAnimationFrame(rafMeterRef.current);
    speechLevelRef.current = 0;
    if (activeAudioElRef.current) {
      activeAudioElRef.current.pause();
      activeAudioElRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  };

  useEffect(() => {
    return () => {
      stopAllAudioPlayback();
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => undefined);
      }
    };
  }, []);

  const speakWithBrowserFallback = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setIsSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 1.02;
    utter.onstart = () => {
      setIsSpeaking(true);
    };
    utter.onend = () => {
      setIsSpeaking(false);
      speechLevelRef.current = 0;
    };
    utter.onerror = () => {
      setIsSpeaking(false);
      speechLevelRef.current = 0;
    };
    window.speechSynthesis.speak(utter);
  };

  const playAvatarVoice = async (text: string) => {
    stopAllAudioPlayback();
    if (audioMode === 'muted') return;
    if (audioMode === 'browser-tts') {
      speakWithBrowserFallback(text);
      return;
    }

    try {
      const resp = await fetch('/api/assistant/speak', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, voiceName }),
      });
      const data = await resp.json();
      if (!resp.ok || !data?.audioDataUrl) {
        setAssistantError(
          data?.error || 'Voice synthesis unavailable; falling back to local browser speech.'
        );
        speakWithBrowserFallback(text);
        return;
      }

      const audio = new Audio(data.audioDataUrl);
      activeAudioElRef.current = audio;

      if (typeof window !== 'undefined' && 'AudioContext' in window) {
        const ctx = audioCtxRef.current ?? new AudioContext();
        audioCtxRef.current = ctx;
        if (ctx.state === 'suspended') {
          await ctx.resume();
        }
        const source = ctx.createMediaElementSource(audio);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 128;
        source.connect(analyser);
        analyser.connect(ctx.destination);

        const dataArray = new Uint8Array(analyser.frequencyBinCount);
        const meterTick = () => {
          if (activeAudioElRef.current !== audio || audio.paused || audio.ended) {
            speechLevelRef.current = 0;
            return;
          }
          analyser.getByteFrequencyData(dataArray);
          let sum = 0;
          for (let i = 0; i < dataArray.length; i++) sum += dataArray[i];
          const avg = sum / dataArray.length / 180;
          speechLevelRef.current = Math.min(1, avg);
          rafMeterRef.current = requestAnimationFrame(meterTick);
        };
        audio.onplay = () => {
          setIsSpeaking(true);
          meterTick();
        };
      } else {
        audio.onplay = () => setIsSpeaking(true);
      }

      audio.onended = () => {
        setIsSpeaking(false);
        speechLevelRef.current = 0;
        cancelAnimationFrame(rafMeterRef.current);
      };
      audio.onerror = () => {
        setIsSpeaking(false);
        speechLevelRef.current = 0;
      };

      await audio.play();
    } catch {
      speakWithBrowserFallback(text);
    }
  };

  const executeOsCommand = (cmdId: DiagnosticCommandId) => {
    const labelMap: Record<DiagnosticCommandId, string> = {
      'os-release': 'cat /etc/os-release',
      'current-desktop': 'echo $XDG_CURRENT_DESKTOP',
      'session-type': 'echo $XDG_SESSION_TYPE',
      'display-manager': 'systemctl status display-manager',
      'graphics-hardware': "lspci | grep -Ei 'VGA|3D|Display'",
      kernel: 'uname -r',
    };
    setLastCommandLabel(labelMap[cmdId]);
    setShellOutput(
      runQuickOsCommand(
        cmdId,
        activeDesktop.name,
        activeDesktop.windowSystem,
        effectiveProtocol,
        activeAvatarName
      )
    );
  };

  const submitAssistantMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed) {
      setAssistantError('Enter or speak a prompt for the desktop assistant.');
      return;
    }

    setAssistantError(null);
    setInputText('');
    const userTurn: ChatTurn = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };
    const nextHistory = [...messages, userTurn];
    setMessages(nextHistory);
    setIsThinking(true);
    setMood('focused');

    try {
      const response = await fetch('/api/assistant/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: nextHistory.slice(-6).map((m) => ({ role: m.role, text: m.text })),
          desktopState: {
            desktopName: activeDesktop.name,
            windowSystem: activeDesktop.windowSystem,
            protocol: effectiveProtocol,
            avatarName: activeAvatarName,
          },
        }),
      });
      const payload = await response.json();
      if (!response.ok) {
        setAssistantError(payload?.error || 'Assistant service returned an error.');
        setMood('alert');
        return;
      }

      const replyText = typeof payload.reply === 'string' ? payload.reply : 'Command acknowledged.';
      const nextMood: AvatarMood = payload.mood ?? 'ready';
      setMood(nextMood);

      const actionEffect = resolveDesktopActionEffect(
        (payload.desktopAction as AssistantDesktopAction) ?? 'none'
      );
      if (actionEffect.nextProtocol) onChangeProtocol(actionEffect.nextProtocol);
      if (actionEffect.nextDesktopId) onChangeDesktopId(actionEffect.nextDesktopId);
      if (actionEffect.openTerminal) setDockTab('shell');
      if (actionEffect.navigateToSimulator) onOpenStackSimulator();

      if (payload.suggestedCommand && payload.suggestedCommand !== 'none') {
        executeOsCommand(payload.suggestedCommand as DiagnosticCommandId);
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: replyText,
          actionNote: actionEffect.summary,
        },
      ]);

      await playAvatarVoice(replyText);
    } catch {
      setAssistantError('Network error reaching the desktop assistant.');
      setMood('alert');
    } finally {
      setIsThinking(false);
    }
  };

  const handleToggleMicrophone = () => {
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    const SpeechRecognitionCtor =
      (window as unknown as { SpeechRecognition?: new () => SpeechRecognitionInstance }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionInstance }).webkitSpeechRecognition;

    if (!SpeechRecognitionCtor) {
      setAssistantError(
        'Browser speech recognition is not supported in this browser. Type your message below instead.'
      );
      return;
    }

    setAssistantError(null);
    const recognition = new SpeechRecognitionCtor();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';
    recognitionRef.current = recognition;

    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript ?? '';
      setIsListening(false);
      if (transcript.trim()) {
        void submitAssistantMessage(transcript);
      }
    };
    recognition.onerror = (event) => {
      setIsListening(false);
      if (event.error !== 'aborted') {
        setAssistantError(`Microphone input error (${event.error}). Check mic permissions or type below.`);
      }
    };
    recognition.onend = () => {
      setIsListening(false);
    };

    try {
      setIsListening(true);
      recognition.start();
    } catch {
      setIsListening(false);
      setAssistantError('Unable to start microphone capture.');
    }
  };

  const handleCharacterFile = async (file: File) => {
    const check = validateAvatarModelFile(file.name, file.size);
    if (!check.valid) {
      setModelError(check.error ?? 'Invalid 3D character file.');
      return;
    }
    setModelError(null);
    const buffer = await file.arrayBuffer();
    setCustomModel({
      id: Date.now(),
      name: file.name,
      buffer,
    });
  };

  const handleDownloadSampleGlb = () => {
    const sentinel = buildKernelAvatar('sentinel');
    const exporter = new GLTFExporter();
    exporter.parse(
      sentinel.root,
      (result) => {
        sentinel.dispose();
        if (result instanceof ArrayBuffer) {
          const blob = new Blob([result], { type: 'model/gltf-binary' });
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = 'sentinel-system-avatar.glb';
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          URL.revokeObjectURL(url);
        }
      },
      () => {
        sentinel.dispose();
        setModelError('Could not export sample .glb character.');
      },
      { binary: true }
    );
  };

  const statusLabel = isListening
    ? 'Listening to Microphone'
    : isThinking
    ? 'Processing Request'
    : isSpeaking
    ? 'Speaking Response'
    : 'System Ready';

  return (
    <section
      aria-labelledby="avatar-os-heading"
      className="relative h-[660px] sm:h-[calc(100vh-112px)] sm:min-h-[600px] w-full overflow-hidden rounded-2xl border border-slate-800 bg-slate-950"
    >
      {/* Full-viewport 3D Character Avatar Canvas */}
      <AvatarSceneStage
        mood={mood}
        isSpeaking={isSpeaking}
        isListening={isListening}
        speechLevelRef={speechLevelRef}
        cameraPreset={cameraPreset}
        customModel={customModel}
        selectedClipName={selectedClipName}
        onClipsDiscovered={(clips) => {
          setClipNames(clips);
          setSelectedClipName(clips[0] ?? '');
        }}
        onModelLoadError={setModelError}
        onDropModelFile={(file) => {
          void handleCharacterFile(file);
        }}
      />

      {/* Minimal Top-Left Distro & Avatar Readout (Solid surface, zero backdrop-blur, zero pulsing dots) */}
      <div className="pointer-events-none absolute top-3 left-3 sm:top-4 sm:left-4 z-10 flex max-w-[calc(100%-150px)] sm:max-w-[calc(100%-260px)] flex-col gap-0.5 rounded-xl border border-slate-800 bg-slate-950/92 px-3 py-2 sm:px-3.5 sm:py-2.5 text-slate-100">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <h1 id="avatar-os-heading" className="font-display text-xs sm:text-sm font-bold text-white whitespace-nowrap">
            AvatarOS Linux
          </h1>
          <span className="font-mono text-[11px] sm:text-xs text-sky-300 whitespace-nowrap">
            {activeDesktop.name} ({effectiveProtocol})
          </span>
        </div>
        <p className="truncate font-mono text-[11px] text-slate-300">
          {activeAvatarName} · {statusLabel}
        </p>
      </div>

      {/* Top-Right Cinema Mode / Controls Toggle + Quick Upload */}
      <div className="absolute top-4 right-4 z-10 flex items-center gap-2">
        <button
          type="button"
          onClick={() => {
            setDockCollapsed(false);
            setDockTab('avatar');
          }}
          className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950/92 px-3 py-2 text-xs font-semibold text-slate-100 transition-colors hover:border-sky-500 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Upload className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
          Load 3D Model
        </button>

        <button
          type="button"
          onClick={() => setDockCollapsed((prev) => !prev)}
          aria-expanded={!dockCollapsed}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950/92 px-3 py-2 text-xs font-semibold text-slate-100 transition-colors hover:border-slate-500 whitespace-nowrap shrink-0 cursor-pointer"
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
              Show Controls
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              Hide Controls
            </>
          )}
        </button>
      </div>

      {/* Unified Collapsible Bottom Dock */}
      {!dockCollapsed && (
        <div className="absolute bottom-2.5 sm:bottom-4 left-1/2 z-10 max-h-[calc(100%-108px)] w-[min(920px,calc(100%-16px))] sm:w-[min(920px,calc(100%-24px))] -translate-x-1/2 overflow-y-auto rounded-2xl border border-slate-800 bg-slate-950/95 p-3 text-slate-100 shadow-2xl sm:p-4">
          {/* Dock Header Tabs */}
          <div className="mb-2.5 sm:mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2 sm:pb-2.5">
            <div role="tablist" aria-label="Desktop assistant dock sections" className="flex flex-wrap items-center gap-1">
              {(
                [
                  { id: 'chat', label: 'Voice & Chat' },
                  { id: 'avatar', label: '3D Character Model' },
                  { id: 'shell', label: 'System Shell' },
                ] as const
              ).map((tab) => {
                const isActive = dockTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setDockTab(tab.id)}
                    className={`rounded-lg px-2.5 py-1.5 sm:px-3 text-[11px] sm:text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-sky-600 text-white'
                        : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
              {dockTab === 'chat' && (
                <button
                  type="button"
                  onClick={() => setShowTranscriptDrawer((prev) => !prev)}
                  className="rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:border-slate-500 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {showTranscriptDrawer ? 'Hide History' : `History (${messages.length})`}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  if (audioMode === 'muted') {
                    setAudioMode('gemini-tts');
                  } else {
                    stopAllAudioPlayback();
                    setAudioMode('muted');
                  }
                }}
                aria-label={audioMode === 'muted' ? 'Unmute assistant voice' : 'Mute assistant voice'}
                className="rounded-md border border-slate-700 bg-slate-900 p-1.5 text-slate-200 hover:border-slate-500 cursor-pointer"
              >
                {audioMode === 'muted' ? (
                  <VolumeX className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                ) : (
                  <Volume2 className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {/* Tab 1: Voice & Chat Assistant */}
          {dockTab === 'chat' && (
            <div className="space-y-3">
              {showTranscriptDrawer ? (
                <div
                  data-testid="assistant-transcript"
                  className="max-h-36 space-y-2 overflow-y-auto rounded-xl border border-slate-800 bg-slate-900 p-3 text-xs"
                >
                  {messages.map((turn) => (
                    <div key={turn.id} className="space-y-0.5">
                      <span className="font-mono text-[11px] font-semibold text-sky-400">
                        {turn.role === 'user' ? 'You' : activeAvatarName}:
                      </span>{' '}
                      <span className="text-slate-200">{turn.text}</span>
                      {turn.actionNote && (
                        <p className="font-mono text-[11px] text-emerald-400">
                          Action: {turn.actionNote}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div
                  data-testid="latest-assistant-reply"
                  className="rounded-xl border border-slate-800 bg-slate-900/90 px-3.5 py-2.5 text-xs leading-relaxed text-slate-200"
                >
                  <span className="font-semibold text-sky-400">Assistant: </span>
                  {latestAssistantTurn.text}
                  {latestAssistantTurn.actionNote && (
                    <span className="ml-2 font-mono text-[11px] text-emerald-400">
                      [{latestAssistantTurn.actionNote}]
                    </span>
                  )}
                </div>
              )}

              {assistantError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-950/60 px-3 py-2 text-xs text-amber-200"
                >
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" aria-hidden="true" />
                  <span>{assistantError}</span>
                </div>
              )}

              {/* Quick Voice/System Prompts */}
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  'Switch desktop to GNOME',
                  'Switch to X11 session',
                  'Check kernel and GPU',
                  'Open system shell',
                ].map((quickPrompt) => (
                  <button
                    key={quickPrompt}
                    type="button"
                    disabled={isThinking}
                    onClick={() => void submitAssistantMessage(quickPrompt)}
                    className="rounded-md border border-slate-800 bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-slate-300 transition-colors hover:border-sky-500 hover:text-white whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    {quickPrompt}
                  </button>
                ))}
              </div>

              {/* Voice + Text Input Bar */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void submitAssistantMessage(inputText);
                }}
                className="flex items-center gap-2"
              >
                <button
                  type="button"
                  onClick={handleToggleMicrophone}
                  aria-label={isListening ? 'Stop voice listening' : 'Speak to assistant'}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isListening
                      ? 'bg-emerald-600 text-white'
                      : 'border border-slate-700 bg-slate-900 text-slate-200 hover:border-sky-500'
                  }`}
                >
                  {isListening ? (
                    <>
                      <MicOff className="h-3.5 w-3.5" aria-hidden="true" />
                      Stop
                    </>
                  ) : (
                    <>
                      <Mic className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                      Speak
                    </>
                  )}
                </button>

                <label htmlFor="avatar-chat-input" className="sr-only">
                  Ask your 3D Linux desktop avatar
                </label>
                <input
                  id="avatar-chat-input"
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="Ask your 3D system avatar to configure Wayland, KDE, GNOME, or run diagnostics..."
                  className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder:text-slate-400 focus:border-sky-500 focus:outline-none"
                />

                <button
                  type="submit"
                  disabled={isThinking}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-sky-500 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                >
                  {isThinking ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      Thinking
                    </>
                  ) : (
                    <>
                      <Send className="h-3.5 w-3.5" aria-hidden="true" />
                      Send
                    </>
                  )}
                </button>
              </form>
            </div>
          )}

          {/* Tab 2: 3D Character Model Upload & Rig Controls */}
          {dockTab === 'avatar' && (
            <div className="space-y-3">
              <input
                ref={fileInputRef}
                type="file"
                accept=".glb,.gltf"
                className="sr-only"
                aria-label="Upload custom 3D character model (.glb or .gltf)"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    void handleCharacterFile(file);
                  }
                  e.target.value = '';
                }}
              />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-500 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    Upload .glb / .gltf Character
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadSampleGlb}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-200 hover:border-slate-500 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                    Sample .glb Avatar
                  </button>

                  {customModel && (
                    <button
                      type="button"
                      onClick={() => {
                        setCustomModel(null);
                        setModelError(null);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-200 hover:border-slate-500 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      Restore Built-In Avatar
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1 rounded-lg bg-slate-900 p-1">
                  {(
                    [
                      { id: 'portrait', label: 'Portrait' },
                      { id: 'full-body', label: 'Full Body' },
                      { id: 'workstation', label: 'Workstation' },
                    ] as const
                  ).map((cam) => (
                    <button
                      key={cam.id}
                      type="button"
                      onClick={() => setCameraPreset(cam.id)}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        cameraPreset === cam.id
                          ? 'bg-slate-700 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {cam.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="voice-persona-select"
                    className="mb-1 block text-[11px] font-semibold text-slate-400"
                  >
                    Assistant Voice Persona
                  </label>
                  <select
                    id="voice-persona-select"
                    value={voiceName}
                    onChange={(e) => setVoiceName(e.target.value as VoiceOption)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white focus:border-sky-500 focus:outline-none"
                  >
                    {VOICE_OPTIONS.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.label} — {v.tone}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="audio-engine-select"
                    className="mb-1 block text-[11px] font-semibold text-slate-400"
                  >
                    Speech Audio Engine
                  </label>
                  <select
                    id="audio-engine-select"
                    value={audioMode}
                    onChange={(e) => setAudioMode(e.target.value as AudioEngineMode)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white focus:border-sky-500 focus:outline-none"
                  >
                    <option value="gemini-tts">Neural Voice TTS (WAV + Lip Sync)</option>
                    <option value="browser-tts">Local Browser Speech</option>
                    <option value="muted">Muted (Text Only)</option>
                  </select>
                </div>
              </div>

              {clipNames.length > 0 && (
                <div>
                  <label
                    htmlFor="gltf-clip-select"
                    className="mb-1 block text-[11px] font-semibold text-slate-400"
                  >
                    Embedded Character Animation Clip
                  </label>
                  <select
                    id="gltf-clip-select"
                    value={selectedClipName}
                    onChange={(e) => setSelectedClipName(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white focus:border-sky-500 focus:outline-none"
                  >
                    {clipNames.map((clip) => (
                      <option key={clip} value={clip}>
                        {clip}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {modelError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-rose-500/40 bg-rose-950/60 px-3 py-2 text-xs text-rose-200"
                >
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-400" aria-hidden="true" />
                  <span>{modelError}</span>
                </div>
              )}
            </div>
          )}

          {/* Tab 3: Live Linux System Shell & Session Controls */}
          {dockTab === 'shell' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'os-release', label: 'os-release' },
                      { id: 'session-type', label: 'Wayland / X11' },
                      { id: 'current-desktop', label: 'Desktop Env' },
                      { id: 'display-manager', label: 'Display Mgr' },
                      { id: 'graphics-hardware', label: 'GPU' },
                      { id: 'kernel', label: 'Kernel' },
                    ] as const
                  ).map((cmd) => (
                    <button
                      key={cmd.id}
                      type="button"
                      onClick={() => executeOsCommand(cmd.id)}
                      className="rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 font-mono text-[11px] text-slate-200 hover:border-sky-500 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {cmd.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={onOpenStackSimulator}
                  className="text-xs font-medium text-sky-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Open Full Stack Simulator
                </button>
              </div>

              <div className="rounded-xl border border-slate-800 bg-black p-3 font-mono text-xs">
                <div className="mb-1 flex items-center gap-2 text-sky-400">
                  <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>$ {lastCommandLabel}</span>
                </div>
                <pre className="whitespace-pre-wrap break-words text-slate-200">{shellOutput}</pre>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
