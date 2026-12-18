import { prisma } from '../src/config/prisma.js';

const DEMO_ROUTES = [
  {
    routeCode: 'RT-01',
    routeName: 'Rewari Sec. 4 to Sulkha Campus',
    campusName: 'Sulkha Campus',
    vehicleNumber: 'HR-36-AB-1042',
    driverName: 'Rajesh Yadav',
    driverPhone: '+91 98120 11042',
    attendantName: 'Ramesh Kumar',
    capacity: 40,
    stops: [
      {
        stopName: 'Sector 4 Market Gate',
        pickupTime: '07:10 AM',
        dropTime: '02:55 PM',
        distanceKm: 11.5,
        monthlyFee: 1400,
        sequenceOrder: 1,
      },
      {
        stopName: 'Model Town Rewari',
        pickupTime: '07:20 AM',
        dropTime: '02:45 PM',
        distanceKm: 9.8,
        monthlyFee: 1300,
        sequenceOrder: 2,
      },
      {
        stopName: 'Brass Market / Circular Road',
        pickupTime: '07:30 AM',
        dropTime: '02:35 PM',
        distanceKm: 8.2,
        monthlyFee: 1200,
        sequenceOrder: 3,
      },
      {
        stopName: 'Garhi Bolni Crossing',
        pickupTime: '07:40 AM',
        dropTime: '02:25 PM',
        distanceKm: 5.5,
        monthlyFee: 1000,
        sequenceOrder: 4,
      },
    ],
  },
  {
    routeCode: 'RT-02',
    routeName: 'Dharuhera to Sulkha Campus',
    campusName: 'Sulkha Campus',
    vehicleNumber: 'HR-36-AB-2085',
    driverName: 'Sunil Kumar',
    driverPhone: '+91 98120 22085',
    attendantName: 'Suresh Verma',
    capacity: 42,
    stops: [
      {
        stopName: 'Dharuhera Bus Stand (NH-48)',
        pickupTime: '07:05 AM',
        dropTime: '03:00 PM',
        distanceKm: 18.0,
        monthlyFee: 1800,
        sequenceOrder: 1,
      },
      {
        stopName: 'Bhiwadi Mod / Bestech City',
        pickupTime: '07:15 AM',
        dropTime: '02:50 PM',
        distanceKm: 16.5,
        monthlyFee: 1700,
        sequenceOrder: 2,
      },
      {
        stopName: 'Hari Nagar Dharuhera',
        pickupTime: '07:25 AM',
        dropTime: '02:40 PM',
        distanceKm: 13.8,
        monthlyFee: 1500,
        sequenceOrder: 3,
      },
      {
        stopName: 'Malpura / Kapriwas',
        pickupTime: '07:35 AM',
        dropTime: '02:30 PM',
        distanceKm: 10.6,
        monthlyFee: 1350,
        sequenceOrder: 4,
      },
    ],
  },
  {
    routeCode: 'RT-03',
    routeName: 'Rewari City Local to Sec. 4 Campus',
    campusName: 'Rewari Sec. 4 Campus',
    vehicleNumber: 'HR-36-AB-3019',
    driverName: 'Manoj Sharma',
    driverPhone: '+91 98120 33019',
    attendantName: 'Anil Yadav',
    capacity: 36,
    stops: [
      {
        stopName: 'Rewari Railway Station',
        pickupTime: '07:15 AM',
        dropTime: '02:45 PM',
        distanceKm: 6.2,
        monthlyFee: 1100,
        sequenceOrder: 1,
      },
      {
        stopName: 'Bus Stand Rewari',
        pickupTime: '07:25 AM',
        dropTime: '02:35 PM',
        distanceKm: 4.9,
        monthlyFee: 1000,
        sequenceOrder: 2,
      },
      {
        stopName: 'Sector 3 Housing Board',
        pickupTime: '07:35 AM',
        dropTime: '02:25 PM',
        distanceKm: 3.1,
        monthlyFee: 900,
        sequenceOrder: 3,
      },
      {
        stopName: 'Sector 4 Main Chowk',
        pickupTime: '07:45 AM',
        dropTime: '02:15 PM',
        distanceKm: 1.5,
        monthlyFee: 800,
        sequenceOrder: 4,
      },
    ],
  },
  {
    routeCode: 'RT-04',
    routeName: 'Shahjahanpur Road / Bawal Belt to Sulkha Campus',
    campusName: 'Sulkha Campus',
    vehicleNumber: 'HR-36-AB-4077',
    driverName: 'Vikram Singh',
    driverPhone: '+91 98120 44077',
    attendantName: 'Deepak Rao',
    capacity: 44,
    stops: [
      {
        stopName: 'Bawal Chowk',
        pickupTime: '07:00 AM',
        dropTime: '03:05 PM',
        distanceKm: 19.5,
        monthlyFee: 1900,
        sequenceOrder: 1,
      },
      {
        stopName: 'Asalwas / Shahjahanpur Road',
        pickupTime: '07:18 AM',
        dropTime: '02:48 PM',
        distanceKm: 13.0,
        monthlyFee: 1500,
        sequenceOrder: 2,
      },
      {
        stopName: 'Sulkha Mod',
        pickupTime: '07:35 AM',
        dropTime: '02:30 PM',
        distanceKm: 4.0,
        monthlyFee: 950,
        sequenceOrder: 3,
      },
    ],
  },
];

