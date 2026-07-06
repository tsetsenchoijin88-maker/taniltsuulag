import React, { useState, useEffect, useRef } from 'react';
import { doc, setDoc, updateDoc, onSnapshot, getDoc, collection } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { MultiplayerRoom, RoomPlayer } from '../types';
import { 
  Keyboard as KeyboardIcon, 
  Users, 
  Plus, 
  ArrowRight, 
  Copy, 
  CheckCircle2, 
  Play, 
  Flame, 
  Clock, 
  RotateCcw, 
  AlertCircle, 
  Volume2, 
  VolumeX, 
  Crown,
  Trophy,
  Zap,
  ArrowLeft
} from 'lucide-react';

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

const EN_TO_MN_MAP: Record<string, string> = {
  'q': 'ф', 'w': 'ц', 'e': 'у', 'r': 'ж', 't': 'э', 'y': 'н', 'u': 'г', 'i': 'ш', 'o': 'ү', 'p': 'з', '[': 'к', ']': 'х', '\\': 'й',
  'a': 'б', 's': 'ө', 'd': 'а', 'f': 'п', 'g': 'р', 'h': 'о', 'j': 'л', 'k': 'д', 'l': 'в', ';': 'ы', "'": 'я',
  'z': 'с', 'x': 'ч', 'c': 'е', 'v': 'м', 'b': 'и', 'n': 'т', 'm': 'ь', ',': 'ю', '.': '.', '/': 'ё',
  'Q': 'Ф', 'W': 'Ц', 'E': 'У', 'R': 'Ж', 'T': 'Э', 'Y': 'Н', 'U': 'Г', 'I': 'Ш', 'O': 'Ү', 'P': 'З', '{': 'К', '}': 'Х', '|': 'Й',
  'A': 'Б', 'S': 'Ө', 'D': 'А', 'F': 'П', 'G': 'Р', 'H': 'О', 'J': 'Л', 'K': 'Д', 'L': 'В', ':': 'Ы', '"': 'Я',
  'Z': 'С', 'X': 'Ч', 'C': 'Е', 'V': 'М', 'B': 'И', 'N': 'Т', 'M': 'Ь', '<': 'Ю', '>': 'Щ', '?': 'Ё'
};

interface MultiplayerProps {
  soundEnabled: boolean;
  setSoundEnabled: (enabled: boolean) => void;
}

