const BODY: Record<string, string> = {
  fermenter: 'M10 14Q30 2 50 14V60L36 80H24L10 60Z',
  barrel: 'M14 8H46Q56 45 46 82H14Q4 45 14 8Z',
  system: 'M30 4L54 22V82H6V22Z',
  tank: 'M12 14Q30 2 48 14V76Q30 84 12 76Z',
};

/** Silhouette de cuve ; fill va de 0 à 1, null si le volume est inconnu. */
export default function VesselIcon({ id, type, fill }: { id: string; type: string; fill: number | null }) {
  const shape = type === 'fermenter' ? 'fermenter' : type === 'mash_tun' || type === 'brew_kettle' ? 'system' : type === 'storage' ? 'barrel' : 'tank';
  const level = Math.min(1, Math.max(0, fill ?? 0));
  return (
    <svg width="60" height="92" viewBox="0 0 60 92" aria-hidden>
      <clipPath id={`clip-${id}`}><path d={BODY[shape]} /></clipPath>
      <path d={BODY[shape]} fill="#e9edf0" />
      <rect x="0" y={82 - level * 70} width="60" height={level * 70 + 4} fill="#d49a1a" clipPath={`url(#clip-${id})`} />
      <path d={BODY[shape]} fill="none" stroke="#34495e" strokeWidth="2.5" />
      {(shape === 'fermenter' || shape === 'tank') && <path d="M14 66L8 90M46 66L52 90" stroke="#34495e" strokeWidth="3" />}
    </svg>
  );
}
