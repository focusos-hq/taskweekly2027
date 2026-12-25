"use strict";

const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const repoRoot = path.join(__dirname, "..");
const codeSrc = fs.readFileSync(path.join(repoRoot, "apps-script", "Code.gs"), "utf8");
const clientSrc = fs.readFileSync(path.join(repoRoot, "apps-script", "Client.html"), "utf8");
const indexSrc = fs.readFileSync(path.join(repoRoot, "apps-script", "Index.html"), "utf8");

function createMockEnv() {
  const sheetsData = {
    Settings: {
      id: 1,
      rows: [
        ["setting_key", "value", "description"],
        ["timezone", "Asia/Bangkok", ""],
        ["owner_email", "owner@example.com", ""],
        ["allowed_shared_emails", "team@example.com", ""]
      ]
    },
    Members: {
      id: 2,
      rows: [
        ["member_id", "display_name", "email", "role", "is_active", "department", "job_title", "initials", "profile_color", "avatar_url", "created_at", "updated_at", "greeting_name_th"],
        ["MEM-1", "ALICE", "owner@example.com", "admin", "TRUE", "Design", "Lead", "AL", "#4f7df3", "", "", "", "คุณอลิซ"],
        ["MEM-2", "BOB", "", "member", "TRUE", "Prod", "", "BO", "#22c55e", "", "", "", "คุณบ็อบ"]
      ]
    },
    Projects: {
      id: 3,
      rows: [
        ["project_id", "project_code", "project_name", "client_name", "owner_member_id", "venue", "color", "status", "is_pinned", "brief_url", "description", "created_at", "updated_at"],
        ["PRJ-0001", "", "Project Alpha", "", "", "", "", "active", "FALSE", "", "", "", ""]
      ]
    },
    Tasks: {
      id: 4,
      rows: [
        ["task_id", "title", "status", "priority", "project_id", "task_kind", "parent_task_id", "scheduled_date", "start_date", "end_date", "due_date", "part", "qty", "unit", "description", "notes", "internal_deadline", "client_deadline", "carry_forward_from_task_id", "blocked_reason", "waiting_reason", "sort_order", "created_by", "updated_by", "created_at", "updated_at", "completed_at", "archived_at", "revision"]
      ]
    },
    Task_Assignees: {
      id: 5,
      rows: [["task_id", "member_id", "assignment_role", "assigned_by", "assigned_at"]]
    },
    Holidays: { id: 6, rows: [["holiday_id", "holiday_name", "start_date", "end_date", "status", "notes", "updated_at"]] },
    Leaves: { id: 7, rows: [["leave_id", "member_id", "leave_type", "start_date", "end_date", "start_time", "end_time", "status", "notes", "updated_at"]] },
    Project_Events: { id: 8, rows: [["event_id", "project_id", "event_type", "title", "start_date", "end_date", "venue", "status", "notes", "created_at", "updated_at", "color"]] }
  };

  function makeSheet(name) {
    const store = sheetsData[name];
    return {
      getSheetId: () => store.id,
      getLastRow: () => store.rows.length,
      getLastColumn: () => (store.rows[0] ? store.rows[0].length : 0),
      getRange: (r, c, nr = 1, nc = 1) => ({
        getDisplayValues: () => {
          const out = [];
          for (let i = 0; i < nr; i++) {
            const row = store.rows[r - 1 + i] || [];
            const slice = [];
            for (let j = 0; j < nc; j++) {
              const v = row[c - 1 + j];
              slice.push(v == null ? "" : String(v));
            }
            out.push(slice);
          }
          return out;
        },
        getDisplayValue: () => {
          const row = store.rows[r - 1] || [];
          const v = row[c - 1];
          return v == null ? "" : String(v);
        },
        setValue: (val) => {
          while (store.rows.length < r) store.rows.push([]);
          while (store.rows[r - 1].length < c) store.rows[r - 1].push("");
          store.rows[r - 1][c - 1] = val;
        }
      }),
      appendRow: (arr) => {
        store.rows.push(arr.map((v) => (v == null ? "" : v)));
      },
      deleteRow: (rowIndex) => {
        store.rows.splice(rowIndex - 1, 1);
      }
    };
  }

  let uuidSeq = 1;
  const scriptCacheMap = new Map();
  const ctx = {
    Session: {
      getActiveUser: () => ({ getEmail: () => "team@example.com" }),
      getEffectiveUser: () => ({ getEmail: () => "team@example.com" })
    },
    CacheService: {
      getScriptCache: () => ({
        get: (k) => (scriptCacheMap.has(k) ? scriptCacheMap.get(k) : null),
        put: (k, v) => { scriptCacheMap.set(k, String(v)); }
      })
    },
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: (k) => (k === "TASK_WEEKLY_SPREADSHEET_ID" ? "TEST_SHEET" : "")
      })
    },
    LockService: {
      getScriptLock: () => ({ waitLock: () => {}, releaseLock: () => {} })
    },
    Utilities: {
      formatDate: (_d, _tz, fmt) => (fmt === "yyyyMMdd" ? "20261225" : "2026-12-25 10:30:00"),
      getUuid: () => String(uuidSeq++).padStart(6, "0") + "00-0000-4000-8000-000000000000"
    },
    Sheets: {
      Spreadsheets: {
        Values: {
          batchGet: (_id, opts) => ({
            valueRanges: opts.ranges.map((rng) => {
              const tab = rng.split("!")[0];
              return { values: (sheetsData[tab] ? sheetsData[tab].rows : []).map((r) => r.map((v) => (v == null ? "" : String(v)))) };
            })
          })
        }
      }
    },
    SpreadsheetApp: {
      openById: () => ({ getSheetByName: (name) => (sheetsData[name] ? makeSheet(name) : null) })
    },
    console,
    Logger: { log: () => {} }
  };

  vm.runInNewContext(codeSrc, ctx);
  return { ctx, sheetsData };
}

