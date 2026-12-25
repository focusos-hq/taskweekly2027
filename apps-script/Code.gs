"use strict";

var APP_VERSION_ = "v45";
var ALLOWED_STATUSES_ = ["not_started", "in_progress", "review", "waiting", "completed"];
var ALLOWED_PRIORITIES_ = ["low", "normal", "high", "urgent"];
var ALLOWED_KINDS_ = ["standalone", "master", "sub", "production"];
var ALLOWED_PROJECT_STATUSES_ = ["active", "completed", "archived"];
var ALLOWED_EVENT_TYPES_ = ["setup", "event", "teardown", "other"];
var ALLOWED_LEAVE_TYPES_ = ["ลาพักร้อน", "ลากิจ", "ลาป่วย", "Work from Home", "ลาครึ่งวัน", "อื่น ๆ"];

function normalizeEmail_(value) {
  return String(value || "").trim().toLowerCase();
}

function parseEmailList_(value) {
  return String(value || "")
    .split(/[,;\n]+/)
    .map(normalizeEmail_)
    .filter(Boolean);
}

function safeCellValue_(value) {
  if (typeof value !== "string") return value;
  return /^[=+\-@]/.test(value) ? "'" + value : value;
}

function nowBangkok_() {
  return Utilities.formatDate(new Date(), "Asia/Bangkok", "yyyy-MM-dd HH:mm:ss");
}

function flushSpreadsheet_() {
  if (typeof SpreadsheetApp !== "undefined" && typeof SpreadsheetApp.flush === "function") {
    SpreadsheetApp.flush();
  }
}

function parseRevision_(value) {
  if (typeof value === "number" && isFinite(value) && value >= 1) {
    return Math.floor(value);
  }
  var text = String(value == null ? "" : value).trim();
  if (/^\d+$/.test(text)) {
    var n = parseInt(text, 10);
    return n >= 1 ? n : 1;
  }
  return 1;
}

function readRowRevision_(sheet, rowNum, revCol) {
  if (!revCol) return 1;
  var rng = sheet.getRange(rowNum, revCol);
  var raw = typeof rng.getValue === "function" ? rng.getValue() : rng.getDisplayValue();
  if (Object.prototype.toString.call(raw) === "[object Date]" && !isNaN(raw.getTime())) {
    // Fallback if a legacy cell was ever formatted as a Sheets Date serial
    var serial = Math.round((raw.getTime() - Date.UTC(1899, 11, 30)) / 86400000);
    return serial >= 1 ? serial : 1;
  }
  return parseRevision_(raw);
}

function writeRowRevision_(sheet, rowNum, revCol, revNum) {
  if (!revCol) return;
  var rng = sheet.getRange(rowNum, revCol);
  if (typeof rng.setNumberFormat === "function") {
    rng.setNumberFormat("0");
  }
  rng.setValue(revNum);
}

function parseStrictExpectedRevision_(value) {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value === "number") {
    return (isFinite(value) && Math.floor(value) === value && value >= 1) ? value : null;
  }
  if (typeof value === "string") {
    var trimmed = value.trim();
    if (/^[1-9]\d*$/.test(trimmed)) return parseInt(trimmed, 10);
  }
  return null;
}

function isValidCalendarYmd_(year, month, day) {
  if (year < 1900 || year > 2199 || month < 1 || month > 12 || day < 1 || day > 31) return false;
  var d = new Date(Date.UTC(year, month - 1, day));
  return d.getUTCFullYear() === year && d.getUTCMonth() === month - 1 && d.getUTCDate() === day;
}

function parseStrictDateInput_(value, fieldLabel) {
  if (value === undefined || value === null) return "";
  if (Object.prototype.toString.call(value) === "[object Date]" && !isNaN(value.getTime())) {
    return Utilities.formatDate(value, "Asia/Bangkok", "yyyy-MM-dd");
  }
  var text = String(value).trim();
  if (!text) return "";
  var y, m, d;
  var iso = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  var ymdSlash = !iso ? text.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/) : null;
  var mdy = (!iso && !ymdSlash) ? text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/) : null;
  if (iso) {
    y = parseInt(iso[1], 10); m = parseInt(iso[2], 10); d = parseInt(iso[3], 10);
  } else if (ymdSlash) {
    y = parseInt(ymdSlash[1], 10); m = parseInt(ymdSlash[2], 10); d = parseInt(ymdSlash[3], 10);
  } else if (mdy) {
    y = parseInt(mdy[3], 10); m = parseInt(mdy[1], 10); d = parseInt(mdy[2], 10);
  } else {
    throw new Error((fieldLabel || "วันที่") + "ไม่ถูกต้อง กรุณาตรวจสอบวันที่อีกครั้ง");
  }
  if (!isValidCalendarYmd_(y, m, d)) {
    throw new Error((fieldLabel || "วันที่") + "ไม่มีอยู่จริงในปฏิทิน (" + text + ")");
  }
  return String(y) + "-" + ("0" + m).slice(-2) + "-" + ("0" + d).slice(-2);
}

function assertStartNotAfterDue_(startDate, dueDate) {
  if (startDate && dueDate && startDate > dueDate) {
    throw new Error("วันเริ่มงานต้องไม่อยู่หลังวันส่งงาน กรุณาตรวจสอบวันที่อีกครั้ง");
  }
}

function validateMemberIdsOrThrow_(membersList, ownerMemberId, collaboratorMemberIds) {
  var validIds = Object.create(null);
  (membersList || []).forEach(function (m) { validIds[m.member_id] = true; });

  var owner = String(ownerMemberId == null ? "" : ownerMemberId).trim();
  if (owner && !validIds[owner]) {
    throw new Error("ไม่พบสมาชิกที่เลือก กรุณารีเฟรชรายชื่อและเลือกผู้รับผิดชอบอีกครั้ง");
  }
  if (Array.isArray(collaboratorMemberIds)) {
    for (var i = 0; i < collaboratorMemberIds.length; i += 1) {
      var cid = String(collaboratorMemberIds[i] == null ? "" : collaboratorMemberIds[i]).trim();
      if (cid && !validIds[cid]) {
        throw new Error("ไม่พบสมาชิกที่เลือก กรุณารีเฟรชรายชื่อและเลือกผู้รับผิดชอบอีกครั้ง");
      }
    }
  }
}

function normalizeDateInput_(value) {
  if (value instanceof Date && !isNaN(value.getTime())) {
    return Utilities.formatDate(value, "Asia/Bangkok", "yyyy-MM-dd");
  }
  var text = String(value == null ? "" : value).trim();
  if (!text) return "";
  var iso = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (iso) {
    return iso[1] + "-" + ("0" + iso[2]).slice(-2) + "-" + ("0" + iso[3]).slice(-2);
  }
  var ymdSlash = text.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})/);
  if (ymdSlash) {
    return ymdSlash[1] + "-" + ("0" + ymdSlash[2]).slice(-2) + "-" + ("0" + ymdSlash[3]).slice(-2);
  }
  var mdy = text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (mdy) {
    return mdy[3] + "-" + ("0" + mdy[1]).slice(-2) + "-" + ("0" + mdy[2]).slice(-2);
  }
  return "";
}

function parseSettings_(rows) {
  var list = (rows || []).slice();
  if (list.length) list.shift();
  var map = Object.create(null);
  list.forEach(function (row) {
    var key = String((row && row[0]) || "").trim();
    if (!key) return;
    map[key] = String((row && row[1]) || "").trim();
  });
  return map;
}

function parseMembers_(rows) {
  var list = (rows || []).slice();
  var headers = (list.shift() || []).map(function (h) { return String(h || "").trim(); });
  var col = Object.create(null);
  headers.forEach(function (h, idx) { if (h) col[h] = idx; });

  if (col.member_id == null || col.display_name == null || col.role == null || col.is_active == null) {
    throw new Error("Unexpected member columns");
  }

  function cell(row, key) {
    var idx = col[key];
    return idx == null ? "" : String((row && row[idx]) || "").trim();
  }

  var seen = Object.create(null);
  var members = [];
  list.forEach(function (row) {
    var memberId = cell(row, "member_id");
    var displayName = cell(row, "display_name");
    if (!memberId && !displayName) return;
    if (!memberId || !displayName || seen[memberId]) return;
    seen[memberId] = true;

    var isActive = cell(row, "is_active").toUpperCase() === "TRUE";
    if (!isActive) return;

    var role = cell(row, "role").toLowerCase() === "admin" ? "admin" : "member";
    members.push({
      member_id: memberId,
      display_name: displayName,
      email: normalizeEmail_(cell(row, "email")),
      role: role,
      department: cell(row, "department"),
      job_title: cell(row, "job_title"),
      initials: cell(row, "initials") || displayName.slice(0, 2).toUpperCase(),
      profile_color: cell(row, "profile_color") || "#5c88f8",
      avatar_url: cell(row, "avatar_url"),
      greeting_name_th: cell(row, "greeting_name_th") || displayName
    });
  });
  return members;
}

