export function CheeseMark() {
  return (
    <svg viewBox="0 0 32 32" className="mark" aria-hidden="true">
      <path
        d="M9 22c1-9 8-14 14-14 1 5-1 8-1 12"
        fill="none"
        stroke="#f08a14"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path d="M12 18c2-4 5-6 8-6" fill="none" stroke="#ffe08a" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

export function BeaterMark() {
  return (
    <svg viewBox="0 0 40 52" className="mark beater-mark" aria-hidden="true">
      <rect x="15.2" y="26" width="9.6" height="22" rx="4.2" fill="#f0d7a4" stroke="#3a2010" strokeWidth="2" />
      <rect x="17.2" y="34" width="5.6" height="7" rx="1.4" fill="#6b3a22" />
      <circle cx="20" cy="47.4" r="2.5" fill="#3a2010" />
      <ellipse cx="20" cy="15" rx="15" ry="13.2" fill="#fff6e4" stroke="#3a2010" strokeWidth="3" />
      <ellipse cx="20" cy="15" rx="8" ry="6.8" fill="none" stroke="#a56b32" strokeWidth="2.1" />
      <path d="M12 15h16M20 8v14" stroke="#a56b32" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}
