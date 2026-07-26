/**
 * migratePhase2.js — one-time migration for Phase 2 schema changes.
 *
 * What it does (all operations are safe to re-run):
 *
 *  1. Users without a status field → set status:"active" if role is not "pending"
 *  2. Courses without organizationId → try to derive from the teacher's org
 *  3. Courses without a status field → set status:"active"
 *  4. Courses without departmentId → leave as null (departmentId is optional)
 *  5. Organizations: migrate boolean isActive→status if any old docs exist
 *  6. Organizations: add empty settings sub-doc if missing
 *
 * Run: node scripts/migratePhase2.js
 */
require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("../config/db");

async function migrate() {
  await connectDB();
  const db = mongoose.connection;

  console.log("\n── Phase 2 Migration ──────────────────────────────");

  // ── 1. Users: backfill status ───────────────────────────────────────────────
  const usersNoStatus = await db.collection("users").countDocuments({
    status: { $exists: false }
  });
  if (usersNoStatus > 0) {
    // Non-pending users that predate the status field → mark active
    const r1 = await db.collection("users").updateMany(
      { status: { $exists: false }, role: { $ne: "pending" } },
      { $set: { status: "active" } }
    );
    const r2 = await db.collection("users").updateMany(
      { status: { $exists: false }, role: "pending" },
      { $set: { status: "pending" } }
    );
    console.log(`Users: backfilled status for ${r1.modifiedCount + r2.modifiedCount} docs`);
  } else {
    console.log("Users: status field already present on all docs — skipped");
  }

  // ── 2 & 3. Courses: backfill organizationId + status ───────────────────────
  const coursesNeedWork = await db.collection("courses").countDocuments({
    $or: [
      { organizationId: { $exists: false } },
      { status: { $exists: false } }
    ]
  });

  if (coursesNeedWork > 0) {
    // Set status on all courses that don't have it
    const rs = await db.collection("courses").updateMany(
      { status: { $exists: false } },
      { $set: { status: "active" } }
    );
    console.log(`Courses: backfilled status for ${rs.modifiedCount} docs`);

    // For courses without organizationId, derive from their teacher
    const coursesNoOrg = await db.collection("courses")
      .find({ organizationId: { $exists: false } })
      .toArray();

    let fixed = 0;
    let unresolved = 0;
    for (const course of coursesNoOrg) {
      if (!course.teacher) { unresolved++; continue; }
      const teacher = await db.collection("users").findOne({ _id: course.teacher });
      if (teacher?.organizationId) {
        await db.collection("courses").updateOne(
          { _id: course._id },
          { $set: { organizationId: teacher.organizationId } }
        );
        fixed++;
      } else {
        unresolved++;
        console.warn(`  WARN: Course "${course.title}" (_id=${course._id}) — teacher has no org; left without organizationId`);
      }
    }
    if (fixed > 0)       console.log(`Courses: derived organizationId for ${fixed} docs from teacher`);
    if (unresolved > 0)  console.log(`Courses: ${unresolved} docs could not be resolved — manual fix needed`);
  } else {
    console.log("Courses: organizationId + status already present on all docs — skipped");
  }

  // ── 4. Organizations: migrate isActive boolean → status string ──────────────
  const orgsOldFormat = await db.collection("organizations").countDocuments({
    isActive: { $exists: true },
    status:   { $exists: false }
  });
  if (orgsOldFormat > 0) {
    await db.collection("organizations").updateMany(
      { isActive: true,  status: { $exists: false } },
      { $set: { status: "active" },   $unset: { isActive: "" } }
    );
    await db.collection("organizations").updateMany(
      { isActive: false, status: { $exists: false } },
      { $set: { status: "suspended" }, $unset: { isActive: "" } }
    );
    console.log(`Organizations: migrated isActive → status for ${orgsOldFormat} docs`);
  } else {
    console.log("Organizations: isActive already migrated — skipped");
  }

  // ── 5. Organizations: add default settings sub-doc if missing ───────────────
  const orgsNoSettings = await db.collection("organizations").countDocuments({
    settings: { $exists: false }
  });
  if (orgsNoSettings > 0) {
    await db.collection("organizations").updateMany(
      { settings: { $exists: false } },
      {
        $set: {
          settings: {
            themeColor: "#4F46E5",
            language: "en",
            timezone: "UTC",
            academicYear: "",
            currentSemester: ""
          }
        }
      }
    );
    console.log(`Organizations: added default settings to ${orgsNoSettings} docs`);
  } else {
    console.log("Organizations: settings sub-doc already present — skipped");
  }

  console.log("\n── Migration complete ─────────────────────────────\n");
  process.exit(0);
}

migrate().catch(err => {
  console.error("Migration failed:", err.message);
  process.exit(1);
});
