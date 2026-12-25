"use strict";

const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const codePath = path.join(__dirname, "..", "apps-script", "Code.gs");
const codeSrc = fs.readFileSync(codePath, "utf8");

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
        ["PRJ-0001", "", "Existing Project", "", "", "", "", "active", "FALSE", "", "", "", ""]
      ]
    },
    Tasks: {
      id: 4,
      rows: [
        ["task_id", "title", "status", "priority", "project_id", "task_kind", "parent_task_id", "scheduled_date", "start_date", "end_date", "due_date", "part", "qty", "unit", "description", "notes", "created_by", "updated_by", "created_at", "updated_at", "completed_at", "archived_at", "revision"]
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
        ["HOL-1", "วันขึ้นปีใหม่", "1/1/2027", "1/1/2027", "active", "", ""],
        ["HOL-2", "วันหยุดยกเลิก", "2/1/2027", "2/1/2027", "cancelled", "", ""]
      ]
    },
    Leaves: {
      id: 7,
      rows: [["leave_id", "member_id", "leave_type", "start_date", "end_date", "start_time", "end_time", "status", "notes", "updated_at"]]
    },
    Project_Events: {
      id: 8,
      rows: [["event_id", "project_id", "event_type", "event_name", "start_date", "end_date", "start_time", "end_time", "venue", "status", "notes", "updated_at"]]
    }
  };

  let currentUser = "owner@example.com";
  let effectiveUser = "owner@example.com";
  let uuidCounter = 1;

  function makeSheet(name) {
    const obj = sheetsData[name];
    return {
      getSheetId: () => obj.id,
      getLastColumn: () => obj.rows[0].length,
      getLastRow: () => obj.rows.length,
      appendRow: (row) => {
        const padded = row.slice();
        while (padded.length < obj.rows[0].length) padded.push("");
        obj.rows.push(padded.map((v) => (v === undefined || v === null ? "" : String(v))));
      },
      deleteRow: (rowNum) => {
        obj.rows.splice(rowNum - 1, 1);
      },
      getRange: (r, c, nr = 1, nc = 1) => ({
        getDisplayValues: () => {
          const out = [];
          for (let i = 0; i < nr; i += 1) {
            const row = obj.rows[r - 1 + i] || [];
            const slice = [];
            for (let j = 0; j < nc; j += 1) slice.push(row[c - 1 + j] == null ? "" : String(row[c - 1 + j]));
            out.push(slice);
          }
          return out;
        },
        getDisplayValue: () => {
          const row = obj.rows[r - 1] || [];
          return row[c - 1] == null ? "" : String(row[c - 1]);
        },
        setValue: (val) => {
          while (obj.rows.length < r) obj.rows.push(new Array(obj.rows[0].length).fill(""));
          obj.rows[r - 1][c - 1] = val == null ? "" : String(val);
        }
      })
    };
  }

  function findSheetById(sheetId) {
    return Object.values(sheetsData).find((s) => s.id === sheetId);
  }

  const sandbox = {
    console,
    Date,
    Object,
    Array,
    String,
    Number,
    Boolean,
    RegExp,
    Error,
    JSON,
    Math,
    isNaN,
    Logger: { log: () => {} },
    Session: {
      getActiveUser: () => ({ getEmail: () => currentUser }),
      getEffectiveUser: () => ({ getEmail: () => effectiveUser })
    },
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: (k) => (k === "TASK_WEEKLY_SPREADSHEET_ID" ? "MOCK_SS_ID" : "")
      })
    },
    LockService: {
      getScriptLock: () => ({ waitLock: () => {}, releaseLock: () => {} })
    },
    Utilities: {
      formatDate: (d, tz, fmt) => {
        if (fmt === "yyyy-MM-dd") return d.toISOString().slice(0, 10);
        if (fmt === "yyyyMMdd") return "20261224";
        return "2026-12-24 16:55:00";
      },
      getUuid: () => `00000000-0000-0000-0000-${String(uuidCounter++).padStart(12, "0")}`
    },
    SpreadsheetApp: {
      openById: () => ({ getSheetByName: (name) => (sheetsData[name] ? makeSheet(name) : null) })
    },
    HtmlService: {
      XFrameOptionsMode: { DEFAULT: "DEFAULT" },
      createHtmlOutputFromFile: (f) => ({
        _file: f,
        setTitle: function () { return this; },
        getContent: function () { return `<html data-file="${f}"></html>`; }
      }),
      createTemplateFromFile: (f) => ({
        evaluate: function () { return { setTitle: () => ({ setXFrameOptionsMode: () => ({ getContent: () => `<html>${f}</html>` }) }) }; }
      })
    },
    Sheets: {
      Spreadsheets: {
        Values: {
          batchGet: (id, opts) => ({
            valueRanges: opts.ranges.map((rng) => {
              const tab = rng.split("!")[0];
              return { values: (sheetsData[tab] ? sheetsData[tab].rows : []).map((r) => r.slice()) };
            })
          })
        },
        batchUpdate: (body) => {
          (body.requests || []).forEach((req) => {
            if (req.appendCells) {
              const s = findSheetById(req.appendCells.sheetId);
              req.appendCells.rows.forEach((r) => {
                const row = r.values.map((c) => {
                  if (!c || !c.userEnteredValue) return "";
                  if ("boolValue" in c.userEnteredValue) return c.userEnteredValue.boolValue ? "TRUE" : "FALSE";
                  return String(c.userEnteredValue.stringValue || "");
                });
                s.rows.push(row);
              });
            } else if (req.updateCells) {
              const s = findSheetById(req.updateCells.start.sheetId);
              const rIdx = req.updateCells.start.rowIndex;
              const cIdx = req.updateCells.start.columnIndex;
              const c = req.updateCells.rows[0].values[0];
              const val = c && c.userEnteredValue
                ? ("boolValue" in c.userEnteredValue ? (c.userEnteredValue.boolValue ? "TRUE" : "FALSE") : String(c.userEnteredValue.stringValue || ""))
                : "";
              s.rows[rIdx][cIdx] = val;
            }
          });
        }
      }
    }
  };

  vm.createContext(sandbox);
  vm.runInContext(codeSrc, sandbox);
  return {
    api: sandbox,
    sheetsData,
    setUser: (active, eff = active) => { currentUser = active; effectiveUser = eff; }
  };
}

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log(`  ✓ ${name}`);
}

