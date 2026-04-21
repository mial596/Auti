export function AutismCreatureIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="2" className={className} xmlns="http://www.w3.org/2000/svg">
      {/* Body and legs outline */}
      <path d="M 30 75 L 30 90 A 3 3 0 0 0 35 90 L 35 78 L 45 78 L 45 88 A 3 3 0 0 0 50 88 L 50 78 L 55 78 L 55 88 A 3 3 0 0 0 60 88 L 60 78 L 70 78 L 70 90 A 3 3 0 0 0 75 90 L 75 70 C 85 65 90 55 90 40 C 90 20 75 10 50 10 C 25 10 10 20 10 40 C 10 55 15 65 25 70 Z" fill="currentColor" fillOpacity="0.1" />
      
      {/* Big Eyes */}
      <ellipse cx="30" cy="40" rx="6" ry="10" fill="currentColor" stroke="none" />
      <ellipse cx="70" cy="40" rx="6" ry="10" fill="currentColor" stroke="none" />
      <circle cx="28" cy="38" r="2" fill="white" stroke="none" />
      <circle cx="68" cy="38" r="2" fill="white" stroke="none" />
    </svg>
  );
}
