import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDatabase } from '../config/db.js';
import AccessAssignment from '../models/AccessAssignment.js';
import Application from '../models/Application.js';
import Employee from '../models/Employee.js';
import User from '../models/User.js';

const employees = [
  { employeeId: 'DEMO-1001', fullName: 'Avery Brooks', email: 'avery.brooks@example.test', department: 'Engineering', jobTitle: 'Software Engineer', employmentStatus: 'active', dateOfJoining: new Date('2022-03-14') },
  { employeeId: 'DEMO-1002', fullName: 'Jordan Kim', email: 'jordan.kim@example.test', department: 'Finance', jobTitle: 'Financial Analyst', employmentStatus: 'active', dateOfJoining: new Date('2021-08-02') },
  { employeeId: 'DEMO-1003', fullName: 'Morgan Patel', email: 'morgan.patel@example.test', department: 'Operations', jobTitle: 'Operations Manager', employmentStatus: 'inactive', dateOfJoining: new Date('2020-01-20') }
];

const applications = [
  { name: 'GitHub', category: 'Development', owner: 'Engineering', description: 'Source code collaboration' },
  { name: 'Salesforce', category: 'CRM', owner: 'Sales', description: 'Customer relationship management' },
  { name: 'Google Workspace', category: 'Productivity', owner: 'IT', description: 'Email and collaboration suite' }
];

async function seed() {
  if (!process.env.SEED_ADMIN_EMAIL || !process.env.SEED_ADMIN_PASSWORD) {
    throw new Error('SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD are required to create the demo administrator.');
  }
  if (process.env.SEED_ADMIN_PASSWORD.length < 10) {
    throw new Error('SEED_ADMIN_PASSWORD must be at least 10 characters long.');
  }
  if (Buffer.byteLength(process.env.SEED_ADMIN_PASSWORD, 'utf8') > 72) {
    throw new Error('SEED_ADMIN_PASSWORD must be no more than 72 UTF-8 bytes.');
  }

  await connectDatabase();
  const passwordHash = await bcrypt.hash(process.env.SEED_ADMIN_PASSWORD, 12);
  await User.updateOne(
    { email: process.env.SEED_ADMIN_EMAIL.toLowerCase() },
    { $setOnInsert: { name: 'AccessAudit Demo Admin', email: process.env.SEED_ADMIN_EMAIL.toLowerCase(), passwordHash, role: 'admin' } },
    { upsert: true }
  );

  const employeeRecords = await Promise.all(employees.map((employee) =>
    Employee.findOneAndUpdate(
      { employeeId: employee.employeeId },
      { $setOnInsert: employee },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    )
  ));
  const applicationRecords = await Promise.all(applications.map((application) =>
    Application.findOneAndUpdate(
      { name: application.name },
      { $setOnInsert: application },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    )
  ));

  const demoAssignments = [
    { employee: employeeRecords[0]._id, application: applicationRecords[0]._id, role: 'Developer', permissions: ['repository:read', 'repository:write'] },
    { employee: employeeRecords[1]._id, application: applicationRecords[1]._id, role: 'Viewer', permissions: ['reports:read'] },
    { employee: employeeRecords[2]._id, application: applicationRecords[2]._id, role: 'Administrator', permissions: ['workspace:admin'] }
  ];
  for (const assignment of demoAssignments) {
    await AccessAssignment.updateOne(
      { employee: assignment.employee, application: assignment.application },
      { $setOnInsert: assignment },
      { upsert: true }
    );
  }

  console.log(`Seeded demo data: ${employeeRecords.length} employees, ${applicationRecords.length} applications.`);
}

seed()
  .catch((error) => {
    console.error('Unable to seed demo data:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
