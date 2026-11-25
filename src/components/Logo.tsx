export function LogoMark() {
  return (
    <span aria-hidden="true" className="logo-tile">
      <svg width="28" height="28" viewBox="0 0 24 24">
        <path d="M12 3.2 20.6 8 12 12.8 3.4 8Z" fill="#1f1f1f" stroke="#1f1f1f" strokeWidth="1.4" strokeLinejoin="round" />
        <path
          d="M3.6 12.4 12 17l8.4-4.6M3.6 16.4 12 21l8.4-4.6"
          fill="none"
          stroke="#1f1f1f"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

export function Wordmark() {
  return (
    <span className="serif logo-word">
      loaded<span className="dot">.</span>
    </span>
  );
}
