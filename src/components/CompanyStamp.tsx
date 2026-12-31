import React from 'react';
import type { CompanyBranding, CompanyConfig } from '../types';

interface CompanyStampProps {
  config: CompanyConfig;
  branding: CompanyBranding;
  size?: number;
}

/**
 * Renders either the uploaded custom stamp image OR a sharp, authentic
 * generated circular Arabic corporate stamp SVG reflecting company info.
 */
export function CompanyStamp({ config, branding, size = 124 }: CompanyStampProps) {
  if (!branding.useGeneratedStamp && branding.stampDataUrl) {
    return (
      <img
        src={branding.stampDataUrl}
        alt="ختم الشركة الرسمي"
        referrerPolicy="no-referrer"
        style={{ width: size, height: size, objectFit: 'contain' }}
        className="select-none pointer-events-none"
      />
    );
  }

  const color = config.stampColor || '#0F172A';
  const companyName = (config.companyName || 'JAGUAR').slice(0, 28);
  const subtitle = (config.stampSubtitle || 'الإدارة المالية').slice(0, 22);
  const regLine = config.taxNumber
    ? `ض.ق: ${config.taxNumber.slice(0, 18)}`
    : config.commercialReg
      ? `س.ت: ${config.commercialReg.slice(0, 18)}`
      : config.city || 'معتمد';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 180 180"
      className="select-none pointer-events-none"
      style={{ transform: 'rotate(-8deg)', opacity: 0.88 }}
      role="img"
      aria-label={`ختم ${companyName}`}
    >
      <circle cx="90" cy="90" r="82" fill="none" stroke={color} strokeWidth="3.2" />
      <circle cx="90" cy="90" r="74" fill="none" stroke={color} strokeWidth="1.4" strokeDasharray="3 3" />
      <circle cx="90" cy="90" r="52" fill="none" stroke={color} strokeWidth="1.2" />

      <text
        x="90"
        y="36"
        textAnchor="middle"
        fill={color}
        fontSize="11"
        fontWeight="700"
        fontFamily="Cairo, Tajawal, sans-serif"
      >
        {subtitle}
      </text>

      <text
        x="90"
        y="83"
        textAnchor="middle"
        fill={color}
        fontSize={companyName.length > 18 ? '11.5' : '13.5'}
        fontWeight="800"
        fontFamily="Cairo, Tajawal, sans-serif"
      >
        {companyName.slice(0, 24)}
      </text>

      <line x1="50" y1="94" x2="130" y2="94" stroke={color} strokeWidth="1" />

      <text
        x="90"
        y="111"
        textAnchor="middle"
        fill={color}
        fontSize="11"
        fontWeight="600"
        fontFamily="IBM Plex Mono, Cairo, sans-serif"
      >
        JAGUAR
      </text>

      <text
        x="90"
        y="150"
        textAnchor="middle"
        fill={color}
        fontSize="10"
        fontWeight="600"
        fontFamily="IBM Plex Mono, Cairo, sans-serif"
      >
        {regLine}
      </text>
    </svg>
  );
}
