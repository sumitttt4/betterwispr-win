/** The four-pane Windows mark in Windows blue. */
export function WindowsLogo({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} role="img" aria-label="For Windows">
      <title>For Windows 10 / 11</title>
      <path fill="#0078D4" d="M0 0h11.4v11.4H0zM12.6 0H24v11.4H12.6zM0 12.6h11.4V24H0zM12.6 12.6H24V24H12.6z" />
    </svg>
  );
}
