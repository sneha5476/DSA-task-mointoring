import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import ThemeToggle from '../../components/common/ThemeToggle';
import './LandingPage.css';

/* ── Bar chart mini-component ──────────────────────── */
const bars = [40, 65, 50, 80, 60, 90, 75];
function MiniChart() {
  const [animate, setAnimate] = useState(false);
  useEffect(() => { const t = setTimeout(() => setAnimate(true), 600); return () => clearTimeout(t); }, []);
  return (
    <div className="lp-chart">
      {bars.map((h, i) => (
        <div key={i} className="lp-bar-wrap">
          <div
            className="lp-bar"
            style={{ height: animate ? `${h}%` : '0%', transitionDelay: `${i * 80}ms` }}
          />
        </div>
      ))}
    </div>
  );
}

/* ── Feature card data ─────────────────────────────── */
const features = [
  {
    icon: '🧩',
    title: 'DSA Problem Management',
    desc: 'Organize and navigate problems by data structure, algorithm type, and difficulty level.',
    color: '#4f6ef7',
  },
  {
    icon: '📋',
    title: 'Task Assignment',
    desc: 'Automatically assigns specific problems for daily or weekly practice sessions.',
    color: '#7c5cfc',
  },
  {
    icon: '📈',
    title: 'Progress Tracking',
    desc: 'Visualize your improvement over time with detailed charts and breakdowns.',
    color: '#06b6d4',
  },
  {
    icon: '✅',
    title: 'Completion Tracking',
    desc: 'Maintains a comprehensive log of solved problems and real-time status for flexible review.',
    color: '#10b981',
  },
  {
    icon: '🔍',
    title: 'Performance Monitoring',
    desc: 'Analyze time complexity and evaluate your performance for each submitted solution.',
    color: '#f59e0b',
  },
  {
    icon: '🌐',
    title: 'Community Learning',
    desc: 'Share approaches and learn from peers in a focused, high-signal environment.',
    color: '#ef4444',
  },
];

