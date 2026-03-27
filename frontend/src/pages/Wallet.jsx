import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';

export default function Wallet() {
  const { user, updateWallet } = useAuth();
  const [amount, setAmount] = useState('');
  const [upiId, setUpiId] = useState('');
  const [msg, setMsg] = useState('');
  const [msgType, setMsgType] = useState('success');
  const [tab, setTab] = useState('deposit');
  const [loading, setLoading] = useState(false);
  const [transactions, setTransactions] = useState([]);

  const showMsg = (text, type = 'success') => {
    setMsg(text);
    setMsgType(type);
    setTimeout(() => setMsg(''), 4000);
  };

  const handleDeposit = async () => {
    const amt = Number(amount);
    if (!amt || amt <= 0) return showMsg('Enter a valid amount', 'error');
    setLoading(true);
    try {
      const { data } = await api.post('/wallet/deposit', { amount: amt });
      updateWallet(data.wallet);
      showMsg(`✅ ₹${amt} added to your wallet!`, 'success');
      setAmount('');
    } catch (err) {
      showMsg(err.response?.data?.msg || 'Deposit failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleWithdraw = async () => {
    const amt = Number(amount);
    if (!amt || amt <= 0) return showMsg('Enter a valid amount', 'error');
    if (!upiId.trim()) return showMsg('Enter your UPI ID', 'error');
    if (amt > user.wallet) return showMsg('Insufficient balance', 'error');
    setLoading(true);
    try {
      const { data } = await api.post('/wallet/withdraw-request', { amount: amt, upiId });
      updateWallet(data.wallet);
      showMsg(`✅ Withdrawal request of ₹${amt} submitted!`, 'success');
      setAmount('');
      setUpiId('');
    } catch (err) {
      showMsg(err.response?.data?.msg || 'Withdrawal failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = {
    width: '100%', padding: '12px 14px', fontSize: '15px', borderRadius: '10px',
    border: '1px solid #374151', background: '#0f172a', color: '#fff',
    outline: 'none', boxSizing: 'border-box', marginBottom: '12px',
  };

  const tabStyle = (active) => ({
    flex: 1, padding: '10px', borderRadius: '8px', border: 'none', cursor: 'pointer',
    background: active ? '#ffd700' : '#1f2937',
    color: active ? '#000' : '#9ca3af', fontWeight: '600', fontSize: '14px',
    transition: 'all 0.2s ease',
  });

  return (
    <div style={{ minHeight: '100vh', background: '#0a0a1a', padding: '24px 16px' }}>
      <div style={{ maxWidth: '480px', margin: '0 auto' }}>

        {/* Balance Card */}
        <div style={{
          background: 'linear-gradient(135deg, #1a1a3e, #0f2027)',
          border: '1px solid #1f2937',
          borderRadius: '20px',
          padding: '28px',
          textAlign: 'center',
          marginBottom: '24px',
        }}>
          <p style={{ color: '#9ca3af', fontSize: '14px', marginBottom: '8px' }}>Available Balance</p>
          <h2 style={{ color: '#34d399', fontSize: '42px', fontWeight: '800', marginBottom: '4px' }}>
            ₹{Number(user?.wallet || 0).toFixed(2)}
          </h2>
          <p style={{ color: '#6b7280', fontSize: '13px' }}>Welcome, {user?.name}</p>
        </div>

        {/* Actions Card */}
        <div style={{
          background: '#111827', border: '1px solid #1f2937',
          borderRadius: '20px', padding: '28px',
        }}>
          {/* Tabs */}
          <div style={{ display: 'flex', gap: '8px', marginBottom: '24px' }}>
            <button style={tabStyle(tab === 'deposit')} onClick={() => { setTab('deposit'); setMsg(''); }}>
              💰 Deposit
            </button>
            <button style={tabStyle(tab === 'withdraw')} onClick={() => { setTab('withdraw'); setMsg(''); }}>
              💸 Withdraw
            </button>
          </div>

          {tab === 'deposit' && (
            <>
              {/* Payment info box */}
              <div style={{
                background: '#0f172a', border: '1px solid #1e3a5f', borderRadius: '12px',
                padding: '16px', marginBottom: '20px',
              }}>
                <p style={{ color: '#93c5fd', fontWeight: '600', fontSize: '14px', marginBottom: '8px' }}>
                  📲 Payment Instructions
                </p>
                <p style={{ color: '#6b7280', fontSize: '13px', lineHeight: '1.6' }}>
                  1. Send payment to UPI ID: <strong style={{ color: '#fff' }}>admin@upi</strong><br />
                  2. Enter the amount you sent below<br />
                  3. Click "Add to Wallet"
                </p>
              </div>

              <input style={inputStyle} type="number" placeholder="Amount (₹)" value={amount}
                onChange={e => setAmount(e.target.value)} min="1" />

              {/* Quick amounts */}
              <div style={{ display: 'flex', gap: '8px', marginBottom: '16px', flexWrap: 'wrap' }}>
                {[100, 500, 1000, 2000, 5000].map(v => (
                  <button key={v} onClick={() => setAmount(String(v))} style={{
                    padding: '6px 12px', borderRadius: '8px', border: '1px solid #374151',
                    background: '#1f2937', color: '#9ca3af', cursor: 'pointer', fontSize: '13px',
                  }}>₹{v}</button>
                ))}
              </div>

              <button onClick={handleDeposit} disabled={loading} style={{
                width: '100%', padding: '13px', fontSize: '16px', borderRadius: '10px',
                background: loading ? '#92400e' : '#ffd700', color: '#000',
                fontWeight: '700', border: 'none', cursor: loading ? 'not-allowed' : 'pointer',
              }}>
                {loading ? 'Processing...' : 'Add to Wallet'}
              </button>
            </>
          )}

          {tab === 'withdraw' && (
            <>
              <input style={inputStyle} type="number" placeholder="Amount to withdraw (₹)" value={amount}
                onChange={e => setAmount(e.target.value)} min="1" max={user?.wallet} />
              <input style={inputStyle} type="text" placeholder="Your UPI ID (e.g. name@upi)" value={upiId}
                onChange={e => setUpiId(e.target.value)} />

              <div style={{
                background: '#0f172a', border: '1px solid #374151', borderRadius: '10px',
                padding: '12px 14px', marginBottom: '16px', fontSize: '13px', color: '#6b7280',
              }}>
                ℹ️ Withdrawals are processed manually within 24 hours.
              </div>

              <button onClick={handleWithdraw} disabled={loading} style={{
                width: '100%', padding: '13px', fontSize: '16px', borderRadius: '10px',
                background: loading ? '#134e4a' : '#059669', color: '#fff',
                fontWeight: '700', border: 'none', cursor: loading ? 'not-allowed' : 'pointer',
              }}>
                {loading ? 'Submitting...' : 'Request Withdrawal'}
              </button>
            </>
          )}

          {msg && (
            <div style={{
              marginTop: '16px', padding: '12px 14px', borderRadius: '10px', fontSize: '14px',
              background: msgType === 'success' ? '#064e3b' : '#450a0a',
              border: `1px solid ${msgType === 'success' ? '#059669' : '#991b1b'}`,
              color: msgType === 'success' ? '#6ee7b7' : '#fca5a5',
            }}>
              {msg}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