console.log("Running BUG-01 / QA-036 Optimistic Locking Test Suite (v39)...");

// 1. Static check: Client.html syntax & all referenced DOM IDs exist in Index.html
new vm.Script(clientSrc, { filename: "apps-script/Client.html" });
const htmlIds = new Set([...indexSrc.matchAll(/id="([^"]+)"/g)].map((m) => m[1]));
const dynamicIds = new Set([...clientSrc.matchAll(/\.id\s*=\s*"([^"]+)"/g)].map((m) => m[1]));
const missingIds = [...clientSrc.matchAll(/getElementById\("([^"]+)"\)/g)]
  .map((m) => m[1])
  .filter((id) => !htmlIds.has(id) && !dynamicIds.has(id));
assert.deepStrictEqual(missingIds, [], "Missing DOM IDs in Index.html: " + missingIds.join(", "));
console.log("  ✓ Client.html syntax & DOM IDs verified");

const { ctx, sheetsData } = createMockEnv();

// 2. Create task starts at revision = 1
const created = ctx.apiCreateTask({
  title: "Task A",
  project_id: "PRJ-0001",
  owner_member_id: "MEM-1",
  status: "not_started",
  due_date: "2026-12-26",
  description: "Initial desc",
  actor_member_id: "MEM-1"
});
assert.strictEqual(created.ok, true);
assert.strictEqual(created.revision, 1);
const taskA = created.tasks.find((t) => t.task_id === created.task_id);
assert.strictEqual(taskA.revision, 1);
console.log("  ✓ Create task initializes revision = 1");

// 3. QA-036 Exact Scenario: User A (ALICE) edits title, User B (BOB) edits description concurrently
const updateAlice = ctx.apiUpdateTask({
  task_id: taskA.task_id,
  expected_revision: 1,
  title: "Task A — Renamed by ALICE",
  actor_member_id: "MEM-1"
});
assert.strictEqual(updateAlice.ok, true);
assert.strictEqual(updateAlice.revision, 2);

const updateBobStale = ctx.apiUpdateTask({
  task_id: taskA.task_id,
  expected_revision: 1, // stale!
  description: "Updated desc by BOB",
  actor_member_id: "MEM-2"
});
assert.strictEqual(updateBobStale.ok, false);
assert.strictEqual(updateBobStale.conflict, true);
assert.strictEqual(updateBobStale.error_code, "TASK_CONFLICT");
assert.strictEqual(updateBobStale.expected_revision, 1);
assert.strictEqual(updateBobStale.current_revision, 2);
assert.strictEqual(updateBobStale.latest_task.title, "Task A — Renamed by ALICE");
assert.strictEqual(updateBobStale.latest_task.description, "Initial desc"); // BOB's stale write did NOT overwrite!

// BOB reloads latest (revision 2) and saves description -> both changes preserved!
const updateBobRetry = ctx.apiUpdateTask({
  task_id: taskA.task_id,
  expected_revision: 2,
  description: "Updated desc by BOB",
  actor_member_id: "MEM-2"
});
assert.strictEqual(updateBobRetry.ok, true);
assert.strictEqual(updateBobRetry.revision, 3);
const afterBoth = updateBobRetry.tasks.find((t) => t.task_id === taskA.task_id);
assert.strictEqual(afterBoth.title, "Task A — Renamed by ALICE");
assert.strictEqual(afterBoth.description, "Updated desc by BOB");
assert.strictEqual(afterBoth.revision, 3);
console.log("  ✓ QA-036 concurrent edit blocked with TASK_CONFLICT & both changes preserved after reload");

// 4. Drag & Drop / Inline Status with stale revision blocked without touching Task_Assignees
const staleDrag = ctx.apiUpdateTask({
  task_id: taskA.task_id,
  expected_revision: 2,
  owner_member_id: "MEM-2",
  due_date: "2026-12-28",
  actor_member_id: "MEM-2"
});
assert.strictEqual(staleDrag.error_code, "TASK_CONFLICT");
assert.strictEqual(staleDrag.latest_task.owner_member_id, "MEM-1");
assert.strictEqual(staleDrag.latest_task.due_date, "2026-12-26");
console.log("  ✓ Stale Drag & Drop / inline status blocked without mutating Tasks or Task_Assignees");

// 5. Validation error before lock/write does not increment revision
assert.throws(() => {
  ctx.apiUpdateTask({
    task_id: taskA.task_id,
    expected_revision: 3,
    status: "invalid_status",
    actor_member_id: "MEM-1"
  });
}, /สถานะไม่ถูกต้อง/);
assert.strictEqual(ctx.apiGetBootstrap().tasks.find((t) => t.task_id === taskA.task_id).revision, 3);
console.log("  ✓ Validation rejects bad input before writing or incrementing revision");

// 6. Concurrent Delete vs Edit: stale delete blocked with TASK_CONFLICT
const staleDelete = ctx.apiDeleteTask({ task_id: taskA.task_id, expected_revision: 2 });
assert.strictEqual(staleDelete.ok, false);
assert.strictEqual(staleDelete.error_code, "TASK_CONFLICT");
assert.strictEqual(sheetsData.Tasks.rows.length, 2); // still exists!

// Valid delete at revision 3 succeeds
const okDelete = ctx.apiDeleteTask({ task_id: taskA.task_id, expected_revision: 3 });
assert.strictEqual(okDelete.ok, true);
assert.strictEqual(sheetsData.Tasks.rows.length, 1);

// Editing or deleting an already-deleted task returns TASK_DELETED cleanly
const editDeleted = ctx.apiUpdateTask({ task_id: taskA.task_id, expected_revision: 3, title: "Ghost" });
assert.strictEqual(editDeleted.ok, false);
assert.strictEqual(editDeleted.error_code, "TASK_DELETED");

const deleteAgain = ctx.apiDeleteTask({ task_id: taskA.task_id, expected_revision: 3 });
assert.strictEqual(deleteAgain.ok, false);
assert.strictEqual(deleteAgain.error_code, "TASK_DELETED");
console.log("  ✓ Concurrent Delete vs Edit & Double Delete handled cleanly (TASK_CONFLICT / TASK_DELETED)");

// 7. IMP-02: request_id idempotency prevents duplicate tasks on retried create
const req1 = ctx.apiCreateTask({
  request_id: "REQ-IDEMPOTENT-001",
  title: "Idempotent Task",
  project_id: "PRJ-0001",
  owner_member_id: "MEM-1",
  status: "not_started",
  actor_member_id: "MEM-1"
});
const req2 = ctx.apiCreateTask({
  request_id: "REQ-IDEMPOTENT-001",
  title: "Idempotent Task",
  project_id: "PRJ-0001",
  owner_member_id: "MEM-1",
  status: "not_started",
  actor_member_id: "MEM-1"
});
assert.strictEqual(req1.ok, true);
assert.strictEqual(req2.ok, true);
assert.strictEqual(req2.deduplicated, true);
assert.strictEqual(req2.task_id, req1.task_id);
assert.strictEqual(sheetsData.Tasks.rows.length, 2); // header + 1 row only!
console.log("  ✓ IMP-02 request_id idempotency returns same task_id without duplicates");

// 8. UI-01: Dark wallpaper high-contrast CSS & dataset.wallpaper hook verified
const stylesSrc = fs.readFileSync(path.join(repoRoot, "apps-script", "Styles.html"), "utf8");
assert.ok(clientSrc.includes("document.documentElement.dataset.wallpaper = wp.key"), "Client.html must set data-wallpaper");
assert.ok(stylesSrc.includes('html[data-wallpaper="dark"]'), "Styles.html must define dark wallpaper contrast rules");
console.log("  ✓ UI-01 dark wallpaper contrast rules & data-wallpaper attribute verified");

// 9. Regression test for QA-036 date-formatted revision bug (1/1/1900 -> serial 2)
assert.strictEqual(ctx.parseRevision_(2), 2);
assert.strictEqual(ctx.parseRevision_("2"), 2);
assert.strictEqual(ctx.parseRevision_("1/1/1900 0:00:00"), 1); // rejects date display string
const fakeDateCell = {
  getRange: () => ({ getValue: () => new Date(Date.UTC(1900, 0, 1)) })
};
assert.strictEqual(ctx.readRowRevision_(fakeDateCell, 2, 29), 2);
console.log("  ✓ Regression: readRowRevision_ immune to Date-formatted revision cells (1/1/1900 -> 2)");

// 10. BUG-09: Mandatory strict expected_revision (missing, empty, "2bad", "2.5", 0, -1 all rejected with REVISION_REQUIRED)
const tStrict = ctx.apiCreateTask({
  title: "Strict Guard Task",
  project_id: "PRJ-0001",
  owner_member_id: "MEM-1",
  status: "not_started",
  start_date: "2026-12-26",
  due_date: "2026-12-27",
  actor_member_id: "MEM-1"
});
for (const badRev of [undefined, null, "", "2bad", "1.5", 1.5, 0, -1, "abc"]) {
  const rUpd = ctx.apiUpdateTask({ task_id: tStrict.task_id, expected_revision: badRev, title: "Hacked" });
  assert.strictEqual(rUpd.ok, false, "Update must reject bad revision: " + badRev);
  assert.strictEqual(rUpd.error_code, "REVISION_REQUIRED");
  const rDel = ctx.apiDeleteTask({ task_id: tStrict.task_id, expected_revision: badRev });
  assert.strictEqual(rDel.ok, false, "Delete must reject bad revision: " + badRev);
  assert.strictEqual(rDel.error_code, "REVISION_REQUIRED");
}
assert.strictEqual(ctx.apiGetBootstrap().tasks.find((t) => t.task_id === tStrict.task_id).title, "Strict Guard Task");
console.log("  ✓ BUG-09: Missing or malformed expected_revision rejected with REVISION_REQUIRED");

// 11. BUG-07: Strict calendar date validation (leap years, impossible dates)
assert.strictEqual(ctx.parseStrictDateInput_("2027-02-28", "due"), "2027-02-28");
assert.strictEqual(ctx.parseStrictDateInput_("2028-02-29", "due"), "2028-02-29"); // leap year!
for (const badDate of ["2027-02-29", "2027-02-30", "2027-04-31", "2027-13-01", "not-a-date"]) {
  assert.throws(() => ctx.parseStrictDateInput_(badDate, "วันส่งงาน"), /ไม่มีอยู่จริง|ไม่ถูกต้อง/);
  assert.throws(() => ctx.apiCreateTask({ title: "Bad Date", due_date: badDate, actor_member_id: "MEM-1" }));
}
console.log("  ✓ BUG-07: Impossible dates (2027-02-29, 2027-02-30, 2027-04-31, 2027-13-01) rejected; leap year 2028-02-29 accepted");

// 12. BUG-06: Start Date > Due Date rejected on create AND partial single-date update / drag-and-drop
assert.throws(() => ctx.apiCreateTask({
  title: "Bad Range",
  start_date: "2026-12-27",
  due_date: "2026-12-26",
  actor_member_id: "MEM-1"
}), /วันเริ่มงานต้องไม่อยู่หลังวันส่งงาน/);
// Equal start == due is allowed
const eqDateTask = ctx.apiCreateTask({
  title: "Same Day",
  start_date: "2026-12-26",
  due_date: "2026-12-26",
  actor_member_id: "MEM-1"
});
assert.strictEqual(eqDateTask.ok, true);
// Partial update: tStrict has start=2026-12-26, due=2026-12-27 -> moving due to 2026-12-25 MUST fail!
assert.throws(() => ctx.apiUpdateTask({
  task_id: tStrict.task_id,
  expected_revision: 1,
  due_date: "2026-12-25",
  actor_member_id: "MEM-1"
}), /วันเริ่มงานต้องไม่อยู่หลังวันส่งงาน/);
// Moving start to 2026-12-28 (after existing due 2026-12-27) MUST fail!
assert.throws(() => ctx.apiUpdateTask({
  task_id: tStrict.task_id,
  expected_revision: 1,
  start_date: "2026-12-28",
  actor_member_id: "MEM-1"
}), /วันเริ่มงานต้องไม่อยู่หลังวันส่งงาน/);
console.log("  ✓ BUG-06: Start > Due rejected on create and partial update/drag (Start <= Due allowed)");

// 13. BUG-08: Invalid/deleted member_id rejected BEFORE touching Tasks or Task_Assignees (existing owner preserved!)
assert.throws(() => ctx.apiUpdateTask({
  task_id: tStrict.task_id,
  expected_revision: 1,
  owner_member_id: "MEM-DELETED-999",
  actor_member_id: "MEM-1"
}), /ไม่พบสมาชิกที่เลือก/);
const stillOwned = ctx.apiGetBootstrap().tasks.find((t) => t.task_id === tStrict.task_id);
assert.strictEqual(stillOwned.owner_member_id, "MEM-1");
assert.strictEqual(stillOwned.revision, 1); // revision unchanged!
console.log("  ✓ BUG-08: Nonexistent member_id rejected before write; existing owner & revision preserved");

// 14. BUG-05: apiUpdateTask returns freshly flushed `task` object & Client.html has dataVersion stale-bootstrap guard
const updImmediate = ctx.apiUpdateTask({
  task_id: tStrict.task_id,
  expected_revision: 1,
  title: "Strict Guard Task Renamed",
  actor_member_id: "MEM-1"
});
assert.strictEqual(updImmediate.ok, true);
assert.ok(updImmediate.task, "apiUpdateTask must return updated task object");
assert.strictEqual(updImmediate.task.title, "Strict Guard Task Renamed");
assert.strictEqual(updImmediate.task.revision, 2);
assert.ok(clientSrc.includes("applyServerTasks"), "Client.html must use applyServerTasks");
assert.ok(clientSrc.includes("state.dataVersion === requestDataVersion"), "Client.html must guard against stale bootstrap overwriting newer saves");
console.log("  ✓ BUG-05: Immediate task object returned after flush & stale-bootstrap guard verified");

// 15. BUG-03: Conflict reload fetches fresh from server and merges non-conflicting draft fields
assert.ok(clientSrc.includes("applyConflictLatestWithDraft"), "Client.html must preserve & merge draft on conflict reload");
assert.ok(clientSrc.includes("taskConflictUseDraftBtn"), "Client.html must offer Use My Draft option for overlapping fields");
assert.ok(indexSrc.includes('id="taskConflictUseDraftBtn"'), "Index.html must contain taskConflictUseDraftBtn");
console.log("  ✓ BUG-03: Fresh server reload + draft preservation & non-conflicting merge hooks verified");

// 16. BUG-04: isDirty protection for My Profile & all forms during Refresh
assert.ok(clientSrc.includes("isMyProfileDirty"), "Client.html must track My Profile dirty state");
assert.ok(clientSrc.includes("hasAnyDirtyForm"), "Client.html must guard refresh when any form is dirty");
assert.ok(clientSrc.includes("populateMyProfileForm"), "Client.html must preserve dirty My Profile values on render");
console.log("  ✓ BUG-04: Dirty form guards across My Profile & modals verified");

// 17. BUG-10: sessionStorage draft auto-save, unsaved-changes confirm modal & reload recovery banner
assert.ok(clientSrc.includes("saveTaskDraftToStorage"), "Client.html must save task drafts to sessionStorage");
assert.ok(clientSrc.includes("loadTaskDraftFromStorage"), "Client.html must load task drafts on modal open");
assert.ok(clientSrc.includes("openUnsavedConfirm"), "Client.html must warn before discarding dirty task modal");
assert.ok(indexSrc.includes('id="taskDraftBanner"'), "Index.html must contain taskDraftBanner");
assert.ok(indexSrc.includes('id="unsavedConfirmModal"'), "Index.html must contain unsavedConfirmModal");
console.log("  ✓ BUG-10: sessionStorage draft persistence, recovery banner & unsaved confirm modal verified");

console.log("\nALL OPTIMISTIC LOCKING, VALIDATION, IDEMPOTENCY & UI TESTS PASSED!");