console.log("Running FocusOS Task Weekly Full Automated Suite (Code.gs v34)...");

// 1. Auth & Permissions (QA-001 to QA-004)
test("QA-001/002/003/004: Owner, Shared Team, and External Unauthorized permissions", () => {
  const env = createMockEnv();
  const ownerBoot = env.api.apiGetBootstrap();
  assert.strictEqual(ownerBoot.viewer.authMode, "owner");
  assert.strictEqual(ownerBoot.viewer.role, "admin");
  assert.strictEqual(ownerBoot.holidays.length, 1); // cancelled holiday filtered out

  env.setUser("team@example.com");
  const teamBoot = env.api.apiGetBootstrap();
  assert.strictEqual(teamBoot.viewer.authMode, "shared");
  assert.strictEqual(teamBoot.viewer.role, "member"); // never elevated to admin!

  env.setUser("stranger@gmail.com");
  assert.throws(() => env.api.apiGetBootstrap(), /Unauthorized account/);
  const denied = env.api.doGet();
  assert.strictEqual(denied._file, "AccessDenied");
});

// 2. Task CRUD + Start Date + Production + Drag-and-Drop (QA-007..016, QA-022, QA-026..027, QA-041..042)
test("QA-007..016/022/026/041: Task CRUD, Start/Due Date, Production kind, Drag-and-Drop move, Delete", () => {
  const env = createMockEnv();
  env.setUser("team@example.com"); // Team member creates & edits
  const created = env.api.apiCreateTask({
    title: "TEST-001 ออกแบบ Backdrop",
    project_id: "PRJ-0001",
    owner_member_id: "MEM-1",
    status: "not_started",
    task_kind: "production",
    start_date: "2027-01-11",
    due_date: "2027-01-13",
    description: "ทดสอบระบบ"
  });
  assert.strictEqual(created.ok, true);
  assert.strictEqual(created.tasks.length, 1);
  assert.strictEqual(created.tasks[0].task_kind, "production");
  assert.strictEqual(created.tasks[0].start_date, "2027-01-11");
  assert.strictEqual(created.tasks[0].due_date, "2027-01-13");
  assert.strictEqual(created.tasks[0].owner_member_id, "MEM-1");

  // Drag-and-drop to MEM-2 on 2027-01-14 + mark completed
  const updated = env.api.apiUpdateTask({
    task_id: created.task_id,
    expected_revision: 1,
    owner_member_id: "MEM-2",
    due_date: "2027-01-14",
    scheduled_date: "2027-01-14",
    status: "completed"
  });
  assert.strictEqual(updated.tasks.length, 1);
  assert.strictEqual(updated.tasks[0].task_id, created.task_id);
  assert.strictEqual(updated.tasks[0].owner_member_id, "MEM-2");
  assert.strictEqual(updated.tasks[0].due_date, "2027-01-14");
  assert.strictEqual(updated.tasks[0].status, "completed");
  assert.ok(updated.tasks[0].completed_at);

  // Delete task cleans both Tasks and Task_Assignees
  const deleted = env.api.apiDeleteTask({ task_id: created.task_id, expected_revision: 2 });
  assert.strictEqual(deleted.tasks.length, 0);
  assert.strictEqual(env.sheetsData.Tasks.rows.length, 1);
  assert.strictEqual(env.sheetsData.Task_Assignees.rows.length, 1);
});