function parseProjects_(rows) {
  var list = (rows || []).slice();
  var headers = (list.shift() || []).map(function (h) { return String(h || "").trim(); });
  var col = Object.create(null);
  headers.forEach(function (h, idx) { if (h) col[h] = idx; });
  if (col.project_id == null || col.project_name == null) {
    throw new Error("Unexpected project columns");
  }
  function cell(row, key) {
    var idx = col[key];
    return idx == null ? "" : String((row && row[idx]) || "").trim();
  }
  var seen = Object.create(null);
  var projects = [];
  list.forEach(function (row) {
    var key = cell(row, "project_id");
    var name = cell(row, "project_name");
    if (!key && !name) return;
    if (!key || !name || seen[key]) return;
    seen[key] = true;
    var st = cell(row, "status").toLowerCase();
    if (ALLOWED_PROJECT_STATUSES_.indexOf(st) < 0) st = "active";
    projects.push({
      project_id: key,
      project_name: name,
      description: cell(row, "description"),
      status: st,
      color: cell(row, "color"),
      client_name: cell(row, "client_name"),
      owner_member_id: cell(row, "owner_member_id"),
      venue: cell(row, "venue")
    });
  });
  return projects;
}

function parseAssignees_(rows) {
  var list = (rows || []).slice();
  var headers = (list.shift() || []).map(function (h) { return String(h || "").trim(); });
  var col = Object.create(null);
  headers.forEach(function (h, idx) { if (h) col[h] = idx; });

  function cell(row, key) {
    var idx = col[key];
    return idx == null ? "" : String((row && row[idx]) || "").trim();
  }

  var byTask = Object.create(null);
  list.forEach(function (row) {
    var taskId = cell(row, "task_id");
    var memberId = cell(row, "member_id");
    if (!taskId || !memberId) return;
    var role = cell(row, "assignment_role") === "collaborator" ? "collaborator" : "owner";
    if (!byTask[taskId]) byTask[taskId] = [];
    var exists = byTask[taskId].some(function (a) { return a.member_id === memberId; });
    if (!exists) {
      byTask[taskId].push({ member_id: memberId, assignment_role: role });
    }
  });
  return byTask;
}

function parseTasks_(rows, assigneesByTask) {
  var list = (rows || []).slice();
  var headers = (list.shift() || []).map(function (h) { return String(h || "").trim(); });
  var col = Object.create(null);
  headers.forEach(function (h, idx) { if (h) col[h] = idx; });

  function cell(row, key) {
    var idx = col[key];
    return idx == null ? "" : String((row && row[idx]) || "").trim();
  }

  var tasks = [];
  list.forEach(function (row) {
    var taskId = cell(row, "task_id");
    var title = cell(row, "title");
    if (!taskId || !title) return;
    if (cell(row, "archived_at")) return;

    var assignees = (assigneesByTask && assigneesByTask[taskId]) || [];
    var owner = assignees.find(function (a) { return a.assignment_role === "owner"; });
    var collaborators = assignees
      .filter(function (a) { return a.assignment_role === "collaborator"; })
      .map(function (a) { return a.member_id; });

    tasks.push({
      task_id: taskId,
      title: title,
      status: ALLOWED_STATUSES_.indexOf(cell(row, "status")) >= 0 ? cell(row, "status") : "not_started",
      priority: ALLOWED_PRIORITIES_.indexOf(cell(row, "priority")) >= 0 ? cell(row, "priority") : "normal",
      project_id: cell(row, "project_id"),
      task_kind: ALLOWED_KINDS_.indexOf(cell(row, "task_kind")) >= 0 ? cell(row, "task_kind") : "standalone",
      scheduled_date: normalizeDateInput_(cell(row, "scheduled_date")),
      start_date: normalizeDateInput_(cell(row, "start_date")),
      due_date: normalizeDateInput_(cell(row, "due_date")),
      description: cell(row, "description"),
      notes: cell(row, "notes"),
      owner_member_id: owner ? owner.member_id : "",
      collaborator_member_ids: collaborators,
      assignees: assignees,
      created_by: cell(row, "created_by"),
      updated_by: cell(row, "updated_by"),
      created_at: cell(row, "created_at"),
      updated_at: cell(row, "updated_at"),
      completed_at: cell(row, "completed_at"),
      revision: parseRevision_(cell(row, "revision"))
    });
  });
  return tasks;
}

function parseHolidays_(rows) {
  var list = (rows || []).slice();
  var headers = (list.shift() || []).map(function (h) { return String(h || "").trim(); });
  var col = Object.create(null);
  headers.forEach(function (h, idx) { if (h) col[h] = idx; });

  function cell(row, key) {
    var idx = col[key];
    return idx == null ? "" : String((row && row[idx]) || "").trim();
  }

  var holidays = [];
  list.forEach(function (row) {
    var id = cell(row, "holiday_id");
    var name = cell(row, "holiday_name");
    var startDate = normalizeDateInput_(cell(row, "start_date"));
    if (!id || !name || !startDate) return;
    var status = cell(row, "status").toLowerCase() || "active";
    if (status !== "active") return;
    var endDate = normalizeDateInput_(cell(row, "end_date")) || startDate;
    holidays.push({
      holiday_id: id,
      holiday_name: name,
      start_date: startDate,
      end_date: endDate < startDate ? startDate : endDate,
      status: status,
      notes: cell(row, "notes"),
      updated_at: cell(row, "updated_at")
    });
  });
  holidays.sort(function (a, b) { return a.start_date.localeCompare(b.start_date); });
  return holidays;
}

function parseLeaves_(rows) {
  var list = (rows || []).slice();
  var headers = (list.shift() || []).map(function (h) { return String(h || "").trim(); });
  var col = Object.create(null);
  headers.forEach(function (h, idx) { if (h) col[h] = idx; });

  function cell(row, key) {
    var idx = col[key];
    return idx == null ? "" : String((row && row[idx]) || "").trim();
  }

  var leaves = [];
  list.forEach(function (row) {
    var id = cell(row, "leave_id");
    var memberId = cell(row, "member_id");
    var startDate = normalizeDateInput_(cell(row, "start_date"));
    if (!id || !memberId || !startDate) return;
    var status = cell(row, "status").toLowerCase() || "approved";
    if (status === "cancelled" || status === "rejected") return;
    var endDate = normalizeDateInput_(cell(row, "end_date")) || startDate;
    leaves.push({
      leave_id: id,
      member_id: memberId,
      leave_type: cell(row, "leave_type") || "ลากิจ",
      start_date: startDate,
      end_date: endDate < startDate ? startDate : endDate,
      start_time: cell(row, "start_time"),
      end_time: cell(row, "end_time"),
      status: status,
      notes: cell(row, "notes"),
      updated_at: cell(row, "updated_at")
    });
  });
  leaves.sort(function (a, b) { return a.start_date.localeCompare(b.start_date); });
  return leaves;
}

function parseProjectEvents_(rows) {
  var list = (rows || []).slice();
  var headers = (list.shift() || []).map(function (h) { return String(h || "").trim(); });
  var col = Object.create(null);
  headers.forEach(function (h, idx) { if (h) col[h] = idx; });

  function cell(row, key) {
    var idx = col[key];
    return idx == null ? "" : String((row && row[idx]) || "").trim();
  }

  var events = [];
  list.forEach(function (row) {
    var id = cell(row, "event_id");
    var projectId = cell(row, "project_id");
    var name = cell(row, "event_name");
    var startDate = normalizeDateInput_(cell(row, "start_date"));
    if (!id || !projectId || !name || !startDate) return;
    var status = cell(row, "status").toLowerCase() || "active";
    if (status === "cancelled") return;
    var endDate = normalizeDateInput_(cell(row, "end_date")) || startDate;
    var evType = cell(row, "event_type").toLowerCase();
    if (ALLOWED_EVENT_TYPES_.indexOf(evType) < 0) evType = "other";
    events.push({
      event_id: id,
      project_id: projectId,
      event_type: evType,
      event_name: name,
      start_date: startDate,
      end_date: endDate < startDate ? startDate : endDate,
      venue: cell(row, "venue"),
      status: status,
      notes: cell(row, "notes"),
      updated_at: cell(row, "updated_at")
    });
  });
  events.sort(function (a, b) { return a.start_date.localeCompare(b.start_date); });
  return events;
}

