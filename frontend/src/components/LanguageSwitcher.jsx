import React, { useState, useRef, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext';

const LanguageSwitcher = () => {
  const { language, changeLanguage } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (lang) => {
    changeLanguage(lang);
    setIsOpen(false);
  };

  return (
    <div ref={dropdownRef} style={{ position: 'relative', display: 'inline-flex' }}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        style={{
          display: 'flex', alignItems: 'center', gap: '0.3rem',
          background: 'transparent', border: '1px solid var(--border-color)',
          cursor: 'pointer', padding: '0.3rem 0.55rem', borderRadius: 'var(--radius-md)',
          fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)',
          transition: 'all 0.2s', whiteSpace: 'nowrap'
        }}
      >
        <span style={{ fontSize: '0.85rem', lineHeight: 1 }}>{language === 'tr' ? '🇹🇷' : '🇬🇧'}</span>
        <span style={{ textTransform: 'uppercase', letterSpacing: '0.03em' }}>{language}</span>
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ transform: isOpen ? 'rotate(180deg)' : 'rotate(0)', transition: 'transform 0.2s', opacity: 0.5 }}><polyline points="6 9 12 15 18 9"></polyline></svg>
      </button>

      {isOpen && (
        <div style={{
          position: 'absolute', top: 'calc(100% + 6px)', right: '0',
          background: '#ffffff', border: '1px solid var(--border-color)',
          borderRadius: 'var(--radius-md)', boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
          minWidth: '130px', zIndex: 200, overflow: 'hidden', padding: '4px'
        }}>
          {[
            { code: 'tr', flag: '🇹🇷', label: 'Türkçe' },
            { code: 'en', flag: '🇬🇧', label: 'English' },
          ].map(({ code, flag, label }) => (
            <button
              key={code}
              onClick={() => handleSelect(code)}
              style={{
                display: 'flex', alignItems: 'center', gap: '0.5rem', width: '100%',
                padding: '0.45rem 0.65rem', border: 'none',
                background: language === code ? 'var(--accent-subtle)' : 'transparent',
                color: language === code ? 'var(--accent-color)' : 'var(--text-secondary)',
                cursor: 'pointer', fontSize: '0.82rem', fontWeight: language === code ? 600 : 500,
                textAlign: 'left', borderRadius: '6px', transition: 'background 0.15s'
              }}
            >
              <span style={{ fontSize: '1.1rem', lineHeight: 1 }}>{flag}</span>
              {label}
              {language === code && (
                <svg style={{ marginLeft: 'auto' }} width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default LanguageSwitcher;
