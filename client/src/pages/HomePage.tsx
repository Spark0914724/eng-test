import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiService } from '../services/api';
import type { Round } from '../types/api';

const STATUS_LABELS: Record<string, string> = {
  active: 'Активен',
  cooldown: 'Cooldown',
  finished: 'Завершён',
  scheduled: 'Запланирован',
};

const STATUS_COLORS: Record<string, string> = {
  active: '#28a745',
  cooldown: '#ffc107',
  finished: '#6c757d',
  scheduled: '#17a2b8',
};

export const HomePage: React.FC = () => {
  const [rounds, setRounds] = useState<Round[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [creatingRound, setCreatingRound] = useState(false);
  const navigate = useNavigate();
  const username = apiService.getUsername();
  const isAdmin = apiService.isAdmin();

  useEffect(() => {
    let mounted = true;
    const fetchRounds = async () => {
      try {
        const data = await apiService.getRounds();
        if (mounted) {
          setRounds(data);
          setLoading(false);
        }
      } catch (err) {
        if (mounted) {
          setError('Ошибка загрузки раундов');
          setLoading(false);
          if (err instanceof Error && err.message.includes('Authentication')) {
            apiService.removeToken();
            navigate('/auth');
          }
        }
      }
    };

    fetchRounds();
    const interval = setInterval(fetchRounds, 3000);
    return () => { mounted = false; clearInterval(interval); };
  }, [navigate]);

  const handleCreateRound = async () => {
    try {
      setCreatingRound(true);
      setError('');
      const round = await apiService.createRound();
      navigate(`/round/${round.uuid}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка создания раунда');
      setCreatingRound(false);
    }
  };

  const formatDate = (date: string | Date) =>
    new Date(date).toLocaleString('ru-RU');

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
        <span style={{ color: '#666', fontSize: '1.1rem' }}>Загрузка раундов...</span>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f0f2f5', padding: '0' }}>
      {/* Header */}
      <header style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        padding: '1rem 2rem', backgroundColor: '#fff',
        borderBottom: '1px solid #e0e0e0', position: 'sticky', top: 0, zIndex: 10,
      }}>
        <span style={{ fontWeight: 700, fontSize: '1.2rem', color: '#333' }}>Список раундов</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <span style={{ color: '#555', fontWeight: 500 }}>{username}</span>
          <button
            onClick={() => { apiService.removeToken(); navigate('/auth'); }}
            style={{ padding: '0.4rem 0.9rem', background: '#dc3545', color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer', fontSize: '0.85rem' }}
          >
            Выйти
          </button>
        </div>
      </header>

      <div style={{ maxWidth: 760, margin: '2rem auto', padding: '0 1rem' }}>
        {isAdmin && (
          <button
            onClick={handleCreateRound}
            disabled={creatingRound}
            style={{
              marginBottom: '1.5rem', padding: '0.6rem 1.4rem',
              backgroundColor: creatingRound ? '#aaa' : '#007bff',
              color: '#fff', border: 'none', borderRadius: 6,
              cursor: creatingRound ? 'not-allowed' : 'pointer',
              fontSize: '0.95rem', fontWeight: 500,
            }}
          >
            {creatingRound ? 'Создание...' : 'Создать раунд'}
          </button>
        )}

        {error && (
          <div style={{ padding: '0.75rem 1rem', backgroundColor: '#f8d7da', color: '#721c24', borderRadius: 6, marginBottom: '1rem' }}>
            {error}
          </div>
        )}

        {rounds.length === 0 ? (
          <div style={{ textAlign: 'center', color: '#888', padding: '3rem' }}>Раунды не найдены</div>
        ) : (
          rounds.map(round => (
            <div
              key={round.uuid}
              onClick={() => navigate(`/round/${round.uuid}`)}
              style={{
                backgroundColor: '#fff', borderRadius: 8, padding: '1.25rem 1.5rem',
                marginBottom: '1rem', cursor: 'pointer',
                boxShadow: '0 1px 4px rgba(0,0,0,0.08)',
                border: '1px solid #e8e8e8',
                transition: 'box-shadow 0.15s',
              }}
              onMouseEnter={e => (e.currentTarget.style.boxShadow = '0 3px 10px rgba(0,0,0,0.13)')}
              onMouseLeave={e => (e.currentTarget.style.boxShadow = '0 1px 4px rgba(0,0,0,0.08)')}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <span style={{ color: STATUS_COLORS[round.status] || '#007bff', fontSize: '0.7rem' }}>●</span>
                <span style={{ fontFamily: 'monospace', fontSize: '0.9rem', color: '#007bff', textDecoration: 'underline' }}>
                  Round ID: {round.uuid}
                </span>
              </div>
              <div style={{ color: '#555', fontSize: '0.9rem', marginBottom: '0.25rem' }}>
                Start: {formatDate(round.start_datetime)}
              </div>
              <div style={{ color: '#555', fontSize: '0.9rem', marginBottom: '0.75rem' }}>
                End: &nbsp;&nbsp;{formatDate(round.end_datetime)}
              </div>
              <hr style={{ border: 'none', borderTop: '1px solid #eee', margin: '0.5rem 0' }} />
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ color: '#666', fontSize: '0.9rem' }}>Статус:</span>
                <span style={{
                  padding: '0.2rem 0.7rem', borderRadius: 12, fontSize: '0.8rem', fontWeight: 600,
                  backgroundColor: STATUS_COLORS[round.status] || '#007bff', color: '#fff',
                }}>
                  {STATUS_LABELS[round.status] || round.status}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
