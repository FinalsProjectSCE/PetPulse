// PET-10: one plain line per item in the vet's "At a glance" (pure, tested in glance.test.js).
import { localToday, showDate } from "./petAge.js";

/** "Carprofen · 1 tablet · daily at 08:00, 20:00 · until 20/12/2026", or "… · as needed". */
export function medLine(med) {
  const when = med.frequency === "AS_NEEDED" ? "as needed" : `daily at ${med.dose_times.join(", ")}`;
  const parts = [med.name, med.dosage, when];
  if (med.end_date) parts.push(`until ${showDate(med.end_date)}`);
  return parts.join(" · ");
}

/** "Rabies · overdue since 30/11/2026" or "DHPP · due 12/12/2026" (overdue in words, NFR07). */
export function careLine(item) {
  const when = item.due_status === "OVERDUE" ? `overdue since ${showDate(item.next_due)}` : `due ${showDate(item.next_due)}`;
  return `${item.name} · ${when}`;
}

/** "Limping · moderate · since 01/12/2026" (the local date it started). */
export function symptomLine(symptom) {
  const since = showDate(localToday(new Date(symptom.occurred_at)));
  return `${symptom.description} · ${symptom.severity.toLowerCase()} · since ${since}`;
}
