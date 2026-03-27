import { useState, useEffect } from 'react';
import api from '../api/axios';

export default function Admin() {
  const [users, setUsers] = useState([]);
  const [withdrawals, setWithdrawals] = useState([]);
  const [tab, setTab] = useState('users');
  const [editBalance, setEditBalance] = useState({});
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [usersRes, wdRes] = await Promise.all([
        api.get('/admin/users'),
        api.get('/admin/withdrawals'),
      ]);
      setUsers(usersRes.data);
      setWithdrawals(wdRes.data);
    } catch {
      setMsg('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const updateBalance = async (id) => {
    const val = editBalance[id];
    if (val === undefined || val === '') return;
    try {
      const { data } = await api.put(`/admin/user/${id}/balance`, { wallet: Number(val) });
      setUsers(prev => prev.map(u => u._id === id ? { ...u, wallet: data.wallet } : u));
      setEditBalance(p => ({ ...p, [id]: '' }));
      setMsg('✅ Balance updated');
      setTimeout(() => setMsg(''), 3000);
    } catch {
      setMsg('Failed to update balance');
    }
  };

  const handleWithdrawal = async (id, status) => {
    try {
      await api.put(`/admin/withdrawal/${id}`, { status });
      setWithdrawals(prev => prev.map(w => w._id === id ? { ...w, status } : w));
      setMsg(`✅ Withdrawal ${status}`);
      setTimeout(() => setMsg(''), 3000);
    } catch {
      setMsg('Failed to update withdrawal');
    }
  };

  const tabStyle = (active) => ({
    padding: '10px 24px', borderRadius: '8px', border: 'none', cursor: 'pointer',
    background: active ? '#ffd700' : '#1f2937',
    color: active ? '#000' : '#9ca3af', fontWeight: '600', fontSize: '14px',
    marginRight: '8px',
  });

  const thStyle = {
    padding: '12px 16px', background: '#1f2937', color: '#ffd700',
    textAlign: 'left', fontSize: '12px', fontWeight: '600',
    textTransform: 'uppercase', letterSpacing: '0.05em',
  };

  const tdStyle = {
    padding: '12px 16px', borderBottom: '1px solid #1f2937',
    fontSize: '13px', color: '#d1d5db',
  };

  const statusColor = (s) => ({
    pending: { bg: '#451a03', border: '#b45309', color: '#fcd34d' },
    approved: { bg: '#064e3b', border: '#059669', color: '#6ee7b7' },
    rejected: { bg: '#450a0a', border: '#991b1b', color: '#fca5a5' },
  }[s] || {});

  const pendingWithdrawals = withdrawals.filter(w => w.status === 'pending').length;

  return (
    <div style={{ minHeight: '100vh', background: '#0a0a1a', padding: '24px 16px', color: '#fff' }}>
      <div style={{ maxWidth: '960px', margin: '0 auto' }}>

        {/* Header */}
        <div style={{ marginBottom: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h1 style={{ color: '#ffd700', fontSize: '26px', fontWeight: '700' }}>⚙️ Admin Panel</h1>
            <p style={{ color: '#6b7280', fontSize: '13px', marginTop: '4px' }}>Manage users, balances and withdrawals</p>
          </div>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            {[
              { label: 'Total Users', value: users.length, color: '#818cf8' },
              { label: 'Pending Withdrawals', value: pendingWithdrawals, color: '#fbbf24' },
            ].map(s => (
              <div key={s.label} style={{
                background: '#111827', border: '1px solid #1f2937', borderRadius: '10px',
                padding: '10px 18px', textAlign: 'center',
              }}>
                <div style={{ color: s.color, fontWeight: '700', fontSize: '20px' }}>{s.value}</div>
                <div style={{ color: '#6b7280', fontSize: '11px' }}>{s.label}</div>
              </div>
            ))}
          </div>
        </div>

        {msg && (
          <div style={{
            background: '#064e3b', border: '1px solid #059669', borderRadius: '8px',
            padding: '10px 16px', color: '#6ee7b7', fontSize: '13px', marginBottom: '16px',
          }}>
            {msg}
          </div>
        )}

        {/* Tabs */}
        <div style={{ marginBottom: '20px' }}>
          <button style={tabStyle(tab === 'users')} onClick={() => setTab('users')}>
            👥 Users ({users.length})
          </button>
          <button style={tabStyle(tab === 'withdrawals')} onClick={() => setTab('withdrawals')}>
            💸 Withdrawals {pendingWithdrawals > 0 && `(${pendingWithdrawals} pending)`}
          </button>
        </div>

        {loading && <p style={{ color: '#6b7280', textAlign: 'center', padding: '40px' }}>Loading...</p>}

        {/* Users Table */}
        {!loading && tab === 'users' && (
          <div style={{ background: '#111827', border: '1px solid #1f2937', borderRadius: '16px', overflow: 'hidden' }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr>
                    <th style={thStyle}>Name</th>
                    <th style={thStyle}>Email</th>
                    <th style={thStyle}>Wallet (₹)</th>
                    <th style={thStyle}>Total Deposited</th>
                    <th style={thStyle}>Joined</th>
                    <th style={thStyle}>Adjust Balance</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map(u => (
                    <tr key={u._id}>
                      <td style={tdStyle}>{u.name}</td>
                      <td style={{ ...tdStyle, color: '#9ca3af' }}>{u.email}</td>
                      <td style={{ ...tdStyle, color: '#34d399', fontWeight: '700' }}>₹{Number(u.wallet).toFixed(2)}</td>
                      <td style={{ ...tdStyle, color: '#9ca3af' }}>₹{Number(u.totalDeposited).toFixed(2)}</td>
                      <td style={{ ...tdStyle, color: '#6b7280', fontSize: '12px' }}>
                        {new Date(u.createdAt).toLocaleDateString()}
                      </td>
                      <td style={tdStyle}>
                        <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                          <input
                            type="number"
                            placeholder="New balance"
                            value={editBalance[u._id] || ''}
                            onChange={e => setEditBalance(p => ({ ...p, [u._id]: e.target.value }))}
                            style={{
                              padding: '6px 10px', borderRadius: '6px', border: '1px solid #374151',
                              background: '#0f172a', color: '#fff', width: '110px', fontSize: '13px',
                            }}
                          />
                          <button onClick={() => updateBalance(u._id)} style={{
                            padding: '6px 12px', borderRadius: '6px', border: 'none',
                            background: '#2563eb', color: '#fff', cursor: 'pointer', fontSize: '12px', fontWeight: '600',
                          }}>
                            Set
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {users.length === 0 && (
                    <tr><td colSpan="6" style={{ ...tdStyle, textAlign: 'center', color: '#6b7280', padding: '32px' }}>No users found</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Withdrawals Table */}
        {!loading && tab === 'withdrawals' && (
          <div style={{ background: '#111827', border: '1px solid #1f2937', borderRadius: '16px', overflow: 'hidden' }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr>
                    <th style={thStyle}>User</th>
                    <th style={thStyle}>Email</th>
                    <th style={thStyle}>Amount</th>
                    <th style={thStyle}>UPI ID</th>
                    <th style={thStyle}>Date</th>
                    <th style={thStyle}>Status</th>
                    <th style={thStyle}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {withdrawals.map(w => {
                    const sc = statusColor(w.status);
                    return (
                      <tr key={w._id}>
                        <td style={tdStyle}>{w.user?.name || 'N/A'}</td>
                        <td style={{ ...tdStyle, color: '#9ca3af' }}>{w.user?.email || 'N/A'}</td>
                        <td style={{ ...tdStyle, color: '#fbbf24', fontWeight: '700' }}>₹{w.amount}</td>
                        <td style={{ ...tdStyle, color: '#9ca3af' }}>{w.upiId || '—'}</td>
                        <td style={{ ...tdStyle, color: '#6b7280', fontSize: '12px' }}>
                          {new Date(w.createdAt).toLocaleDateString()}
                        </td>
                        <td style={tdStyle}>
                          <span style={{
                            padding: '3px 10px', borderRadius: '999px', fontSize: '12px', fontWeight: '600',
                            background: sc.bg, border: `1px solid ${sc.border}`, color: sc.color,
                          }}>
                            {w.status}
                          </span>
                        </td>
                        <td style={tdStyle}>
                          {w.status === 'pending' && (
                            <div style={{ display: 'flex', gap: '6px' }}>
                              <button onClick={() => handleWithdrawal(w._id, 'approved')} style={{
                                padding: '5px 12px', borderRadius: '6px', border: 'none',
                                background: '#059669', color: '#fff', cursor: 'pointer', fontSize: '12px', fontWeight: '600',
                              }}>
                                Approve
                              </button>
                              <button onClick={() => handleWithdrawal(w._id, 'rejected')} style={{
                                padding: '5px 12px', borderRadius: '6px', border: 'none',
                                background: '#dc2626', color: '#fff', cursor: 'pointer', fontSize: '12px', fontWeight: '600',
                              }}>
                                Reject
                              </button>
                            </div>
                          )}
                          {w.status !== 'pending' && <span style={{ color: '#6b7280', fontSize: '12px' }}>Processed</span>}
                        </td>
                      </tr>
                    );
                  })}
                  {withdrawals.length === 0 && (
                    <tr><td colSpan="7" style={{ ...tdStyle, textAlign: 'center', color: '#6b7280', padding: '32px' }}>No withdrawal requests</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