// 3. Project 7-Field CRUD + Archive + Cascade Delete (QA-043, QA-045)
test("QA-043/045: Project 7-field create, date order validation, Archive, Cascade Delete (Tasks + Project_Events)", () => {
  const env = createMockEnv();
  // Invalid date order rejected
  assert.throws(() => env.api.apiCreateProject({
    project_name: "Bad Dates",
    dates: { setup: "2027-01-15", event: "2027-01-12", teardown: "2027-01-16" }
  }), /Setup → Event → รื้อถอน/);

  // Valid 7-field create
  const p = env.api.apiCreateProject({
    project_name: "TEST Focus 2027",
    client_name: "TEST Client",
    venue: "TEST Hall",
    owner_member_id: "MEM-1",
    dates: { setup: "2027-01-11", event: "2027-01-12", teardown: "2027-01-13" }
  });
  assert.strictEqual(p.ok, true);
  assert.strictEqual(p.projectEvents.length, 3);
  const createdProj = p.projects.find((x) => x.project_id === p.project_id);
  assert.strictEqual(createdProj.client_name, "TEST Client");
  assert.strictEqual(createdProj.venue, "TEST Hall");
  assert.strictEqual(createdProj.owner_member_id, "MEM-1");

  // Add a task inside this project
  env.api.apiCreateTask({ title: "Project Task", project_id: p.project_id, owner_member_id: "MEM-1", due_date: "2027-01-12" });

  // Archive preserves task
  const arc = env.api.apiUpdateProject({ project_id: p.project_id, status: "archived" });
  assert.strictEqual(arc.projects.find((x) => x.project_id === p.project_id).status, "archived");
  assert.strictEqual(env.sheetsData.Tasks.rows.length, 2);

  // Permanent delete removes project, its tasks, assignees, AND its Project_Events
  const del = env.api.apiDeleteProject(p.project_id);
  assert.strictEqual(del.deleted_tasks_count, 1);
  assert.strictEqual(del.tasks.length, 0);
  assert.strictEqual(del.projectEvents.length, 0);
  assert.strictEqual(env.sheetsData.Project_Events.rows.length, 1);
});

