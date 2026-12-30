import { useMemo, useState } from 'react';
import { useAnbauAlle } from '../lib/daten';
import { aktuelleKulturJeFeld } from '../lib/aktuelleKultur';
import { ha, heuteIso } from '../lib/format';
import type { Anbau, Feld } from '../lib/typen';

type Sortierung = 'nr' | 'kultur';
const SCHLUESSEL = 'feldwahl.sortierung';
const nr = (a: Feld, b: Feld) => a.feldnummer.localeCompare(b.feldnummer, 'de-CH', { numeric: true });

function gespeichert(): Sortierung {
  try {
    return localStorage.getItem(SCHLUESSEL) === 'kultur' ? 'kultur' : 'nr';
  } catch {
    return 'nr';
  }
}

/** Kultur je Feld am Stichtag (bei Wiesen ohne Anbau die Nutzung) */
export function useKulturJeFeld(stichtag = heuteIso()) {
  const jahr = Number(stichtag.slice(0, 4)) || new Date().getFullYear();
  const anbau = useAnbauAlle(jahr - 1, jahr + 1);
  const jeFeld = useMemo(() => aktuelleKulturJeFeld((anbau.data ?? []) as Anbau[], stichtag), [anbau.data, stichtag]);
  return (f: Feld) => jeFeld.get(f.id)?.eintrag.kulturen?.name ?? f.bff_typ ?? f.nutzungsart ?? '';
}

/**
 * Felder antippen, wahlweise nach Nummer oder nach aktueller Kultur gruppiert.
 * Bei «Kultur» lässt sich eine ganze Gruppe auf einmal wählen (z. B. alle Kunstwiesen).
 */
export function FeldWahl({
  felder,
  gewaehlt,
  onUmschalten,
  onGruppe,
  stichtag,
}: {
  felder: Feld[];
  gewaehlt: (id: string) => boolean;
  onUmschalten: (id: string) => void;
  /** mehrere Felder auf einmal an- oder abwählen */
  onGruppe: (ids: string[], an: boolean) => void;
  stichtag?: string;
}) {
  const [sortierung, setSortierung] = useState<Sortierung>(gespeichert);
  const kultur = useKulturJeFeld(stichtag);
  const sortiert = useMemo(() => [...felder].sort(nr), [felder]);
  const gruppen = useMemo(() => {
    const m = new Map<string, Feld[]>();
    for (const f of sortiert) {
      const k = kultur(f) || 'ohne Kultur';
      m.set(k, [...(m.get(k) ?? []), f]);
    }
    return [...m].sort(([a], [b]) => (a === 'ohne Kultur' ? 1 : b === 'ohne Kultur' ? -1 : a.localeCompare(b, 'de-CH')));
  }, [sortiert, kultur]);

  function wechseln(s: Sortierung) {
    setSortierung(s);
    try {
      localStorage.setItem(SCHLUESSEL, s);
    } catch {
      /* ohne Speicher: gilt nur für diese Ansicht */
    }
  }

  const chip = (f: Feld, mitKultur: boolean) => {
    const an = gewaehlt(f.id);
    const k = mitKultur ? kultur(f) : '';
    return (
      <button
        key={f.id}
        type="button"
        aria-pressed={an}
        onClick={() => onUmschalten(f.id)}
        className={`flex min-h-11 max-w-full items-center gap-2 rounded-full border-2 py-1 pl-1.5 pr-4 text-left text-sm font-extrabold ${
          an ? 'border-hof bg-hof text-white' : 'border-linie bg-white text-text'
        }`}
      >
        <span className={`flex h-7 min-w-7 shrink-0 items-center justify-center rounded-full px-1.5 text-xs ${an ? 'bg-white text-hof' : 'bg-hof-hell text-hof'}`}>
          {f.feldnummer}
        </span>
        <span className="flex min-w-0 flex-col leading-tight">
          <span className="[overflow-wrap:anywhere]">{f.name}</span>
          {k && <span className={`text-[11px] font-semibold ${an ? 'text-white/80' : 'text-leise'}`}>{k}</span>}
        </span>
      </button>
    );
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-2 gap-1 self-start rounded-xl bg-[#E7E1D0] p-1" role="group" aria-label="Felder sortieren nach">
        {(
          [
            ['nr', 'nach Nummer'],
            ['kultur', 'nach Kultur'],
          ] as const
        ).map(([s, text]) => (
          <button
            key={s}
            type="button"
            aria-pressed={sortierung === s}
            onClick={() => wechseln(s)}
            className={`min-h-9 rounded-lg px-3 text-[13px] font-extrabold ${sortierung === s ? 'bg-white text-hof shadow-sm' : 'text-[#4D5B50]'}`}
          >
            {text}
          </button>
        ))}
      </div>

      {sortierung === 'nr' ? (
        <div className="flex flex-wrap gap-2">{sortiert.map((f) => chip(f, false))}</div>
      ) : (
        gruppen.map(([name, liste]) => {
          const alle = liste.every((f) => gewaehlt(f.id));
          const m2 = liste.reduce((s, f) => s + Number(f.flaeche_m2), 0);
          return (
            <div key={name} className="flex flex-col gap-1.5 rounded-2xl bg-white/60 p-2">
              <div className="flex items-center justify-between gap-2">
                <span className="min-w-0 text-sm font-extrabold text-[#3E4C41]">
                  {name} <span className="font-semibold text-leise">· {liste.length} · {ha(m2)}</span>
                </span>
                <button
                  type="button"
                  className="min-h-9 shrink-0 rounded-full border-2 border-linie bg-white px-3 text-xs font-extrabold text-hof"
                  onClick={() => onGruppe(liste.map((f) => f.id), !alle)}
                >
                  {alle ? 'keine' : 'alle'}
                </button>
              </div>
              <div className="flex flex-wrap gap-2">{liste.map((f) => chip(f, false))}</div>
            </div>
          );
        })
      )}
    </div>
  );
}
