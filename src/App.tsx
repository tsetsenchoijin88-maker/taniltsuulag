/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import Leaderboard from './components/Leaderboard';
import Multiplayer from './components/Multiplayer';
import { db } from './lib/firebase';
import { collection, addDoc } from 'firebase/firestore';
import { 
  Keyboard as KeyboardIcon, 
  User, 
  FolderGit2, 
  ExternalLink, 
  Sparkles, 
  Trophy, 
  Play, 
  RotateCcw, 
  CheckCircle, 
  AlertCircle, 
  Volume2, 
  VolumeX, 
  ChevronRight, 
  Github, 
  Mail, 
  ArrowUpRight, 
  BookOpen, 
  Code,
  Terminal,
  Cpu,
  Smartphone,
  Flame,
  Layout,
  Clock,
  Users
} from 'lucide-react';

// Typing practice phrases in Mongolian Cyrillic
const MONGOLIAN_PHRASES = [
  "Эв санал нэгдвэл хүч нэмэгдэнэ.",
  "Тэвчээр амжилтад хүргэнэ.",
  "Мэдлэг бол хүч чадал юм.",
  "Ажил хийвэл ам тосодно.",
  "Сурна гэдэг далайд сэлэхтэй адил.",
  "Зорилготой хүн замаа алддаггүй.",
  "Эрдэмтэй хүн даруу, их мөрөн дөлгөөн.",
  "Өглөөний нарыг бүү алд, залуугийн насыг бүү үр.",
  "Шивээч аппликейшн ашиглан түргэн шивж сураарай."
];

// QWERTY Key to Mongolian Cyrillic mapping (MNS 5143:2002 standard)
const EN_TO_MN_MAP: Record<string, string> = {
  'q': 'ф', 'w': 'ц', 'e': 'у', 'r': 'ж', 't': 'э', 'y': 'н', 'u': 'г', 'i': 'ш', 'o': 'ү', 'p': 'з', '[': 'к', ']': 'х', '\\': 'й',
  'a': 'б', 's': 'ө', 'd': 'а', 'f': 'п', 'g': 'р', 'h': 'о', 'j': 'л', 'k': 'д', 'l': 'в', ';': 'ы', "'": 'я',
  'z': 'с', 'x': 'ч', 'c': 'е', 'v': 'м', 'b': 'и', 'n': 'т', 'm': 'ь', ',': 'ю', '.': '.', '/': 'ё',
  'Q': 'Ф', 'W': 'Ц', 'E': 'У', 'R': 'Ж', 'T': 'Э', 'Y': 'Н', 'U': 'Г', 'I': 'Ш', 'O': 'Ү', 'P': 'З', '{': 'К', '}': 'Х', '|': 'Й',
  'A': 'Б', 'S': 'Ө', 'D': 'А', 'F': 'П', 'G': 'Р', 'H': 'О', 'J': 'Л', 'K': 'Д', 'L': 'В', ':': 'Ы', '"': 'Я',
  'Z': 'С', 'X': 'Ч', 'C': 'Е', 'V': 'М', 'B': 'И', 'N': 'Т', 'M': 'Ь', '<': 'Ю', '>': 'Щ', '?': 'Ё'
};

interface KeyConfig {
  code: string;
  label: string;
  shiftLabel?: string;
  isWide?: boolean;
  isSpace?: boolean;
}

// Keyboard Rows for Mongolian Layout Visualizer
const KEYBOARD_ROWS: KeyConfig[][] = [
  [
    { code: 'Backquote', label: 'ё', shiftLabel: 'Ё' },
    { code: 'Digit1', label: '1', shiftLabel: '!' },
    { code: 'Digit2', label: '2', shiftLabel: '"' },
    { code: 'Digit3', label: '3', shiftLabel: '№' },
    { code: 'Digit4', label: '4', shiftLabel: ';' },
    { code: 'Digit5', label: '5', shiftLabel: '%' },
    { code: 'Digit6', label: '6', shiftLabel: ':' },
    { code: 'Digit7', label: '7', shiftLabel: '?' },
    { code: 'Digit8', label: '8', shiftLabel: '*' },
    { code: 'Digit9', label: '9', shiftLabel: '(' },
    { code: 'Digit0', label: '0', shiftLabel: ')' },
    { code: 'Minus', label: '-', shiftLabel: '_' },
    { code: 'Equal', label: '=', shiftLabel: '+' },
    { code: 'Backspace', label: 'Backspace', isWide: true }
  ],
  [
    { code: 'Tab', label: 'Tab', isWide: true },
    { code: 'KeyQ', label: 'ф', shiftLabel: 'Ф' },
    { code: 'KeyW', label: 'ц', shiftLabel: 'Ц' },
    { code: 'KeyE', label: 'у', shiftLabel: 'У' },
    { code: 'KeyR', label: 'ж', shiftLabel: 'Ж' },
    { code: 'KeyT', label: 'э', shiftLabel: 'Э' },
    { code: 'KeyY', label: 'н', shiftLabel: 'Н' },
    { code: 'KeyU', label: 'г', shiftLabel: 'Г' },
    { code: 'KeyI', label: 'ш', shiftLabel: 'Ш' },
    { code: 'KeyO', label: 'ү', shiftLabel: 'Ү' },
    { code: 'KeyP', label: 'з', shiftLabel: 'З' },
    { code: 'BracketLeft', label: 'к', shiftLabel: 'К' },
    { code: 'BracketRight', label: 'х', shiftLabel: 'Х' },
    { code: 'Backslash', label: 'й', shiftLabel: 'Й' }
  ],
  [
    { code: 'CapsLock', label: 'Caps', isWide: true },
    { code: 'KeyA', label: 'б', shiftLabel: 'Б' },
    { code: 'KeyS', label: 'ө', shiftLabel: 'Ө' },
    { code: 'KeyD', label: 'а', shiftLabel: 'А' },
    { code: 'KeyF', label: 'п', shiftLabel: 'П' },
    { code: 'KeyG', label: 'р', shiftLabel: 'Р' },
    { code: 'KeyH', label: 'о', shiftLabel: 'О' },
    { code: 'KeyJ', label: 'л', shiftLabel: 'Л' },
    { code: 'KeyK', label: 'д', shiftLabel: 'Д' },
    { code: 'KeyL', label: 'в', shiftLabel: 'В' },
    { code: 'Semicolon', label: 'ы', shiftLabel: 'Ы' },
    { code: 'Quote', label: 'я', shiftLabel: 'Я' },
    { code: 'Enter', label: 'Enter', isWide: true }
  ],
  [
    { code: 'ShiftLeft', label: 'Shift', isWide: true },
    { code: 'KeyZ', label: 'с', shiftLabel: 'С' },
    { code: 'KeyX', label: 'ч', shiftLabel: 'Ч' },
    { code: 'KeyC', label: 'е', shiftLabel: 'Е' },
    { code: 'KeyV', label: 'м', shiftLabel: 'М' },
    { code: 'KeyB', label: 'и', shiftLabel: 'И' },
    { code: 'KeyN', label: 'т', shiftLabel: 'Т' },
    { code: 'KeyM', label: 'ь', shiftLabel: 'Ь' },
    { code: 'Comma', label: 'ю', shiftLabel: 'Ю' },
    { code: 'Period', label: '.', shiftLabel: '?' },
    { code: 'Slash', label: 'ё', shiftLabel: 'Ё' },
    { code: 'ShiftRight', label: 'Shift', isWide: true }
  ],
  [
    { code: 'Space', label: 'Space', isSpace: true }
  ]
];

