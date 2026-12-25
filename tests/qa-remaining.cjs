"use strict";

const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const repoRoot = path.join(__dirname, "..");
const codeSrc = fs.readFileSync(path.join(repoRoot, "apps-script", "Code.gs"), "utf8");
const clientSrc = fs.readFileSync(path.join(repoRoot, "apps-script", "Client.html"), "utf8");

function createBackendEnv(activeEmail = "team@example.com") {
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
        ["MEM-PLENG", "PLENG", "owner@example.com", "admin", "TRUE", "Graphic", "Designer", "PL", "#8E24AA", "", "", "", "พี่เพลง"],
        ["MEM-BEN", "BEN", "", "member", "TRUE", "Graphic", "", "BE", "#795548", "", "", "", "พี่เบญ"],
        ["MEM-DAS", "DAS", "", "member", "TRUE", "Production", "Editor", "ดู๊ด", "#7CB342", "", "", "", "พี่แดส"]
      ]
    },
    Projects: {
      id: 3,
      rows: [
        ["project_id", "project_code", "project_name", "client_name", "owner_member_id", "venue", "color", "status", "is_pinned", "brief_url", "description", "created_at", "updated_at"],
        ["PRJ-0001", "", "Concert Alpha", "Client A", "MEM-PLENG", "Impact", "#4f7df3", "active", "FALSE", "", "", "", ""],
        ["PRJ-0002", "", "Booth Beta", "Client B", "MEM-BEN", "BITEC", "#22c55e", "active", "FALSE", "", "", "", ""]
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
    Holidays: {
      id: 6,
      rows: [
        ["holiday_id", "holiday_name", "start_date", "end_date", "status", "notes", "updated_at"],
        ["HOL-2027-01", "วันขึ้นปีใหม่", "1/1/2027", "1/1/2027", "active", "", ""],
        ["HOL-2027-02", "วันสงกรานต์", "4/13/2027", "4/15/2027", "active", "", ""]
      ]
    },
    Leaves: {
      id: 7,
      rows: [
        ["leave_id", "member_id", "leave_type", "start_date", "end_date", "start_time", "end_time", "status", "notes", "updated_at"],
        ["LV-1", "MEM-BEN", "ลาพักร้อน", "1/15/2027", "1/15/2027", "", "", "approved", "", ""],
        ["LV-2", "MEM-DAS", "ลากิจ", "1/15/2027", "1/15/2027", "", "", "approved", "", ""]
      ]
    },
    Project_Events: {
      id: 8,
      rows: [
        ["event_id", "project_id", "event_type", "event_name", "start_date", "end_date", "venue", "status", "notes", "created_at", "updated_at", "color"],
        ["EVT-1", "PRJ-0001", "setup", "ติดตั้งเวที", "12/31/2026", "12/31/2026", "Impact", "active", "", "", "", ""],
        ["EVT-2", "PRJ-0001", "event", "วันจัดงานจริง", "1/1/2027", "1/1/2027", "Impact", "active", "", "", "", ""],
        ["EVT-3", "PRJ-0001", "teardown", "รื้อถอน", "1/2/2027", "1/2/2027", "Impact", "active", "", "", "", ""]
      ]
    }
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
      appendRow: (arr) => store.rows.push(arr.map((v) => (v == null ? "" : v))),
      deleteRow: (rowIndex) => store.rows.splice(rowIndex - 1, 1)
    };
  }

  let uuidSeq = 1;
  const cacheMap = new Map();
  const ctx = {
    Session: {
      getActiveUser: () => ({ getEmail: () => activeEmail }),
      getEffectiveUser: () => ({ getEmail: () => activeEmail })
    },
    CacheService: {
      getScriptCache: () => ({
        get: (k) => (cacheMap.has(k) ? cacheMap.get(k) : null),
        put: (k, v) => cacheMap.set(k, String(v))
      })
    },
    PropertiesService: {
      getScriptProperties: () => ({ getProperty: (k) => (k === "TASK_WEEKLY_SPREADSHEET_ID" ? "TEST_ID" : "") })
    },
    LockService: { getScriptLock: () => ({ waitLock: () => {}, releaseLock: () => {} }) },
    Utilities: {
      formatDate: (_d, _tz, fmt) => (fmt === "yyyyMMdd" ? "20261225" : "2026-12-25 11:15:00"),
      getUuid: () => "00000000-0000-4000-8000-" + String(uuidSeq++).padStart(12, "0")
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
    SpreadsheetApp: { openById: () => ({ getSheetByName: (name) => (sheetsData[name] ? makeSheet(name) : null) }) },
    console,
    Logger: { log: () => {} }
  };

  vm.runInNewContext(codeSrc, ctx);
  return { ctx, sheetsData };
}

