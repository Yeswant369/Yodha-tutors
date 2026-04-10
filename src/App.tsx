import { BrowserRouter as Router, Routes, Route, Link, useNavigate } from 'react-router-dom';
import { useAuth } from './hooks/useAuth';
import { Toaster } from '@/components/ui/sonner';
import { LogIn, LayoutDashboard, ShieldCheck, LogOut, Sun, Moon, MapPin } from 'lucide-react';
import { auth } from './firebase';
import { signOut, signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import LandingPage from './pages/LandingPage';
import OwnerDashboard from './pages/OwnerDashboard';
import StudentDashboard from './pages/StudentDashboard';
import AdminPortal from './pages/AdminPortal';
import { motion } from 'motion/react';
import { useState, useEffect } from 'react';

function useTheme() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    return (localStorage.getItem('theme') as 'dark' | 'light') || 'dark';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggle = () => setTheme(t => (t === 'dark' ? 'light' : 'dark'));
  return { theme, toggle };
}

function Navbar() {
  const { profile, loading } = useAuth();
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();

  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error('Login error:', error);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    navigate('/');
  };

  const isLight = theme === 'light';

  return (
    <nav
      style={{
        borderBottom: `1px solid ${isLight ? '#e4e4e7' : '#27272a'}`,
        background: isLight ? '#ffffff' : '#09090b',
      }}
      className="sticky top-0 z-50"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">

          {/* Brand */}
          <Link to="/" className="flex items-center">
            <span
              className="text-xl font-bold tracking-tight"
              style={{ color: isLight ? '#18181b' : '#fafafa' }}
            >
              YODHA <span className="text-orange-500">TUTORS</span>
            </span>
          </Link>

          {/* Right side */}
          <div className="flex items-center gap-3">

            {/* Theme toggle */}
            <button
              onClick={toggle}
              aria-label="Toggle theme"
              style={{
                width: 36,
                height: 36,
                borderRadius: 8,
                border: `1px solid ${isLight ? '#e4e4e7' : '#3f3f46'}`,
                background: 'transparent',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                color: isLight ? '#71717a' : '#a1a1aa',
                transition: 'border-color 0.15s, color 0.15s',
              }}
            >
              {isLight ? <Moon size={15} /> : <Sun size={15} />}
            </button>

            {!loading && (
              <>
                {profile ? (
                  <div className="flex items-center gap-3">
                    {profile.role === 'owner' && (
                      <Link to="/owner">
                        <button
                          className="navbar-btn"
                          style={{ color: isLight ? '#52525b' : '#a1a1aa' }}
                        >
                          <LayoutDashboard size={15} />
                          <span>Dashboard</span>
                        </button>
                      </Link>
                    )}
                    {profile.role === 'student' && (
                      <Link to="/student">
                        <button
                          className="navbar-btn"
                          style={{ color: isLight ? '#52525b' : '#a1a1aa' }}
                        >
                          <LayoutDashboard size={15} />
                          <span>My Apps</span>
                        </button>
                      </Link>
                    )}
                    {profile.role === 'admin' && (
                      <Link to="/admin">
                        <button
                          className="navbar-btn"
                          style={{ color: isLight ? '#52525b' : '#a1a1aa' }}
                        >
                          <ShieldCheck size={15} />
                          <span>Portal</span>
                        </button>
                      </Link>
                    )}

                    <div
                      style={{
                        borderLeft: `1px solid ${isLight ? '#e4e4e7' : '#27272a'}`,
                        paddingLeft: 12,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                      }}
                    >
                      <span
                        className="text-sm hidden sm:inline"
                        style={{ color: isLight ? '#71717a' : '#71717a' }}
                      >
                        {profile.displayName}
                      </span>
                      <button
                        onClick={handleLogout}
                        aria-label="Log out"
                        style={{
                          width: 32,
                          height: 32,
                          borderRadius: 6,
                          border: 'none',
                          background: 'transparent',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                          color: isLight ? '#a1a1aa' : '#a1a1aa',
                          transition: 'color 0.15s',
                        }}
                        onMouseEnter={e => (e.currentTarget.style.color = '#ef4444')}
                        onMouseLeave={e => (e.currentTarget.style.color = isLight ? '#a1a1aa' : '#a1a1aa')}
                      >
                        <LogOut size={16} />
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={handleLogin}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '7px 14px',
                      background: '#ea580c',
                      color: '#fff',
                      border: 'none',
                      borderRadius: 8,
                      fontSize: 13,
                      fontWeight: 600,
                      cursor: 'pointer',
                      fontFamily: 'inherit',
                      transition: 'background 0.15s',
                    }}
                    onMouseEnter={e => (e.currentTarget.style.background = '#c2410c')}
                    onMouseLeave={e => (e.currentTarget.style.background = '#ea580c')}
                  >
                    <LogIn size={14} />
                    Login
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      <style>{`
        .navbar-btn {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 6px 10px;
          border-radius: 7px;
          border: none;
          background: transparent;
          font-size: 13px;
          font-weight: 500;
          font-family: inherit;
          cursor: pointer;
          transition: background 0.15s, color 0.15s;
          text-decoration: none;
        }
        .navbar-btn:hover {
          background: rgba(128, 128, 128, 0.1);
        }
      `}</style>
    </nav>
  );
}

function Footer() {
  const isLight = document.documentElement.getAttribute('data-theme') === 'light';

  return (
    <footer
      style={{
        borderTop: `1px solid ${isLight ? '#e4e4e7' : '#27272a'}`,
        background: isLight ? '#ffffff' : '#09090b',
        padding: '40px 20px',
        marginTop: 'auto'
      }}
    >
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between gap-8">
        <div className="flex-1">
          <h3 className="text-xl font-bold tracking-tight mb-4">
            YODHA <span className="text-orange-500">TUTORS</span>
          </h3>
          <p className="text-zinc-500 text-sm max-w-xs mb-4">
            Professional home tutoring services for all subjects and boards. Personalized learning at your doorstep.
          </p>
        </div>
        <div className="flex-1">
          <h4 className="text-sm font-semibold mb-4 uppercase tracking-wider" style={{ color: isLight ? '#18181b' : '#fafafa' }}>Contact Us</h4>
          <div className="flex items-start gap-3 text-zinc-500 text-sm">
            <MapPin size={16} className="mt-0.5 shrink-0" />
            <address className="not-italic leading-relaxed">
              KRISHNA TOWERS, D. NO : 70-2-17,<br />
              Donka Rd, JD Nagar, Patamata,<br />
              Benz Circle, Vijayawada,<br />
              Andhra Pradesh 520010
            </address>
          </div>
        </div>
        <div className="flex-1">
          <h4 className="text-sm font-semibold mb-4 uppercase tracking-wider" style={{ color: isLight ? '#18181b' : '#fafafa' }}>Quick Links</h4>
          <ul className="text-sm text-zinc-500 space-y-2">
            <li><Link to="/" className="hover:text-orange-500 transition-colors">Find Tuitions</Link></li>
            <li><Link to="/owner" className="hover:text-orange-500 transition-colors">Tutor Dashboard</Link></li>
            <li><Link to="/admin" className="hover:text-orange-500 transition-colors">Admin Portal</Link></li>
          </ul>
        </div>
      </div>
      <div className="max-w-7xl mx-auto mt-12 pt-8 border-t border-zinc-200/5 dark:border-zinc-800 text-center text-xs text-zinc-600">
        &copy; {new Date().getFullYear()} Yodha Tutors. All rights reserved.
      </div>
    </footer>
  );
}

export default function App() {
  return (
    <Router>
      <div className="min-h-screen flex flex-col font-sans selection:bg-orange-500/30">
        <Navbar />
        <main className="flex-grow">
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/owner" element={<OwnerDashboard />} />
            <Route path="/student" element={<StudentDashboard />} />
            <Route path="/admin" element={<AdminPortal />} />
          </Routes>
        </main>
        <Footer />
        <Toaster theme="dark" position="bottom-right" />
      </div>
    </Router>
  );
}