const DEMO_SCHOLARSHIPS = [
  {
    code: 'RMS-SCH-2027',
    title: 'RMS Admissions & Merit Scholarship Test 2027',
    description:
      'Annual institutional scholarship assessment offering up to 50% fee concession across Tuition & Academic charges for meritorious students (Classes I–XII).',
    testDate: new Date('2027-02-15T00:00:00.000Z'),
    registrationDeadline: new Date('2027-02-05T00:00:00.000Z'),
    discountType: 'PERCENTAGE',
    maxDiscountValue: 50,
    applicationFee: 200,
    eligibilityCriteria: '85%+ in previous annual assessment or top 10% rank in RMS Merit Test',
    applicableFeeCategory: 'ALL',
    isActive: true,
  },
  {
    code: 'RMS-FLAT-5000',
    title: 'Academic Excellence & Sports Concession',
    description:
      'Fixed annual concession of INR 5,000 on Tuition Fee for state/national sports achievers and subject toppers.',
    testDate: null,
    registrationDeadline: new Date('2027-03-31T00:00:00.000Z'),
    discountType: 'FIXED',
    maxDiscountValue: 5000,
    applicationFee: 0,
    eligibilityCriteria: 'District/State sports medalist or 90%+ board/annual aggregate',
    applicableFeeCategory: 'TUITION',
    isActive: true,
  },
];

export async function seedTransportAndScholarship(prismaClient = prisma) {
  for (const routeData of DEMO_ROUTES) {
    const { stops, ...routeFields } = routeData;

    const route = await prismaClient.transportRoute.upsert({
      where: { routeCode: routeFields.routeCode },
      update: {
        routeName: routeFields.routeName,
        campusName: routeFields.campusName,
        vehicleNumber: routeFields.vehicleNumber,
        driverName: routeFields.driverName,
        driverPhone: routeFields.driverPhone,
        attendantName: routeFields.attendantName,
        capacity: routeFields.capacity,
        isActive: true,
      },
      create: {
        ...routeFields,
        isActive: true,
      },
    });

    for (const stop of stops) {
      await prismaClient.transportStop.upsert({
        where: {
          routeId_stopName: {
            routeId: route.id,
            stopName: stop.stopName,
          },
        },
        update: {
          pickupTime: stop.pickupTime,
          dropTime: stop.dropTime,
          distanceKm: stop.distanceKm,
          monthlyFee: stop.monthlyFee,
          sequenceOrder: stop.sequenceOrder,
          isActive: true,
        },
        create: {
          routeId: route.id,
          ...stop,
          isActive: true,
        },
      });
    }
  }

  for (const scheme of DEMO_SCHOLARSHIPS) {
    await prismaClient.scholarshipScheme.upsert({
      where: { code: scheme.code },
      update: {
        title: scheme.title,
        description: scheme.description,
        testDate: scheme.testDate,
        registrationDeadline: scheme.registrationDeadline,
        discountType: scheme.discountType,
        maxDiscountValue: scheme.maxDiscountValue,
        applicationFee: scheme.applicationFee ?? 0,
        eligibilityCriteria: scheme.eligibilityCriteria,
        applicableFeeCategory: scheme.applicableFeeCategory,
        isActive: scheme.isActive,
      },
      create: scheme,
    });
  }

  console.log('[Seed] Ensured demo Transport Routes (4 routes) and Scholarship Schemes (2 schemes).');
}

// Allow direct standalone execution: node prisma/seedTransportAndScholarship.js
const isDirectRun =
  process.argv[1] && process.argv[1].endsWith('seedTransportAndScholarship.js');

if (isDirectRun) {
  import('../src/config/env.js')
    .then(() => seedTransportAndScholarship(prisma))
    .catch((err) => {
      console.error('[Seed Transport/Scholarship] Error:', err.message);
      process.exitCode = 1;
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
