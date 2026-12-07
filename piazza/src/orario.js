// Ora italiana per le regole a orario: Piazza moderata dalle 8 alle 22 (CO1, CO4), nessuna notifica tra le 21 e le 8 (AG6).
const FORMATO = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23', weekday: 'short',
});
const GIORNI = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };

// {giorno: 'AAAA-MM-GG', ora: 0-23, settimana: 1 (lunedì) - 7 (domenica)}
export function orarioItalia(data = new Date()) {
  const p = Object.fromEntries(FORMATO.formatToParts(data).map((x) => [x.type, x.value]));
  return { giorno: `${p.year}-${p.month}-${p.day}`, ora: Number(p.hour), settimana: GIORNI[p.weekday] };
}

// Dalle 8 alle 22 c'è un moderatore in turno (regolamento §3.6).
export const inTurno = (data) => {
  const { ora } = orarioItalia(data);
  return ora >= 8 && ora < 22;
};

// Le notifiche partono solo dalle 8 alle 21.
export const oraDiNotifica = (data) => {
  const { ora } = orarioItalia(data);
  return ora >= 8 && ora < 21;
};

// Lunedì della settimana di una data 'AAAA-MM-GG'.
export function lunedi(giorno) {
  const d = new Date(`${giorno}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}