function requireAuthorizedContext_() {
  var activeEmail = normalizeEmail_(Session.getActiveUser().getEmail());
  var effectiveEmail = normalizeEmail_(Session.getEffectiveUser().getEmail());
  if (!activeEmail || !effectiveEmail || activeEmail !== effectiveEmail) {
    throw new Error("Account required");
  }

  var id = PropertiesService.getScriptProperties().getProperty("TASK_WEEKLY_SPREADSHEET_ID");
  if (!id) throw new Error("Missing spreadsheet setting");

  var response = Sheets.Spreadsheets.Values.batchGet(id, {
    ranges: ["Settings!A:B", "Members!A:M", "Projects!A:M", "Tasks!A:AC", "Task_Assignees!A:E", "Holidays!A:G", "Leaves!A:J", "Project_Events!A:L"],
    valueRenderOption: "FORMATTED_VALUE"
  });
  var ranges = (response && response.valueRanges) || [];
  var settings = parseSettings_(ranges[0] && ranges[0].values);
  var rawMembers = parseMembers_(ranges[1] && ranges[1].values);
  var projects = parseProjects_(ranges[2] && ranges[2].values);
  var assigneesByTask = parseAssignees_(ranges[4] && ranges[4].values);
  var tasks = parseTasks_(ranges[3] && ranges[3].values, assigneesByTask);
  var holidays = parseHolidays_(ranges[5] && ranges[5].values);
  var leaves = parseLeaves_(ranges[6] && ranges[6].values);
  var projectEvents = parseProjectEvents_(ranges[7] && ranges[7].values);

  var ownerEmail = normalizeEmail_(settings.owner_email || PropertiesService.getScriptProperties().getProperty("TASK_WEEKLY_OWNER_EMAIL") || "");
  var allowedShared = parseEmailList_(settings.allowed_shared_emails);
  var isOwner = activeEmail === ownerEmail;
  var isSharedTeam = allowedShared.indexOf(activeEmail) >= 0;

  var matchedMember = null;
  for (var i = 0; i < rawMembers.length; i += 1) {
    if (rawMembers[i].email && rawMembers[i].email === activeEmail) {
      matchedMember = rawMembers[i];
      break;
    }
  }

  // Server-side authorization strictly by Google account (never by UI profile choice)
  if (!isOwner && !isSharedTeam && !matchedMember) {
    throw new Error("Unauthorized account");
  }

  var authMode = isOwner ? "owner" : (isSharedTeam ? "shared" : "member");
  var viewerRole = isOwner ? "admin" : (matchedMember ? matchedMember.role : "member");
  var canSwitchProfile = isOwner || isSharedTeam || viewerRole === "admin";
  var defaultMemberId = matchedMember
    ? matchedMember.member_id
    : (isOwner && rawMembers.length ? rawMembers[0].member_id : "");

  var publicMembers = rawMembers.map(function (m) {
    return {
      member_id: m.member_id,
      display_name: m.display_name,
      greeting_name_th: m.greeting_name_th,
      role: m.role,
      department: m.department,
      job_title: m.job_title,
      initials: m.initials,
      profile_color: m.profile_color,
      avatar_url: m.avatar_url
    };
  });

  return {
    spreadsheetId: id,
    viewer: {
      email: activeEmail,
      authMode: authMode,
      role: viewerRole,
      defaultMemberId: defaultMemberId,
      canSwitchProfile: canSwitchProfile
    },
    members: publicMembers,
    projects: projects,
    tasks: tasks,
    holidays: holidays,
    leaves: leaves,
    projectEvents: projectEvents
  };
}

function readBootstrap_() {
  var ctx = requireAuthorizedContext_();
  return {
    viewer: ctx.viewer,
    members: ctx.members,
    projects: ctx.projects,
    tasks: ctx.tasks,
    holidays: ctx.holidays,
    leaves: ctx.leaves,
    projectEvents: ctx.projectEvents,
    appVersion: APP_VERSION_
  };
}

function resolveActorId_(ctx, requestedActorId) {
  var wanted = String(requestedActorId || "").trim();
  if (wanted && ctx.members.some(function (m) { return m.member_id === wanted; })) {
    return wanted;
  }
  return ctx.viewer.defaultMemberId || ctx.viewer.email;
}

function getHeaderMap_(sheet) {
  var lastCol = sheet.getLastColumn();
  var headers = lastCol > 0
    ? sheet.getRange(1, 1, 1, lastCol).getDisplayValues()[0].map(function (h) { return String(h || "").trim(); })
    : [];
  var map = Object.create(null);
  headers.forEach(function (h, i) { if (h) map[h] = i + 1; });
  return { headers: headers, map: map };
}

function buildDeduplicatedAssignees_(ctx, ownerMemberId, collaboratorMemberIds) {
  var validIds = Object.create(null);
  ctx.members.forEach(function (m) { validIds[m.member_id] = true; });

  var result = [];
  var seen = Object.create(null);
  var owner = String(ownerMemberId || "").trim();
  if (owner && validIds[owner]) {
    seen[owner] = true;
    result.push({ member_id: owner, assignment_role: "owner" });
  }
  if (Array.isArray(collaboratorMemberIds)) {
    collaboratorMemberIds.forEach(function (cid) {
      var id = String(cid || "").trim();
      if (id && validIds[id] && !seen[id]) {
        seen[id] = true;
        result.push({ member_id: id, assignment_role: "collaborator" });
      }
    });
  }
  return result;
}

function syncTaskAssigneesSheet_(ss, taskId, assignees, actorId, timestamp) {
  var sheet = ss.getSheetByName("Task_Assignees");
  if (!sheet) throw new Error("Task_Assignees tab missing");
  var info = getHeaderMap_(sheet);
  var taskCol = info.map.task_id;
  if (!taskCol) throw new Error("Task_Assignees missing task_id column");

  var lastRow = sheet.getLastRow();
  if (lastRow >= 2) {
    var existingIds = sheet.getRange(2, taskCol, lastRow - 1, 1).getDisplayValues();
    var rowsToDelete = [];
    for (var i = 0; i < existingIds.length; i += 1) {
      if (String(existingIds[i][0] || "").trim() === taskId) {
        rowsToDelete.push(i + 2);
      }
    }
    for (var d = rowsToDelete.length - 1; d >= 0; d -= 1) {
      sheet.deleteRow(rowsToDelete[d]);
    }
  }

  assignees.forEach(function (a) {
    var row = new Array(info.headers.length).fill("");
    if (info.map.task_id) row[info.map.task_id - 1] = safeCellValue_(taskId);
    if (info.map.member_id) row[info.map.member_id - 1] = safeCellValue_(a.member_id);
    if (info.map.assignment_role) row[info.map.assignment_role - 1] = safeCellValue_(a.assignment_role);
    if (info.map.assigned_by) row[info.map.assigned_by - 1] = safeCellValue_(actorId);
    if (info.map.assigned_at) row[info.map.assigned_at - 1] = timestamp;
    sheet.appendRow(row);
  });
}

function generateTaskId_() {
  var datePart = Utilities.formatDate(new Date(), "Asia/Bangkok", "yyyyMMdd");
  var randPart = Utilities.getUuid().replace(/-/g, "").slice(0, 6).toUpperCase();
  return "TSK-" + datePart + "-" + randPart;
}

function withWriteLock_(fn) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    return fn();
  } finally {
    lock.releaseLock();
  }
}

