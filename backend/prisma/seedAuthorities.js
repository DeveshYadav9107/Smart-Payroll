/**
 * Idempotent seed helper for default RMS World School Authorities / Heads.
 * Seeds only when the SchoolAuthority table is empty so Admin edits are preserved.
 */
export async function seedAuthorities(prisma) {
  const existingCount = await prisma.schoolAuthority.count();
  if (existingCount > 0) {
    console.log(`[Seed] SchoolAuthority already populated (${existingCount} record(s)); skipping.`);
    return;
  }

  const defaults = [
    {
      name: 'Mr. Surender Singh',
      roleBadge: 'DIRECTOR',
      designation: 'Leadership, RMS Group of Institutions',
      department: 'Rewari (Sec. 4), Sulkha & Dharuhera',
      email: 'admissions@rmsworldschool.edu.in',
      phone: '+91 9728035202',
      officeHours: 'Mon–Sat, 9:00 AM – 2:00 PM',
      displayOrder: 1,
      isActive: true,
    },
    {
      name: 'Principal, RMS World School',
      roleBadge: 'PRINCIPAL',
      designation: 'Head of Institution (CBSE Aff. 530672)',
      department: 'Sulkha Campus, Rewari',
      email: 'admissions@rmsworldschool.edu.in',
      phone: '+91 7988720175',
      officeHours: 'Mon–Sat, 9:00 AM – 2:00 PM',
      displayOrder: 2,
      isActive: true,
    },
    {
      name: 'Academic & ERP Coordinator',
      roleBadge: 'ACADEMIC COUNSELOR',
      designation: 'Student Academics & Examination Cell',
      department: 'RMS World School',
      email: 'admissions@rmsworldschool.edu.in',
      phone: '+91 9728035202',
      officeHours: 'Mon–Sat, 8:30 AM – 3:00 PM',
      displayOrder: 3,
      isActive: true,
    },
  ];

  await prisma.schoolAuthority.createMany({ data: defaults });
  console.log(`[Seed] Created ${defaults.length} default SchoolAuthority records.`);
}
