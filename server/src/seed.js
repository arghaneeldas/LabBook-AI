// Fills the database with demo data so you can try the app straight away.
// Run:  npm run seed      (WARNING: deletes existing users, classes and records)
import 'dotenv/config';
import mongoose from 'mongoose';
import User from './models/User.js';
import Classroom from './models/Classroom.js';
import Record from './models/Record.js';
import LabSession from './models/LabSession.js';
import { sha256, todayStr } from './utils/helpers.js';

const STACK_CODE = `#include <stdio.h>
#include <stdlib.h>

struct Node { int data; struct Node *next; };
struct Node *top = NULL;

void push(int x) {
    struct Node *n = malloc(sizeof(struct Node));
    n->data = x; n->next = top; top = n;
    printf("Pushed %d\\n", x);
}

int pop() {
    if (top == NULL) { printf("Stack underflow\\n"); return -1; }
    struct Node *t = top; int x = t->data;
    top = top->next; free(t);
    return x;
}

int main() {
    push(10); push(20); push(30);
    printf("Popped %d\\n", pop());
    return 0;
}`;

const STACK_OUTPUT = 'Pushed 10\nPushed 20\nPushed 30\nPopped 30\n';

function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return todayStr(d);
}

async function main() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected. Clearing old data...');
  await Promise.all([User.deleteMany({}), Classroom.deleteMany({}), Record.deleteMany({}), LabSession.deleteMany({})]);

  const teacher = await User.create({
    name: 'Prof. Pallavi',
    email: 'teacher@labbook.test',
    password: 'teacher123',
    role: 'teacher',
    department: 'CSE',
  });

  const studentData = [
    ['1AT24CS020', 'Anjalee'],
    ['1AT24CS021', 'Ankitha M'],
    ['1AT24CS023', 'Aravind L'],
    ['1AT24CS024', 'Arbind Kumar'],
    ['1AT24CS025', 'Arghaneel Das'],
    ['1AT24CS031', 'Avinash Rajput'],
    ['1AT24CS032', 'Ayush'],
  ];
  const students = [];
  for (const [rollNo, name] of studentData) {
    students.push(
      await User.create({
        name,
        rollNo,
        email: `${rollNo.toLowerCase()}@labbook.test`,
        password: 'student123',
        role: 'student',
        department: 'CSE',
      })
    );
  }

  const classroom = await Classroom.create({
    name: 'Data Structures Lab',
    subjectCode: 'BCS304L',
    section: 'CSE-A',
    academicYear: '2026-27',
    teacher: teacher._id,
    students: students.map((s) => s._id),
    joinCode: 'DSLCSA',
  });

  // Last week's experiment: everyone submitted, most approved
  const lastWeek = daysAgo(7);
  for (const [i, s] of students.entries()) {
    if (i === 3) continue; // Arbind didn't submit
    const approved = i < 4;
    await Record.create({
      student: s._id,
      classroom: classroom._id,
      labDate: lastWeek,
      expNo: 6,
      title: 'Stack using a linked list',
      aim: 'To implement a stack using a singly linked list with push and pop operations.',
      algorithm: '1. Start.\n2. Push: create a node, link it to top, make it the new top.\n3. Pop: if top is NULL report underflow, else remove top and return its data.\n4. Stop.',
      language: 'c',
      code: STACK_CODE,
      output: STACK_OUTPUT,
      result: 'The stack was implemented using a linked list and all operations worked correctly.',
      outputSource: 'executed',
      verifiedRun: { at: new Date(), codeHash: sha256(STACK_CODE), stdinHash: sha256(''), timeSec: 0.01, status: 'Accepted' },
      status: approved ? 'approved' : 'submitted',
      submittedAt: new Date(),
      inLab: true,
      marks: approved ? 9 : undefined,
      reviewedAt: approved ? new Date() : undefined,
      reviewedBy: approved ? teacher._id : undefined,
    });
  }

  console.log('\nDemo data ready:');
  console.log('  Teacher : teacher@labbook.test / teacher123');
  console.log('  Student : 1AT24CS025 / student123  (any USN above works, same password)');
  console.log('  Class join code: DSLCSA');
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