function apiCreateTask(payload) {
  var ctx = requireAuthorizedContext_();
  var input = payload || {};
  var title = String(input.title || "").trim();
  if (!title) throw new Error("กรุณาระบุชื่องาน");
  if (title.length > 300) throw new Error("ชื่องานยาวเกินไป");

  var projectId = String(input.project_id || "").trim();
  if (projectId && !ctx.projects.some(function (p) { return p.project_id === projectId; })) {
    throw new Error("ไม่พบ Project ที่เลือก");
  }

  var status = String(input.status || "not_started").trim();
  if (ALLOWED_STATUSES_.indexOf(status) < 0) status = "not_started";
  var priority = String(input.priority || "normal").trim();
  if (ALLOWED_PRIORITIES_.indexOf(priority) < 0) priority = "normal";
  var taskKind = String(input.task_kind || "standalone").trim();
  if (ALLOWED_KINDS_.indexOf(taskKind) < 0) taskKind = "standalone";

  var dueDate = parseStrictDateInput_(input.due_date, "วันส่งงาน");
  var scheduledDate = parseStrictDateInput_(input.scheduled_date, "วันที่วางแผน") || dueDate;
  var startDate = parseStrictDateInput_(input.start_date, "วันเริ่มงาน");
  assertStartNotAfterDue_(startDate, dueDate);
  var description = String(input.description || "").trim().slice(0, 5000);
  var notes = String(input.notes || "").trim().slice(0, 5000);
  var actorId = resolveActorId_(ctx, input.actor_member_id);
  var requestId = String(input.request_id || "").trim().replace(/[^A-Za-z0-9_-]/g, "").slice(0, 64);

  return withWriteLock_(function () {
    var freshCtx = requireAuthorizedContext_();
    if (projectId && !freshCtx.projects.some(function (p) { return p.project_id === projectId; })) {
      throw new Error("ไม่พบ Project ที่เลือก");
    }
    validateMemberIdsOrThrow_(freshCtx.members, input.owner_member_id, input.collaborator_member_ids);
    var assignees = buildDeduplicatedAssignees_(freshCtx, input.owner_member_id, input.collaborator_member_ids);

    var cache = (typeof CacheService !== "undefined" && CacheService.getScriptCache)
      ? CacheService.getScriptCache()
      : null;
    if (requestId && cache) {
      var cachedTaskId = cache.get("tw_req_" + requestId);
      if (cachedTaskId) {
        var existingBootstrap = readBootstrap_();
        if (existingBootstrap.tasks.some(function (t) { return t.task_id === cachedTaskId; })) {
          return {
            ok: true,
            task_id: cachedTaskId,
            deduplicated: true,
            revision: 1,
            tasks: existingBootstrap.tasks
          };
        }
      }
    }

    var ss = SpreadsheetApp.openById(ctx.spreadsheetId);
    var sheet = ss.getSheetByName("Tasks");
    if (!sheet) throw new Error("Tasks tab missing");
    var info = getHeaderMap_(sheet);
    var taskId = generateTaskId_();
    var now = nowBangkok_();

    var row = new Array(info.headers.length).fill("");
    function setCol(name, val) {
      if (info.map[name]) row[info.map[name] - 1] = safeCellValue_(val);
    }
    setCol("task_id", taskId);
    setCol("title", title);
    setCol("status", status);
    setCol("priority", priority);
    setCol("project_id", projectId);
    setCol("task_kind", taskKind);
    setCol("scheduled_date", scheduledDate);
    setCol("start_date", startDate);
    setCol("due_date", dueDate);
    setCol("description", description);
    setCol("notes", notes);
    setCol("created_by", actorId);
    setCol("updated_by", actorId);
    setCol("created_at", now);
    setCol("updated_at", now);
    setCol("completed_at", status === "completed" ? now : "");
    setCol("revision", 1);

    sheet.appendRow(row);
    if (info.map.revision) {
      writeRowRevision_(sheet, sheet.getLastRow(), info.map.revision, 1);
    }
    syncTaskAssigneesSheet_(ss, taskId, assignees, actorId, now);
    if (requestId && cache) {
      try { cache.put("tw_req_" + requestId, taskId, 600); } catch (e) {}
    }

    flushSpreadsheet_();
    var createdTasks = readBootstrap_().tasks;
    return {
      ok: true,
      task_id: taskId,
      revision: 1,
      task: createdTasks.find(function (t) { return t.task_id === taskId; }) || null,
      tasks: createdTasks
    };
  });
}

function apiUpdateTask(payload) {
  var ctx = requireAuthorizedContext_();
  var input = payload || {};
  var taskId = String(input.task_id || "").trim();
  if (!taskId) throw new Error("ไม่พบรหัสงาน");

  var actorId = resolveActorId_(ctx, input.actor_member_id);

  // Validate all fields BEFORE acquiring lock or writing any cells
  var hasTitle = Object.prototype.hasOwnProperty.call(input, "title");
  var cleanTitle = "";
  if (hasTitle) {
    cleanTitle = String(input.title || "").trim();
    if (!cleanTitle) throw new Error("กรุณาระบุชื่องาน");
    cleanTitle = cleanTitle.slice(0, 300);
  }

  var hasProjectId = Object.prototype.hasOwnProperty.call(input, "project_id");
  var cleanProjectId = "";
  if (hasProjectId) {
    cleanProjectId = String(input.project_id || "").trim();
    if (cleanProjectId && !ctx.projects.some(function (p) { return p.project_id === cleanProjectId; })) {
      throw new Error("ไม่พบProjectที่เลือก");
    }
  }

  var hasStatus = Object.prototype.hasOwnProperty.call(input, "status");
  var cleanStatus = "";
  if (hasStatus) {
    cleanStatus = String(input.status || "").trim();
    if (ALLOWED_STATUSES_.indexOf(cleanStatus) < 0) throw new Error("สถานะไม่ถูกต้อง");
  }

  var hasPriority = Object.prototype.hasOwnProperty.call(input, "priority");
  var cleanPriority = "";
  if (hasPriority) {
    cleanPriority = String(input.priority || "").trim();
    if (ALLOWED_PRIORITIES_.indexOf(cleanPriority) < 0) throw new Error("ความสำคัญไม่ถูกต้อง");
  }

  var hasKind = Object.prototype.hasOwnProperty.call(input, "task_kind");
  var cleanKind = "";
  if (hasKind) {
    cleanKind = String(input.task_kind || "").trim();
    if (ALLOWED_KINDS_.indexOf(cleanKind) < 0) cleanKind = "standalone";
  }

  // BUG-09: expected_revision is REQUIRED and must be a strict positive integer
  var expectedRev = parseStrictExpectedRevision_(input.expected_revision);
  if (expectedRev === null) {
    return {
      ok: false,
      conflict: true,
      error_code: "REVISION_REQUIRED",
      message: "กรุณาระบุเลขเวอร์ชันของงาน (revision) ให้ถูกต้องก่อนแก้ไข",
      task_id: taskId
    };
  }

  // BUG-07: strict calendar date validation BEFORE acquiring lock or writing
  var hasDueDate = Object.prototype.hasOwnProperty.call(input, "due_date");
  var cleanDueDate = hasDueDate ? parseStrictDateInput_(input.due_date, "วันส่งงาน") : "";
  var hasScheduledDate = Object.prototype.hasOwnProperty.call(input, "scheduled_date");
  var cleanScheduledDate = hasScheduledDate ? parseStrictDateInput_(input.scheduled_date, "วันที่วางแผน") : "";
  var hasStartDate = Object.prototype.hasOwnProperty.call(input, "start_date");
  var cleanStartDate = hasStartDate ? parseStrictDateInput_(input.start_date, "วันเริ่มงาน") : "";

  var hasOwner = Object.prototype.hasOwnProperty.call(input, "owner_member_id");
  var hasCollabs = Object.prototype.hasOwnProperty.call(input, "collaborator_member_ids");

  return withWriteLock_(function () {
    var freshCtx = requireAuthorizedContext_();
    if (hasProjectId && cleanProjectId && !freshCtx.projects.some(function (p) { return p.project_id === cleanProjectId; })) {
      throw new Error("ไม่พบProjectที่เลือก");
    }
    // BUG-08: validate member_id against latest Members BEFORE writing Tasks or Task_Assignees
    if (hasOwner || hasCollabs) {
      validateMemberIdsOrThrow_(
        freshCtx.members,
        hasOwner ? input.owner_member_id : "",
        hasCollabs ? input.collaborator_member_ids : null
      );
    }

    var ss = SpreadsheetApp.openById(freshCtx.spreadsheetId);
    var sheet = ss.getSheetByName("Tasks");
    if (!sheet) throw new Error("Tasks tab missing");
    var info = getHeaderMap_(sheet);
    var idCol = info.map.task_id;
    var lastRow = sheet.getLastRow();

    var rowNum = -1;
    if (lastRow >= 2) {
      var ids = sheet.getRange(2, idCol, lastRow - 1, 1).getDisplayValues();
      for (var i = 0; i < ids.length; i += 1) {
        if (String(ids[i][0] || "").trim() === taskId) {
          rowNum = i + 2;
          break;
        }
      }
    }

    if (rowNum < 2) {
      return {
        ok: false,
        conflict: true,
        error_code: "TASK_DELETED",
        message: "งานนี้ถูกลบไปแล้วโดยสมาชิกคนอื่น",
        task_id: taskId,
        tasks: freshCtx.tasks
      };
    }

    // Optimistic locking check inside write lock (read raw value, immune to Date display formatting)
    var currentRev = readRowRevision_(sheet, rowNum, info.map.revision);
    if (expectedRev !== currentRev) {
      var latestTask = freshCtx.tasks.find(function (t) { return t.task_id === taskId; }) || null;
      return {
        ok: false,
        conflict: true,
        error_code: "TASK_CONFLICT",
        message: "งานนี้มีการแก้ไขล่าสุดโดยสมาชิกคนอื่น",
        task_id: taskId,
        expected_revision: expectedRev,
        current_revision: currentRev,
        latest_task: latestTask,
        tasks: freshCtx.tasks
      };
    }

    // BUG-06: validate Start Date <= Due Date using existing sheet dates when only one date is updated
    var existingTask = freshCtx.tasks.find(function (t) { return t.task_id === taskId; }) || {};
    var effectiveStart = hasStartDate ? cleanStartDate : (existingTask.start_date || "");
    var effectiveDue = hasDueDate ? cleanDueDate : (existingTask.due_date || "");
    assertStartNotAfterDue_(effectiveStart, effectiveDue);

    var now = nowBangkok_();
    var nextRev = currentRev + 1;
    function writeField(colName, val) {
      if (info.map[colName]) {
        sheet.getRange(rowNum, info.map[colName]).setValue(safeCellValue_(val));
      }
    }

    if (hasTitle) writeField("title", cleanTitle);
    if (hasProjectId) writeField("project_id", cleanProjectId);
    if (hasStatus) {
      writeField("status", cleanStatus);
      writeField("completed_at", cleanStatus === "completed" ? now : "");
    }
    if (hasPriority) writeField("priority", cleanPriority);
    if (hasKind) writeField("task_kind", cleanKind);
    if (hasDueDate) {
      writeField("due_date", cleanDueDate);
      if (!hasScheduledDate) {
        writeField("scheduled_date", cleanDueDate);
      }
    }
    if (hasScheduledDate) {
      writeField("scheduled_date", cleanScheduledDate);
    }
    if (hasStartDate) {
      writeField("start_date", cleanStartDate);
    }
    if (Object.prototype.hasOwnProperty.call(input, "description")) {
      writeField("description", String(input.description || "").trim().slice(0, 5000));
    }
    if (Object.prototype.hasOwnProperty.call(input, "notes")) {
      writeField("notes", String(input.notes || "").trim().slice(0, 5000));
    }

    writeField("updated_by", actorId);
    writeField("updated_at", now);
    writeRowRevision_(sheet, rowNum, info.map.revision, nextRev);

    if (hasOwner || hasCollabs) {
      var nextOwner = hasOwner ? input.owner_member_id : existingTask.owner_member_id;
      var nextCollabs = hasCollabs ? input.collaborator_member_ids : existingTask.collaborator_member_ids;
      var assignees = buildDeduplicatedAssignees_(freshCtx, nextOwner, nextCollabs);
      syncTaskAssigneesSheet_(ss, taskId, assignees, actorId, now);
    }

    flushSpreadsheet_();
    var updatedTasks = readBootstrap_().tasks;
    return {
      ok: true,
      task_id: taskId,
      revision: nextRev,
      task: updatedTasks.find(function (t) { return t.task_id === taskId; }) || null,
      tasks: updatedTasks
    };
  });
}

