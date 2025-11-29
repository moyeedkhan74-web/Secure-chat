// App.js
// Minimal React app (no Tailwind). Persistent dark mode, mock sign-in,
// deterministic uid + assignedId from email, copy-to-clipboard, and demo chat.

import React, { useEffect, useMemo, useState, useCallback } from 'react';
import './App.css';

/* ---------- Dark Mode ---------- */
function useDarkMode() {
  const getInitial = () => {
    try {
      const saved = localStorage.getItem('theme');
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {}
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  };
  const [theme, setTheme] = useState(getInitial);

  useEffect(() => {
    try { localStorage.setItem('theme', theme); } catch {}
    const r = document.documentElement;
    if (theme === 'dark') r.classList.add('dark'); else r.classList.remove('dark');
  }, [theme]);

  const toggle = useCallback(() => setTheme((t) => (t === 'dark' ? 'light' : 'dark')), []);
  return { theme, toggle };
}

function ThemeToggle({ theme, onToggle }) {
  return (
    <button className="btn small" onClick={onToggle} type="button">
      {theme === 'dark' ? '☀️ Light' : '🌙 Dark'}
    </button>
  );
}

/* ---------- Helpers ---------- */
function hash32(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function uidFromEmail(email) {
  const e = (email || '').trim().toLowerCase();
  return 'user_' + hash32(e).toString(36);
}
function assignedIdFromEmail(email) {
  const e = (email || '').trim().toLowerCase();
  const local = (e.split('@')[0] || 'user').replace(/[^a-z0-9]/gi, '').slice(0, 12) || 'user';
  const h = hash32(e).toString(16).padStart(8, '0');
  return `sc_${local}_${h.slice(0, 6)}`;
}
function isEmail(v) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v || '');
}
async function copyText(text) {
  try {
    if (navigator.clipboard && (location.protocol === 'https:' || ['localhost','127.0.0.1'].includes(location.hostname))) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {}
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.focus(); ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

/* ---------- Mock Auth (persistent) ---------- */
const mockAuth = {
  get currentUser() {
    try { return JSON.parse(localStorage.getItem('mock_user') || 'null'); } catch { return null; }
  },
  set currentUser(v) {
    if (!v) localStorage.removeItem('mock_user');
    else localStorage.setItem('mock_user', JSON.stringify(v));
  },
  signIn(email) {
    const e = (email || '').trim().toLowerCase();
    const user = {
      uid: uidFromEmail(e),
      email: e,
      displayName: e.split('@')[0],
      assignedId: assignedIdFromEmail(e),
    };
    this.currentUser = user;
    return user;
  },
  signOut() { this.currentUser = null; },
};

/* ---------- Screens ---------- */
function Login({ onLogin, theme, toggle }) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const submit = () => {
    setError('');
    if (!isEmail(email)) { setError('Please enter a valid email'); return; }
    const u = mockAuth.signIn(email);
    onLogin(u);
  };
  return (
    <div className="center">
      <div className="panel" style={{ maxWidth: 420, width: '100%' }}>
        <div style={{ textAlign: 'right', marginBottom: 8 }}>
          <ThemeToggle theme={theme} onToggle={toggle} />
        </div>
        <h2 style={{ marginTop: 0 }}>SecureChat (mock)</h2>
        <p className="label">Enter any email to sign in</p>
        {error && <div style={{ color: '#ef4444', fontSize: 14, marginBottom: 6 }}>{error}</div>}
        <div className="stack">
          <input
            className="input"
            placeholder="you@example.com"
            value={email}
            onChange={e => setEmail(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && submit()}
          />
          <button className="btn primary" onClick={submit} type="button">Sign In</button>
        </div>
      </div>
    </div>
  );
}

function Dashboard({ user, onOpenChat, onLogout, onCopyId, theme, toggle }) {
  return (
    <>
      <div className="header">
        <div className="header-inner">
          <strong>💬 SecureChat</strong>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div className="badge">ID: <code>{user.assignedId}</code> <button onClick={onCopyId} className="btn small" type="button">Copy</button></div>
            <ThemeToggle theme={theme} onToggle={toggle} />
            <span className="badge" title={user.uid}>{user.displayName}</span>
            <button className="btn" onClick={onLogout} type="button">Logout</button>
          </div>
        </div>
      </div>

      <div className="container">
        <div className="panel stack">
          <h3 style={{ margin: 0 }}>Your Profile</h3>
          <div className="row">
            <div className="col">
              <div className="label">Email</div>
              <div className="value">{user.email}</div>
            </div>
            <div className="col">
              <div className="label">Assigned ID</div>
              <div className="value"><code>{user.assignedId}</code></div>
            </div>
          </div>
        </div>

        <div className="panel">
          <h3 style={{ marginTop: 0 }}>Demo Chat</h3>
          <p className="label">Open a simple chat UI to test the layout.</p>
          <button className="btn primary" onClick={onOpenChat} type="button">Open Chat</button>
        </div>
      </div>
    </>
  );
}

function Bubble({ text, own }) {
  const style = {
    maxWidth: '70%',
    padding: '10px 12px',
    borderRadius: 16,
    boxShadow: '0 10px 20px rgba(0,0,0,.08)',
    background: own ? '#2563eb' : '#e5e7eb',
    color: own ? '#fff' : '#111827',
    marginBottom: 10,
    borderTopRightRadius: own ? 4 : 16,
    borderTopLeftRadius: own ? 16 : 4,
  };
  return (
    <div style={{ display: 'flex', justifyContent: own ? 'flex-end' : 'flex-start' }}>
      <div style={style}>{text}</div>
    </div>
  );
}

function Chat({ onBack }) {
  const [msgs, setMsgs] = useState([
    { id: 1, text: 'Hello 👋', own: false },
    { id: 2, text: 'Hi! Dark mode works too.', own: true },
  ]);
  const [text, setText] = useState('');
  const send = () => {
    const t = text.trim();
    if (!t) return;
    setMsgs((m) => [...m, { id: Date.now(), text: t, own: true }]);
    setText('');
  };
  return (
    <div className="container">
      <div className="panel" style={{ marginTop: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
          <button className="btn" onClick={onBack} type="button">← Back</button>
          <strong>Demo Chat</strong>
        </div>

        <div style={{ minHeight: 280, padding: 4 }}>
          {msgs.map(m => <Bubble key={m.id} text={m.text} own={m.own} />)}
        </div>

        <div className="row" style={{ marginTop: 10 }}>
          <input
            className="input"
            placeholder="Type a message…"
            value={text}
            onChange={e => setText(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && send()}
          />
          <button className="btn primary" onClick={send} type="button">Send</button>
        </div>
      </div>
    </div>
  );
}

/* ---------- Main App ---------- */
export default function App() {
  const { theme, toggle } = useDarkMode();
  const [user, setUser] = useState(() => mockAuth.currentUser);
  const [page, setPage] = useState(user ? 'dashboard' : 'login'); // login | dashboard | chat
  const [toast, setToast] = useState('');

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 1200);
    return () => clearTimeout(t);
  }, [toast]);

  const handleLogin = (u) => {
    setUser(u);
    setPage('dashboard');
    setToast('Signed in');
  };

  const handleLogout = () => {
    mockAuth.signOut();
    setUser(null);
    setPage('login');
    setToast('Signed out');
  };

  const copyId = async () => {
    if (!user?.assignedId) return;
    setToast((await copyText(user.assignedId)) ? 'ID copied' : 'Copy failed');
  };

  return (
    <div className={theme === 'dark' ? 'dark' : ''}>
      {toast && <div className="toast">{toast}</div>}

      {page === 'login' && (
        <Login onLogin={handleLogin} theme={theme} toggle={toggle} />
      )}

      {page === 'dashboard' && user && (
        <Dashboard
          user={user}
          onOpenChat={() => setPage('chat')}
          onLogout={handleLogout}
          onCopyId={copyId}
          theme={theme}
          toggle={toggle}
        />
      )}

      {page === 'chat' && (
        <Chat onBack={() => setPage('dashboard')} />
      )}
    </div>
  );
}