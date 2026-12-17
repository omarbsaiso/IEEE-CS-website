interface IeeeCsLogoProps {
  className?: string;
}

export function IeeeCsLogo({className}: IeeeCsLogoProps) {
  return (
    <span className={className ? `brand-lockup ${className}` : 'brand-lockup'}>
      <img
        src="/assets/aistudio/CS_logo_e79e885a.png"
        alt="IEEE Computer Society logo"
        width={175}
        height={160}
        className="brand-mark"
      />
      <span className="brand-text">
        <span className="brand-title">IEEE Computer Society</span>
        <span className="brand-sub">Al-Balqa Applied University</span>
      </span>
    </span>
  );
}