export default function App() {
  const [activeTab, setActiveTab] = useState<'bio' | 'projects' | 'mini-shiveech' | 'multiplayer' | 'leaderboard'>('bio');
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Score submission state
  const [singlePlayerName, setSinglePlayerName] = useState(() => localStorage.getItem('shiveech_username') || '');
  const [scoreSaved, setScoreSaved] = useState(false);
  const [savingScore, setSavingScore] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Keyboard game state
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [userInput, setUserInput] = useState('');
  const [startTime, setStartTime] = useState<number | null>(null);
  const [wpm, setWpm] = useState(0);
  const [accuracy, setAccuracy] = useState(100);
  const [totalKeysTyped, setTotalKeysTyped] = useState(0);
  const [incorrectKeys, setIncorrectKeys] = useState(0);
  const [isCompleted, setIsCompleted] = useState(false);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [isShiftPressed, setIsShiftPressed] = useState(false);
  const [isQwertyTranslation, setIsQwertyTranslation] = useState(true);

  const phrase = MONGOLIAN_PHRASES[phraseIndex];
  const inputRef = useRef<HTMLInputElement>(null);

  // Play mechanical keyboard click sounds using Web Audio API
  const playTypingSound = (isError = false) => {
    if (!soundEnabled) return;
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();

      osc.connect(gainNode);
      gainNode.connect(audioCtx.destination);

      if (isError) {
        // Flat, low buzzer sound
        osc.frequency.setValueAtTime(120, audioCtx.currentTime);
        gainNode.gain.setValueAtTime(0.15, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.15);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.15);
      } else {
        // High click sound
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(800, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(1200, audioCtx.currentTime + 0.05);
        gainNode.gain.setValueAtTime(0.05, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.05);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.05);
      }
    } catch (e) {
      // AudioContext not supported or blocked
    }
  };

  // Keyboard listeners for highlighting on screen
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      setActiveKey(e.code);
      if (e.key === 'Shift') {
        setIsShiftPressed(true);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === activeKey) {
        setActiveKey(null);
      }
      if (e.key === 'Shift') {
        setIsShiftPressed(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [activeKey]);

  // Calculations for WPM & Accuracy
  useEffect(() => {
    if (userInput.length > 0 && startTime) {
      const elapsedMinutes = (Date.now() - startTime) / 60000;
      if (elapsedMinutes > 0) {
        // Words typed = length / 5
        const words = userInput.length / 5;
        const currentWpm = Math.round(words / elapsedMinutes);
        setWpm(currentWpm);
      }

      const correctCharsCount = userInput.split('').reduce((acc, char, idx) => {
        return char === phrase[idx] ? acc + 1 : acc;
      }, 0);

      const calculatedAccuracy = Math.max(
        0,
        Math.round((correctCharsCount / userInput.length) * 100)
      );
      setAccuracy(calculatedAccuracy);
    }
  }, [userInput, startTime, phrase]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (isCompleted) return;

    let value = e.target.value;

    // Start timer on first keypress
    if (!startTime) {
      setStartTime(Date.now());
    }

    // Determine character mapping if QWERTY translation is active
    if (isQwertyTranslation && value.length > userInput.length) {
      const addedChar = value[value.length - 1];
      const translatedChar = EN_TO_MN_MAP[addedChar] || addedChar;
      value = value.substring(0, value.length - 1) + translatedChar;
    }

    setTotalKeysTyped(prev => prev + 1);

    // Verify if typed character matches the target
    const currentTypedIdx = value.length - 1;
    const expectedChar = phrase[currentTypedIdx];
    const actualChar = value[currentTypedIdx];

    if (actualChar === expectedChar) {
      playTypingSound(false);
    } else {
      playTypingSound(true);
      setIncorrectKeys(prev => prev + 1);
    }

    setUserInput(value);

    // Check if phrase typing completed
    if (value === phrase) {
      setIsCompleted(true);
      // Ensure precise WPM at the exact moment of completion
      if (startTime) {
        const finalTime = (Date.now() - startTime) / 60000;
        const finalWpm = Math.round((phrase.length / 5) / (finalTime || 0.01));
        setWpm(finalWpm);
      }
    }
  };

  const handleReset = () => {
    setUserInput('');
    setStartTime(null);
    setWpm(0);
    setAccuracy(100);
    setTotalKeysTyped(0);
    setIncorrectKeys(0);
    setIsCompleted(false);
    setScoreSaved(false);
    setSaveError(null);
    setTimeout(() => {
      inputRef.current?.focus();
    }, 50);
  };

  const nextPhrase = () => {
    setPhraseIndex(prev => (prev + 1) % MONGOLIAN_PHRASES.length);
    handleReset();
  };

  const selectPhrase = (idx: number) => {
    setPhraseIndex(idx);
    handleReset();
  };

  const handleSaveScore = async () => {
    const trimmedName = singlePlayerName.trim();
    if (!trimmedName || !isCompleted) return;
    setSavingScore(true);
    setSaveError(null);
    try {
      localStorage.setItem('shiveech_username', trimmedName);
      await addDoc(collection(db, 'typeracer_scores'), {
        name: trimmedName,
        wpm: wpm,
        accuracy: accuracy,
        createdAt: Date.now()
      });
      setScoreSaved(true);
      setTimeout(() => {
        setActiveTab('leaderboard');
      }, 1000);
    } catch (err) {
      console.error("Error saving score:", err);
      setSaveError("Амжилтыг хадгалахад алдаа гарлаа.");
    } finally {
      setSavingScore(false);
    }
  };

  // Focus input automatically on tab switch
  useEffect(() => {
    if (activeTab === 'mini-shiveech') {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 100);
    }
  }, [activeTab]);

  // Find which key code is matching the next letter to press
  const getNextKeyCode = (): string | null => {
    if (isCompleted) return null;
    const nextChar = phrase[userInput.length]?.toLowerCase();
    if (!nextChar) return null;

    for (const row of KEYBOARD_ROWS) {
      for (const key of row) {
        if (key.label.toLowerCase() === nextChar || key.shiftLabel?.toLowerCase() === nextChar) {
          return key.code;
        }
      }
    }
    return null;
  };

  const nextKeyCode = getNextKeyCode();

  return (
    <div id="app-root" className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-indigo-500 selection:text-white">
      {/* Background Ambience */}
      <div className="absolute top-0 left-0 right-0 h-[400px] bg-gradient-to-b from-indigo-950/20 via-transparent to-transparent pointer-events-none" />

      {/* Header & Navigation */}
      <header id="app-header" className="sticky top-0 z-50 bg-slate-950/80 backdrop-blur-md border-b border-slate-900">
        <div className="max-w-6xl mx-auto px-4 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div id="logo-block" className="flex items-center gap-3">
            <div className="bg-gradient-to-tr from-indigo-600 to-cyan-500 p-2.5 rounded-xl shadow-lg shadow-indigo-900/30">
              <KeyboardIcon className="w-6 h-6 text-white animate-pulse" />
            </div>
            <div>
              <h1 className="text-xl font-bold bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
                Цэцэн Portfolio
              </h1>
              <p className="text-xs text-slate-400 font-mono tracking-wider">SOFTWARE ENGINEER</p>
            </div>
          </div>

          <nav id="nav-menu" className="flex flex-wrap items-center gap-1.5 bg-slate-900/50 p-1 rounded-xl border border-slate-800">
            <button
              id="tab-bio"
              onClick={() => setActiveTab('bio')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 ${
                activeTab === 'bio' 
                  ? 'bg-slate-800 text-white shadow-sm' 
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>Танилцуулга</span>
            </button>
            <button
              id="tab-projects"
              onClick={() => setActiveTab('projects')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 ${
                activeTab === 'projects' 
                  ? 'bg-slate-800 text-white shadow-sm' 
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
              }`}
            >
              <FolderGit2 className="w-3.5 h-3.5" />
              <span>Төслүүд</span>
            </button>
            <button
              id="tab-mini-shiveech"
              onClick={() => setActiveTab('mini-shiveech')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 ${
                activeTab === 'mini-shiveech' 
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-900/40' 
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>Шивээч Mini</span>
            </button>
            <button
              id="tab-multiplayer"
              onClick={() => setActiveTab('multiplayer')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 ${
                activeTab === 'multiplayer' 
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-900/40' 
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
              }`}
            >
              <Users className="w-3.5 h-3.5 text-cyan-400" />
              <span>Олон Тоглогч</span>
            </button>
            <button
              id="tab-leaderboard"
              onClick={() => setActiveTab('leaderboard')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 ${
                activeTab === 'leaderboard' 
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-900/40' 
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
              }`}
            >
              <Trophy className="w-3.5 h-3.5 text-amber-400" />
              <span>Шилдэгүүд</span>
            </button>
            
            {/* Standard "⌨️ Typeracer" Tab requested by user - styled beautifully and opens in new window */}
            <a
              id="tab-typeracer-link"
              href="https://vercel.com/tsetsenchoijin88-makers-projects/shiveech"
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-indigo-950/40 border border-transparent hover:border-indigo-800/40 transition-all flex items-center gap-1"
            >
              <span>⌨️ Typeracer</span>
              <ExternalLink className="w-3 h-3 opacity-70" />
            </a>
          </nav>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-8 relative">
        
        {/* TAB 1: BIOGRAPHY */}
        {activeTab === 'bio' && (
          <div id="section-bio" className="grid grid-cols-1 md:grid-cols-12 gap-8 animate-fadeIn">
            {/* Left Card: Basic Info */}
            <div className="md:col-span-4 flex flex-col gap-6">
              <div className="bg-slate-900/40 border border-slate-800/80 rounded-2xl p-6 backdrop-blur-sm relative overflow-hidden">
                <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/10 rounded-full blur-2xl" />
                <div className="flex flex-col items-center text-center">
                  <div className="w-24 h-24 bg-gradient-to-tr from-indigo-500 to-cyan-500 rounded-full p-1.5 mb-4 shadow-lg shadow-indigo-950/50">
                    <div className="w-full h-full bg-slate-950 rounded-full flex items-center justify-center">
                      <Code className="w-10 h-10 text-indigo-400" />
                    </div>
                  </div>
                  <h2 className="text-xl font-bold text-white">Ч. Цэцэн</h2>
                  <p className="text-slate-400 text-sm font-medium mt-1">Full-Stack & UX Developer</p>
                  <p className="text-xs text-indigo-400 font-mono mt-2 bg-indigo-950/50 px-2.5 py-1 rounded-full border border-indigo-900/40">
                    tsetsenchoijin88@gmail.com
                  </p>

                  <div className="w-full h-[1px] bg-slate-800/80 my-5" />

                  <div className="w-full space-y-3.5 text-left text-sm text-slate-300">
                    <div className="flex justify-between items-center">
                      <span className="text-slate-500">Байршил:</span>
                      <span className="text-white font-medium flex items-center gap-1.5">
                        <span className="w-2 h-2 bg-green-500 rounded-full inline-block animate-pulse" />
                        Улаанбаатар, Монгол
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-500">Түвшин:</span>
                      <span className="text-white font-medium">Мэргэжлийн инженер</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-500">Дуртай төсөл:</span>
                      <span className="text-indigo-300 font-semibold hover:underline">
                        <a href="https://vercel.com/tsetsenchoijin88-makers-projects/shiveech" target="_blank" rel="noopener noreferrer" className="flex items-center gap-1">
                          Шивээч (Typeracer) <ArrowUpRight className="w-3 h-3" />
                        </a>
                      </span>
                    </div>
                  </div>

                  <div className="w-full h-[1px] bg-slate-800/80 my-5" />

                  <div className="flex gap-3.5 w-full">
                    <a
                      href="https://vercel.com/tsetsenchoijin88-makers-projects/shiveech"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs py-2.5 px-4 rounded-xl transition-all shadow-md shadow-indigo-900/30 text-center flex items-center justify-center gap-1.5"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      Шивээч Рэйс
                    </a>
                    <a
                      href="mailto:tsetsenchoijin88@gmail.com"
                      className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium text-xs py-2.5 px-4 rounded-xl transition-all text-center flex items-center justify-center gap-1.5 border border-slate-700/60"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      Холбогдох
                    </a>
                  </div>
                </div>
              </div>

              {/* Technical Skills Category */}
              <div className="bg-slate-900/40 border border-slate-800/80 rounded-2xl p-6 backdrop-blur-sm">
                <h3 className="text-sm font-bold text-slate-300 uppercase tracking-wider mb-4 flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-indigo-400" />
                  Мэргэжлийн ур чадвар
                </h3>
                <div className="space-y-4">
                  {[
                    { name: 'TypeScript / React / Next.js', percent: 92, color: 'bg-indigo-500' },
                    { name: 'Tailwind CSS / UI / UX Design', percent: 95, color: 'bg-cyan-500' },
                    { name: 'Node.js / Express / APIs', percent: 85, color: 'bg-emerald-500' },
                    { name: 'MongoDB / Firestore / SQL', percent: 80, color: 'bg-amber-500' }
                  ].map((skill, idx) => (
                    <div key={idx} className="space-y-1.5">
                      <div className="flex justify-between text-xs font-semibold">
                        <span className="text-slate-300">{skill.name}</span>
                        <span className="text-slate-400">{skill.percent}%</span>
                      </div>
                      <div className="w-full bg-slate-800/80 h-2 rounded-full overflow-hidden">
                        <div className={`h-full ${skill.color} rounded-full`} style={{ width: `${skill.percent}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Side: Detailed Biography & Professional Vision */}
            <div className="md:col-span-8 flex flex-col gap-6">
              {/* Introduction Card */}
              <div className="bg-slate-900/30 border border-slate-800/80 rounded-2xl p-6 backdrop-blur-sm relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/5 rounded-full blur-2xl" />
                <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2.5">
                  <Terminal className="w-6 h-6 text-indigo-400" />
                  Сайн байна уу? Намайг Цэцэн гэдэг.
                </h2>
                <div className="space-y-4 text-slate-300 text-sm leading-relaxed">
                  <p>
                    Би хэрэглэгчийн хэрэгцээг бүрэн хангасан, өндөр бүтээмжтэй, үзэмж төгс вэб болон гар утасны аппликейшнүүд бүтээх чин хүсэл эрмэлзэлтэй вэб хөгжүүлэгч юм. Код бичихдээ цэгцтэй бүтэц, гүйцэтгэлийн хурд, хамгийн чухал нь хэрэглэгчийн таатай мэдрэмжийг нэн тэргүүнд тавьдаг.
                  </p>
                  <p>
                    Миний хамгийн сонирхолтой, бахархалтай төслүүдийн нэг бол монгол хэлээр аравтын хурууны системээр түргэн, зөв шивж сургах зорилготой <strong className="text-white hover:text-indigo-400 transition-colors"><a href="https://shiveech.vercel.app" target="_blank" rel="noopener noreferrer">"ШИВЭЭЧ"</a></strong> аппликейшн юм. Энэхүү аппликейшн нь хэрэглэгчдийг сонирхолтой байдлаар бичих хурдаа ахиулахад нь урам зориг өгч, тоглоомын хэлбэрээр (gamified typing) суралцах боломжийг олгодог.
                  </p>
                </div>
              </div>

              {/* What I Do Card */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-slate-900/30 border border-slate-800/80 rounded-2xl p-5 hover:border-slate-700/80 transition-all group">
                  <div className="bg-indigo-950/60 border border-indigo-900/50 p-2.5 rounded-xl w-fit mb-3.5 text-indigo-400 group-hover:scale-110 transition-all">
                    <Layout className="w-5 h-5" />
                  </div>
                  <h4 className="font-bold text-white text-base">Frontend Engineering</h4>
                  <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                    React, Next.js, болон Tailwind CSS-ийг ашиглан маш хурдан, үзэмжтэй, мэдрэмжтэй интерфэйсүүдийг бүх төрлийн дэлгэцэнд зохицуулан боловсруулдаг.
                  </p>
                </div>

                <div className="bg-slate-900/30 border border-slate-800/80 rounded-2xl p-5 hover:border-slate-700/80 transition-all group">
                  <div className="bg-cyan-950/60 border border-cyan-900/50 p-2.5 rounded-xl w-fit mb-3.5 text-cyan-400 group-hover:scale-110 transition-all">
                    <Cpu className="w-5 h-5" />
                  </div>
                  <h4 className="font-bold text-white text-base">Backend & APIs</h4>
                  <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                    Node.js болон Express дээр найдвартай ажиллагаа бүхий API сервер үүсгэх, мэдээллийн сантай уялдуулах, аюулгүй байдлыг хангах тал дээр ажилладаг.
                  </p>
                </div>

                <div className="bg-slate-900/30 border border-slate-800/80 rounded-2xl p-5 hover:border-slate-700/80 transition-all group">
                  <div className="bg-amber-950/60 border border-amber-900/50 p-2.5 rounded-xl w-fit mb-3.5 text-amber-400 group-hover:scale-110 transition-all">
                    <KeyboardIcon className="w-5 h-5" />
                  </div>
                  <h4 className="font-bold text-white text-base">Интерактив Тоглоом</h4>
                  <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                    Гарны товчлуур хянах, хугацаа болон нарийвчлал хянах, дуут дохио болон анимациар хэрэглэгчийн үйлдэлд хариу өгөх интерактив системүүдийг бүтээдэг.
                  </p>
                </div>

                <div className="bg-slate-900/30 border border-slate-800/80 rounded-2xl p-5 hover:border-slate-700/80 transition-all group">
                  <div className="bg-emerald-950/60 border border-emerald-900/50 p-2.5 rounded-xl w-fit mb-3.5 text-emerald-400 group-hover:scale-110 transition-all">
                    <Smartphone className="w-5 h-5" />
                  </div>
                  <h4 className="font-bold text-white text-base">Хэрэглэгч Төвтэй Дизайн</h4>
                  <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                    Хэрэглэгчийн зан төлөвт дүн шинжилгээ хийж, сурахад хялбар, ойлгомжтой бөгөөд ашиглахад хамгийн таатай байх өвөрмөц шийдлүүдийг бодно.
                  </p>
                </div>
              </div>

              {/* Career / Creative Timeline */}
              <div className="bg-slate-900/20 border border-slate-800/60 rounded-2xl p-6">
                <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-5 flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-indigo-400" />
                  Хөгжүүлэлтийн Түүх
                </h3>
                <div className="space-y-6 relative before:absolute before:left-3.5 before:top-1.5 before:bottom-1.5 before:w-[1px] before:bg-slate-800">
                  <div className="relative pl-8 group">
                    <div className="absolute left-1.5 top-1.5 w-4.5 h-4.5 bg-indigo-600 rounded-full border-4 border-slate-950 group-hover:bg-indigo-400 transition-colors" />
                    <span className="text-xs font-mono text-slate-500">2025 - Одоо</span>
                    <h4 className="font-bold text-white text-sm mt-0.5">Шивээч (Shiveech) – Вэб Төслийн Шинэчлэл</h4>
                    <p className="text-xs text-slate-400 mt-1">
                      Монгол хэл дээрх touch typing хурд хэмжигчийг Vercel дээр байршуулан хэрэглэгчдэд хүргэв. Интерактив товчлуурууд болон бодит цагийн статистикаар баяжуулсан.
                    </p>
                  </div>

                  <div className="relative pl-8 group">
                    <div className="absolute left-1.5 top-1.5 w-4.5 h-4.5 bg-slate-700 rounded-full border-4 border-slate-950 group-hover:bg-indigo-400 transition-colors" />
                    <span className="text-xs font-mono text-slate-500">2024</span>
                    <h4 className="font-bold text-white text-sm mt-0.5">Full-Stack Инженерчлэл</h4>
                    <p className="text-xs text-slate-400 mt-1">
                      React, Express, болон MongoDB ашиглан хувийн болон захиалгат вэб системүүд хөгжүүлж эхэлсэн. Сайн архитектур болон туршилтын системүүдийг нэвтрүүлсэн.
                    </p>
                  </div>

                  <div className="relative pl-8 group">
                    <div className="absolute left-1.5 top-1.5 w-4.5 h-4.5 bg-slate-700 rounded-full border-4 border-slate-950 group-hover:bg-indigo-400 transition-colors" />
                    <span className="text-xs font-mono text-slate-500">2023</span>
                    <h4 className="font-bold text-white text-sm mt-0.5">Анхны Интерактив Дизайн & Тоглоомууд</h4>
                    <p className="text-xs text-slate-400 mt-1">
                      Vanilla JS болон Canvas ашиглан жижиг хэмжээний логик тоглоомууд, гарны оролт боловсруулах интерактив аппуудыг туршиж үзсэн.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: PROJECTS */}
        {activeTab === 'projects' && (
          <div id="section-projects" className="space-y-8 animate-fadeIn">
            {/* Featured Project: SHIVEECH */}
            <div className="bg-gradient-to-tr from-slate-900/60 to-indigo-950/20 border border-indigo-900/40 rounded-3xl p-6 sm:p-8 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none" />
              <div className="absolute bottom-0 left-0 w-60 h-60 bg-cyan-500/5 rounded-full blur-3xl -ml-20 -mb-20 pointer-events-none" />

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-7 space-y-5">
                  <div className="flex items-center gap-2 bg-indigo-900/50 text-indigo-300 px-3 py-1 rounded-full border border-indigo-800/40 w-fit text-xs font-semibold uppercase tracking-wider">
                    <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-spin-slow" />
                    Онцлох төсөл
                  </div>
                  
                  <h3 className="text-3xl font-extrabold text-white tracking-tight">
                    ⌨️ Шивээч (Shiveech)
                  </h3>
                  
                  <p className="text-slate-300 text-base leading-relaxed">
                    Шивээч нь монгол хэлээр аравтын хурууны системээр маш хурдан, зөв бичиж сурах хүсэлтэй хэн бүхэнд зориулсан touch typing болон хурд сорих вэб платформ юм.
                  </p>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 py-2">
                    <div className="bg-slate-900/60 border border-slate-800 px-4 py-3 rounded-xl">
                      <div className="text-indigo-400 font-mono text-lg font-bold">100%</div>
                      <div className="text-slate-400 text-xs mt-0.5">Монгол кирилл стандарт</div>
                    </div>
                    <div className="bg-slate-900/60 border border-slate-800 px-4 py-3 rounded-xl">
                      <div className="text-cyan-400 font-mono text-lg font-bold">Бодит цагт</div>
                      <div className="text-slate-400 text-xs mt-0.5">WPM, Нарийвчлал хэмжигч</div>
                    </div>
                    <div className="bg-slate-900/60 border border-slate-800 px-4 py-3 rounded-xl col-span-2 sm:col-span-1">
                      <div className="text-emerald-400 font-mono text-lg font-bold">Түргэн хугацаанд</div>
                      <div className="text-slate-400 text-xs mt-0.5">Бичих дадлыг сайжруулна</div>
                    </div>
                  </div>

                  <div className="space-y-2 text-slate-400 text-sm">
                    <div className="flex items-start gap-2">
                      <CheckCircle className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />
                      <span>Монгол гарны үндсэн байршил болох MNS 5143:2002 стандартыг бүрэн дэмжсэн.</span>
                    </div>
                    <div className="flex items-start gap-2">
                      <CheckCircle className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />
                      <span>Хэрэглэгчийн алдааг тухай бүрд нь улаанаар тэмдэглэж, зөв хувилбарыг зөвлөх системтэй.</span>
                    </div>
                    <div className="flex items-start gap-2">
                      <CheckCircle className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />
                      <span>Интерактив хөгжимлөг гарны товшилт бүхий Web Audio механизмуудтай.</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-3.5 pt-2">
                    <span className="bg-slate-900 px-3 py-1 rounded-lg border border-slate-800 text-xs font-mono text-slate-400">Next.js / React</span>
                    <span className="bg-slate-900 px-3 py-1 rounded-lg border border-slate-800 text-xs font-mono text-slate-400">TypeScript</span>
                    <span className="bg-slate-900 px-3 py-1 rounded-lg border border-slate-800 text-xs font-mono text-slate-400">Tailwind CSS</span>
                    <span className="bg-slate-900 px-3 py-1 rounded-lg border border-slate-800 text-xs font-mono text-slate-400">Web Audio API</span>
                  </div>

                  <div className="pt-4 flex flex-col sm:flex-row gap-3.5">
                    <a
                      href="https://vercel.com/tsetsenchoijin88-makers-projects/shiveech"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white font-semibold py-3 px-6 rounded-xl transition-all shadow-lg shadow-indigo-950/40 text-sm group"
                    >
                      <span>Шивээч Рэйсийг нээх</span>
                      <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                    </a>
                    
                    <button
                      onClick={() => setActiveTab('mini-shiveech')}
                      className="inline-flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-slate-300 font-medium py-3 px-6 rounded-xl transition-all border border-slate-800 text-sm"
                    >
                      <Sparkles className="w-4 h-4 text-amber-400" />
                      <span>Мини хувилбарыг энд турших</span>
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-5 relative">
                  <div className="bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl relative group">
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent opacity-80" />
                    
                    {/* Interactive Virtual Keyboard Preview Illustration */}
                    <div className="p-6 bg-slate-900/30 flex flex-col gap-3 font-mono text-[10px]">
                      <div className="flex gap-1 justify-center">
                        <span className="bg-indigo-950 border border-indigo-800 text-indigo-300 w-6 h-6 rounded flex items-center justify-center shadow-inner">ф</span>
                        <span className="bg-indigo-600 border border-indigo-400 text-white w-6 h-6 rounded flex items-center justify-center font-bold shadow animate-bounce">ц</span>
                        <span className="bg-slate-800 border border-slate-700 text-slate-400 w-6 h-6 rounded flex items-center justify-center">у</span>
                        <span className="bg-slate-800 border border-slate-700 text-slate-400 w-6 h-6 rounded flex items-center justify-center">ж</span>
                        <span className="bg-slate-800 border border-slate-700 text-slate-400 w-6 h-6 rounded flex items-center justify-center">э</span>
                        <span className="bg-slate-800 border border-slate-700 text-slate-400 w-6 h-6 rounded flex items-center justify-center">н</span>
                      </div>
                      <div className="flex gap-1 justify-center">
                        <span className="bg-slate-800 border border-slate-700 text-slate-400 w-6 h-6 rounded flex items-center justify-center">б</span>
                        <span className="bg-slate-800 border border-slate-700 text-slate-400 w-6 h-6 rounded flex items-center justify-center">ө</span>
                        <span className="bg-indigo-950 border border-indigo-800 text-indigo-300 w-6 h-6 rounded flex items-center justify-center">а</span>
                        <span className="bg-slate-800 border border-slate-700 text-slate-400 w-6 h-6 rounded flex items-center justify-center">п</span>
                        <span className="bg-slate-800 border border-slate-700 text-slate-400 w-6 h-6 rounded flex items-center justify-center">р</span>
                        <span className="bg-slate-800 border border-slate-700 text-slate-400 w-6 h-6 rounded flex items-center justify-center">о</span>
                      </div>
                      
                      <div className="mt-2 bg-slate-950/80 border border-slate-800 rounded p-3 font-sans text-center text-xs space-y-1">
                        <div className="text-slate-400">Шивэх үг:</div>
                        <div className="text-white font-bold text-sm tracking-wide">"Эв санал нэгдвэл..."</div>
                        <div className="text-emerald-400 text-[10px] font-mono">Алдаагүй: 100% | WPM: 85</div>
                      </div>
                    </div>
                    
                    <div className="p-4 bg-slate-900/90 border-t border-slate-800/80">
                      <div className="flex justify-between items-center text-xs text-slate-400">
                        <span>Үзүүлэн: Шивэх сургалтын систем</span>
                        <span className="text-indigo-400 font-mono">shiveech.vercel.app</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Other Projects Row */}
            <div>
              <h4 className="text-lg font-bold text-white mb-5 flex items-center gap-2">
                <FolderGit2 className="w-5 h-5 text-indigo-400" />
                Бусад хөгжүүлсэн төслүүд
              </h4>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Project 2: Nomadic Canvas */}
                <div className="bg-slate-900/30 border border-slate-800 rounded-2xl p-6 hover:border-slate-700/80 transition-all flex flex-col justify-between">
                  <div className="space-y-3">
                    <div className="bg-cyan-950/40 text-cyan-400 border border-cyan-900/50 px-2.5 py-0.5 rounded-full text-[10px] font-mono w-fit">
                      ВЭБ АПППЛИКЕЙШН
                    </div>
                    <h5 className="text-base font-bold text-white">Nomadic Canvas (Нүүдэлчдийн Газрын Зураг)</h5>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Монгол орны түүхэн дурсгалт газрууд, байгалийн үзэсгэлэнт цэгүүдийг 3D газрын зураг дээр интерактив байдлаар харуулж, түүхэн аяллын зам төлөвлөх систем.
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <span className="bg-slate-950 px-2.5 py-0.5 rounded text-[10px] font-mono text-slate-500">React</span>
                      <span className="bg-slate-950 px-2.5 py-0.5 rounded text-[10px] font-mono text-slate-500">D3.js</span>
                      <span className="bg-slate-950 px-2.5 py-0.5 rounded text-[10px] font-mono text-slate-500">Tailwind</span>
                    </div>
                  </div>
                  <div className="pt-4 border-t border-slate-800/60 mt-4 flex justify-between items-center">
                    <span className="text-[10px] text-slate-500">Дууссан хугацаа: 2024</span>
                    <span className="text-xs font-semibold text-slate-400 hover:text-white transition-colors cursor-pointer flex items-center gap-1">
                      Удахгүй <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>

                {/* Project 3: Cyrillic Typography Studio */}
                <div className="bg-slate-900/30 border border-slate-800 rounded-2xl p-6 hover:border-slate-700/80 transition-all flex flex-col justify-between">
                  <div className="space-y-3">
                    <div className="bg-amber-950/40 text-amber-400 border border-amber-900/50 px-2.5 py-0.5 rounded-full text-[10px] font-mono w-fit">
                      ТУСЛАХ ХЭРЭГСЭЛ
                    </div>
                    <h5 className="text-base font-bold text-white">Cyrillic Fonts Studio (Монгол Фонт Студи)</h5>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Монгол хэл дээрх бичвэрийг олон төрлийн кирилл үсгийн фонт, хэмжээ, загвараар урьдчилан харж, вэб хөгжүүлэлтэд зориулан хялбар ашиглах код бэлтгэдэг туслах хэрэгсэл.
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <span className="bg-slate-950 px-2.5 py-0.5 rounded text-[10px] font-mono text-slate-500">TypeScript</span>
                      <span className="bg-slate-950 px-2.5 py-0.5 rounded text-[10px] font-mono text-slate-500">Canvas API</span>
                      <span className="bg-slate-950 px-2.5 py-0.5 rounded text-[10px] font-mono text-slate-500">Vite</span>
                    </div>
                  </div>
                  <div className="pt-4 border-t border-slate-800/60 mt-4 flex justify-between items-center">
                    <span className="text-[10px] text-slate-500">Дууссан хугацаа: 2024</span>
                    <span className="text-xs font-semibold text-slate-400 hover:text-white transition-colors cursor-pointer flex items-center gap-1">
                      Удахгүй <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: KEYBOARD PRACTICE (SHIVEECH MINI) */}
        {activeTab === 'mini-shiveech' && (
          <div id="section-mini-shiveech" className="space-y-6 animate-fadeIn max-w-4xl mx-auto">
            {/* Header info bar */}
            <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-4 sm:p-6 flex flex-col md:flex-row justify-between items-center gap-4">
              <div className="space-y-1">
                <h3 className="text-xl font-bold text-white flex items-center gap-2">
                  <KeyboardIcon className="w-5 h-5 text-indigo-400 animate-bounce" />
                  Шивээч Mini – Гарны Хурд Соригч
                </h3>
                <p className="text-xs text-slate-400">
                  Монгол аравтын хурууны стандартын дагуу шивж дадлагажина. Та хөгжүүлэгчийн тохиргоог асааж, энгийн гар дээрээ шууд монгол үсгээр бичих боломжтой.
                </p>
              </div>

              {/* Toggles */}
              <div className="flex flex-wrap items-center gap-3.5">
                {/* Translator Toggle */}
                <label className="relative inline-flex items-center cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={isQwertyTranslation}
                    onChange={(e) => setIsQwertyTranslation(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-slate-800 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-slate-300 after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600 peer-checked:after:bg-white" />
                  <span className="ml-2 text-xs font-medium text-slate-300">
                    QWERTY хувиргах {isQwertyTranslation ? '✅' : '❌'}
                  </span>
                </label>

                {/* Sound Toggle */}
                <button
                  onClick={() => setSoundEnabled(!soundEnabled)}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-300 p-2 rounded-xl transition-colors border border-slate-700/60"
                  title="Дуу хаах/нээх"
                >
                  {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-rose-400" />}
                </button>
              </div>
            </div>

            {/* Interactive Speed test dashboard */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-slate-900/30 border border-slate-800 rounded-2xl p-4 text-center">
                <div className="text-xs text-slate-500 uppercase tracking-wider font-semibold">Хурд (WPM)</div>
                <div className="text-3xl font-black text-indigo-400 font-mono mt-1 flex items-center justify-center gap-1">
                  <Flame className="w-5 h-5 text-amber-500 animate-pulse" />
                  {wpm}
                </div>
              </div>

              <div className="bg-slate-900/30 border border-slate-800 rounded-2xl p-4 text-center">
                <div className="text-xs text-slate-500 uppercase tracking-wider font-semibold">Нарийвчлал</div>
                <div className="text-3xl font-black text-emerald-400 font-mono mt-1">
                  {accuracy}%
                </div>
              </div>

              <div className="bg-slate-900/30 border border-slate-800 rounded-2xl p-4 text-center">
                <div className="text-xs text-slate-500 uppercase tracking-wider font-semibold">Алдаа</div>
                <div className="text-3xl font-black text-rose-400 font-mono mt-1">
                  {incorrectKeys}
                </div>
              </div>

              <div className="bg-slate-900/30 border border-slate-800 rounded-2xl p-4 text-center">
                <div className="text-xs text-slate-500 uppercase tracking-wider font-semibold">Хугацаа</div>
                <div className="text-3xl font-black text-cyan-400 font-mono mt-1 flex items-center justify-center gap-1.5">
                  <Clock className="w-5 h-5 opacity-75" />
                  {startTime ? Math.round((Date.now() - startTime) / 1000) : 0}с
                </div>
              </div>
            </div>

            {/* Prompt sentence writing panel */}
            <div className="bg-slate-900/50 border border-indigo-900/40 rounded-2xl p-6 relative overflow-hidden shadow-xl shadow-indigo-950/20">
              <div className="absolute top-0 left-0 w-2 h-full bg-gradient-to-b from-indigo-500 to-cyan-500" />
              
              {/* Phrase text showing user matching characters */}
              <div className="text-lg leading-relaxed tracking-wide font-medium mb-6 text-slate-300">
                {phrase.split('').map((char, index) => {
                  let charClass = 'text-slate-400';
                  if (index < userInput.length) {
                    charClass = userInput[index] === char 
                      ? 'text-emerald-400 font-bold border-b-2 border-emerald-500/30' 
                      : 'text-rose-500 bg-rose-950/40 font-bold rounded px-0.5 border-b-2 border-rose-500';
                  } else if (index === userInput.length) {
                    charClass = 'text-white border-b-2 border-indigo-400 animate-pulse font-extrabold bg-indigo-950/60 px-1 rounded';
                  }
                  return (
                    <span key={index} className={`transition-all text-xl ${charClass}`}>
                      {char}
                    </span>
                  );
                })}
              </div>

              {/* Text Input overlay styled beautifully */}
              <div className="relative">
                <input
                  ref={inputRef}
                  type="text"
                  value={userInput}
                  onChange={handleInputChange}
                  placeholder={startTime ? "Бичээд байгаарай..." : "Энд дарж шивж эхэлнэ үү..."}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl py-3 px-4 text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all font-mono"
                  autoComplete="off"
                  autoCapitalize="off"
                  spellCheck="false"
                />
                
                <div className="absolute right-3.5 top-2.5 flex items-center gap-2">
                  <button
                    onClick={handleReset}
                    className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition-colors"
                    title="Дахин эхлэх"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                  <button
                    onClick={nextPhrase}
                    className="py-1 px-3 bg-indigo-900/50 hover:bg-indigo-800/60 border border-indigo-700/40 text-indigo-300 rounded-lg text-xs font-semibold transition-all"
                  >
                    Дараах өгүүлбэр
                  </button>
                </div>
              </div>

              {isCompleted && (
                <div className="mt-4 p-5 bg-emerald-950/45 border border-emerald-900/55 rounded-2xl flex flex-col gap-4 animate-scaleUp">
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <CheckCircle className="w-6 h-6 text-emerald-400 shrink-0 animate-pulse" />
                      <div>
                        <div className="text-emerald-200 font-bold text-sm">Баяр хүргэе! Гайхалтай шивлээ.</div>
                        <div className="text-emerald-400 text-xs mt-0.5">
                          Хурд: <strong className="font-mono text-white">{wpm} WPM</strong> | Нарийвчлал: <strong className="font-mono text-white">{accuracy}%</strong>
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={nextPhrase}
                      className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-1.5 px-4 rounded-lg text-xs transition-colors flex items-center gap-1.5"
                    >
                      Дараагийн дасгал руу шилжих
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Leaderboard Score Submission Form */}
                  <div className="border-t border-emerald-900/30 pt-3.5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
                    <div className="text-emerald-300 font-semibold text-center sm:text-left">
                      {scoreSaved ? '🎉 Таны амжилт Шилдэгүүдийн самбарт бүртгэгдлээ!' : 'Амжилтаа Шилдэгүүдийн самбарт бүртгүүлэх үү?'}
                    </div>
                    
                    {!scoreSaved ? (
                      <div className="flex items-center gap-2 w-full sm:w-auto">
                        <input
                          type="text"
                          placeholder="Шивэгчийн нэр..."
                          value={singlePlayerName}
                          onChange={(e) => setSinglePlayerName(e.target.value)}
                          maxLength={15}
                          className="bg-slate-950 border border-emerald-900/40 focus:border-indigo-600 rounded-lg px-3 py-1.5 text-white outline-none w-full sm:w-36 font-semibold"
                        />
                        <button
                          onClick={handleSaveScore}
                          disabled={savingScore || !singlePlayerName.trim()}
                          className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold py-1.5 px-3.5 rounded-lg shrink-0 transition-all"
                        >
                          {savingScore ? 'Хадгалж байна...' : 'Хадгалах'}
                        </button>
                      </div>
                    ) : (
                      <span className="text-emerald-400 font-bold animate-pulse">Амжилттай хадгалагдлаа!</span>
                    )}
                  </div>
                  {saveError && (
                    <div className="text-rose-400 text-[11px] font-semibold">{saveError}</div>
                  )}
                </div>
              )}
            </div>

            {/* Interactive virtual keyboard */}
            <div className="bg-slate-900/30 border border-slate-800 rounded-3xl p-5 select-none shadow-2xl backdrop-blur-sm">
              <div className="flex justify-between items-center mb-4">
                <span className="text-xs text-slate-500 font-mono">
                  {isQwertyTranslation ? 'QWERTY КЛАВИАТУР ДЭЭР ДАРСАН Ч МОНГОЛ БАЙРШЛААР ХУВИРНА' : 'ТАНЫ ҮНДСЭН ГАРНЫ БАЙРШИЛД ТААРУУЛАВ'}
                </span>
                
                {nextKeyCode && (
                  <div className="flex items-center gap-1.5 bg-slate-950 px-3 py-1 rounded-full border border-slate-800 text-xs">
                    <span className="text-slate-500">Дараах үсэг:</span>
                    <strong className="text-indigo-400 font-bold text-sm uppercase">
                      {phrase[userInput.length]}
                    </strong>
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                {KEYBOARD_ROWS.map((row, rowIdx) => (
                  <div key={rowIdx} className="flex justify-center gap-1.5">
                    {row.map((key) => {
                      const isNext = key.code === nextKeyCode;
                      const isActive = key.code === activeKey;
                      
                      let keyStyle = 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700';
                      if (isNext) {
                        keyStyle = 'bg-indigo-950/60 border-indigo-500 text-indigo-300 ring-2 ring-indigo-500/30 animate-pulse font-extrabold';
                      } else if (isActive) {
                        keyStyle = 'bg-indigo-600 border-indigo-400 text-white scale-95 shadow-inner font-bold';
                      }

                      return (
                        <div
                          key={key.code}
                          className={`h-9 sm:h-11 flex flex-col justify-center items-center rounded-lg border text-xs transition-all font-mono shadow-sm ${keyStyle} ${
                            key.isWide ? 'px-3 sm:px-4.5 font-sans text-[10px]' : 'w-9 sm:w-11'
                          } ${key.isSpace ? 'w-48 sm:w-64' : ''}`}
                        >
                          {key.isSpace ? (
                            <span className="text-slate-600 text-[10px]">Space</span>
                          ) : (
                            <>
                              <span className="font-bold">{isShiftPressed && key.shiftLabel ? key.shiftLabel : key.label}</span>
                              {key.shiftLabel && !key.isWide && (
                                <span className="text-[8px] text-slate-600 leading-none -mt-0.5">
                                  {isShiftPressed ? key.label : key.shiftLabel}
                                </span>
                              )}
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>

            {/* List of other quotes */}
            <div className="bg-slate-900/10 border border-slate-800/40 rounded-2xl p-4">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Өөр өгүүлбэр сонгож дадлагажих:</h4>
              <div className="flex flex-wrap gap-2">
                {MONGOLIAN_PHRASES.map((item, idx) => (
                  <button
                    key={idx}
                    onClick={() => selectPhrase(idx)}
                    className={`text-xs py-1.5 px-3 rounded-lg border transition-all truncate max-w-xs ${
                      phraseIndex === idx 
                        ? 'bg-indigo-950/60 border-indigo-700 text-indigo-300 font-medium' 
                        : 'bg-slate-900/50 border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800/50'
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'multiplayer' && (
          <Multiplayer soundEnabled={soundEnabled} setSoundEnabled={setSoundEnabled} />
        )}

        {activeTab === 'leaderboard' && (
          <Leaderboard />
        )}
      </main>

      {/* Footer block */}
      <footer id="app-footer" className="mt-12 border-t border-slate-900 bg-slate-950/60 py-8 text-center text-slate-500 text-xs backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-1">
            <span>© 2026 Tsetsen Portfolio. Бүх эрх хуулиар хамгаалагдсан.</span>
          </div>
          <div className="flex items-center gap-4 text-slate-400">
            <a href="https://vercel.com/tsetsenchoijin88-makers-projects/shiveech" target="_blank" rel="noopener noreferrer" className="hover:text-indigo-400 transition-colors flex items-center gap-1">
              <span>⌨️ Shiveech Web</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <span className="text-slate-800">|</span>
            <a href="mailto:tsetsenchoijin88@gmail.com" className="hover:text-indigo-400 transition-colors flex items-center gap-1">
              <Mail className="w-3 h-3" />
              <span>Имэйл бичих</span>
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
