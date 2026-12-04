// PET-16: labels for sharing a pet with vets (the Vet access panel and the vet portal).

/** The two access levels an owner can give, in the order the form shows them. */
export const LEVELS = [
  { value: "VIEW", label: "Can view" },
  { value: "EDIT", label: "Can view and edit" },
];

/** "VIEW" → "Can view"; an unknown value is shown as it is. */
export function levelLabel(value) {
  return LEVELS.find((level) => level.value === value)?.label ?? value;
}

/** "Dr. David Cohen · Haifa Vet Center", or just the name when the vet has no clinic. */
export function vetLabel({ vet_name, clinic_name }) {
  return clinic_name ? `${vet_name} · ${clinic_name}` : vet_name;
}
