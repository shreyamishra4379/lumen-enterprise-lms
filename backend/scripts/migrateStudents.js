/**
 * migrateStudents.js
 *
 * One-time migration: copies any documents in the legacy "students" collection
 * into the unified "users" collection, then reports what was migrated.
 *
 * Safe to run multiple times — uses upsert on email so duplicates are skipped.
 *
 * Usage:
 *   node scripts/migrateStudents.js
 */

require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const User = require("../models/User");

async function migrate() {
  await connectDB();

  // Access the legacy collection directly — we don't want to require the
  // Student model file because it may be deleted in the future.
  const db = mongoose.connection.db;

  const collections = await db.listCollections({ name: "students" }).toArray();
  if (collections.length === 0) {
    console.log("No 'students' collection found — nothing to migrate.");
    process.exit(0);
  }

  const students = await db.collection("students").find({}).toArray();
  console.log(`Found ${students.length} document(s) in 'students' collection.`);

  if (students.length === 0) {
    console.log("Collection is empty — nothing to migrate.");
    process.exit(0);
  }

  let migrated = 0;
  let skipped = 0;

  for (const s of students) {
    const email = s.email?.toLowerCase()?.trim();
    if (!email) {
      console.warn(`Skipping student _id=${s._id} — no email.`);
      skipped++;
      continue;
    }

    const existing = await User.findOne({ email });
    if (existing) {
      console.log(`  SKIP  ${email} — already exists in users (role: ${existing.role})`);
      skipped++;
      continue;
    }

    await User.create({
      _id: s._id,              // preserve original ObjectId so course.students refs stay valid
      name: s.name ?? "Migrated Student",
      email,
      password: s.password,   // already hashed from the old system
      role: "student",
      status: "active",        // assume previously active students remain active
      organizationId: null,    // no org — super_admin can assign later
      createdAt: s.createdAt ?? new Date(),
      updatedAt: s.updatedAt ?? new Date()
    });

    console.log(`  OK    ${email} migrated as student`);
    migrated++;
  }

  console.log(`\nDone. Migrated: ${migrated}  Skipped: ${skipped}`);

  // Rename the old collection so it's not accidentally used again
  if (migrated > 0) {
    await db.renameCollection("students", "students_migrated_backup");
    console.log("Renamed 'students' → 'students_migrated_backup' for safety.");
  }

  process.exit(0);
}

migrate().catch(err => {
  console.error("Migration failed:", err);
  process.exit(1);
});