// 4. Time Off: Create, Duplicate Block, Multi-member same day, Cancel (QA-017, QA-025, QA-028..030)
test("QA-028/029: Leave instant approval, overlap prevention, multi-member same day, cancel without shifting tasks", () => {
  const env = createMockEnv();
  const t = env.api.apiCreateTask({ title: "Keep Date", project_id: "PRJ-0001", owner_member_id: "MEM-1", due_date: "2027-01-11" });
  const lv1 = env.api.apiCreateLeave({ member_id: "MEM-1", leave_type: "ลาพักร้อน", start_date: "2027-01-11", end_date: "2027-01-12", notes: "test" });
  assert.strictEqual(lv1.leaves.length, 1);
  assert.strictEqual(lv1.leaves[0].status, "approved");

  // Overlap for same member blocked
  assert.throws(() => env.api.apiCreateLeave({ member_id: "MEM-1", leave_type: "ลากิจ", start_date: "2027-01-12", end_date: "2027-01-13" }), /มีวันลาซ้ำ/);

  // Another member on same day allowed
  const lv2 = env.api.apiCreateLeave({ member_id: "MEM-2", leave_type: "ลาป่วย", start_date: "2027-01-11", end_date: "2027-01-11" });
  assert.strictEqual(lv2.leaves.length, 2);

  // Cancel lv1
  const cancelled = env.api.apiCancelLeave(lv1.leave_id, "MEM-1");
  assert.strictEqual(cancelled.leaves.length, 1);
  // Existing task due_date untouched
  assert.strictEqual(env.api.apiGetBootstrap().tasks[0].due_date, "2027-01-11");
  env.api.apiDeleteTask({ task_id: t.task_id, expected_revision: 1 });
});

// 5. Timeline Milestones CRUD (QA-031..032)
test("QA-031/032: Standalone Timeline Milestone create, update, delete", () => {
  const env = createMockEnv();
  const ev = env.api.apiCreateProjectEvent({ project_id: "PRJ-0001", event_type: "setup", event_name: "ติดตั้งเวที", start_date: "2027-02-01", end_date: "2027-02-02", venue: "Hall A" });
  assert.strictEqual(ev.projectEvents.length, 1);
  const up = env.api.apiUpdateProjectEvent({ event_id: ev.event_id, event_name: "ติดตั้งเวที (แก้)" });
  assert.strictEqual(up.projectEvents[0].event_name, "ติดตั้งเวที (แก้)");
  const del = env.api.apiDeleteProjectEvent(ev.event_id);
  assert.strictEqual(del.projectEvents.length, 0);
});

// 6. Settings: Member Profile Update, Create & Cascade Delete (QA-033..034, QA-044)
test("QA-033/044: Member profile update, create member, cascade delete removes owned tasks & leaves", () => {
  const env = createMockEnv();
  const prof = env.api.apiUpdateMemberProfile({ member_id: "MEM-2", job_title: "Senior Producer", initials: "BB", profile_color: "#ef4444" });
  assert.strictEqual(prof.members.find((m) => m.member_id === "MEM-2").job_title, "Senior Producer");

  const nm = env.api.apiCreateMember({ display_name: "TEMP_USER", department: "QA", initials: "TU" });
  assert.strictEqual(nm.members.length, 3);
  env.api.apiCreateTask({ title: "Temp Task", project_id: "PRJ-0001", owner_member_id: nm.member_id, due_date: "2027-03-01" });
  env.api.apiCreateLeave({ member_id: nm.member_id, leave_type: "ลากิจ", start_date: "2027-03-02", end_date: "2027-03-02" });

  const del = env.api.apiDeleteMember(nm.member_id);
  assert.strictEqual(del.members.length, 2);
  assert.strictEqual(del.deleted_tasks_count, 1);
  assert.strictEqual(del.deleted_leaves_count, 1);
  assert.strictEqual(del.tasks.length, 0);
  assert.strictEqual(del.leaves.length, 0);
});

console.log(`\nALL ${passed}/${passed} AUTOMATED SYSTEM TESTS PASSED!`);
