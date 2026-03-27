import { useState, useEffect, useRef, useCallback } from 'react';
import Card from '../components/Card';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';

const MAX_BET = 5000;
const SHUFFLE_INTERVAL = 3000;

function shuffleArr(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export default function Game() {
  const { user, updateWallet } = useAuth();
  const [betAmount, setBetAmount] = useState('');
  const [gameState, setGameState] = useState('idle'); // idle | playing | finished
  const [sessionId, setSessionId] = useState(null);
  const [numbers, setNumbers] = useState([]);
  const [row1, setRow1] = useState([]);
  const [row2, setRow2] = useState([]);
  const [revealed, setRevealed] = useState({ row1: Array(5).fill(false), row2: Array(5).fill(false) });
  const [matched, setMatched] = useState([]);
  const [selected, setSelected] = useState({ row1: null, row2: null });
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('info'); // info | success | error
  const [result, setResult] = useState(null);
  const [isFlipping, setIsFlipping] = useState(false);
  const [history, setHistory] = useState([]);
  const shuffleTimer = useRef(null);

  const showMessage = (msg, type = 'info') => {
    setMessage(msg);
    setMessageType(type);
  };

  // Reshuffle unmatched cards (anti-cheat)
  const reshuffleBoard = useCallback((currentRow1, currentRow2, currentMatched, currentNumbers) => {
    const matchedNums = currentMatched.map(m => m.number);
    const unmatchedNums = currentNumbers.filter(n => !matchedNums.includes(n));
    const shuffledRow1Unmatched = shuffleArr(unmatchedNums);
    const shuffledRow2Unmatched = shuffleArr(unmatchedNums);

    const newRow1 = [...currentRow1];
    const newRow2 = [...currentRow2];
    let idx1 = 0, idx2 = 0;

    for (let i = 0; i < 5; i++) {
      if (!currentMatched.some(m => m.row1Idx === i)) {
        newRow1[i] = shuffledRow1Unmatched[idx1++];
      }
    }
    for (let i = 0; i < 5; i++) {
      if (!currentMatched.some(m => m.row2Idx === i)) {
        newRow2[i] = shuffledRow2Unmatched[idx2++];
      }
    }

    setRow1(newRow1);
    setRow2(newRow2);
  }, []);

  // Auto-shuffle timer
  useEffect(() => {
    if (gameState !== 'playing') return;
    shuffleTimer.current = setInterval(() => {
      setRow1(r1 => {
        setRow2(r2 => {
          setMatched(m => {
            setNumbers(nums => {
              reshuffleBoard(r1, r2, m, nums);
              return nums;
            });
            return m;
          });
          return r2;
        });
        return r1;
      });
      // Close any non-matched revealed cards
      setMatched(m => {
        setRevealed({
          row1: Array(5).fill(false).map((_, i) => m.some(x => x.row1Idx === i)),
          row2: Array(5).fill(false).map((_, i) => m.some(x => x.row2Idx === i)),
        });
        return m;
      });
      setSelected({ row1: null, row2: null });
    }, SHUFFLE_INTERVAL);

    return () => clearInterval(shuffleTimer.current);
  }, [gameState, reshuffleBoard]);

  const startGame = async () => {
    const bet = Number(betAmount);
    if (!bet || bet <= 0) return showMessage('Please enter a valid bet amount.', 'error');
    if (bet > MAX_BET) return showMessage(`Maximum bet is ₹${MAX_BET}.`, 'error');
    if (bet > user.wallet) return showMessage('Insufficient wallet balance.', 'error');

    try {
      const { data } = await api.post('/game/start', { betAmount: bet });
      setSessionId(data.sessionId);
      setNumbers(data.board.row1);
      setRow1(data.board.row1);
      setRow2(data.board.row2);
      setRevealed({ row1: Array(5).fill(false), row2: Array(5).fill(false) });
      setMatched([]);
      setSelected({ row1: null, row2: null });
      setGameState('playing');
      setResult(null);
      updateWallet(data.wallet);
      showMessage('Select one card from Row 1 and one from Row 2 to match!', 'info');
    } catch (err) {
      showMessage(err.response?.data?.msg || 'Failed to start game.', 'error');
    }
  };

  const handleCardClick = async (row, index) => {
    if (gameState !== 'playing' || isFlipping) return;
    if (matched.some(m => m[`${row}Idx`] === index)) return;

    const newSelected = { ...selected, [row]: index };
    setSelected(newSelected);
    setRevealed(prev => ({
      ...prev,
      [row]: prev[row].map((v, i) => i === index ? true : v),
    }));

    if (newSelected.row1 !== null && newSelected.row2 !== null) {
      setIsFlipping(true);
      const num1 = row1[newSelected.row1];
      const num2 = row2[newSelected.row2];

      await new Promise(r => setTimeout(r, 600)); // wait for flip animation

      if (num1 === num2) {
        const newMatched = [...matched, {
          row1Idx: newSelected.row1,
          row2Idx: newSelected.row2,
          number: num1,
        }];
        setMatched(newMatched);
        showMessage(`✅ Matched ${num1}! ${5 - newMatched.length} pairs remaining.`, 'success');
        setSelected({ row1: null, row2: null });
        setIsFlipping(false);

        // Reshuffle remaining after short delay
        setTimeout(() => {
          setRow1(r1 => {
            setRow2(r2 => {
              reshuffleBoard(r1, r2, newMatched, numbers);
              return r2;
            });
            return r1;
          });
        }, 500);

        if (newMatched.length === 5) {
          clearInterval(shuffleTimer.current);
          setTimeout(() => finishGame(5), 800);
        }
      } else {
        showMessage(`❌ No match! Cards will reshuffle.`, 'error');
        setTimeout(() => {
          // Close non-matched cards
          setRevealed({
            row1: Array(5).fill(false).map((_, i) => matched.some(x => x.row1Idx === i)),
            row2: Array(5).fill(false).map((_, i) => matched.some(x => x.row2Idx === i)),
          });
          setSelected({ row1: null, row2: null });
          // Anti-cheat: reshuffle after failed match
          setRow1(r1 => {
            setRow2(r2 => {
              reshuffleBoard(r1, r2, matched, numbers);
              return r2;
            });
            return r1;
          });
          setIsFlipping(false);
        }, 1000);
      }
    }
  };

  const finishGame = async (pairs) => {
    try {
      const { data } = await api.post('/game/result', { sessionId, matchedPairs: pairs });
      setGameState('finished');
      setResult(data);
      updateWallet(data.wallet);
      if (data.result === 'win') {
        showMessage(`🎉 You won ₹${data.winAmount}! Congratulations!`, 'success');
      } else {
        showMessage('😔 Game over. Better luck next time!', 'error');
      }
      // Refresh history
      api.get('/game/history').then(r => setHistory(r.data));
    } catch {
      showMessage('Error saving game result.', 'error');
    }
  };

  useEffect(() => {
    api.get('/game/history').then(r => setHistory(r.data)).catch(() => {});
  }, []);

  const msgColors = {
    info: { bg: '#1e3a5f', border: '#2563eb', color: '#93c5fd' },
    success: { bg: '#064e3b', border: '#059669', color: '#6ee7b7' },
    error: { bg: '#450a0a', border: '#991b1b', color: '#fca5a5' },
  };
  const mc = msgColors[messageType];

  return (
    <div style={{ minHeight: '100vh', background: '#0a0a1a', color: '#fff', padding: '24px 16px' }}>
      <div style={{ maxWidth: '720px', margin: '0 auto' }}>

        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <h1 style={{ color: '#ffd700', fontSize: '28px', fontWeight: '800', marginBottom: '4px' }}>
            🃏 Card Match Betting
          </h1>
          <p style={{ color: '#6b7280', fontSize: '14px' }}>Match all 5 pairs to win 3× your bet!</p>
        </div>

        {/* Stats bar */}
        <div style={{
          display: 'flex', justifyContent: 'center', gap: '16px', flexWrap: 'wrap',
          marginBottom: '24px',
        }}>
          {[
            { label: 'Balance', value: `₹${Number(user?.wallet || 0).toFixed(2)}`, color: '#34d399' },
            { label: 'Max Bet', value: `₹${MAX_BET}`, color: '#fbbf24' },
            { label: 'Win Multiplier', value: '3×', color: '#818cf8' },
          ].map(stat => (
            <div key={stat.label} style={{
              background: '#111827', border: '1px solid #1f2937', borderRadius: '10px',
              padding: '10px 20px', textAlign: 'center', minWidth: '120px',
            }}>
              <div style={{ color: stat.color, fontWeight: '700', fontSize: '18px' }}>{stat.value}</div>
              <div style={{ color: '#6b7280', fontSize: '12px', marginTop: '2px' }}>{stat.label}</div>
            </div>
          ))}
        </div>

        {/* Bet input */}
        {gameState === 'idle' && (
          <div style={{
            background: '#111827', border: '1px solid #1f2937', borderRadius: '16px',
            padding: '28px', textAlign: 'center', marginBottom: '24px',
          }}>
            <p style={{ color: '#9ca3af', marginBottom: '16px', fontSize: '15px' }}>
              Place your bet to start the game
            </p>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
              <input
                type="number"
                placeholder={`Enter amount (max ₹${MAX_BET})`}
                value={betAmount}
                onChange={e => setBetAmount(e.target.value)}
                min="1"
                max={MAX_BET}
                style={{
                  padding: '12px 18px', fontSize: '16px', borderRadius: '10px',
                  border: '1px solid #374151', background: '#0f172a', color: '#fff',
                  width: '260px', outline: 'none',
                }}
              />
              <button onClick={startGame} style={{
                padding: '12px 28px', fontSize: '16px', borderRadius: '10px',
                background: '#ffd700', color: '#000', fontWeight: '700',
                border: 'none', cursor: 'pointer',
              }}>
                Place Bet & Play
              </button>
            </div>
            {/* Quick bet buttons */}
            <div style={{ marginTop: '14px', display: 'flex', gap: '8px', justifyContent: 'center', flexWrap: 'wrap' }}>
              {[10, 50, 100, 500, 1000].map(v => (
                <button key={v} onClick={() => setBetAmount(String(v))} style={{
                  padding: '6px 14px', borderRadius: '8px', border: '1px solid #374151',
                  background: '#1f2937', color: '#9ca3af', cursor: 'pointer', fontSize: '13px',
                }}>
                  ₹{v}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Message */}
        {message && (gameState === 'playing' || gameState === 'finished') && (
          <div style={{
            background: mc.bg, border: `1px solid ${mc.border}`, borderRadius: '10px',
            padding: '12px 18px', color: mc.color, fontSize: '15px', textAlign: 'center',
            marginBottom: '20px', fontWeight: '500',
          }}>
            {message}
          </div>
        )}

        {/* Game Board */}
        {(gameState === 'playing' || gameState === 'finished') && (
          <>
            {/* Bet info */}
            <div style={{ textAlign: 'center', marginBottom: '16px', color: '#9ca3af', fontSize: '14px' }}>
              Bet: <span style={{ color: '#fbbf24', fontWeight: '700' }}>₹{betAmount}</span>
              &nbsp;·&nbsp;
              Matched: <span style={{ color: '#34d399', fontWeight: '700' }}>{matched.length}/5</span>
              &nbsp;·&nbsp;
              Win if matched all: <span style={{ color: '#818cf8', fontWeight: '700' }}>₹{Number(betAmount) * 3}</span>
            </div>

            {/* Row 1 */}
            <div style={{ marginBottom: '8px' }}>
              <p style={{ color: '#6b7280', fontSize: '13px', textAlign: 'center', marginBottom: '10px', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                Row 1 — Pick a card
              </p>
              <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', flexWrap: 'wrap' }}>
                {row1.map((num, i) => (
                  <Card
                    key={i}
                    number={num}
                    isRevealed={revealed.row1[i]}
                    isMatched={matched.some(m => m.row1Idx === i)}
                    isSelected={selected.row1 === i}
                    onClick={() => handleCardClick('row1', i)}
                  />
                ))}
              </div>
            </div>

            <div style={{ textAlign: 'center', margin: '14px 0', color: '#374151', fontSize: '22px' }}>⇅</div>

            {/* Row 2 */}
            <div style={{ marginBottom: '24px' }}>
              <p style={{ color: '#6b7280', fontSize: '13px', textAlign: 'center', marginBottom: '10px', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                Row 2 — Pick matching card
              </p>
              <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', flexWrap: 'wrap' }}>
                {row2.map((num, i) => (
                  <Card
                    key={i}
                    number={num}
                    isRevealed={revealed.row2[i]}
                    isMatched={matched.some(m => m.row2Idx === i)}
                    isSelected={selected.row2 === i}
                    onClick={() => handleCardClick('row2', i)}
                  />
                ))}
              </div>
            </div>

            {/* Progress */}
            <div style={{ background: '#111827', borderRadius: '10px', padding: '12px 16px', marginBottom: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', fontSize: '13px', color: '#9ca3af' }}>
                <span>Progress</span>
                <span>{matched.length}/5 pairs matched</span>
              </div>
              <div style={{ background: '#1f2937', borderRadius: '999px', height: '8px' }}>
                <div style={{
                  height: '8px', borderRadius: '999px', transition: 'width 0.4s ease',
                  background: 'linear-gradient(90deg, #059669, #34d399)',
                  width: `${(matched.length / 5) * 100}%`,
                }} />
              </div>
            </div>

            {/* Finish / Play Again */}
            {gameState === 'finished' && (
              <div style={{ textAlign: 'center' }}>
                <button
                  onClick={() => { setGameState('idle'); setBetAmount(''); setMessage(''); }}
                  style={{
                    padding: '13px 36px', fontSize: '16px', borderRadius: '10px',
                    background: '#ffd700', color: '#000', fontWeight: '700',
                    border: 'none', cursor: 'pointer', marginRight: '12px',
                  }}
                >
                  Play Again
                </button>
              </div>
            )}
          </>
        )}

        {/* Game History */}
        {history.length > 0 && gameState === 'idle' && (
          <div style={{ marginTop: '32px' }}>
            <h3 style={{ color: '#9ca3af', fontSize: '14px', marginBottom: '12px', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
              Recent Games
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {history.slice(0, 5).map(h => (
                <div key={h._id} style={{
                  background: '#111827', border: '1px solid #1f2937', borderRadius: '10px',
                  padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                }}>
                  <div>
                    <span style={{ color: '#e5e7eb', fontSize: '14px' }}>Bet: ₹{h.betAmount}</span>
                    <span style={{ color: '#6b7280', fontSize: '12px', marginLeft: '12px' }}>
                      {h.matchedPairs}/5 pairs
                    </span>
                  </div>
                  <span style={{
                    padding: '3px 10px', borderRadius: '999px', fontSize: '12px', fontWeight: '600',
                    background: h.result === 'win' ? '#064e3b' : '#450a0a',
                    color: h.result === 'win' ? '#6ee7b7' : '#fca5a5',
                    border: `1px solid ${h.result === 'win' ? '#059669' : '#991b1b'}`,
                  }}>
                    {h.result === 'win' ? `+₹${h.winAmount}` : `-₹${h.betAmount}`}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
