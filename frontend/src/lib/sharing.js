// PET-16 / PET-21: sharing a pet with vets, family and caregivers — labels and what each level may do.

/** The three access levels an owner can give, from least to most. */
export const LEVELS = [
  { value: "VIEW", label: "Can view" },
  { value: "RECORD", label: "Can view and record care" },
  { value: "EDIT", label: "Can view and edit" },
];

const ROLES = { VETERINARIAN: "Vet", PET_OWNER: "Family & caregivers" };

/** "RECORD" → "Can view and record care"; an unknown value is shown as it is. */
export function levelLabel(value) {
  return LEVELS.find((level) => level.value === value)?.label ?? value;
}

/** "Dr. David Cohen · Haifa Vet Center", or just the name when there is no clinic. */
export function personLabel({ person_name, clinic_name }) {
  return clinic_name ? `${person_name} · ${clinic_name}` : person_name;
}

/** "VETERINARIAN" → "Vet", "PET_OWNER" → "Family & caregivers". */
export function roleLabel(role) {
  return ROLES[role] ?? role;
}

/** The pet belongs to the signed-in user (only they edit it and manage its sharing). */
export function isOwner(pet) {
  return pet.my_access === "OWNER";
}

/** May add, edit and delete the pet's records. */
export function canEdit(pet) {
  return isOwner(pet) || pet.my_access === "EDIT";
}

/** May mark doses given and reminders done. */
export function canRecordCare(pet) {
  return canEdit(pet) || pet.my_access === "RECORD";
}

/** Medicines, reminders, visits and documents (owner or author): the owner changes any; others with edit access only what they added. */
export function canChange(pet, item) {
  return canEdit(pet) && (isOwner(pet) || item.mine);
}

/** "Shared by Noa Mizrahi", for pets someone else owns. */
export function sharedBy(pet) {
  return `Shared by ${pet.owner_name}`;
}

/** The dashboard's two groups: pets I own and pets shared with me (each keeps the list's order). */
export function splitPets(pets) {
  const all = pets ?? [];
  return { mine: all.filter(isOwner), shared: all.filter((pet) => !isOwner(pet)) };
}

/** The medical file's link to a record's section: "Edit in Medications" only for people who can edit (PET-10). */
export function sectionLinkLabel(pet, sectionName) {
  return `${canEdit(pet) ? "Edit" : "Open"} in ${sectionName}`;
}
