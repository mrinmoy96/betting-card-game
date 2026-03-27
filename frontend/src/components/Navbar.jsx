import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (!user) return null;

  return (
    <nav style={{
      background: '#111827',
      borderBottom: '1px solid #1f2937',
      padding: '0 24px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      height: '60px',
      position: 'sticky',
      top: 0,
      zIndex: 100,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <span style={{ color: '#ffd700', fontWeight: '700', fontSize: '20px', marginRight: '16px' }}>
          🃏 BetCards
        </span>
        <Link to="/game" style={{ color: '#9ca3af', textDecoration: 'none', padding: '6px 14px', borderRadius: '8px', fontSize: '14px', fontWeight: '500' }}
          onMouseEnter={e => e.target.style.color = '#fff'}
          onMouseLeave={e => e.target.style.color = '#9ca3af'}>
          Game
        </Link>
        <Link to="/wallet" style={{ color: '#9ca3af', textDecoration: 'none', padding: '6px 14px', borderRadius: '8px', fontSize: '14px', fontWeight: '500' }}
          onMouseEnter={e => e.target.style.color = '#fff'}
          onMouseLeave={e => e.target.style.color = '#9ca3af'}>
          Wallet
        </Link>
        {user.role === 'admin' && (
          <Link to="/admin" style={{ color: '#9ca3af', textDecoration: 'none', padding: '6px 14px', borderRadius: '8px', fontSize: '14px', fontWeight: '500' }}
            onMouseEnter={e => e.target.style.color = '#fff'}
            onMouseLeave={e => e.target.style.color = '#9ca3af'}>
            Admin
          </Link>
        )}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        <div style={{
          background: '#1f2937',
          border: '1px solid #374151',
          borderRadius: '8px',
          padding: '6px 14px',
          fontSize: '14px',
        }}>
          <span style={{ color: '#9ca3af' }}>Balance: </span>
          <span style={{ color: '#34d399', fontWeight: '700' }}>₹{Number(user?.wallet || 0).toFixed(2)}</span>
        </div>
        <span style={{ color: '#9ca3af', fontSize: '14px' }}>{user.name}</span>
        <button
          onClick={handleLogout}
          style={{
            background: '#dc2626',
            color: '#fff',
            border: 'none',
            padding: '7px 16px',
            borderRadius: '8px',
            cursor: 'pointer',
            fontSize: '13px',
            fontWeight: '600',
          }}>
          Logout
        </button>
      </div>
    </nav>
  );
}
