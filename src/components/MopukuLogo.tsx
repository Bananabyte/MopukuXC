import React from 'react';

interface LogoProps {
  className?: string;
}

const AcaraMascotPaths: React.FC = () => (
  <g>
    <path
      d="M 105 215 L 70 185 L 55 245 L 72 315 L 112 292 L 138 300 L 122 335 L 165 375 L 210 382 L 200 412 L 252 385 L 258 408 L 315 372 L 368 335 L 435 282 L 448 258 L 435 232 L 395 172 L 340 132 L 298 112 L 255 92 L 238 108 L 215 95 L 202 112 L 178 102 L 168 122 L 145 118 L 135 142 L 108 148 L 128 195 Z"
      fill="#FFFFFF"
      stroke="#FFFFFF"
      strokeWidth="18"
      strokeLinejoin="round"
    />
    <path
      d="M 105 215 L 70 185 L 55 245 L 72 315 L 112 292 L 138 300 L 122 335 L 165 375 L 210 382 L 200 412 L 252 385 L 258 408 L 315 372 L 368 335 L 435 282 L 448 258 L 435 232 L 395 172 L 340 132 L 298 112 L 255 92 L 238 108 L 215 95 L 202 112 L 178 102 L 168 122 L 145 118 L 135 142 L 108 148 L 128 195 Z"
      fill="#0D131D"
      stroke="#0D131D"
      strokeWidth="6"
      strokeLinejoin="round"
    />
    <polygon points="115,228 80,202 68,248 82,298 118,278" fill="#00B8D4" />
    <polygon
      points="135,192 122,155 145,152 152,130 175,134 185,114 208,124 220,108 242,120 256,105 292,125 322,145 255,142 195,158 155,188"
      fill="#00B8D4"
    />
    <polygon points="148,295 135,330 170,362 218,368 235,345 185,325" fill="#00B8D4" />
    <polygon points="228,362 214,396 254,372 262,392 296,358 265,345" fill="#00B8D4" />
    <polygon
      points="122,245 148,195 198,162 262,148 332,155 385,188 426,238 435,256 422,274 398,282 418,288 365,326 302,354 235,352 178,325 142,285 122,265"
      fill="#00B8D4"
    />
    <polygon
      points="142,285 178,325 235,352 302,354 365,326 418,288 355,315 295,332 232,330 175,302"
      fill="#00839B"
    />
    <polyline
      points="325,195 312,242 324,288 356,304"
      fill="none"
      stroke="#0D131D"
      strokeWidth="8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <polyline
      points="432,262 405,268 394,282"
      fill="none"
      stroke="#0D131D"
      strokeWidth="7"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <polygon
      points="212,242 268,255 256,288 218,282"
      fill="#00839B"
      stroke="#0D131D"
      strokeWidth="7"
      strokeLinejoin="round"
    />
    <polygon points="354,206 388,216 382,238 358,236" fill="#0D131D" />
    <polygon points="360,213 382,220 378,233 362,231" fill="#FFFFFF" />
    <circle cx="373" cy="223" r="4.5" fill="#0D131D" />
  </g>
);

export const MopukuIcon: React.FC<LogoProps> = ({ className = 'w-5 h-5' }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="42 78 422 346"
    className={className}
    aria-hidden="true"
  >
    <AcaraMascotPaths />
  </svg>
);

export const MopukuFullLogo: React.FC<LogoProps> = ({ className = 'w-64 h-auto' }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 680 560"
    className={className}
    role="img"
    aria-label="MopukuXC — AI Batch Image Outpainter"
  >
    <g transform="translate(155, 10) scale(0.72)">
      <AcaraMascotPaths />
    </g>
    <text
      x="340"
      y="455"
      textAnchor="middle"
      style={{
        fontFamily: "'Plus Jakarta Sans', 'Noto Sans', Arial, sans-serif",
        fontWeight: 800,
        fontSize: '86px',
        letterSpacing: '-1px',
      }}
    >
      <tspan fill="#FFFFFF">Mopuku</tspan>
      <tspan fill="#00B8D4">XC</tspan>
    </text>
    <text
      x="340"
      y="505"
      textAnchor="middle"
      fill="#2979FF"
      style={{
        fontFamily: "'JetBrains Mono', 'Noto Sans Mono', monospace",
        fontWeight: 500,
        fontSize: '24px',
        letterSpacing: '2px',
      }}
    >
      AI Batch Image Outpainter
    </text>
  </svg>
);