function apiDeleteTask(taskIdOrPayload, expectedRevisionArg) {
  var ctx = requireAuthorizedContext_();
  var cleanId = "";
  var rawExpectedRev;

  if (taskIdOrPayload && typeof taskIdOrPayload === "object") {
    cleanId = String(taskIdOrPayload.task_id || "").trim();
    rawExpectedRev = taskIdOrPayload.expected_revision;
  } else {
    cleanId = String(taskIdOrPayload || "").trim();
    rawExpectedRev = expectedRevisionArg;
  }
  if (!cleanId) throw new Error("ไม่พบรหัสงาน");

  // BUG-09: expected_revision is REQUIRED and must be a strict positive integer
  var expectedRev = parseStrictExpectedRevision_(rawExpectedRev);
  if (expectedRev === null) {
    return {
      ok: false,
      conflict: true,
      error_code: "REVISION_REQUIRED",
      message: "กรุณาระบุเลขเวอร์ชันของงาน (revision) ให้ถูกต้องก่อนลบงาน",
      task_id: cleanId
    };
  }

  return withWriteLock_(function () {
    var freshCtx = requireAuthorizedContext_();
    var ss = SpreadsheetApp.openById(freshCtx.spreadsheetId);
    var sheet = ss.getSheetByName("Tasks");
    if (!sheet) throw new Error("Tasks tab missing");
    var info = getHeaderMap_(sheet);
    var idCol = info.map.task_id;
    var lastRow = sheet.getLastRow();
    var matchingRows = [];
    if (lastRow >= 2) {
      var ids = sheet.getRange(2, idCol, lastRow - 1, 1).getDisplayValues();
      for (var i = 0; i < ids.length; i += 1) {
        if (String(ids[i][0] || "").trim() === cleanId) {
          matchingRows.push(i + 2);
        }
      }
    }

    if (!matchingRows.length) {
      syncTaskAssigneesSheet_(ss, cleanId, [], freshCtx.viewer.email, nowBangkok_());
      return {
        ok: false,
        conflict: true,
        error_code: "TASK_DELETED",
        message: "งานนี้ถูกลบไปแล้วโดยสมาชิกคนอื่น",
        task_id: cleanId,
        tasks: freshCtx.tasks
      };
    }

    var currentRev = readRowRevision_(sheet, matchingRows[0], info.map.revision);
    if (expectedRev !== currentRev) {
      var latestTask = freshCtx.tasks.find(function (t) { return t.task_id === cleanId; }) || null;
      return {
        ok: false,
        conflict: true,
        error_code: "TASK_CONFLICT",
        message: "งานนี้มีการแก้ไขล่าสุดโดยสมาชิกคนอื่น",
        task_id: cleanId,
        expected_revision: expectedRev,
        current_revision: currentRev,
        latest_task: latestTask,
        tasks: freshCtx.tasks
      };
    }

    for (var d = matchingRows.length - 1; d >= 0; d -= 1) {
      sheet.deleteRow(matchingRows[d]);
    }
    syncTaskAssigneesSheet_(ss, cleanId, [], freshCtx.viewer.email, nowBangkok_());
    flushSpreadsheet_();
    return {
      ok: true,
      task_id: cleanId,
      tasks: readBootstrap_().tasks
    };
  });
}

function generateLeaveId_() {
  var datePart = Utilities.formatDate(new Date(), "Asia/Bangkok", "yyyyMMdd");
  var randPart = Utilities.getUuid().replace(/-/g, "").slice(0, 6).toUpperCase();
  return "LV-" + datePart + "-" + randPart;
}

function apiCreateLeave(payload) {
  var ctx = requireAuthorizedContext_();
  var input = payload || {};
  var memberId = String(input.member_id || "").trim();
  if (!memberId || !ctx.members.some(function (m) { return m.member_id === memberId; })) {
    throw new Error("กรุณาเลือกสมาชิกที่ต้องการลงวันลา");
  }
  var leaveType = String(input.leave_type || "ลากิจ").trim();
  if (ALLOWED_LEAVE_TYPES_.indexOf(leaveType) < 0) leaveType = "ลากิจ";

  var startDate = normalizeDateInput_(input.start_date);
  var endDate = normalizeDateInput_(input.end_date) || startDate;
  if (!startDate) throw new Error("กรุณาระบุวันที่เริ่มลา");
  if (endDate < startDate) throw new Error("วันที่สิ้นสุดต้องไม่ก่อนวันที่เริ่มลา");

  var startTime = String(input.start_time || "").trim().slice(0, 20);
  var endTime = String(input.end_time || "").trim().slice(0, 20);
  var notes = String(input.notes || "").trim().slice(0, 1000);

  return withWriteLock_(function () {
    var fresh = readBootstrap_();
    var overlap = fresh.leaves.some(function (lv) {
      return lv.member_id === memberId && lv.start_date <= endDate && lv.end_date >= startDate;
    });
    if (overlap) {
      throw new Error("มีวันลาซ้ำในช่วงวันที่เลือกแล้ว");
    }

    var ss = SpreadsheetApp.openById(ctx.spreadsheetId);
    var sheet = ss.getSheetByName("Leaves");
    if (!sheet) throw new Error("Leaves tab missing");
    var info = getHeaderMap_(sheet);
    var leaveId = generateLeaveId_();
    var now = nowBangkok_();

    var row = new Array(info.headers.length).fill("");
    function setCol(name, val) {
      if (info.map[name]) row[info.map[name] - 1] = safeCellValue_(val);
    }
    setCol("leave_id", leaveId);
    setCol("member_id", memberId);
    setCol("leave_type", leaveType);
    setCol("start_date", startDate);
    setCol("end_date", endDate);
    setCol("start_time", startTime);
    setCol("end_time", endTime);
    setCol("status", "approved");
    setCol("notes", notes);
    setCol("updated_at", now);

    sheet.appendRow(row);
    return {
      ok: true,
      leave_id: leaveId,
      leaves: readBootstrap_().leaves
    };
  });
}

function apiCancelLeave(leaveId, actorMemberId) {
  var ctx = requireAuthorizedContext_();
  var cleanId = String(leaveId || "").trim();
  if (!cleanId) throw new Error("ไม่พบรหัสวันลา");
  var actorId = resolveActorId_(ctx, actorMemberId);

  return withWriteLock_(function () {
    var ss = SpreadsheetApp.openById(ctx.spreadsheetId);
    var sheet = ss.getSheetByName("Leaves");
    if (!sheet) throw new Error("Leaves tab missing");
    var info = getHeaderMap_(sheet);
    var idCol = info.map.leave_id;
    var memberCol = info.map.member_id;
    var statusCol = info.map.status;
    var updatedCol = info.map.updated_at;
    var lastRow = sheet.getLastRow();
    if (lastRow < 2) throw new Error("ไม่พบรายการวันลา");

    var ids = sheet.getRange(2, idCol, lastRow - 1, 1).getDisplayValues();
    var rowNum = -1;
    for (var i = 0; i < ids.length; i += 1) {
      if (String(ids[i][0] || "").trim() === cleanId) {
        rowNum = i + 2;
        break;
      }
    }
    if (rowNum < 2) throw new Error("ไม่พบรายการวันลารหัส " + cleanId);

    var ownerMemberId = memberCol ? String(sheet.getRange(rowNum, memberCol).getDisplayValue() || "").trim() : "";
    var canCancel = ctx.viewer.authMode === "owner" || ctx.viewer.role === "admin" || ownerMemberId === actorId;
    if (!canCancel) {
      throw new Error("คุณสามารถยกเลิกได้เฉพาะวันลาของตัวเอง");
    }

    if (statusCol) sheet.getRange(rowNum, statusCol).setValue("cancelled");
    if (updatedCol) sheet.getRange(rowNum, updatedCol).setValue(nowBangkok_());

    return {
      ok: true,
      leave_id: cleanId,
      leaves: readBootstrap_().leaves
    };
  });
}