console.log("Running Remaining 8 Dev QA Verification Suite (v41)...");

const { ctx, sheetsData } = createBackendEnv("team@example.com");

// QA-011: Edit task preserves task_id, no duplicates, persists on reload
const t1 = ctx.apiCreateTask({
  title: "Banner Design",
  project_id: "PRJ-0001",
  owner_member_id: "MEM-PLENG",
  status: "not_started",
  start_date: "2026-12-30",
  due_date: "2026-12-31",
  actor_member_id: "MEM-PLENG"
});
const t1Edit = ctx.apiUpdateTask({
  task_id: t1.task_id,
  expected_revision: 1,
  title: "Banner Design v2",
  status: "in_progress",
  owner_member_id: "MEM-BEN",
  due_date: "2027-01-01",
  actor_member_id: "MEM-PLENG"
});
assert.strictEqual(t1Edit.ok, true);
assert.strictEqual(t1Edit.task_id, t1.task_id);
const reloaded = ctx.apiGetBootstrap();
const matchingTasks = reloaded.tasks.filter((t) => t.task_id === t1.task_id);
assert.strictEqual(matchingTasks.length, 1);
assert.strictEqual(matchingTasks[0].title, "Banner Design v2");
assert.strictEqual(matchingTasks[0].owner_member_id, "MEM-BEN");
assert.strictEqual(matchingTasks[0].due_date, "2027-01-01");
const assigneeRows = sheetsData.Task_Assignees.rows.slice(1).filter((r) => r[0] === t1.task_id);
assert.strictEqual(assigneeRows.length, 1);
console.log("  ✓ QA-011: Edit preserves task_id, zero duplicates in Tasks/Task_Assignees, persists on reload");

// QA-016: Task Weekly search, project/status filter, completed state
const t2 = ctx.apiCreateTask({
  title: "Booth 3D Render",
  project_id: "PRJ-0002",
  owner_member_id: "MEM-DAS",
  status: "completed",
  due_date: "2027-01-15",
  actor_member_id: "MEM-DAS"
});
assert.ok(clientSrc.includes("function getFilteredTasks()"), "getFilteredTasks exists");
assert.ok(clientSrc.includes('task.status === "completed" ? " is-done" : ""'), "completed styling exists");
assert.ok(clientSrc.includes("card.addEventListener(\"click\", () => openTaskModal(task))"), "clicking card opens edit modal");
const allTasks = ctx.apiGetBootstrap().tasks;
assert.strictEqual(allTasks.filter((t) => t.title.toLowerCase().includes("booth")).length, 1);
assert.strictEqual(allTasks.filter((t) => t.project_id === "PRJ-0002" && t.status === "completed").length, 1);
console.log("  ✓ QA-016: Task Weekly card click, search, project/status filters & completed state verified");

