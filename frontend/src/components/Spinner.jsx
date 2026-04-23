import React from 'react';

const Spinner = ({ size = '1.5rem', style = {}, label }) => {
  return (
    <span
      style={{
        display: 'inline-flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: label ? '0.75rem' : 0,
        textDecoration: 'none',
        border: 'none',
        boxShadow: 'none',
        lineHeight: 1,
        ...style,
      }}
    >
      <span
        style={{
          display: 'inline-block',
          fontSize: size,
          lineHeight: 1,
          textDecoration: 'none',
          border: 'none',
          boxShadow: 'none',
          transformOrigin: '50% 50%',
          animation: 'footballSpin 0.8s linear infinite',
        }}
      >
        ⚽
      </span>

      {label && (
        <span
          style={{
            fontSize: '0.85rem',
            color: 'var(--text-muted)',
            fontWeight: 500,
            textDecoration: 'none',
            lineHeight: 1.2,
          }}
        >
          {label}
        </span>
      )}
    </span>
  );
};

export default Spinner;