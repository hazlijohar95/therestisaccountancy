import { Button } from "@base-ui/react/button";
import { Close } from "../components/Icons.tsx";

export function TextField({ label, value, onChange, test, placeholder, long = false }: { label: string; value: string; onChange: (v: string) => void; test?: string; placeholder?: string; long?: boolean }) {
  return (
    <label className="field">
      <span className="label">{label}</span>
      {long ? (
        <textarea className="input studio-textarea" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} data-test={test} />
      ) : (
        <input className="input" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} data-test={test} />
      )}
    </label>
  );
}

/** Moves item i by d places, for the ↑ and ↓ buttons. */
export const move = <T,>(xs: readonly T[], i: number, d: number): T[] => {
  const j = i + d;
  if (j < 0 || j >= xs.length) return [...xs];
  const out = [...xs];
  [out[i], out[j]] = [out[j]!, out[i]!];
  return out;
};

export function RowTools({ i, n, onMove, onRemove, label }: { i: number; n: number; onMove: (d: number) => void; onRemove: () => void; label: string }) {
  return (
    <span className="row studio-tools">
      <Button className="textbtn" onClick={() => onMove(-1)} disabled={i === 0} aria-label={`Move ${label} up`}>
        ↑
      </Button>
      <Button className="textbtn" onClick={() => onMove(1)} disabled={i === n - 1} aria-label={`Move ${label} down`}>
        ↓
      </Button>
      <Button className="ghost-icon ghost-icon--sm" onClick={onRemove} aria-label={`Remove ${label}`}>
        <Close width={16} height={16} />
      </Button>
    </span>
  );
}