export default function Multiplayer({ soundEnabled, setSoundEnabled }: MultiplayerProps) {
  // User profile
  const [playerName, setPlayerName] = useState(() => localStorage.getItem('shiveech_username') || '');
  const [isNameSaved, setIsNameSaved] = useState(() => !!localStorage.getItem('shiveech_username'));
  const [playerId] = useState(() => 'player_' + Math.random().toString(36).substring(2, 10));

  // Flow states
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [currentRoom, setCurrentRoom] = useState<MultiplayerRoom | null>(null);
  const [isCreator, setIsCreator] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Typing state for multiplayer
  const [userInput, setUserInput] = useState('');
  const [startTime, setStartTime] = useState<number | null>(null);
  const [wpm, setWpm] = useState(0);
  const [accuracy, setAccuracy] = useState(100);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [isQwertyTranslation, setIsQwertyTranslation] = useState(true);

  const inputRef = useRef<HTMLInputElement>(null);

  // Mechanical typing sounds
  const playTypingSound = (isError = false) => {
    if (!soundEnabled) return;
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();

      osc.connect(gainNode);
      gainNode.connect(audioCtx.destination);

      if (isError) {
        osc.frequency.setValueAtTime(120, audioCtx.currentTime);
        gainNode.gain.setValueAtTime(0.15, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.15);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.15);
      } else {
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

  // Listen to Firestore Room Document
  useEffect(() => {
    if (!currentRoom?.id) return;

    const roomRef = doc(db, 'typeracer_rooms', currentRoom.id);
    const unsubscribe = onSnapshot(roomRef, (docSnap) => {
      if (docSnap.exists()) {
        const roomData = docSnap.data() as Omit<MultiplayerRoom, 'id'>;
        setCurrentRoom({
          id: docSnap.id,
          ...roomData
        });
      } else {
        // Room was deleted or closed
        setCurrentRoom(null);
        setError("Өрөө хаагдсан байна.");
      }
    });

    return () => unsubscribe();
  }, [currentRoom?.id]);

  // Handle game countdown trigger when status changes to 'playing'
  useEffect(() => {
    if (currentRoom?.status === 'playing' && countdown === null && !startTime) {
      // Trigger 3s countdown
      let count = 3;
      setCountdown(count);
      setUserInput('');
      setWpm(0);
      setAccuracy(100);

      const interval = setInterval(() => {
        count -= 1;
        if (count > 0) {
          setCountdown(count);
        } else {
          setCountdown(0);
          setStartTime(Date.now());
          clearInterval(interval);
          setTimeout(() => {
            setCountdown(null);
            inputRef.current?.focus();
          }, 1000);
        }
      }, 1000);

      return () => clearInterval(interval);
    }
  }, [currentRoom?.status]);

  // Update speed in real-time during typing
  useEffect(() => {
    if (!startTime || !currentRoom || currentRoom.status !== 'playing') return;

    const playerState = currentRoom.players[playerId];
    if (!playerState || playerState.completed) return;

    const elapsedMinutes = (Date.now() - startTime) / 60000;
    if (elapsedMinutes > 0) {
      const words = userInput.length / 5;
      const currentWpm = Math.round(words / elapsedMinutes);
      setWpm(currentWpm);
    }

    const correctCharsCount = userInput.split('').reduce((acc, char, idx) => {
      return char === currentRoom.phrase[idx] ? acc + 1 : acc;
    }, 0);

    const calculatedAccuracy = Math.max(
      0,
      userInput.length > 0 ? Math.round((correctCharsCount / userInput.length) * 100) : 100
    );
    setAccuracy(calculatedAccuracy);
  }, [userInput, startTime]);

  // Save profile name
  const saveName = () => {
    const trimmed = playerName.trim();
    if (!trimmed) return;
    localStorage.setItem('shiveech_username', trimmed);
    setIsNameSaved(true);
  };

  const handleEditName = () => {
    setIsNameSaved(false);
  };

  // Create room
  const createRoom = async () => {
    if (!playerName.trim()) return;
    setLoading(true);
    setError(null);

    // Generate random 4 letter uppercase room code
    const code = Math.random().toString(36).substring(2, 6).toUpperCase();
    const randomPhrase = MONGOLIAN_PHRASES[Math.floor(Math.random() * MONGOLIAN_PHRASES.length)];

    const roomData: MultiplayerRoom = {
      id: code,
      phrase: randomPhrase,
      status: 'waiting',
      createdAt: Date.now(),
      players: {
        [playerId]: {
          id: playerId,
          name: playerName.trim(),
          progress: 0,
          wpm: 0,
          accuracy: 100,
          completed: false,
          joinedAt: Date.now()
        }
      }
    };

    try {
      await setDoc(doc(db, 'typeracer_rooms', code), {
        phrase: roomData.phrase,
        status: roomData.status,
        createdAt: roomData.createdAt,
        players: roomData.players
      });
      setIsCreator(true);
      setCurrentRoom(roomData);
    } catch (err) {
      console.error(err);
      setError("Өрөө үүсгэхэд алдаа гарлаа. Дахин оролдоно уу.");
    } finally {
      setLoading(false);
    }
  };

  // Join room
  const joinRoom = async () => {
    const code = roomCodeInput.trim().toUpperCase();
    if (!code || !playerName.trim()) return;

    setLoading(true);
    setError(null);

    try {
      const roomRef = doc(db, 'typeracer_rooms', code);
      const roomSnap = await getDoc(roomRef);

      if (!roomSnap.exists()) {
        setError("Уучлаарай, ийм кодтой өрөө олдсонгүй!");
        setLoading(false);
        return;
      }

      const roomData = roomSnap.data() as Omit<MultiplayerRoom, 'id'>;

      if (roomData.status !== 'waiting') {
        setError("Энэ тоглоом хэдийнээ эхэлсэн эсвэл дууссан байна!");
        setLoading(false);
        return;
      }

      const updatedPlayers = {
        ...roomData.players,
        [playerId]: {
          id: playerId,
          name: playerName.trim(),
          progress: 0,
          wpm: 0,
          accuracy: 100,
          completed: false,
          joinedAt: Date.now()
        }
      };

      await updateDoc(roomRef, {
        players: updatedPlayers
      });

      setIsCreator(false);
      setCurrentRoom({
        id: code,
        ...roomData,
        players: updatedPlayers
      });
    } catch (err) {
      console.error(err);
      setError("Өрөөнд холбогдоход алдаа гарлаа.");
    } finally {
      setLoading(false);
    }
  };

  // Start game by creator
  const startGame = async () => {
    if (!currentRoom || !isCreator) return;
    try {
      await updateDoc(doc(db, 'typeracer_rooms', currentRoom.id), {
        status: 'playing'
      });
    } catch (err) {
      console.error(err);
      setError("Тоглоомыг эхлүүлэхэд алдаа гарлаа.");
    }
  };

  // Reset/Restart game by creator
  const restartGame = async () => {
    if (!currentRoom || !isCreator) return;
    setLoading(true);
    const randomPhrase = MONGOLIAN_PHRASES[Math.floor(Math.random() * MONGOLIAN_PHRASES.length)];
    
    // Reset all player progress
    const resetPlayers: Record<string, RoomPlayer> = {};
    Object.keys(currentRoom.players).forEach((pId) => {
      resetPlayers[pId] = {
        ...currentRoom.players[pId],
        progress: 0,
        wpm: 0,
        accuracy: 100,
        completed: false
      };
    });

    try {
      await updateDoc(doc(db, 'typeracer_rooms', currentRoom.id), {
        phrase: randomPhrase,
        status: 'waiting',
        players: resetPlayers
      });
      setUserInput('');
      setStartTime(null);
      setWpm(0);
      setAccuracy(100);
    } catch (err) {
      console.error(err);
      setError("Тоглоомыг шинээр эхлүүлэхэд алдаа гарлаа.");
    } finally {
      setLoading(false);
    }
  };

  // Handle typing input
  const handleInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!currentRoom || currentRoom.status !== 'playing' || countdown !== null) return;

    let value = e.target.value;
    const targetPhrase = currentRoom.phrase;

    // Apply QWERTY translation
    if (isQwertyTranslation && value.length > userInput.length) {
      const addedChar = value[value.length - 1];
      const translatedChar = EN_TO_MN_MAP[addedChar] || addedChar;
      value = value.substring(0, value.length - 1) + translatedChar;
    }

    const currentTypedIdx = value.length - 1;
    const expectedChar = targetPhrase[currentTypedIdx];
    const actualChar = value[currentTypedIdx];

    const isCorrect = actualChar === expectedChar;
    playTypingSound(!isCorrect);

    setUserInput(value);

    // Calculate real-time variables
    const pct = Math.min(100, Math.round((value.length / targetPhrase.length) * 100));
    const isFinished = value === targetPhrase;

    let finalWpm = wpm;
    if (isFinished && startTime) {
      const finalTime = (Date.now() - startTime) / 60000;
      finalWpm = Math.round((targetPhrase.length / 5) / (finalTime || 0.01));
      setWpm(finalWpm);
    }

    const correctCharsCount = value.split('').reduce((acc, char, idx) => {
      return char === targetPhrase[idx] ? acc + 1 : acc;
    }, 0);
    const finalAccuracy = Math.max(
      0,
      value.length > 0 ? Math.round((correctCharsCount / value.length) * 100) : 100
    );

    // Sync progress in real-time to Firestore
    try {
      const updatedPlayerState: RoomPlayer = {
        id: playerId,
        name: playerName.trim(),
        progress: pct,
        wpm: isFinished ? finalWpm : wpm,
        accuracy: finalAccuracy,
        completed: isFinished,
        joinedAt: currentRoom.players[playerId]?.joinedAt || Date.now()
      };

      await updateDoc(doc(db, 'typeracer_rooms', currentRoom.id), {
        [`players.${playerId}`]: updatedPlayerState
      });

      // Also if everyone finished, we can set status to 'completed'
      if (isFinished) {
        // Check if all players completed
        const updatedPlayers = {
          ...currentRoom.players,
          [playerId]: updatedPlayerState
        };
        const allCompleted = (Object.values(updatedPlayers) as RoomPlayer[]).every(p => p.completed);
        if (allCompleted) {
          await updateDoc(doc(db, 'typeracer_rooms', currentRoom.id), {
            status: 'completed'
          });
          // Also save top scores automatically into standard single player leaderboard as an extra cherry on top!
          try {
            await setDoc(doc(collection(db, 'typeracer_scores')), {
              name: playerName.trim(),
              wpm: finalWpm,
              accuracy: finalAccuracy,
              createdAt: Date.now()
            });
          } catch (e) {
            console.error("Failed to auto-save to global scoreboard:", e);
          }
        }
      }
    } catch (err) {
      console.error("Firestore sync error:", err);
    }
  };

  // Exit Room
  const exitRoom = () => {
    setCurrentRoom(null);
    setIsCreator(false);
    setUserInput('');
    setStartTime(null);
    setWpm(0);
    setAccuracy(100);
  };

  const copyRoomCode = () => {
    if (!currentRoom) return;
    navigator.clipboard.writeText(currentRoom.id);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Sorting players by progress first, and then WPM if completed
  const sortedPlayers = currentRoom
    ? (Object.values(currentRoom.players) as RoomPlayer[]).sort((a, b) => {
        if (a.completed && b.completed) return b.wpm - a.wpm;
        if (a.completed) return -1;
        if (b.completed) return 1;
        return b.progress - a.progress;
      })
    : [];

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fadeIn">
      {/* 1. NAME SETUP STEP */}
      {!isNameSaved ? (
        <div className="bg-slate-900/30 border border-slate-800 rounded-3xl p-8 max-w-md mx-auto space-y-6 text-center backdrop-blur-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/10 rounded-full blur-2xl" />
          <div className="bg-indigo-600/10 text-indigo-400 border border-indigo-500/20 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto shadow-inner">
            <Users className="w-8 h-8" />
          </div>
          
          <div className="space-y-1.5">
            <h3 className="text-xl font-bold text-white">Олон тоглогчийн горим</h3>
            <p className="text-xs text-slate-400">Өрөө үүсгэх эсвэл орохоос өмнө өөрийн нэрийг оруулна уу.</p>
          </div>

          <div className="space-y-3 text-left">
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Таны шивэгч нэр:</label>
            <input
              type="text"
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              placeholder="Жишээ: Тулга, Сарнай..."
              className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-600 rounded-xl px-4 py-3 text-white text-sm outline-none transition-all placeholder:text-slate-600 font-medium"
              maxLength={15}
              onKeyDown={(e) => e.key === 'Enter' && saveName()}
            />
          </div>

          <button
            onClick={saveName}
            disabled={!playerName.trim()}
            className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold py-3 px-6 rounded-xl transition-all shadow-lg shadow-indigo-950/40 text-sm flex items-center justify-center gap-2"
          >
            Дараах
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      ) : (
        /* 2. MAIN LOBBY & JOIN/CREATE CONTROLS */
        !currentRoom ? (
          <div className="space-y-6">
            {/* Header block with Name Display */}
            <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-4 sm:p-6 flex flex-col sm:flex-row justify-between items-center gap-4 backdrop-blur-sm">
              <div className="flex items-center gap-3">
                <div className="bg-indigo-600/20 text-indigo-400 border border-indigo-500/20 w-10 h-10 rounded-xl flex items-center justify-center font-bold">
                  {playerName.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <div className="text-white font-bold text-sm flex items-center gap-1.5">
                    {playerName} 
                    <span className="w-2 h-2 bg-green-500 rounded-full inline-block animate-pulse" />
                  </div>
                  <button onClick={handleEditName} className="text-[10px] text-slate-500 hover:text-indigo-400 font-semibold underline block transition-colors">
                    Нэрээ өөрчлөх
                  </button>
                </div>
              </div>

              {/* Sound Toggles */}
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setSoundEnabled(!soundEnabled)}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-300 p-2.5 rounded-xl transition-colors border border-slate-700/60"
                  title="Дуу хаах/нээх"
                >
                  {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-rose-400" />}
                </button>
              </div>
            </div>

            {/* Error notifications */}
            {error && (
              <div className="bg-red-950/20 border border-red-900/40 text-red-400 p-4 rounded-xl flex items-center gap-2.5 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span className="font-medium">{error}</span>
              </div>
            )}

            {/* Selection Options (Grid) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Option A: Create Room */}
              <div className="bg-slate-900/30 border border-slate-800/80 rounded-3xl p-6 sm:p-8 flex flex-col justify-between hover:border-slate-700 transition-all group relative overflow-hidden backdrop-blur-sm">
                <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-2xl" />
                <div className="space-y-4">
                  <div className="bg-indigo-600/10 text-indigo-400 border border-indigo-500/20 p-3 rounded-2xl w-fit group-hover:scale-110 transition-transform">
                    <Plus className="w-6 h-6" />
                  </div>
                  <h4 className="text-xl font-bold text-white">Шинэ Өрөө Үүсгэх</h4>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Шинэ тоглоомын өрөө үүсгэж, урилгын кодоо найздаа илгээн хамтдаа шивэх хурдаа бодит цагт уралдуулаарай.
                  </p>
                </div>
                <button
                  onClick={createRoom}
                  disabled={loading}
                  className="w-full mt-6 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-3 px-5 rounded-xl transition-all shadow-md shadow-indigo-900/30 text-sm flex items-center justify-center gap-2"
                >
                  {loading ? 'Үүсгэж байна...' : 'Өрөө үүсгэх'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              {/* Option B: Join Room */}
              <div className="bg-slate-900/30 border border-slate-800/80 rounded-3xl p-6 sm:p-8 flex flex-col justify-between hover:border-slate-700 transition-all group relative overflow-hidden backdrop-blur-sm">
                <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/5 rounded-full blur-2xl" />
                <div className="space-y-4">
                  <div className="bg-cyan-600/10 text-cyan-400 border border-cyan-500/20 p-3 rounded-2xl w-fit group-hover:scale-110 transition-transform">
                    <Users className="w-6 h-6" />
                  </div>
                  <h4 className="text-xl font-bold text-white">Өрөөнд Нэгдэх</h4>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Найзынхаа үүсгэсэн 4 оронтой нууц өрөөний кодыг доор оруулан уралдаанд шууд оролцоорой.
                  </p>

                  <div className="pt-2">
                    <input
                      type="text"
                      placeholder="Жишээ: A4D1"
                      value={roomCodeInput}
                      onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-600 rounded-xl px-4 py-2.5 text-white text-center font-bold font-mono tracking-widest text-lg outline-none transition-all uppercase"
                      maxLength={4}
                      onKeyDown={(e) => e.key === 'Enter' && joinRoom()}
                    />
                  </div>
                </div>

                <button
                  onClick={joinRoom}
                  disabled={loading || !roomCodeInput.trim()}
                  className="w-full mt-6 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-300 font-semibold py-3 px-5 rounded-xl transition-all border border-slate-700/60 text-sm flex items-center justify-center gap-2"
                >
                  {loading ? 'Холбогдож байна...' : 'Өрөөнд орох'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* 3. ACTIVE GAME OR LOBBY VIEW */
          <div className="space-y-6">
            {/* Room details header bar */}
            <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-4 sm:p-6 flex flex-col md:flex-row justify-between items-center gap-4 backdrop-blur-sm">
              <div className="flex items-center gap-3">
                <button
                  onClick={exitRoom}
                  className="bg-slate-800 hover:bg-slate-700 p-2 rounded-xl border border-slate-700/60 text-slate-400 hover:text-white transition-colors"
                  title="Өрөөнөөс гарах"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-1.5">
                    Өрөө: <span className="font-mono text-indigo-400 bg-indigo-950/50 border border-indigo-900/40 px-2 py-0.5 rounded text-sm font-extrabold">{currentRoom.id}</span>
                  </h3>
                  <p className="text-[10px] text-slate-500 mt-0.5">
                    {Object.keys(currentRoom.players).length} тоглогч холбогдсон байна.
                  </p>
                </div>
              </div>

              {/* Copy room code to invite friend */}
              <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
                <button
                  onClick={copyRoomCode}
                  className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-300 py-2 px-4 rounded-xl transition-all text-xs border border-slate-700/60"
                >
                  {copied ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 animate-scaleUp" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Хуулагдлаа!' : 'Найзыг урих (Код хуулах)'}</span>
                </button>

                {/* Creator Controls */}
                {isCreator && currentRoom.status === 'waiting' && (
                  <button
                    onClick={startGame}
                    className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white py-2 px-4.5 rounded-xl font-bold transition-all text-xs shadow-md shadow-indigo-900/30 animate-pulse"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    Эхлүүлэх
                  </button>
                )}

                {isCreator && currentRoom.status === 'completed' && (
                  <button
                    onClick={restartGame}
                    disabled={loading}
                    className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white py-2 px-4.5 rounded-xl font-bold transition-all text-xs shadow-md shadow-indigo-900/30"
                  >
                    <RotateCcw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                    Дахин уралдах
                  </button>
                )}
              </div>
            </div>

            {/* Realtime progress list (RACE TRACK!) */}
            <div className="bg-slate-900/30 border border-slate-800 rounded-3xl p-6 space-y-6 relative overflow-hidden backdrop-blur-sm">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-800 pb-3">
                <Flame className="w-4 h-4 text-amber-500" />
                Шивэлтийн Бодит Явц (Race Track)
              </h4>

              <div className="space-y-5">
                {sortedPlayers.map((player, idx) => {
                  const isSelf = player.id === playerId;
                  const isRoomCreator = player.id === Object.keys(currentRoom.players).reduce((acc, currentKey) => {
                    // Find earliest joiner as creator if we don't store creatorId explicitly
                    const p1 = currentRoom.players[currentKey] as RoomPlayer;
                    const p2 = currentRoom.players[acc] as RoomPlayer;
                    return p1.joinedAt < p2.joinedAt ? currentKey : acc;
                  });

                  return (
                    <div key={player.id} className="space-y-2">
                      <div className="flex justify-between items-center text-xs">
                        <div className="flex items-center gap-1.5 font-semibold text-slate-200">
                          <span className="text-slate-500 font-mono">#{idx + 1}</span>
                          <span className={isSelf ? 'text-indigo-400 font-bold' : ''}>
                            {player.name} {isSelf && '(Та)'}
                          </span>
                          {isRoomCreator && <Crown className="w-3 h-3 text-amber-400 inline" />}
                        </div>
                        <div className="flex items-center gap-3 text-slate-400 font-mono">
                          {player.completed ? (
                            <span className="text-emerald-400 font-bold flex items-center gap-1">
                              🏆 {player.wpm} WPM | {player.accuracy}%
                            </span>
                          ) : (
                            <span>
                              {player.wpm} WPM | {player.progress}%
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Race Progress Bar */}
                      <div className="w-full bg-slate-950 h-5.5 rounded-full overflow-hidden p-0.5 border border-slate-900 flex items-center relative shadow-inner">
                        {/* Interactive "Car" avatar gliding across track */}
                        <div 
                          className="h-full rounded-full transition-all duration-300 flex items-center justify-end pr-2 min-w-[24px] bg-gradient-to-r from-indigo-900/40 to-indigo-600 border border-indigo-400 shadow-lg shadow-indigo-950/50"
                          style={{ width: `${Math.max(12, player.progress)}%` }}
                        >
                          <span className="text-white text-[10px] font-black tracking-wider animate-pulse">
                            🏎️
                          </span>
                        </div>
                        
                        {player.completed && (
                          <div className="absolute right-3.5 text-emerald-400 font-black text-xs animate-scaleUp">
                            🏁 ДУУССАН!
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 3A. LOBBY WAITING SCREEN */}
            {currentRoom.status === 'waiting' && (
              <div className="bg-slate-900/20 border border-slate-800/80 rounded-3xl p-12 text-center space-y-4 max-w-lg mx-auto">
                <div className="w-16 h-16 bg-indigo-950/50 border border-indigo-900/40 text-indigo-400 rounded-full flex items-center justify-center mx-auto animate-pulse">
                  <Clock className="w-8 h-8" />
                </div>
                <h4 className="text-lg font-bold text-white">Уралдаан эхлэхийг хүлээж байна...</h4>
                <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                  {isCreator 
                    ? 'Өрөөг үүсгэгч та дээрх "Эхлүүлэх" товчийг дарснаар бүх тоглогчдод тоглоом нэгэн зэрэг эхлэх болно.' 
                    : 'Өрөөг үүсгэгч тоглоомыг удахгүй эхлүүлнэ. Түр хүлээнэ үү...'}
                </p>

                {/* Grid of players in lobby */}
                <div className="pt-4 border-t border-slate-800 max-w-sm mx-auto">
                  <div className="text-left text-xs font-bold text-slate-500 uppercase tracking-wider mb-2.5">Холбогдсон тоглогчид:</div>
                  <div className="space-y-1.5">
                    {(Object.values(currentRoom.players) as RoomPlayer[]).map((player) => (
                      <div key={player.id} className="flex justify-between items-center text-xs py-2 px-3 rounded-lg bg-slate-950 border border-slate-900">
                        <span className="text-white font-medium flex items-center gap-1.5">
                          <span className="w-2 h-2 bg-green-500 rounded-full inline-block animate-pulse" />
                          {player.name}
                        </span>
                        <span className="text-slate-500">бэлэн</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* 3B. ACTIVE RUNNING RACE */}
            {currentRoom.status === 'playing' && (
              <div className="space-y-6">
                {/* Countdown Overlay */}
                {countdown !== null && (
                  <div className="bg-slate-950/85 border border-slate-800 rounded-3xl p-12 text-center space-y-4 shadow-2xl relative z-10">
                    <div className="text-5xl font-black text-indigo-400 font-mono animate-scaleUp">
                      {countdown > 0 ? countdown : 'ШИВЭЭРЭЙ!'}
                    </div>
                    <p className="text-xs text-slate-400 uppercase tracking-widest font-semibold">Уралдаан эхлэхэд бэлдэнэ үү</p>
                  </div>
                )}

                {/* Writing Prompt Board */}
                <div className="bg-slate-900/50 border border-indigo-900/40 rounded-2xl p-6 relative overflow-hidden shadow-xl shadow-indigo-950/20">
                  <div className="absolute top-0 left-0 w-2 h-full bg-gradient-to-b from-indigo-500 to-cyan-500" />
                  
                  {/* Quote rendering logic */}
                  <div className="text-slate-400 text-lg sm:text-xl font-medium leading-relaxed tracking-wide mb-6">
                    {currentRoom.phrase.split('').map((char, index) => {
                      let colorClass = 'text-slate-400';
                      if (index < userInput.length) {
                        colorClass = userInput[index] === currentRoom.phrase[index] 
                          ? 'text-indigo-400 border-b border-indigo-400 font-bold' 
                          : 'bg-rose-500/30 text-rose-400 font-bold border-b border-rose-500';
                      }
                      return (
                        <span key={index} className={`transition-colors ${colorClass}`}>
                          {char}
                        </span>
                      );
                    })}
                  </div>

                  {/* Input form */}
                  <div className="space-y-4">
                    <div className="relative">
                      <input
                        ref={inputRef}
                        type="text"
                        value={userInput}
                        onChange={handleInputChange}
                        disabled={countdown !== null || currentRoom.players[playerId]?.completed}
                        placeholder={countdown !== null ? "Анхаар, бэлд..." : "Дээрх өгүүлбэрийг алдаагүй шивнэ үү..."}
                        className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-600 disabled:opacity-40 rounded-2xl px-5 py-3.5 text-white text-base outline-none transition-all placeholder:text-slate-600 shadow-inner font-medium"
                        autoComplete="off"
                        autoCapitalize="off"
                        autoCorrect="off"
                        spellCheck="false"
                      />
                    </div>

                    <div className="flex justify-between items-center text-xs text-slate-500">
                      <label className="relative inline-flex items-center cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={isQwertyTranslation}
                          onChange={(e) => setIsQwertyTranslation(e.target.checked)}
                          className="sr-only peer"
                        />
                        <div className="w-8 h-4.5 bg-slate-800 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-slate-300 after:rounded-full after:h-3.5 after:w-3.5 after:transition-all peer-checked:bg-indigo-600 peer-checked:after:bg-white" />
                        <span className="ml-2 font-medium">
                          Англи гарнаас шууд хувиргах: {isQwertyTranslation ? 'Асаалттай' : 'Унтраасан'}
                        </span>
                      </label>

                      {currentRoom.players[playerId]?.completed && (
                        <div className="text-emerald-400 font-bold flex items-center gap-1.5 animate-pulse">
                          <CheckCircle2 className="w-4 h-4" />
                          Амжилттай дууслаа! Бусад тоглогчдоо хүлээнэ үү...
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 3C. COMPLETED / PODIUM RESULTS DISPLAY */}
            {currentRoom.status === 'completed' && (
              <div className="bg-slate-900/30 border border-slate-800 rounded-3xl p-8 text-center space-y-6 relative overflow-hidden backdrop-blur-sm animate-scaleUp max-w-2xl mx-auto">
                <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/5 rounded-full blur-2xl" />
                
                <Trophy className="w-16 h-16 text-amber-400 mx-auto drop-shadow-[0_0_12px_rgba(245,158,11,0.3)] animate-bounce" />
                
                <div className="space-y-1.5">
                  <h3 className="text-2xl font-black text-white">Уралдаан амжилттай дууслаа!</h3>
                  <p className="text-xs text-slate-400">Уралдааны эцсийн үр дүн ба чансаа:</p>
                </div>

                <div className="space-y-3 max-w-md mx-auto">
                  {sortedPlayers.map((player, index) => {
                    let medal = '🎖️';
                    let bgClass = 'bg-slate-950 border-slate-900';
                    let rankText = 'text-slate-400';

                    if (index === 0) {
                      medal = '🥇';
                      bgClass = 'bg-amber-500/10 border-amber-500/30 ring-1 ring-amber-500/20';
                      rankText = 'text-amber-400 font-extrabold';
                    } else if (index === 1) {
                      medal = '🥈';
                      bgClass = 'bg-slate-300/10 border-slate-300/30';
                      rankText = 'text-slate-300 font-bold';
                    } else if (index === 2) {
                      medal = '🥉';
                      bgClass = 'bg-amber-900/15 border-amber-900/30';
                      rankText = 'text-amber-600 font-bold';
                    }

                    return (
                      <div key={player.id} className={`flex justify-between items-center p-3.5 rounded-xl border text-sm transition-all ${bgClass}`}>
                        <div className="flex items-center gap-3">
                          <span className={`text-lg ${rankText}`}>{medal}</span>
                          <span className="font-extrabold text-white">
                            {player.name} {player.id === playerId && '(Та)'}
                          </span>
                        </div>
                        <div className="text-right font-mono text-sm">
                          <span className="font-black text-indigo-400">{player.wpm}</span> <span className="text-[10px] text-slate-500">WPM</span>
                          <div className="text-[10px] text-slate-500 mt-0.5">{player.accuracy}% нарийвчлал</div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {isCreator ? (
                  <button
                    onClick={restartGame}
                    disabled={loading}
                    className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3 px-8 rounded-xl transition-colors inline-flex items-center gap-2 text-sm shadow-lg shadow-indigo-950/40"
                  >
                    <RotateCcw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                    Дараагийн уралдааныг эхлэх
                  </button>
                ) : (
                  <p className="text-xs text-slate-500 animate-pulse italic">
                    Өрөө үүсгэгч дараагийн уралдааныг удахгүй шинээр эхлүүлнэ...
                  </p>
                )}
              </div>
            )}
          </div>
        )
      )}
    </div>
  );
}
