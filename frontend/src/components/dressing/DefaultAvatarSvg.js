function DefaultAvatarSvg({ className = "" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 220 520"
      role="img"
      aria-label="Standing mannequin avatar"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="mannequinBody" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e4d3cd" />
          <stop offset="100%" stopColor="#c8b1a9" />
        </linearGradient>
        <linearGradient id="mannequinShade" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f5e8e2" stopOpacity="0.94" />
          <stop offset="100%" stopColor="#b79b92" stopOpacity="0.7" />
        </linearGradient>
      </defs>

      <ellipse cx="110" cy="498" rx="64" ry="14" fill="#d8c6c0" opacity="0.45" />
      <rect x="105" y="410" width="10" height="80" rx="5" fill="#cfbeb8" />

      <ellipse cx="110" cy="66" rx="34" ry="38" fill="url(#mannequinBody)" />
      <path
        d="M74 130c0-19 16-34 36-34h0c20 0 36 15 36 34v26c0 16-13 29-29 29h-14c-16 0-29-13-29-29v-26z"
        fill="url(#mannequinBody)"
      />
      <path
        d="M67 176c0-16 13-28 28-28h30c15 0 28 12 28 28v89c0 35-28 63-63 63h0c-35 0-63-28-63-63v-89c0-16 13-28 28-28h12z"
        fill="url(#mannequinBody)"
      />
      <path d="M57 178c-13 13-18 32-14 50l16 71c2 11 12 18 22 16h0c11-2 18-13 15-24l-14-67" fill="url(#mannequinBody)" />
      <path d="M163 178c13 13 18 32 14 50l-16 71c-2 11-12 18-22 16h0c-11-2-18-13-15-24l14-67" fill="url(#mannequinBody)" />
      <path d="M93 326h34l14 95c1 10-7 19-17 19h0c-8 0-14-5-16-13l-7-42-7 42c-2 8-8 13-16 13h0c-10 0-18-9-17-19l12-95z" fill="url(#mannequinBody)" />

      <path
        d="M74 130c0-19 16-34 36-34h0c20 0 36 15 36 34v26c0 16-13 29-29 29h-14c-16 0-29-13-29-29v-26z"
        fill="url(#mannequinShade)"
        opacity="0.42"
      />
      <path d="M67 176c0-16 13-28 28-28h30c15 0 28 12 28 28v89c0 35-28 63-63 63h0c-35 0-63-28-63-63v-89c0-16 13-28 28-28h12z" fill="url(#mannequinShade)" opacity="0.28" />
    </svg>
  );
}

export default DefaultAvatarSvg;
