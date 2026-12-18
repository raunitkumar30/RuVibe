export function RuVibeLogo({ className = "h-8 w-8 rounded-[8px]" }) {
  return (
    <img
      src="/apple-touch-icon.png"
      alt=""
      className={`shrink-0 object-cover transition-[filter] duration-150 [[data-theme='dark']_&]:invert ${className}`}
    />
  );
}
