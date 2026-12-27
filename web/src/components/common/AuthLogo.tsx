import React from 'react';

export const AuthLogo: React.FC = () => (
  <>
    <svg aria-hidden="true" className="auth-logo-filter" xmlns="http://www.w3.org/2000/svg">
      <filter id="netmedika-deep-teal-logo" colorInterpolationFilters="sRGB">
        <feColorMatrix type="matrix" values="0 0.04 0 0 0.0255 0 0.584 0 0 0.0506 0 0.228 0 0 0.2694 0 0 0 1 0" />
      </filter>
    </svg>
    <img src="/netmedika-auth-logo.png" alt="NetMedika" />
  </>
);
