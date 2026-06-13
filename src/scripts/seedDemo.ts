import mongoose from 'mongoose';
import { connectDb } from '../config/db.js';
import { Task } from '../models/Task.js';
import { User, type Role } from '../models/User.js';

const password = 'Password@123';

type SeedUser = {
  username: string;
  email: string;
  role: Role;
  teamLeadEmail?: string;
};

const users: SeedUser[] = [
  { username: 'manager', email: 'manager@example.com', role: 'Manager' },
  { username: 'lead-one', email: 'lead1@example.com', role: 'Team Lead' },
  { username: 'lead-two', email: 'lead2@example.com', role: 'Team Lead' },
  { username: 'employee-one', email: 'employee1@example.com', role: 'Employee', teamLeadEmail: 'lead1@example.com' },
  { username: 'employee-two', email: 'employee2@example.com', role: 'Employee', teamLeadEmail: 'lead1@example.com' },
  { username: 'employee-three', email: 'employee3@example.com', role: 'Employee', teamLeadEmail: 'lead2@example.com' }
];

async function upsertUser(seed: SeedUser) {
  const user = await User.findOne({ email: seed.email });

  if (user) {
    user.username = seed.username;
    user.role = seed.role;
    user.password = password;
    user.teamLead = null;
    await user.save();
    return user;
  }

  return User.create({
    username: seed.username,
    email: seed.email,
    password,
    role: seed.role
  });
}

async function seedDemo() {
  await connectDb();

  const savedUsers = new Map<string, Awaited<ReturnType<typeof upsertUser>>>();

  for (const seed of users) {
    const user = await upsertUser(seed);
    savedUsers.set(seed.email, user);
  }

  for (const seed of users.filter((item) => item.teamLeadEmail)) {
    const employee = savedUsers.get(seed.email);
    const teamLead = savedUsers.get(seed.teamLeadEmail!);

    if (employee && teamLead) {
      employee.teamLead = teamLead._id;
      await employee.save();
    }
  }

  await Task.deleteMany({
    title: {
      $in: [
        'Prepare sprint plan',
        'Review API validation',
        'Update onboarding checklist',
        'Complete assigned dashboard task',
        'Verify task filters'
      ]
    }
  });

  const manager = savedUsers.get('manager@example.com')!;
  const leadOne = savedUsers.get('lead1@example.com')!;
  const leadTwo = savedUsers.get('lead2@example.com')!;
  const employeeOne = savedUsers.get('employee1@example.com')!;
  const employeeTwo = savedUsers.get('employee2@example.com')!;
  const employeeThree = savedUsers.get('employee3@example.com')!;

  await Task.insertMany([
    {
      title: 'Prepare sprint plan',
      description: 'Create the task breakdown for the next sprint.',
      status: 'pending',
      createdBy: manager._id,
      assignedTo: leadOne._id
    },
    {
      title: 'Review API validation',
      description: 'Check validation messages for task create and update APIs.',
      status: 'completed',
      createdBy: manager._id,
      assignedTo: leadTwo._id
    },
    {
      title: 'Update onboarding checklist',
      description: 'Add task management steps to the employee onboarding checklist.',
      status: 'pending',
      createdBy: leadOne._id,
      assignedTo: employeeOne._id
    },
    {
      title: 'Complete assigned dashboard task',
      description: 'Validate the employee dashboard flow.',
      status: 'pending',
      createdBy: employeeTwo._id,
      assignedTo: employeeTwo._id
    },
    {
      title: 'Verify task filters',
      description: 'Confirm pending and completed filters work correctly.',
      status: 'completed',
      createdBy: leadTwo._id,
      assignedTo: employeeThree._id
    }
  ]);

  console.log('Demo data seeded');
  console.log(`Password for all seeded users: ${password}`);
  console.table(users.map(({ username, email, role }) => ({ username, email, role })));
}

seedDemo()
  .catch((error) => {
    console.error('Failed to seed demo data', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
