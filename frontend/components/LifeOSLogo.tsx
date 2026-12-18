interface LifeOSLogoProps {
  size?: number;
  className?: string;
}

export function LifeOSLogo({ size = 48, className = '' }: LifeOSLogoProps) {
  return (
    <img
      src="/lifeos-logo.svg"
      width={size}
      height={size}
      alt=""
      aria-hidden="true"
      className={`block shrink-0 ${className}`}
    />
  );
}
