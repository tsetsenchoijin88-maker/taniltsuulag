import React, { useState, useEffect } from 'react';
import { collection, query, orderBy, limit, getDocs } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { ScoreEntry } from '../types';
import { Trophy, RotateCcw, Calendar, User, Zap, Star } from 'lucide-react';

export default function Leaderboard() {
  const [scores, setScores] = useState<ScoreEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchLeaderboard = async () => {
    setLoading(true);
    setError(null);
    try {
      const scoresCollection = collection(db, 'typeracer_scores');
      const leaderboardQuery = query(
        scoresCollection,
        orderBy('wpm', 'desc'),
        orderBy('accuracy', 'desc'),
        limit(10)
      );
      
      const querySnapshot = await getDocs(leaderboardQuery);
      const loadedScores: ScoreEntry[] = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        loadedScores.push({
          id: doc.id,
          name: data.name || 'Үл мэдэгдэх',
          wpm: data.wpm || 0,
          accuracy: data.accuracy || 0,
          createdAt: data.createdAt || Date.now(),
        });
      });
      setScores(loadedScores);
    } catch (err) {
      console.error("Error loading leaderboard:", err);
      setError("Шилдэгүүдийн жагсаалтыг ачаалахад алдаа гарлаа.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaderboard();
  }, []);

  const formatDate = (timestamp: number) => {
    try {
      const date = new Date(timestamp);
      return date.toLocaleDateString('mn-MN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (e) {
      return '';
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fadeIn">
      {/* Page Title & Intro */}
      <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-6 backdrop-blur-sm flex flex-col sm:flex-row justify-between items-center gap-4">
        <div className="space-y-1">
          <h3 className="text-xl font-bold text-white flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-400 animate-pulse" />
            Шилдэг шивэгчид (TOP 10)
          </h3>
          <p className="text-xs text-slate-400">
            Монгол аравтын хурууны дасгалыг хамгийн хурдан, хамгийн нарийвчлалтай дуусгасан шилдэг тоглогчид.
          </p>
        </div>
        <button
          onClick={fetchLeaderboard}
          disabled={loading}
          className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-300 py-2 px-4 rounded-xl transition-colors text-sm border border-slate-700/60"
        >
          <RotateCcw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Шинэчлэх
        </button>
      </div>

      {loading ? (
        <div className="bg-slate-900/20 border border-slate-800/60 rounded-3xl p-12 text-center flex flex-col items-center justify-center gap-4">
          <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-400 text-sm">Шилдэг шивэгчдийн мэдээллийг ачаалж байна...</p>
        </div>
      ) : error ? (
        <div className="bg-slate-900/20 border border-red-900/40 rounded-3xl p-8 text-center text-rose-400 space-y-3">
          <p className="text-sm font-semibold">{error}</p>
          <button
            onClick={fetchLeaderboard}
            className="text-xs bg-red-950/40 hover:bg-red-900/40 border border-red-800/40 px-4 py-2 rounded-xl transition-all"
          >
            Дахин оролдох
          </button>
        </div>
      ) : scores.length === 0 ? (
        <div className="bg-slate-900/20 border border-slate-800/60 rounded-3xl p-12 text-center space-y-3">
          <Trophy className="w-12 h-12 text-slate-600 mx-auto" />
          <p className="text-slate-400 text-sm">Одоогоор ямар нэгэн амжилт бүртгэгдээгүй байна.</p>
          <p className="text-xs text-slate-500">Та Шивээч Mini-ээр хичээллэж, анхны амжилтаа бүртгүүлээрэй!</p>
        </div>
      ) : (
        <div className="bg-slate-900/30 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl backdrop-blur-sm">
          {/* Top 3 Podium Highlights */}
          <div className="grid grid-cols-3 gap-3 p-6 bg-slate-950/40 border-b border-slate-800">
            {/* 2nd Place */}
            <div className="flex flex-col items-center justify-end text-center p-3 rounded-2xl bg-slate-900/20 border border-slate-800/40 relative min-h-[140px] order-1">
              <div className="absolute top-3 left-3 bg-slate-800 text-slate-300 w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold">2</div>
              <Star className="w-6 h-6 text-slate-300 mb-1" />
              <div className="text-slate-200 font-bold text-xs truncate max-w-full">{scores[1]?.name || '-'}</div>
              <div className="text-lg font-black text-slate-300 font-mono mt-1">
                {scores[1] ? `${scores[1].wpm} ` : '-'}
                <span className="text-[10px] text-slate-500 font-normal">WPM</span>
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">{scores[1] ? `${scores[1].accuracy}%` : ''}</div>
            </div>

            {/* 1st Place */}
            <div className="flex flex-col items-center justify-end text-center p-4 rounded-2xl bg-indigo-950/20 border border-indigo-500/30 relative min-h-[160px] order-2 shadow-lg shadow-indigo-950/30">
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-amber-500 text-slate-950 px-2 py-0.5 rounded-full text-[10px] font-extrabold tracking-wider uppercase animate-pulse flex items-center gap-1">
                🏆 Тэргүүн
              </div>
              <Trophy className="w-10 h-10 text-amber-400 mb-1.5 drop-shadow-[0_0_8px_rgba(245,158,11,0.3)]" />
              <div className="text-white font-extrabold text-sm truncate max-w-full">{scores[0]?.name || '-'}</div>
              <div className="text-2xl font-black text-amber-400 font-mono mt-1">
                {scores[0] ? `${scores[0].wpm} ` : '-'}
                <span className="text-xs text-amber-500 font-normal">WPM</span>
              </div>
              <div className="text-xs text-indigo-300 font-semibold mt-0.5">{scores[0] ? `${scores[0].accuracy}% нарийвчлал` : ''}</div>
            </div>

            {/* 3rd Place */}
            <div className="flex flex-col items-center justify-end text-center p-3 rounded-2xl bg-slate-900/20 border border-slate-800/40 relative min-h-[140px] order-3">
              <div className="absolute top-3 right-3 bg-amber-900/20 text-amber-600 w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold">3</div>
              <Star className="w-6 h-6 text-amber-600 mb-1" />
              <div className="text-slate-200 font-bold text-xs truncate max-w-full">{scores[2]?.name || '-'}</div>
              <div className="text-lg font-black text-amber-600 font-mono mt-1">
                {scores[2] ? `${scores[2].wpm} ` : '-'}
                <span className="text-[10px] text-slate-500 font-normal">WPM</span>
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">{scores[2] ? `${scores[2].accuracy}%` : ''}</div>
            </div>
          </div>

          {/* Leaderboard Table List */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-950/60 border-b border-slate-800/80 text-slate-400 font-semibold text-xs uppercase tracking-wider">
                  <th className="py-4 px-6 text-center w-16">№</th>
                  <th className="py-4 px-6">Шивэгч</th>
                  <th className="py-4 px-6 text-center">Хурд (WPM)</th>
                  <th className="py-4 px-6 text-center">Нарийвчлал</th>
                  <th className="py-4 px-6 text-right">Хэзээ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50">
                {scores.map((score, index) => {
                  let badge = null;
                  let rowBg = 'hover:bg-slate-900/20';
                  
                  if (index === 0) {
                    badge = <span className="bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2 py-0.5 rounded-full text-[10px] font-bold">1-р байр</span>;
                    rowBg = 'bg-amber-500/5 hover:bg-amber-500/10';
                  } else if (index === 1) {
                    badge = <span className="bg-slate-300/10 text-slate-300 border border-slate-300/20 px-2 py-0.5 rounded-full text-[10px] font-bold">2-р байр</span>;
                    rowBg = 'bg-slate-300/5 hover:bg-slate-300/10';
                  } else if (index === 2) {
                    badge = <span className="bg-amber-900/20 text-amber-600 border border-amber-900/20 px-2 py-0.5 rounded-full text-[10px] font-bold">3-р байр</span>;
                    rowBg = 'bg-amber-950/5 hover:bg-amber-950/10';
                  }

                  return (
                    <tr key={score.id} className={`transition-colors ${rowBg}`}>
                      <td className="py-3.5 px-6 text-center font-bold font-mono text-slate-400">
                        {index + 1}
                      </td>
                      <td className="py-3.5 px-6">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 bg-slate-800 rounded-full flex items-center justify-center text-slate-300 font-bold border border-slate-700/60 text-xs">
                            <User className="w-3.5 h-3.5" />
                          </div>
                          <div>
                            <span className="font-bold text-white text-sm">{score.name}</span>
                            {badge && <div className="mt-0.5">{badge}</div>}
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-6 text-center font-black font-mono text-indigo-400 text-base">
                        <span className="flex items-center justify-center gap-1">
                          <Zap className="w-3.5 h-3.5 text-amber-500" />
                          {score.wpm}
                        </span>
                      </td>
                      <td className="py-3.5 px-6 text-center font-bold font-mono text-emerald-400">
                        {score.accuracy}%
                      </td>
                      <td className="py-3.5 px-6 text-right font-mono text-xs text-slate-500 flex items-center justify-end gap-1.5 mt-2">
                        <Calendar className="w-3 h-3" />
                        {formatDate(score.createdAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
