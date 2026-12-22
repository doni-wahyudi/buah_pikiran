import React, { useState, useEffect, useRef } from 'react';
import MascotIcon from './MascotIcon';

export default function Navbar({ currentPage, onNavigate }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const headerRef = useRef(null);

  const navItems = [
    { id: 'about', label: 'About Us' },
    { id: 'works', label: 'Our Works' },
    { id: 'articles', label: 'Articles' },
    { id: 'contact', label: 'Contact' }
  ];

  useEffect(() => {
    if (!menuOpen) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    const handleOutside = (e) => {
      if (headerRef.current && !headerRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('keydown', handleKey);
    document.addEventListener('mousedown', handleOutside);
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.removeEventListener('mousedown', handleOutside);
    };
  }, [menuOpen]);

  const handleLinkClick = (id) => {
    setMenuOpen(false);
    onNavigate(id);
  };

  return (
    <header ref={headerRef} style={{ position: 'sticky', top: '12px', zIndex: 100, paddingTop: '0.5rem' }}>
      <div className="container-custom">
        <div className="navbar-pill">
          {/* Stacked 2-Line Brand Logo: BUAH / PIKIRAN */}
          <button
            type="button"
            onClick={() => handleLinkClick('home')}
            aria-label="Buah Pikiran home"
            className="claw-focus-ring"
            style={{
              background: 'none',
              border: 'none',
              display: 'inline-flex',
              flexDirection: 'column',
              alignItems: 'flex-start',
              userSelect: 'none',
              lineHeight: 0.92,
              padding: '4px 2px',
              borderRadius: '8px'
            }}
          >
            <span
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '2px',
                fontFamily: 'var(--font-heading)',
                fontWeight: 900,
                fontSize: '0.98rem',
                letterSpacing: '-0.03em',
                color: '#4A2511'
              }}
            >
              <span>BUAH</span>
              <MascotIcon type="logo" size={16} />
            </span>
            <span
              style={{
                fontFamily: 'var(--font-heading)',
                fontWeight: 900,
                fontSize: '0.98rem',
                letterSpacing: '-0.03em',
                color: '#4A2511'
              }}
            >
              PIKIRAN
            </span>
          </button>

          {/* Desktop Navigation Links */}
          <nav className="navbar-links-desktop" aria-label="Main navigation">
            {navItems.map((item) => {
              const isActive = currentPage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleLinkClick(item.id)}
                  className="claw-focus-ring"
                  style={{
                    background: 'none',
                    border: 'none',
                    fontFamily: 'var(--font-heading)',
                    fontSize: '1.05rem',
                    fontWeight: isActive ? 900 : 700,
                    color: '#4A2511',
                    position: 'relative',
                    padding: '6px 4px',
                    borderRadius: '6px',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {item.label}
                  {isActive && (
                    <span
                      style={{
                        position: 'absolute',
                        bottom: '0px',
                        left: '4px',
                        right: '4px',
                        height: '2.5px',
                        backgroundColor: '#4A2511',
                        borderRadius: '9999px'
                      }}
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Mobile Labeled Menu Toggle Button (R-03 & R-39) */}
          <button
            type="button"
            className="navbar-mobile-trigger claw-focus-ring"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-panel"
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            <span>{menuOpen ? 'Close' : 'Menu'}</span>
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.8"
              strokeLinecap="round"
              aria-hidden="true"
            >
              {menuOpen ? (
                <>
                  <line x1="6" y1="6" x2="18" y2="18" />
                  <line x1="18" y1="6" x2="6" y2="18" />
                </>
              ) : (
                <>
                  <line x1="4" y1="7" x2="20" y2="7" />
                  <line x1="4" y1="12" x2="20" y2="12" />
                  <line x1="4" y1="17" x2="20" y2="17" />
                </>
              )}
            </svg>
          </button>
        </div>

        {/* Mobile Dropdown Navigation Panel */}
        {menuOpen && (
          <nav
            id="mobile-nav-panel"
            className="navbar-mobile-panel"
            aria-label="Mobile navigation"
          >
            {navItems.map((item) => {
              const isActive = currentPage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleLinkClick(item.id)}
                  className={`navbar-mobile-item claw-focus-ring ${isActive ? 'is-active' : ''}`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        )}
      </div>
    </header>
  );
}