/* ── Main Component ────────────────────────────────── */
export default function LandingPage() {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const scrollTo = (id) => {
    setMenuOpen(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="lp-root">

      {/* ── NAVBAR ── */}
      <nav className={`lp-nav ${scrolled ? 'lp-nav--scrolled' : ''}`}>
        <div className="lp-container lp-nav-inner">
          {/* Brand */}
          <a className="lp-brand" onClick={() => scrollTo('hero')}>
            <span className="lp-brand-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                <rect x="3" y="3" width="8" height="8" rx="2" fill="white" opacity=".9"/>
                <rect x="13" y="3" width="8" height="8" rx="2" fill="white" opacity=".6"/>
                <rect x="3" y="13" width="8" height="8" rx="2" fill="white" opacity=".6"/>
                <rect x="13" y="13" width="8" height="8" rx="2" fill="white" opacity=".9"/>
              </svg>
            </span>
            TaskMonitor
          </a>

          {/* Desktop nav links */}
          <ul className="lp-nav-links">
            <li><a className="lp-nav-link active" onClick={() => scrollTo('hero')}>Home</a></li>
            <li><a className="lp-nav-link" onClick={() => scrollTo('features')}>Features</a></li>
            <li><a className="lp-nav-link" onClick={() => navigate('/login')}>Your Cases</a></li>
          </ul>

          <div className="lp-nav-actions">
            <button className="lp-btn-primary lp-nav-cta" onClick={() => navigate('/login')}>
              Join Community
            </button>
            <ThemeToggle />
          </div>

          {/* Hamburger */}
          <button className="lp-hamburger" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle menu">
            <span className={menuOpen ? 'open' : ''}></span>
            <span className={menuOpen ? 'open' : ''}></span>
            <span className={menuOpen ? 'open' : ''}></span>
          </button>
        </div>

        {/* Mobile menu */}
        <div className={`lp-mobile-menu ${menuOpen ? 'lp-mobile-menu--open' : ''}`}>
          <a onClick={() => scrollTo('hero')}>Home</a>
          <a onClick={() => scrollTo('features')}>Features</a>
          <a onClick={() => { navigate('/login'); setMenuOpen(false); }}>Your Cases</a>
          <button className="lp-btn-primary" onClick={() => navigate('/login')}>Join Community</button>
        </div>
      </nav>

      {/* ── HERO ── */}
      <section id="hero" className="lp-hero">
        <div className="lp-container lp-hero-inner">

          {/* Left copy */}
          <div className="lp-hero-copy">
            <span className="lp-badge">✦ Trusted by 1000+ Students</span>

            <h1 className="lp-hero-title">
              Track. Solve.{' '}
              <span className="lp-hero-title--accent">Progress.</span>
            </h1>

            <p className="lp-hero-sub">
              A smarter way to manage your DSA journey and stay
              consistent. Task Monitor helps you plan problems, track
              your progress, and build momentum from a distraction-free
              environment.
            </p>

            <div className="lp-hero-actions">
              <button className="lp-btn-primary lp-btn-lg" onClick={() => navigate('/login')}>
                Join Community
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M5 12h14M12 5l7 7-7 7"/>
                </svg>
              </button>
              <button className="lp-btn-outline lp-btn-lg" onClick={() => scrollTo('features')}>
                Explore Features
              </button>
            </div>
          </div>

          {/* Right card */}
          <div className="lp-hero-card-wrap">
            <div className="lp-daily-card">
              <div className="lp-daily-header">
                <span className="lp-daily-title">Daily Progress</span>
                <span className="lp-daily-badge">Today</span>
              </div>

              <div className="lp-task-item">
                <div className="lp-task-dot lp-task-dot--blue"></div>
                <div className="lp-task-info">
                  <div className="lp-task-name">Dynamic Programming</div>
                  <div className="lp-task-sub">Fibonacci Variants · 4 tasks</div>
                </div>
                <div className="lp-task-check">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <path d="M20 6L9 17l-5-5"/>
                  </svg>
                </div>
              </div>

              <div className="lp-task-item">
                <div className="lp-task-dot lp-task-dot--purple"></div>
                <div className="lp-task-info">
                  <div className="lp-task-name">Graph Theory</div>
                  <div className="lp-task-sub">BFS / DFS · 3 tasks</div>
                </div>
                <div className="lp-task-check lp-task-check--pending">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <circle cx="12" cy="12" r="10"/>
                    <path d="M12 8v4l3 3"/>
                  </svg>
                </div>
              </div>

              {/* Mini dark stats panel */}
              <div className="lp-daily-stats">
                <div className="lp-daily-stat-row">
                  <span className="lp-daily-stat-label">Weekly Goal</span>
                  <span className="lp-daily-stat-val">7 / 10</span>
                </div>
                <div className="lp-progress-bar-wrap">
                  <div className="lp-progress-bar" style={{ width: '70%' }}></div>
                </div>
                <div className="lp-daily-chart-label">This week activity</div>
                <MiniChart />
              </div>
            </div>

            {/* floating accent blobs */}
            <div className="lp-blob lp-blob--1"></div>
            <div className="lp-blob lp-blob--2"></div>
          </div>
        </div>
      </section>

      {/* ── FEATURES ── */}
      <section id="features" className="lp-features">
        <div className="lp-container">
          <div className="lp-section-head">
            <h2 className="lp-section-title">Professional Grade Features</h2>
            <p className="lp-section-sub">
              Everything you need to maintain candidates and track their objective,
              practice, too.
            </p>
          </div>

          <div className="lp-features-grid">
            {features.map((f, i) => (
              <div key={i} className="lp-feature-card" style={{ '--accent': f.color }}>
                <div className="lp-feature-icon" style={{ background: `${f.color}18`, color: f.color }}>
                  {f.icon}
                </div>
                <h3 className="lp-feature-title">{f.title}</h3>
                <p className="lp-feature-desc">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer id="footer" className="lp-footer">
        <div className="lp-container lp-footer-inner">

          {/* Brand col */}
          <div className="lp-footer-brand">
            <a className="lp-brand lp-brand--white" onClick={() => scrollTo('hero')}>
              <span className="lp-brand-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <rect x="3" y="3" width="8" height="8" rx="2" fill="white" opacity=".9"/>
                  <rect x="13" y="3" width="8" height="8" rx="2" fill="white" opacity=".6"/>
                  <rect x="3" y="13" width="8" height="8" rx="2" fill="white" opacity=".6"/>
                  <rect x="13" y="13" width="8" height="8" rx="2" fill="white" opacity=".9"/>
                </svg>
              </span>
              TaskMonitor
            </a>
            <p className="lp-footer-tagline">
              Your professional DSA practice and progress monitoring platform.
            </p>
          </div>

          {/* Product links */}
          <div className="lp-footer-col">
            <div className="lp-footer-col-title">Product</div>
            <a className="lp-footer-link" onClick={() => scrollTo('features')}>Features</a>
            <a className="lp-footer-link" onClick={() => navigate('/login')}>Login</a>
            <a className="lp-footer-link" onClick={() => navigate('/register')}>Register</a>
          </div>

          {/* Community links */}
          <div className="lp-footer-col">
            <div className="lp-footer-col-title">Community</div>
            <a className="lp-footer-link" onClick={() => navigate('/login')}>Join Us</a>
            <a className="lp-footer-link" onClick={() => scrollTo('features')}>Help</a>
            <a className="lp-footer-link" onClick={() => scrollTo('features')}>Guides</a>
            <a className="lp-footer-link" onClick={() => scrollTo('features')}>FAQ</a>
          </div>
        </div>

        <div className="lp-footer-bottom">
          <div className="lp-container">
            <span>© 2026 TaskMonitor. All rights reserved.</span>
            <span>Built for DSA learners 🚀</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
