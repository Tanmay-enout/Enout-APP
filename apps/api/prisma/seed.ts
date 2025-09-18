import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting seed...');

  // Create/update users from environment variables with fallback defaults
  const seedAdminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@enout.local';
  const seedHrEmail = process.env.SEED_HR_EMAIL || 'hr@enout.local';

  const adminUser = await prisma.user.upsert({
    where: { email: seedAdminEmail },
    update: { role: 'ADMIN' },
    create: {
      email: seedAdminEmail,
      name: 'Admin User',
      role: 'ADMIN',
    },
  });
  console.log(`✅ Created/updated admin user: ${adminUser.email}`);

  const hrUser = await prisma.user.upsert({
    where: { email: seedHrEmail },
    update: { role: 'HR' },
    create: {
      email: seedHrEmail,
      name: 'HR Manager',
      role: 'HR',
    },
  });
  console.log(`✅ Created/updated HR user: ${hrUser.email}`);

  // Create the demo event with future dates
  const event = await prisma.event.upsert({
    where: { id: 'demo-event-2025' },
    update: {},
    create: {
      id: 'demo-event-2025',
      name: 'Annual Company Retreat 2025',
      description: 'Annual company retreat focusing on team building and strategic planning',
      startDate: new Date('2025-07-15T09:00:00Z'),
      endDate: new Date('2025-07-17T18:00:00Z'),
      timezone: 'UTC',
    },
  });

  console.log(`✅ Created event: ${event.name}`);

  // Create event attendees with more realistic data
  const attendeeData = [
    {
      eventId: event.id,
      inviteEmail: 'alice.johnson@company.com',
      firstName: 'Alice',
      lastName: 'Johnson',
      company: 'Engineering',
      status: 'ACCEPTED',
    },
    {
      eventId: event.id,
      inviteEmail: 'bob.smith@company.com',
      firstName: 'Bob',
      lastName: 'Smith',
      company: 'Marketing',
      status: 'ACCEPTED',
    },
    {
      eventId: event.id,
      inviteEmail: 'carol.davis@company.com',
      firstName: 'Carol',
      lastName: 'Davis',
      company: 'Sales',
      status: 'INVITED',
    },
    {
      eventId: event.id,
      inviteEmail: 'david.wilson@company.com',
      firstName: 'David',
      lastName: 'Wilson',
      company: 'Product',
      status: 'INVITED',
    },
    {
      eventId: event.id,
      inviteEmail: 'eve.brown@company.com',
      firstName: 'Eve',
      lastName: 'Brown',
      company: 'Design',
      status: 'ACCEPTED',
    },
    // Add seeded users as attendees
    {
      eventId: event.id,
      inviteEmail: seedAdminEmail,
      firstName: 'Admin',
      lastName: 'User',
      company: 'Management',
      status: 'ACCEPTED',
    },
    {
      eventId: event.id,
      inviteEmail: seedHrEmail,
      firstName: 'HR',
      lastName: 'Manager',
      company: 'Human Resources',
      status: 'ACCEPTED',
    },
  ];

  // Upsert attendees individually to handle duplicates
  for (const attendee of attendeeData) {
    await prisma.eventAttendee.upsert({
      where: {
        eventId_inviteEmail: {
          eventId: attendee.eventId,
          inviteEmail: attendee.inviteEmail,
        },
      },
      update: attendee,
      create: attendee,
    });
  }

  console.log(`✅ Created/updated ${attendeeData.length} attendees`);

  // Create rooms with different capacities
  const rooms = [
    {
      id: 'room-executive-001',
      eventId: event.id,
      name: 'Executive Suite A',
      capacity: 2,
      building: 'Main Hotel',
      floor: '5th Floor',
      notes: 'Premium suite with ocean view',
    },
    {
      id: 'room-executive-002',
      eventId: event.id,
      name: 'Executive Suite B',
      capacity: 2,
      building: 'Main Hotel',
      floor: '5th Floor',
      notes: 'Premium suite with mountain view',
    },
    {
      id: 'room-deluxe-001',
      eventId: event.id,
      name: 'Deluxe Room A',
      capacity: 2,
      building: 'Main Hotel',
      floor: '3rd Floor',
      notes: 'Standard deluxe accommodation',
    },
    {
      id: 'room-deluxe-002',
      eventId: event.id,
      name: 'Deluxe Room B',
      capacity: 2,
      building: 'Main Hotel',
      floor: '3rd Floor',
      notes: 'Standard deluxe accommodation',
    },
    {
      id: 'room-conference-main',
      eventId: event.id,
      name: 'Main Conference Hall',
      capacity: 50,
      building: 'Conference Center',
      floor: 'Ground Floor',
      notes: 'Large conference room with AV equipment',
    },
    {
      id: 'room-workshop-001',
      eventId: event.id,
      name: 'Workshop Room 1',
      capacity: 15,
      building: 'Conference Center',
      floor: '1st Floor',
      notes: 'Interactive workshop space',
    },
  ];

  for (const room of rooms) {
    await prisma.room.upsert({
      where: { id: room.id },
      update: room,
      create: room,
    });
  }

  console.log(`✅ Created/updated ${rooms.length} rooms`);

  // Create sessions spanning the event days
  const sessions = [
    {
      id: 'session-opening-keynote',
      eventId: event.id,
      title: 'Opening Keynote: Vision 2025',
      description: 'Welcome address and company vision for the upcoming year',
      location: 'Main Conference Hall',
      startAt: new Date('2025-07-15T09:00:00Z'),
      endAt: new Date('2025-07-15T10:30:00Z'),
      createdByEmail: seedAdminEmail,
    },
    {
      id: 'session-team-building',
      eventId: event.id,
      title: 'Team Building Workshop',
      description: 'Interactive team building activities and exercises',
      location: 'Workshop Room 1',
      startAt: new Date('2025-07-15T14:00:00Z'),
      endAt: new Date('2025-07-15T16:00:00Z'),
      createdByEmail: seedHrEmail,
    },
    {
      id: 'session-strategy-planning',
      eventId: event.id,
      title: 'Strategic Planning Session',
      description: 'Department heads discuss strategic initiatives for Q3-Q4',
      location: 'Main Conference Hall',
      startAt: new Date('2025-07-16T09:00:00Z'),
      endAt: new Date('2025-07-16T12:00:00Z'),
      createdByEmail: seedAdminEmail,
    },
    {
      id: 'session-networking',
      eventId: event.id,
      title: 'Networking & Social Hour',
      description: 'Casual networking session with refreshments',
      location: 'Conference Center Lobby',
      startAt: new Date('2025-07-16T17:00:00Z'),
      endAt: new Date('2025-07-16T19:00:00Z'),
      createdByEmail: seedHrEmail,
    },
    {
      id: 'session-closing',
      eventId: event.id,
      title: 'Closing Ceremony',
      description: 'Wrap-up session and awards ceremony',
      location: 'Main Conference Hall',
      startAt: new Date('2025-07-17T16:00:00Z'),
      endAt: new Date('2025-07-17T18:00:00Z'),
      createdByEmail: seedAdminEmail,
    },
  ];

  for (const session of sessions) {
    await prisma.session.upsert({
      where: { id: session.id },
      update: session,
      create: session,
    });
  }

  console.log(`✅ Created/updated ${sessions.length} sessions`);

  // Create broadcast messages (one draft, one sent)
  const draftMessage = await prisma.message.upsert({
    where: { id: 'msg-draft-welcome' },
    update: {},
    create: {
      id: 'msg-draft-welcome',
      eventId: event.id,
      subject: 'Welcome to Annual Company Retreat 2025',
      body: 'We are excited to have you join us for our annual company retreat. This year\'s focus is on team building and strategic planning. Please review the attached agenda and let us know if you have any questions.',
      status: 'DRAFT',
      createdBy: adminUser.id,
    },
  });

  const sentMessage = await prisma.message.upsert({
    where: { id: 'msg-sent-travel' },
    update: {},
    create: {
      id: 'msg-sent-travel',
      eventId: event.id,
      subject: 'Travel Information & Accommodation Details',
      body: 'Please find attached your travel itinerary and hotel booking confirmation. Check-in is available from 3 PM on July 15th. If you have any special requirements, please contact us as soon as possible.',
      status: 'SENT',
      createdBy: hrUser.id,
    },
  });

  console.log(`✅ Created/updated broadcast messages`);

  // Create message recipients for the sent message
  const attendees = await prisma.eventAttendee.findMany({
    where: { eventId: event.id },
  });

  for (const attendee of attendees) {
    await prisma.messageRecipient.upsert({
      where: {
        messageId_attendeeId: {
          messageId: sentMessage.id,
          attendeeId: attendee.id,
        },
      },
      update: {},
      create: {
        messageId: sentMessage.id,
        attendeeId: attendee.id,
        deliveryStatus: 'SENT',
        sentAt: new Date('2025-07-10T10:00:00Z'),
      },
    });
  }

  console.log(`✅ Created message recipients for sent message`);

  console.log('🎉 Seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:');
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