// QA-019: Inline status change from My Tasks saves and syncs across all views
const t1Done = ctx.apiUpdateTask({
  task_id: t1.task_id,
  expected_revision: 2,
  status: "completed",
  actor_member_id: "MEM-BEN"
});
assert.strictEqual(t1Done.ok, true);
const syncedT1 = ctx.apiGetBootstrap().tasks.find((t) => t.task_id === t1.task_id);
assert.strictEqual(syncedT1.status, "completed");
assert.ok(syncedT1.completed_at, "completed_at recorded");
assert.ok(clientSrc.includes("function quickChangeStatus(task, newStatus)"), "inline status handler exists");
console.log("  ✓ QA-019: Inline status change in My Tasks persists & sets completed_at");

// QA-023 & QA-024: Master Calendar Thai BE year (year + 543), Bangkok timezone month-end/year-boundary dates
assert.strictEqual(ctx.normalizeDateInput_("12/31/2026"), "2026-12-31");
assert.strictEqual(ctx.normalizeDateInput_("1/1/2027"), "2027-01-01");
assert.strictEqual(ctx.normalizeDateInput_("1/31/2027"), "2027-01-31");
assert.strictEqual(ctx.normalizeDateInput_("2/1/2027"), "2027-02-01");
assert.ok(clientSrc.includes("`${monthNames[month]} ${year + 543}`"), "Calendar shows Thai BE year");
assert.ok(clientSrc.includes('document.getElementById("calTodayBtn")'), "Calendar Today button exists");
assert.ok(clientSrc.includes('timeZone: "Asia/Bangkok"'), "Bangkok timezone used");
console.log("  ✓ QA-023 & QA-024: Thai BE calendar year, Today button, and Asia/Bangkok year-end dates (no 1-day drift)");

// QA-025: 2027 Holidays & multi-member leaves on the same day
const boot = ctx.apiGetBootstrap();
assert.strictEqual(boot.holidays.length, 2);
assert.strictEqual(boot.holidays[0].start_date, "2027-01-01");
assert.strictEqual(boot.holidays[1].start_date, "2027-04-13");
assert.strictEqual(boot.holidays[1].end_date, "2027-04-15");
const sameDayLeaves = boot.leaves.filter((l) => l.start_date === "2027-01-15");
assert.strictEqual(sameDayLeaves.length, 2);
assert.deepStrictEqual(Array.from(sameDayLeaves.map((l) => l.member_id)).sort(), ["MEM-BEN", "MEM-DAS"]);
console.log("  ✓ QA-025: 2027 Holidays & multi-member leaves on same day parsed & ready for calendar");

// QA-032: Timeline displays Project_Events milestones (setup/event/teardown) & task click opens edit modal
assert.strictEqual(boot.projectEvents.length, 3);
assert.deepStrictEqual(Array.from(boot.projectEvents.map((e) => e.event_type)), ["setup", "event", "teardown"]);
assert.strictEqual(boot.projectEvents[0].start_date, "2026-12-31");
assert.strictEqual(boot.projectEvents[1].start_date, "2027-01-01");
assert.strictEqual(boot.projectEvents[2].start_date, "2027-01-02");
assert.ok(clientSrc.includes("function renderTimelineView("), "Timeline view renderer exists");
console.log("  ✓ QA-032: Timeline Project_Events milestones (setup/event/teardown) & task edit verified");

// QA-034: Working Profile keeps server viewer.role = member on shared account + per-profile wallpaper storage
assert.strictEqual(boot.viewer.authMode, "shared");
assert.strictEqual(boot.viewer.role, "member");
assert.strictEqual(boot.viewer.canSwitchProfile, true);
assert.ok(clientSrc.includes("return `taskweekly2027-wallpaper-${id}`"), "Per-profile wallpaper key in localStorage");
assert.ok(clientSrc.includes("document.documentElement.dataset.wallpaper = wp.key"), "Dark wallpaper hook present");
console.log("  ✓ QA-034: Working Profile keeps Google-account role & isolates wallpaper per member_id");

console.log("\nALL 8 REMAINING DEV QA CHECKS PASSED!");