function generateProjectId_() {
  var datePart = Utilities.formatDate(new Date(), "Asia/Bangkok", "yyyyMMdd");
  var randPart = Utilities.getUuid().replace(/-/g, "").slice(0, 4).toUpperCase();
  return "PRJ-" + datePart + "-" + randPart;
}

function apiCreateProject(payload) { return saveProject_(payload || {}, true); }
function apiUpdateProject(payload) { return saveProject_(payload || {}, false); }

// Commit Project and its milestones together, without rewriting unrelated cells.
function saveProject_(input, creating) {
  return withWriteLock_(function () {
    var ctx = requireAuthorizedContext_();
    var ss = SpreadsheetApp.openById(ctx.spreadsheetId);
    var id = creating ? generateProjectId_() : String(input.project_id || "").trim();
    var existing = ctx.projects.find(function (p) { return p.project_id === id; });
    if (!creating && !existing) throw new Error("ไม่พบ Project");
    var now = nowBangkok_();
    var requests = [];
    function queue(tab, key, recordId, values, insert) {
      var sheet = ss.getSheetByName(tab);
      var info = getHeaderMap_(sheet);
      var sheetId = sheet.getSheetId();
      Object.keys(values).forEach(function (k) {
        if (!info.map[k]) throw new Error(tab + " ไม่มีคอลัมน์ " + k);
      });
      function cell(v) {
        return { userEnteredValue: typeof v === "boolean" ? { boolValue: v } : { stringValue: String(safeCellValue_(String(v))) } };
      }
      if (insert) {
        values[key] = recordId;
        var cells = info.headers.map(function (k) {
          return Object.prototype.hasOwnProperty.call(values, k) ? cell(values[k]) : {};
        });
        requests.push({ appendCells: { sheetId: sheetId, rows: [{ values: cells }], fields: "userEnteredValue" } });
      } else {
        var index = sheet.getRange(1, info.map[key], sheet.getLastRow(), 1).getDisplayValues()
          .findIndex(function (row) { return String(row[0]).trim() === recordId; });
        if (index < 1) throw new Error("ไม่พบรายการ กรุณาโหลดใหม่");
        Object.keys(values).forEach(function (k) {
          requests.push({
            updateCells: {
              start: { sheetId: sheetId, rowIndex: index, columnIndex: info.map[k] - 1 },
              rows: [{ values: [cell(values[k])] }],
              fields: "userEnteredValue"
            }
          });
        });
      }
    }
    var fields = { updated_at: now };
    if (creating) {
      fields.created_at = now;
      fields.status = "active";
      fields.is_pinned = false;
    }
    ["project_name", "client_name", "venue", "owner_member_id", "description"].forEach(function (k) {
      if (Object.prototype.hasOwnProperty.call(input, k)) {
        fields[k] = String(input[k] || "").trim().slice(0, k === "description" ? 2000 : 200);
      }
    });
    if ((creating || "project_name" in fields) && !fields.project_name) throw new Error("กรุณาระบุชื่อ Project");
    if (fields.project_name && ctx.projects.some(function (p) {
      return p.project_id !== id && p.project_name.toLowerCase() === fields.project_name.toLowerCase();
    })) throw new Error("มี Project ชื่อนี้อยู่แล้ว");
    if (fields.owner_member_id && fields.owner_member_id !== (existing || {}).owner_member_id &&
        !ctx.members.some(function (m) { return m.member_id === fields.owner_member_id; })) {
      throw new Error("ไม่พบผู้รับผิดชอบ");
    }
    if (!creating && ALLOWED_PROJECT_STATUSES_.indexOf(input.status) >= 0) fields.status = input.status;
    queue("Projects", "project_id", id, fields, creating);

    var dates = input.dates || {};
    var previous = "";
    var titles = { setup: "Setup", event: "Event", teardown: "รื้อถอน" };
    ["setup", "event", "teardown"].forEach(function (k) {
      if (!Object.prototype.hasOwnProperty.call(dates, k)) return;
      var date = String(dates[k] || "");
      if (date && (!/^\d{4}-\d\d-\d\d$/.test(date) || isNaN(Date.parse(date)) ||
          new Date(date).toISOString().slice(0, 10) !== date || date < previous)) {
        throw new Error("กรุณาตรวจวัน Setup → Event → รื้อถอน");
      }
      if (date) previous = date;
      var events = ctx.projectEvents.filter(function (e) { return e.project_id === id && e.event_type === k; });
      var ev = events[0];
      if (events.length > 1 || (ev && ev.start_date !== ev.end_date)) throw new Error("กรุณาแก้ช่วงวันใน Timeline");
      if (!ev && !date) return;
      var data = { updated_at: now };
      if (!date) data.status = "cancelled";
      else {
        if (!ev) {
          data.project_id = id;
          data.event_type = k;
          data.event_name = titles[k];
          data.status = "active";
        }
        if (!ev || ev.start_date !== date) data.start_date = data.end_date = date;
        if (!ev || (ev.venue === existing.venue && "venue" in fields && ev.venue !== fields.venue)) {
          data.venue = fields.venue || "";
        }
        if (ev && Object.keys(data).length === 1) return;
      }
      queue("Project_Events", "event_id", ev ? ev.event_id : generateEventId_(), data, !ev);
    });
    Sheets.Spreadsheets.batchUpdate({ requests: requests }, ctx.spreadsheetId);
    var result = readBootstrap_();
    return { ok: true, project_id: id, projects: result.projects, projectEvents: result.projectEvents };
  });
}

function apiDeleteProject(projectId) {
  var ctx = requireAuthorizedContext_();
  var cleanId = String(projectId || "").trim();
  if (!cleanId) throw new Error("ไม่พบรหัสProject");

  return withWriteLock_(function () {
    var ss = SpreadsheetApp.openById(ctx.spreadsheetId);

    // 1. Delete all tasks belonging to this project & their assignees (per Owner decision)
    var deletedTaskIds = Object.create(null);
    var deletedTasksCount = 0;
    var taskSheet = ss.getSheetByName("Tasks");
    if (taskSheet && taskSheet.getLastRow() >= 2) {
      var tInfo = getHeaderMap_(taskSheet);
      var tIdCol = tInfo.map.task_id;
      var tProjCol = tInfo.map.project_id;
      if (tIdCol && tProjCol) {
        var tRows = taskSheet.getRange(2, 1, taskSheet.getLastRow() - 1, taskSheet.getLastColumn()).getDisplayValues();
        for (var r = tRows.length - 1; r >= 0; r -= 1) {
          if (String(tRows[r][tProjCol - 1] || "").trim() === cleanId) {
            var tid = String(tRows[r][tIdCol - 1] || "").trim();
            if (tid) deletedTaskIds[tid] = true;
            taskSheet.deleteRow(r + 2);
            deletedTasksCount += 1;
          }
        }
      }
    }

    // 2. Clean Task_Assignees for deleted tasks
    var asgSheet = ss.getSheetByName("Task_Assignees");
    if (asgSheet && asgSheet.getLastRow() >= 2 && Object.keys(deletedTaskIds).length) {
      var aInfo = getHeaderMap_(asgSheet);
      var aTaskCol = aInfo.map.task_id;
      if (aTaskCol) {
        var aIds = asgSheet.getRange(2, aTaskCol, asgSheet.getLastRow() - 1, 1).getDisplayValues();
        for (var a = aIds.length - 1; a >= 0; a -= 1) {
          if (deletedTaskIds[String(aIds[a][0] || "").trim()]) {
            asgSheet.deleteRow(a + 2);
          }
        }
      }
    }

    // 3. Delete Project_Events belonging to this project
    var evSheet = ss.getSheetByName("Project_Events");
    if (evSheet && evSheet.getLastRow() >= 2) {
      var eInfo = getHeaderMap_(evSheet);
      var eProjCol = eInfo.map.project_id;
      if (eProjCol) {
        var eIds = evSheet.getRange(2, eProjCol, evSheet.getLastRow() - 1, 1).getDisplayValues();
        for (var e = eIds.length - 1; e >= 0; e -= 1) {
          if (String(eIds[e][0] || "").trim() === cleanId) {
            evSheet.deleteRow(e + 2);
          }
        }
      }
    }

    // 4. Delete project row from Projects
    var projSheet = ss.getSheetByName("Projects");
    if (!projSheet) throw new Error("Projects tab missing");
    var pInfo = getHeaderMap_(projSheet);
    var pIdCol = pInfo.map.project_id;
    if (projSheet.getLastRow() >= 2 && pIdCol) {
      var pIds = projSheet.getRange(2, pIdCol, projSheet.getLastRow() - 1, 1).getDisplayValues();
      for (var p = pIds.length - 1; p >= 0; p -= 1) {
        if (String(pIds[p][0] || "").trim() === cleanId) {
          projSheet.deleteRow(p + 2);
        }
      }
    }

    var fresh = readBootstrap_();
    return {
      ok: true,
      project_id: cleanId,
      deleted_tasks_count: deletedTasksCount,
      projects: fresh.projects,
      tasks: fresh.tasks,
      projectEvents: fresh.projectEvents
    };
  });
}

