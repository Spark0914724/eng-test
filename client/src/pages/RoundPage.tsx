import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { apiService } from '../services/api';
import type { RoundWithResults } from '../types/api';
import gussReady from '../assets/guss_ready.png';
import gussStop from '../assets/guss_stop.png';
import gussTapped from '../assets/guss_tapped.png';
import './RoundPage.css';

type RoundData = {
  round: {
    uuid: string;
    start_datetime: string | Date;
    end_datetime: string | Date;
    status: string;
  };
  currentUserScore?: number;
  totalScore?: number;
  bestPlayer?: { username: string; score: number } | null;
};

function formatCountdown(ms: number): string {
  if (ms <= 0) return '00:00';
  const totalSec = Math.floor(ms / 1000);
  const m = Math.floor(totalSec / 60).toString().padStart(2, '0');
  const s = (totalSec % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

const RoundPage: React.FC = () => {
  const { uuid } = useParams<{ uuid: string }>();
  const navigate = useNavigate();
  const [roundData, setRoundData] = useState<RoundData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [myScore, setMyScore] = useState(0);
  const [isTapping, setIsTapping] = useState(false);
  const prevStatusRef = useRef<string>('');
  const username = apiService.getUsername();

  const fetchRound = useCallback(async () => {
    if (!uuid) return;
    try {
      const data = await apiService.getRound(uuid) as RoundData;
      setRoundData(data);
      if (data.currentUserScore !== undefined) {
        setMyScore(data.currentUserScore);
      }
    } catch {
      setError('Ошибка загрузки данных раунда');
    } finally {
      setLoading(false);
    }
  }, [uuid]);

  useEffect(() => { fetchRound(); }, [fetchRound]);

  // Tick every second
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  // Reload when status changes (cooldown -> active -> finished)
  useEffect(() => {
    if (!roundData) return;
    const start = new Date(roundData.round.start_datetime).getTime();
    const end = new Date(roundData.round.end_datetime).getTime();
    const status = now < start ? 'cooldown' : now <= end ? 'active' : 'finished';
    if (prevStatusRef.current && prevStatusRef.current !== status) {
      fetchRound();
    }
    prevStatusRef.current = status;
  }, [now, roundData, fetchRound]);

  const handleTap = async () => {
    if (!uuid || isTapping) return;
    setIsTapping(true);
    try {
      const res = await apiService.tap(uuid);
      setMyScore(res.score);
    } catch { /* ignore */ }
    setTimeout(() => setIsTapping(false), 80);
  };

  if (loading) return <div className="round-page"><div className="loading">Загрузка...</div></div>;
  if (error || !roundData) return (
    <div className="round-page">
      <div className="error">{error || 'Раунд не найден'}</div>
      <button onClick={() => navigate('/')} className="back-button">← Назад</button>
    </div>
  );

  const start = new Date(roundData.round.start_datetime).getTime();
  const end = new Date(roundData.round.end_datetime).getTime();
  const isCooldown = now < start;
  const isActive = now >= start && now <= end;
  const isFinished = now > end;

  const gussImg = isTapping ? gussTapped : isActive ? gussReady : gussStop;

  return (
    <div className="round-page">
      {/* Header */}
      <header style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        padding: '0.75rem 1.5rem', backgroundColor: '#fff',
        borderBottom: '1px solid #e0e0e0', marginBottom: '1.5rem',
      }}>
        <button onClick={() => navigate('/')} className="back-button" style={{ margin: 0 }}>
          Раунды
        </button>
        <span style={{ fontWeight: 500, color: '#555' }}>{username}</span>
      </header>

      {/* Goose */}
      <div className="guss-container">
        <img
          src={gussImg}
          alt="Guss"
          className={`guss-image ${isActive ? 'clickable' : ''} ${isTapping ? 'tapping' : ''}`}
          onClick={isActive ? handleTap : undefined}
          draggable={false}
        />
      </div>

      {/* Status block */}
      <div className="status-block">
        {isCooldown && (
          <>
            <div className="status-label">Cooldown</div>
            <div className="status-timer">до начала раунда {formatCountdown(start - now)}</div>
          </>
        )}
        {isActive && (
          <>
            <div className="status-label active">Раунд активен!</div>
            <div className="status-timer">До конца осталось: {formatCountdown(end - now)}</div>
            <div className="my-score">Мои очки — {myScore}</div>
          </>
        )}
        {isFinished && (
          <>
            <div className="status-label finished">Раунд завершён</div>
            <div className="results-table">
              <div className="results-row">
                <span>Всего</span>
                <span>{roundData.totalScore ?? '—'}</span>
              </div>
              {roundData.bestPlayer && (
                <div className="results-row winner">
                  <span>Победитель — {roundData.bestPlayer.username}</span>
                  <span>{roundData.bestPlayer.score}</span>
                </div>
              )}
              <div className="results-row">
                <span>Мои очки</span>
                <span>{roundData.currentUserScore ?? myScore}</span>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default RoundPage;
