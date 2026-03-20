import React from 'react';
import { useAuth } from '../context/AuthContext';
import { LogOut, User } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';

const Header = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  if (!user) return null;

  return (
    <header className="glass-header" style={{ padding: '1rem 2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <div onClick={() => navigate('/')} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }} title="Go to Dashboard">
        <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'var(--primary)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '1.2rem' }}>
          HR
        </div>
        <h1 style={{ fontSize: '1.25rem', fontWeight: '600', margin: 0 }}>Smart Attendance</h1>
      </div>
      
      <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <div style={{ background: 'rgba(255,255,255,0.1)', padding: '0.5rem', borderRadius: '50%' }}>
            <User size={18} />
          </div>
          <span style={{ fontWeight: '500' }}>{user.user_metadata?.full_name || user.email}</span>
        </div>
        
        {user.email === 'shaikmdsaif7@gmail.com' && (
          <button className="btn btn-outline" onClick={() => navigate(location.pathname === '/admin' ? '/' : '/admin')} style={{ padding: '0.5rem 1rem' }}>
            {location.pathname === '/admin' ? 'Back Home' : 'Admin Panel'}
          </button>
        )}

        <button className="btn btn-outline" onClick={handleLogout} style={{ padding: '0.5rem 1rem' }}>
          <LogOut size={16} /> Logout
        </button>
      </div>
    </header>
  );
};

export default Header;