function apiUpdateMemberProfile(payload) {
  var ctx = requireAuthorizedContext_();
  var input = payload || {};
  var memberId = String(input.member_id || "").trim();
  if (!memberId) throw new Error("ไม่พบรหัสสมาชิก");

  return withWriteLock_(function () {
    var ss = SpreadsheetApp.openById(ctx.spreadsheetId);
    var sheet = ss.getSheetByName("Members");
    if (!sheet) throw new Error("Members tab missing");
    var info = getHeaderMap_(sheet);
    var idCol = info.map.member_id;
    var lastRow = sheet.getLastRow();
    if (lastRow < 2) throw new Error("ไม่พบสมาชิก");

    var ids = sheet.getRange(2, idCol, lastRow - 1, 1).getDisplayValues();
    var rowNum = -1;
    for (var i = 0; i < ids.length; i += 1) {
      if (String(ids[i][0] || "").trim() === memberId) { rowNum = i + 2; break; }
    }
    if (rowNum < 2) throw new Error("ไม่พบสมาชิกรหัส " + memberId);

    function writeField(colName, val) {
      if (info.map[colName]) sheet.getRange(rowNum, info.map[colName]).setValue(safeCellValue_(val));
    }
    if (Object.prototype.hasOwnProperty.call(input, "display_name")) {
      var dn = String(input.display_name || "").trim();
      if (!dn) throw new Error("กรุณาระบุชื่อแสดงผล");
      writeField("display_name", dn.slice(0, 80));
    }
    if (Object.prototype.hasOwnProperty.call(input, "greeting_name_th")) {
      writeField("greeting_name_th", String(input.greeting_name_th || "").trim().slice(0, 80));
    }
    if (Object.prototype.hasOwnProperty.call(input, "department")) {
      writeField("department", String(input.department || "").trim().slice(0, 80));
    }
    if (Object.prototype.hasOwnProperty.call(input, "job_title")) {
      writeField("job_title", String(input.job_title || "").trim().slice(0, 100));
    }
    if (Object.prototype.hasOwnProperty.call(input, "initials")) {
      var ini = String(input.initials || "").trim().slice(0, 4);
      if (ini) writeField("initials", ini);
    }
    if (Object.prototype.hasOwnProperty.call(input, "profile_color")) {
      var clr = String(input.profile_color || "").trim();
      if (/^#[0-9a-fA-F]{6}$/.test(clr)) writeField("profile_color", clr);
    }
    writeField("updated_at", nowBangkok_());

    return {
      ok: true,
      member_id: memberId,
      members: readBootstrap_().members
    };
  });
}

function apiCreateMember(payload) {
  var ctx = requireAuthorizedContext_();
  var input = payload || {};
  var displayName = String(input.display_name || "").trim();
  if (!displayName) throw new Error("กรุณาระบุชื่อสมาชิก");
  var cleanSlug = displayName.toUpperCase().replace(/[^A-Z0-9]+/g, "").slice(0, 10) || "USER";
  var rand = Utilities.getUuid().replace(/-/g, "").slice(0, 4).toUpperCase();
  var memberId = "MEM-" + cleanSlug + "-" + rand;

  return withWriteLock_(function () {
    var ss = SpreadsheetApp.openById(ctx.spreadsheetId);
    var sheet = ss.getSheetByName("Members");
    if (!sheet) throw new Error("Members tab missing");
    var info = getHeaderMap_(sheet);
    var now = nowBangkok_();

    var row = new Array(info.headers.length).fill("");
    function setCol(colName, val) {
      if (info.map[colName]) row[info.map[colName] - 1] = safeCellValue_(val);
    }
    var clr = String(input.profile_color || "#5c88f8").trim();
    if (!/^#[0-9a-fA-F]{6}$/.test(clr)) clr = "#5c88f8";
    setCol("member_id", memberId);
    setCol("display_name", displayName.slice(0, 80));
    setCol("email", normalizeEmail_(input.email || ""));
    setCol("role", "member");
    setCol("is_active", true);
    setCol("department", String(input.department || "").trim().slice(0, 80));
    setCol("job_title", String(input.job_title || "").trim().slice(0, 100));
    setCol("initials", String(input.initials || displayName.slice(0, 2)).trim().toUpperCase().slice(0, 4));
    setCol("profile_color", clr);
    setCol("avatar_url", "");
    setCol("created_at", now);
    setCol("updated_at", now);
    setCol("greeting_name_th", String(input.greeting_name_th || displayName).trim().slice(0, 80));

    sheet.appendRow(row);
    return {
      ok: true,
      member_id: memberId,
      members: readBootstrap_().members
    };
  });
}

function apiDeleteMember(memberId) {
  var ctx = requireAuthorizedContext_();
  var cleanId = String(memberId || "").trim();
  if (!cleanId) throw new Error("ไม่พบรหัสสมาชิก");

  return withWriteLock_(function () {
    var freshBefore = readBootstrap_();
    if (!freshBefore.members.some(function (m) { return m.member_id === cleanId; })) {
      throw new Error("ไม่พบสมาชิกรหัส " + cleanId);
    }

    var ss = SpreadsheetApp.openById(ctx.spreadsheetId);

    // 1. Identify all tasks owned by this member
    var ownedTaskIds = Object.create(null);
    freshBefore.tasks.forEach(function (t) {
      if (t.owner_member_id === cleanId) ownedTaskIds[t.task_id] = true;
    });

    // 2. Delete owned tasks from Tasks
    var deletedTasksCount = 0;
    var taskSheet = ss.getSheetByName("Tasks");
    if (taskSheet && taskSheet.getLastRow() >= 2 && Object.keys(ownedTaskIds).length) {
      var tInfo = getHeaderMap_(taskSheet);
      var tIdCol = tInfo.map.task_id;
      if (tIdCol) {
        var tIds = taskSheet.getRange(2, tIdCol, taskSheet.getLastRow() - 1, 1).getDisplayValues();
        for (var r = tIds.length - 1; r >= 0; r -= 1) {
          if (ownedTaskIds[String(tIds[r][0] || "").trim()]) {
            taskSheet.deleteRow(r + 2);
            deletedTasksCount += 1;
          }
        }
      }
    }

    // 3. Clean Task_Assignees (either task was deleted OR member_id matches)
    var asgSheet = ss.getSheetByName("Task_Assignees");
    if (asgSheet && asgSheet.getLastRow() >= 2) {
      var aInfo = getHeaderMap_(asgSheet);
      var aTaskCol = aInfo.map.task_id;
      var aMemCol = aInfo.map.member_id;
      if (aTaskCol && aMemCol) {
        var aRows = asgSheet.getRange(2, 1, asgSheet.getLastRow() - 1, asgSheet.getLastColumn()).getDisplayValues();
        for (var a = aRows.length - 1; a >= 0; a -= 1) {
          var tid = String(aRows[a][aTaskCol - 1] || "").trim();
          var mid = String(aRows[a][aMemCol - 1] || "").trim();
          if (ownedTaskIds[tid] || mid === cleanId) {
            asgSheet.deleteRow(a + 2);
          }
        }
      }
    }

    // 4. Clean Leaves referencing this member
    var deletedLeavesCount = 0;
    var leaveSheet = ss.getSheetByName("Leaves");
    if (leaveSheet && leaveSheet.getLastRow() >= 2) {
      var lInfo = getHeaderMap_(leaveSheet);
      var lMemCol = lInfo.map.member_id;
      if (lMemCol) {
        var lIds = leaveSheet.getRange(2, lMemCol, leaveSheet.getLastRow() - 1, 1).getDisplayValues();
        for (var l = lIds.length - 1; l >= 0; l -= 1) {
          if (String(lIds[l][0] || "").trim() === cleanId) {
            leaveSheet.deleteRow(l + 2);
            deletedLeavesCount += 1;
          }
        }
      }
    }

    // 5. Delete member row from Members
    var memSheet = ss.getSheetByName("Members");
    if (!memSheet) throw new Error("Members tab missing");
    var mInfo = getHeaderMap_(memSheet);
    var mIdCol = mInfo.map.member_id;
    if (memSheet.getLastRow() >= 2 && mIdCol) {
      var mIds = memSheet.getRange(2, mIdCol, memSheet.getLastRow() - 1, 1).getDisplayValues();
      for (var m = mIds.length - 1; m >= 0; m -= 1) {
        if (String(mIds[m][0] || "").trim() === cleanId) {
          memSheet.deleteRow(m + 2);
        }
      }
    }

    var freshAfter = readBootstrap_();
    return {
      ok: true,
      member_id: cleanId,
      deleted_tasks_count: deletedTasksCount,
      deleted_leaves_count: deletedLeavesCount,
      members: freshAfter.members,
      tasks: freshAfter.tasks,
      leaves: freshAfter.leaves
    };
  });
}

function generateEventId_() {
  var datePart = Utilities.formatDate(new Date(), "Asia/Bangkok", "yyyyMMdd");
  var randPart = Utilities.getUuid().replace(/-/g, "").slice(0, 4).toUpperCase();
  return "EVT-" + datePart + "-" + randPart;
}

function apiCreateProjectEvent(payload) {
  var ctx = requireAuthorizedContext_();
  var input = payload || {};
  var projectId = String(input.project_id || "").trim();
  if (!projectId || !ctx.projects.some(function (p) { return p.project_id === projectId; })) {
    throw new Error("กรุณาเลือกProject");
  }
  var eventName = String(input.event_name || "").trim();
  if (!eventName) throw new Error("กรุณาระบุชื่อ Milestone");
  var eventType = String(input.event_type || "event").trim().toLowerCase();
  if (ALLOWED_EVENT_TYPES_.indexOf(eventType) < 0) eventType = "other";
  var startDate = normalizeDateInput_(input.start_date);
  var endDate = normalizeDateInput_(input.end_date) || startDate;
  if (!startDate) throw new Error("กรุณาระบุวันที่");
  if (endDate < startDate) throw new Error("วันที่สิ้นสุดต้องไม่ก่อนวันที่เริ่มต้น");

  return withWriteLock_(function () {
    var ss = SpreadsheetApp.openById(ctx.spreadsheetId);
    var sheet = ss.getSheetByName("Project_Events");
    if (!sheet) throw new Error("Project_Events tab missing");
    var info = getHeaderMap_(sheet);
    var eventId = generateEventId_();
    var now = nowBangkok_();

    var row = new Array(info.headers.length).fill("");
    function setCol(colName, val) {
      if (info.map[colName]) row[info.map[colName] - 1] = safeCellValue_(val);
    }
    setCol("event_id", eventId);
    setCol("project_id", projectId);
    setCol("event_type", eventType);
    setCol("event_name", eventName.slice(0, 200));
    setCol("start_date", startDate);
    setCol("end_date", endDate);
    setCol("venue", String(input.venue || "").trim().slice(0, 200));
    setCol("status", "active");
    setCol("notes", String(input.notes || "").trim().slice(0, 1000));
    setCol("updated_at", now);

    sheet.appendRow(row);
    return {
      ok: true,
      event_id: eventId,
      projectEvents: readBootstrap_().projectEvents
    };
  });
}

function apiUpdateProjectEvent(payload) {
  var ctx = requireAuthorizedContext_();
  var input = payload || {};
  var eventId = String(input.event_id || "").trim();
  if (!eventId) throw new Error("ไม่พบรหัส Milestone");

  return withWriteLock_(function () {
    var ss = SpreadsheetApp.openById(ctx.spreadsheetId);
    var sheet = ss.getSheetByName("Project_Events");
    if (!sheet) throw new Error("Project_Events tab missing");
    var info = getHeaderMap_(sheet);
    var idCol = info.map.event_id;
    var lastRow = sheet.getLastRow();
    if (lastRow < 2) throw new Error("ไม่พบ Milestone");

    var ids = sheet.getRange(2, idCol, lastRow - 1, 1).getDisplayValues();
    var rowNum = -1;
    for (var i = 0; i < ids.length; i += 1) {
      if (String(ids[i][0] || "").trim() === eventId) { rowNum = i + 2; break; }
    }
    if (rowNum < 2) throw new Error("ไม่พบ Milestone รหัส " + eventId);

    function writeField(colName, val) {
      if (info.map[colName]) sheet.getRange(rowNum, info.map[colName]).setValue(safeCellValue_(val));
    }
    if (Object.prototype.hasOwnProperty.call(input, "project_id")) {
      var pid = String(input.project_id || "").trim();
      if (!pid || !ctx.projects.some(function (p) { return p.project_id === pid; })) throw new Error("ไม่พบProject");
      writeField("project_id", pid);
    }
    if (Object.prototype.hasOwnProperty.call(input, "event_type")) {
      var et = String(input.event_type || "other").trim().toLowerCase();
      if (ALLOWED_EVENT_TYPES_.indexOf(et) < 0) et = "other";
      writeField("event_type", et);
    }
    if (Object.prototype.hasOwnProperty.call(input, "event_name")) {
      var nm = String(input.event_name || "").trim();
      if (!nm) throw new Error("กรุณาระบุชื่อ Milestone");
      writeField("event_name", nm.slice(0, 200));
    }
    if (Object.prototype.hasOwnProperty.call(input, "start_date")) {
      writeField("start_date", normalizeDateInput_(input.start_date));
    }
    if (Object.prototype.hasOwnProperty.call(input, "end_date")) {
      writeField("end_date", normalizeDateInput_(input.end_date));
    }
    if (Object.prototype.hasOwnProperty.call(input, "venue")) {
      writeField("venue", String(input.venue || "").trim().slice(0, 200));
    }
    if (Object.prototype.hasOwnProperty.call(input, "notes")) {
      writeField("notes", String(input.notes || "").trim().slice(0, 1000));
    }
    writeField("updated_at", nowBangkok_());

    return {
      ok: true,
      event_id: eventId,
      projectEvents: readBootstrap_().projectEvents
    };
  });
}

function apiDeleteProjectEvent(eventId) {
  var ctx = requireAuthorizedContext_();
  var cleanId = String(eventId || "").trim();
  if (!cleanId) throw new Error("ไม่พบรหัส Milestone");

  return withWriteLock_(function () {
    var ss = SpreadsheetApp.openById(ctx.spreadsheetId);
    var sheet = ss.getSheetByName("Project_Events");
    if (!sheet) throw new Error("Project_Events tab missing");
    var info = getHeaderMap_(sheet);
    var idCol = info.map.event_id;
    var statusCol = info.map.status;
    var updatedCol = info.map.updated_at;
    var lastRow = sheet.getLastRow();
    if (lastRow >= 2 && idCol) {
      var ids = sheet.getRange(2, idCol, lastRow - 1, 1).getDisplayValues();
      for (var i = 0; i < ids.length; i += 1) {
        if (String(ids[i][0] || "").trim() === cleanId) {
          if (statusCol) sheet.getRange(i + 2, statusCol).setValue("cancelled");
          if (updatedCol) sheet.getRange(i + 2, updatedCol).setValue(nowBangkok_());
          break;
        }
      }
    }
    return {
      ok: true,
      event_id: cleanId,
      projectEvents: readBootstrap_().projectEvents
    };
  });
}

function doGet() {
  var bootstrap;
  try {
    bootstrap = readBootstrap_();
  } catch (error) {
    console.warn("Access denied: " + (error && error.message ? error.message : error));
    return HtmlService.createHtmlOutputFromFile("AccessDenied")
      .setTitle("FocusOS · Access required");
  }
  var template = HtmlService.createTemplateFromFile("Index");
  template.projects = bootstrap.projects;
  template.members = bootstrap.members;
  template.viewer = bootstrap.viewer;
  template.bootstrap = bootstrap;
  template.appVersion = APP_VERSION_;
  template.assetBase = "https://focusos-hq.github.io/taskweekly2027/";
  return template.evaluate()
    .setTitle("FocusOS · Task Weekly")
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.DEFAULT);
}

function include(filename) {
  return HtmlService.createTemplateFromFile(filename).getRawContent();
}

function apiGetProjects() { return readBootstrap_().projects; }
function apiGetBootstrap() { return readBootstrap_(); }

function verifyRender() {
  var html = doGet().getContent();
  var m = html.match(/<script>([\s\S]*?)<\/script>/);
  if (!m) throw new Error("No <script> block found in rendered HTML");
  new Function(m[1]);
  var b = readBootstrap_();
  Logger.log("VERIFY_OK | html=" + html.length + " | script=" + m[1].length + " | members=" + b.members.length + " | projects=" + b.projects.length + " | tasks=" + b.tasks.length);
  return "VERIFY_OK";
}