import bcrypt from 'bcryptjs';
import '../src/config/env.js';
import { prisma } from '../src/config/prisma.js';
import { seedTransportAndScholarship } from './seedTransportAndScholarship.js';
import { seedAuthorities } from './seedAuthorities.js';

function isPresent(value) {
  return value !== undefined && String(value).trim() !== '';
}

async function seedNumberSeries() {
  const seriesDefaults = [
    { moduleName: 'PAYSLIP', prefix: 'PAY-', paddingLength: 5 },
    { moduleName: 'RECEIPT', prefix: 'RCPT-', paddingLength: 5 },
    { moduleName: 'TICKET', prefix: 'TKT-', paddingLength: 5 },
  ];

  for (const item of seriesDefaults) {
    await prisma.numberSeries.upsert({
      where: { moduleName: item.moduleName },
      update: {},
      create: {
        moduleName: item.moduleName,
        prefix: item.prefix,
        currentNumber: 0,
        paddingLength: item.paddingLength,
        isActive: true,
      },
    });
  }
  console.log('[Seed] Ensured default NumberSeries entries.');
}

async function seedAdmin() {
  const email = process.env.DEFAULT_ADMIN_EMAIL?.trim();
  const password = process.env.DEFAULT_ADMIN_PASSWORD;

  if (!isPresent(email) || !isPresent(password)) {
    console.log(
      '[Seed] Skipped default Admin: DEFAULT_ADMIN_EMAIL or DEFAULT_ADMIN_PASSWORD is empty in .env.'
    );
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);

  await prisma.admin.upsert({
    where: { email },
    update: {},
    create: {
      name: 'System Administrator',
      email,
      passwordHash,
      role: 'ADMIN',
      isActive: true,
    },
  });

  console.log(`[Seed] Ensured default Admin account (${email}).`);
}

async function seedStaff() {
  const staffId = process.env.DEFAULT_STAFF_ID?.trim();
  const email = process.env.DEFAULT_STAFF_EMAIL?.trim();
  const password = process.env.DEFAULT_STAFF_PASSWORD;

  if (!isPresent(staffId) || !isPresent(email) || !isPresent(password)) {
    console.log(
      '[Seed] Skipped default Staff: DEFAULT_STAFF_ID, DEFAULT_STAFF_EMAIL, or DEFAULT_STAFF_PASSWORD is empty in .env.'
    );
    return;
  }

  const department = await prisma.department.upsert({
    where: { code: 'GENERAL' },
    update: {},
    create: {
      name: 'General Administration',
      code: 'GENERAL',
      description: 'Default department created during initial seed.',
      isActive: true,
    },
  });

  const passwordHash = await bcrypt.hash(password, 12);

  const existingByStaffId = await prisma.employee.findUnique({
    where: { staffId },
  });

  if (existingByStaffId) {
    console.log(`[Seed] Default Staff account (${staffId}) already exists.`);
    return;
  }

  await prisma.employee.upsert({
    where: { email },
    update: {},
    create: {
      staffId,
      firstName: 'Default',
      lastName: 'Staff',
      email,
      passwordHash,
      authRole: 'STAFF',
      employeeRole: 'TEACHER',
      departmentId: department.id,
      designation: 'Faculty Member',
      dateOfJoining: new Date(),
      baseSalary: 0,
      isVerified: true,
      isActive: true,
    },
  });

  console.log(`[Seed] Ensured default Staff account (${staffId} / ${email}).`);
}

async function seedStudent() {
  const rollNumber = process.env.DEFAULT_STUDENT_ROLL?.trim();
  const email = process.env.DEFAULT_STUDENT_EMAIL?.trim();
  const password = process.env.DEFAULT_STUDENT_PASSWORD;

  if (!isPresent(rollNumber) || !isPresent(email) || !isPresent(password)) {
    console.log(
      '[Seed] Skipped default Student: DEFAULT_STUDENT_ROLL, DEFAULT_STUDENT_EMAIL, or DEFAULT_STUDENT_PASSWORD is empty in .env.'
    );
    return;
  }

  const existingByRoll = await prisma.student.findUnique({
    where: { rollNumber },
  });

  if (existingByRoll) {
    console.log(`[Seed] Default Student account (${rollNumber}) already exists.`);
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const currentYear = new Date().getFullYear();
  const academicYear = `${currentYear}-${currentYear + 1}`;

  await prisma.student.upsert({
    where: { email },
    update: {},
    create: {
      studentCode: rollNumber,
      rollNumber,
      firstName: 'Default',
      lastName: 'Student',
      email,
      passwordHash,
      authRole: 'STUDENT',
      className: '10',
      section: 'A',
      academicYear,
      isActive: true,
    },
  });

  console.log(`[Seed] Ensured default Student account (${rollNumber} / ${email}).`);
}

async function main() {
  if (!isPresent(process.env.DATABASE_URL)) {
    console.log(
      '[Seed] Cannot run seed: DATABASE_URL is empty in backend/.env. Fill it in and retry.'
    );
    process.exitCode = 1;
    return;
  }

  await seedNumberSeries();
  await seedAdmin();
  await seedStaff();
  await seedStudent();
  await seedTransportAndScholarship(prisma);
  await seedAuthorities(prisma);
  console.log('[Seed] Completed.');
}

main()
  .catch((err) => {
    console.error('[Seed] Error:', err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
