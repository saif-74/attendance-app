import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LogIn, UserPlus } from 'lucide-react';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [isRegister, setIsRegister] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isRegister) {
        if (!name) throw new Error("Name is required");
        await register(email, password, name);
        // Supabase auto-logs in after signup if email confirmation isn't required.
        navigate('/');
      } else {
        await login(email, password);
        navigate('/');
      }
    } catch (err) {
      setError(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="glass-panel animate-fade-in" style={{ width: '100%', maxWidth: '400px', padding: '2.5rem', textAlign: 'center' }}>
      <div style={{ marginBottom: '2rem' }}>
        <div style={{ width: '64px', height: '64px', borderRadius: '16px', background: 'linear-gradient(135deg, var(--primary), var(--secondary))', margin: '0 auto 1rem auto', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: 'var(--shadow-glow)' }}>
          <LogIn size={32} color="white" />
        </div>
        <h2 style={{ fontSize: '1.75rem', fontWeight: '700', marginBottom: '0.5rem' }}>
          {isRegister ? 'Create Account' : 'Welcome Back'}
        </h2>
        <p style={{ color: 'var(--text-muted)' }}>Enter your credentials to continue</p>
      </div>

      <form onSubmit={handleSubmit} style={{ textAlign: 'left' }}>
        {error && <div style={{ background: 'rgba(239, 68, 68, 0.1)', color: 'var(--danger)', padding: '0.75rem', borderRadius: '8px', marginBottom: '1.5rem', fontSize: '0.875rem', border: '1px solid rgba(239, 68, 68, 0.2)' }}>{error}</div>}
        
        {isRegister && (
          <div className="input-group">
            <label>Full Name</label>
            <input type="text" className="input-field" value={name} onChange={e => setName(e.target.value)} required={isRegister} placeholder="John Doe" />
          </div>
        )}

        <div className="input-group">
          <label>Email Address</label>
          <input type="email" className="input-field" value={email} onChange={e => setEmail(e.target.value)} required placeholder="employee@company.com" />
        </div>

        <div className="input-group" style={{ marginBottom: '2rem' }}>
          <label>Password</label>
          <input type="password" className="input-field" value={password} onChange={e => setPassword(e.target.value)} required placeholder="••••••••" />
        </div>

        <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }} disabled={loading}>
          {loading ? 'Processing...' : (isRegister ? <><UserPlus size={18} /> Register</> : <><LogIn size={18} /> Sign In</>)}
        </button>
      </form>

      <div style={{ marginTop: '1.5rem', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
        {isRegister ? 'Already have an account? ' : 'Need an account? '}
        <button type="button" onClick={() => { setIsRegister(!isRegister); setError(''); }} style={{ background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer', fontWeight: '600', fontFamily: 'inherit' }}>
          {isRegister ? 'Sign In' : 'Register'}
        </button>
      </div>
    </div>
  );
};

export default Login;
