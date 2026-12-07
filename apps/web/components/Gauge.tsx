export default function Gauge({ target, warn, tol, unit }: { target?: number; warn?: number; tol?: number; unit?: string }) {
  if (target == null) return null;
  const f = (n: number) => String(Math.round(n * 1000) / 1000).replace('.', ',');
  if (warn == null && tol == null) return <div className="text-xs text-gray-500">Cible : {f(target)} {unit}</div>;
  const w = warn ?? tol ?? 0;
  const t = tol ?? warn ?? 0;
  return (
    <div className="w-full max-w-xs">
      <div className="text-xs font-semibold text-center">Cible : {f(target)} {unit}</div>
      <div className="flex h-2 rounded overflow-hidden my-1">
        <div className="bg-red-300" style={{ flex: 12 }} />
        <div className="bg-[#f0c27a]" style={{ flex: 20 }} />
        <div className="bg-[#7fcf9a]" style={{ flex: 36 }} />
        <div className="bg-[#f0c27a]" style={{ flex: 20 }} />
        <div className="bg-red-300" style={{ flex: 12 }} />
      </div>
      <div className="flex justify-between text-[10px] text-gray-500">
        <span>{f(target - t)}</span><span>{f(target - w)}</span><span>{f(target + w)}</span><span>{f(target + t)}</span>
      </div>
    </div>
  );
}
