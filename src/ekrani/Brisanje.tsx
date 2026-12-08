import { useState } from 'react';

/**
 * Gumb „Obriši …“ koji prvo traži potvrdu („Da, obriši“ / „Ne briši“).
 * Dvostruki dodir briše samo jednom; ako brisanje ne uspije, javlja `onGreska`.
 */
export function Brisanje({
  sto,
  pitanje,
  onObrisi,
  onGreska,
}: {
  /** Za gumb: „Obriši Trošak“, „Obriši Obavezu“. */
  sto: string;
  /** Za potvrdu: „Obrisati ovaj Trošak?“ */
  pitanje: string;
  onObrisi: () => Promise<void>;
  onGreska: (poruka: string) => void;
}) {
  const [potvrda, setPotvrda] = useState(false);
  const [brise, setBrise] = useState(false);

  async function obrisi() {
    if (brise) return;
    setBrise(true);
    try {
      await onObrisi();
    } catch {
      setBrise(false);
      onGreska('Brisanje nije uspjelo. Pokušaj ponovo.');
    }
  }

  return potvrda ? (
    <div className="potvrda-brisanja">
      <span>{pitanje}</span>
      <button type="button" className="poveznica" onClick={() => setPotvrda(false)}>
        Ne briši
      </button>
      <button type="button" className="opasno" disabled={brise} onClick={obrisi}>
        Da, obriši
      </button>
    </div>
  ) : (
    <button type="button" className="obrisi" onClick={() => setPotvrda(true)}>
      {sto}
    </button>
  );
}
