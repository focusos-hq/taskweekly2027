"use strict";

(function () {
  const STATUS_META = {
    not_started: { label: "ยังไม่เริ่ม", color: "#64748b", bg: "#f1f5f9" },
    in_progress: { label: "กำลังทำ", color: "#1d4ed8", bg: "#dbeafe" },
    review: { label: "รอตรวจ", color: "#7e22ce", bg: "#f3e8ff" },
    waiting: { label: "รอข้อมูล", color: "#b45309", bg: "#fef3c7" },
    completed: { label: "เสร็จแล้ว", color: "#15803d", bg: "#dcfce7" }
  };
  const STATUS_ORDER = ["not_started", "in_progress", "review", "waiting", "completed"];

  const PRIORITY_META = {
    low: { label: "ต่ำ", cls: "prio-low" },
    normal: { label: "ปกติ", cls: "prio-normal" },
    high: { label: "สูง", cls: "prio-high" },
    urgent: { label: "ด่วน", cls: "prio-urgent" }
  };

  const pages = {
    weekly: { title: "Task Weekly", eyebrow: "WORKSPACE", badge: "Sample · ข้อมูลตัวอย่าง" },
    "my-tasks": { title: "My Tasks", eyebrow: "WORKSPACE", badge: "งานของโปรไฟล์ตัวอย่าง" },
    projects: { title: "Projects", eyebrow: "WORKSPACE", badge: "Project และจำนวนงาน" },
    production: { title: "Production", eyebrow: "WORKSPACE", badge: "งานผลิตทุก Project" },
    timeline: { title: "Master Timeline", eyebrow: "OVERVIEW", badge: "รอเชื่อม Timeline" },
    calendar: { title: "Master Calendar", eyebrow: "OVERVIEW", badge: "ปฏิทินตามวันส่งงาน" },
    production: {title:"Production", eyebrow:"OVERVIEW", badge:"งานผลิต"},
  "time-off": { title: "วันลา/วันหยุด", eyebrow: "OVERVIEW", badge: "วันลาและวันหยุด" },
    settings: { title: "Settings", eyebrow: "MANAGE", badge: "สมาชิกตัวอย่าง" }
  };

  const MEMBER_ROW_PALETTE = [
    { bg: "#e0f2fe", accent: "#06b6d4" },
    { bg: "#ede9fe", accent: "#8b5cf6" },
    { bg: "#dcfce7", accent: "#22c55e" },
    { bg: "#fef9c3", accent: "#eab308" },
    { bg: "#ffedd5", accent: "#fb923c" },
    { bg: "#f1f5f9", accent: "#64748b" },
    { bg: "#ccfbf1", accent: "#14b8a6" },
    { bg: "#e0e7ff", accent: "#6366f1" }
  ];
  const WEEKDAY_LABELS = ["MON", "TUE", "WED", "THUR", "FRI"];

  function getBangkokTodayIso() {
    return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" }).format(new Date());
  }

  function getWeekDays(offsetWeeks) {
    const todayIso = getBangkokTodayIso();
    const parts = todayIso.split("-").map(Number);
    const base = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
    const dow = (base.getUTCDay() + 6) % 7; // Monday = 0
    base.setUTCDate(base.getUTCDate() - dow + (offsetWeeks * 7));
    const days = [];
    for (let i = 0; i < 5; i += 1) {
      const d = new Date(base.getTime());
      d.setUTCDate(base.getUTCDate() + i);
      const yyyy = d.getUTCFullYear();
      const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
      const dd = String(d.getUTCDate()).padStart(2, "0");
      days.push({
        label: WEEKDAY_LABELS[i],
        shortDate: `${Number(dd)}/${Number(mm)}`,
        iso: `${yyyy}-${mm}-${dd}`,
        isToday: `${yyyy}-${mm}-${dd}` === todayIso,
        isWeekend: false
      });
    }
    return days;
  }

  // Purely fictional sample data for public GitHub Pages preview
  const thisWeek = getWeekDays(0);
  const nextWeek = getWeekDays(1);

  const viewer = {
    email: "sample-team@example.com",
    authMode: "owner",
    role: "admin",
    defaultMemberId: "SAMPLE-01",
    canSwitchProfile: true
  };

  let members = [
    {
      member_id: "SAMPLE-01",
      display_name: "MINT",
      greeting_name_th: "คุณมิ้นท์",
      role: "admin",
      department: "Creative",
      job_title: "Lead Designer",
      initials: "MI",
      profile_color: "#06b6d4",
      avatar_url: ""
    },
    {
      member_id: "SAMPLE-02",
      display_name: "BEAM",
      greeting_name_th: "คุณบีม",
      role: "member",
      department: "Production",
      job_title: "Producer",
      initials: "BM",
      profile_color: "#8b5cf6",
      avatar_url: ""
    },
    {
      member_id: "SAMPLE-03",
      display_name: "NAMO",
      greeting_name_th: "คุณนะโม",
      role: "member",
      department: "Content",
      job_title: "Content Strategist",
      initials: "NM",
      profile_color: "#22c55e",
      avatar_url: ""
    },
    {
      member_id: "SAMPLE-04",
      display_name: "PIM",
      greeting_name_th: "คุณพิม",
      role: "member",
      department: "Design",
      job_title: "Graphic Designer",
      initials: "PM",
      profile_color: "#eab308",
      avatar_url: ""
    },
    {
      member_id: "SAMPLE-05",
      display_name: "KORN",
      greeting_name_th: "คุณกร",
      role: "member",
      department: "Video",
      job_title: "Motion Editor",
      initials: "KR",
      profile_color: "#fb923c",
      avatar_url: ""
    }
  ];

  let projects = [
    { project_id: "PRJ-001", project_name: "Brand Refresh 2027", status: "active", description: "รีแบรนด์ภาพลักษณ์องค์กรปี 2027" },
    { project_id: "PRJ-002", project_name: "Social Campaign Q1" },
    { project_id: "PRJ-003", project_name: "Website Launch" },
    { project_id: "PRJ-004", project_name: "Video Production" },
    { project_id: "PRJ-005", project_name: "Client Pitch Deck" },
    { project_id: "PRJ-999", project_name: "อื่นๆ" }
  ];

  const initialTasks = [
    {
      task_id: "DEMO-001",
      title: "สรุป Key Visual และ Moodboard",
      status: "in_progress",
      priority: "urgent",
      project_id: "PRJ-001",
      scheduled_date: thisWeek[0].iso,
      due_date: thisWeek[0].iso,
      description: "ตัวอย่างงานด่วนสำหรับทดสอบการแสดงผลบน Weekly Matrix และ Kanban",
      owner_member_id: "SAMPLE-01",
      collaborator_member_ids: ["SAMPLE-04"]
    },
    {
      task_id: "DEMO-002",
      title: "จัดตารางถ่ายทำและคิวทีมงาน",
      task_kind: "production",
      status: "review",
      priority: "high",
      project_id: "PRJ-004",
      scheduled_date: thisWeek[1].iso,
      due_date: thisWeek[1].iso,
      description: "ตรวจสอบคิวสถานที่และอุปกรณ์ก่อนวันถ่ายจริง",
      owner_member_id: "SAMPLE-02",
      collaborator_member_ids: ["SAMPLE-05"]
    },
    {
      task_id: "DEMO-003",
      title: "วางแผนคอนเทนต์รายสัปดาห์",
      status: "completed",
      priority: "normal",
      project_id: "PRJ-002",
      scheduled_date: thisWeek[1].iso,
      due_date: thisWeek[1].iso,
      description: "สรุปหัวข้อโพสต์และแคปชันประจำสัปดาห์",
      owner_member_id: "SAMPLE-03",
      collaborator_member_ids: []
    },
    {
      task_id: "DEMO-004",
      title: "ออกแบบ Banner หน้าแรกเวอร์ชันเดสก์ท็อป",
      status: "in_progress",
      priority: "normal",
      project_id: "PRJ-003",
      scheduled_date: thisWeek[2].iso,
      due_date: thisWeek[2].iso,
      description: "เตรียมภาพขนาด 1440px และ 768px",
      owner_member_id: "SAMPLE-04",
      collaborator_member_ids: ["SAMPLE-01"]
    },
    {
      task_id: "DEMO-005",
      title: "ตัดต่อ Teaser 15 วินาที (Draft 1)",
      task_kind: "production",
      status: "waiting",
      priority: "high",
      project_id: "PRJ-004",
      scheduled_date: thisWeek[3].iso,
      due_date: thisWeek[3].iso,
      description: "รอไฟล์เสียงพากย์เพิ่มเติมจากทีม",
      owner_member_id: "SAMPLE-05",
      collaborator_member_ids: ["SAMPLE-02"]
    },
    {
      task_id: "DEMO-006",
      title: "ตรวจสไลด์ Pitch Deck ก่อนส่งลูกค้า",
      status: "not_started",
      priority: "urgent",
      project_id: "PRJ-005",
      scheduled_date: thisWeek[4].iso,
      due_date: thisWeek[4].iso,
      description: "ตรวจสอบตัวเลขและลำดับการนำเสนอ",
      owner_member_id: "SAMPLE-01",
      collaborator_member_ids: ["SAMPLE-03"]
    },
    {
      task_id: "DEMO-007",
      title: "อัปเดต Template รายงานประจำเดือน",
      status: "not_started",
      priority: "low",
      project_id: "PRJ-999",
      scheduled_date: nextWeek[1].iso,
      due_date: nextWeek[1].iso,
      description: "งานตัวอย่างในสัปดาห์ถัดไป",
      owner_member_id: "SAMPLE-03",
      collaborator_member_ids: []
    }
  ];

  const initialHolidays = [
    { holiday_id: "DEMO-H1", holiday_name: "วันขึ้นปีใหม่", start_date: "2027-01-01", end_date: "2027-01-01", status: "active", notes: "วันหยุดตัวอย่าง" },
    { holiday_id: "DEMO-H2", holiday_name: "วันสงกรานต์", start_date: "2027-04-13", end_date: "2027-04-15", status: "active", notes: "วันหยุดตัวอย่าง 3 วัน" },
    { holiday_id: "DEMO-H3", holiday_name: "วันแรงงานแห่งชาติ", start_date: "2027-05-01", end_date: "2027-05-01", status: "active", notes: "วันหยุดตัวอย่าง" }
  ];

  const initialLeaves = [
    { leave_id: "DEMO-LV1", member_id: "SAMPLE-02", leave_type: "ลาพักร้อน", start_date: thisWeek[3].iso, end_date: thisWeek[4].iso, status: "approved", notes: "ตัวอย่างวันลา (แสดงสีแดงใน Weekly)" }
  ];

  const bkkTodayParts = getBangkokTodayIso().split("-").map(Number);

  const state = {
    tasks: initialTasks.slice(),
    holidays: initialHolidays.slice(),
    leaves: initialLeaves.slice(),
    view: "weekly",
    weeklyTab: "overview",
    selectedProjectId: "",
    showArchivedProjects: false,
    activeMember: null,
    weekOffset: 0,
    composer: null,
    calYear: bkkTodayParts[0],
    calMonth: bkkTodayParts[1] - 1,
    saving: false
  };

  let memberById = new Map(members.map((m) => [m.member_id, m]));
  let projectById = new Map(projects.map((p) => [p.project_id, p]));
  function rebuildLookups() { memberById = new Map(members.map((m) => [m.member_id, m])); projectById = new Map(projects.map((p) => [p.project_id, p])); initDropdowns(); }

  const activeMemberKey = "taskweekly2027-sample-active-member";
  document.documentElement.style.setProperty("--wallpaper", 'url("assets/focusos-soft-blue.png")');

  // Greeting
  const greetings = [
    { key: "morning", period: "ตอนเช้า", title: "สวัสดีตอนเช้าค่ะ", message: "เริ่มวันใหม่แบบไม่ต้องรีบนะ ☀️", note: "✨ เลือกงานสำคัญก่อน แล้วค่อยลุยทีละอย่างค่ะ" },
    { key: "midday", period: "ช่วงเที่ยง", title: "สวัสดีค่ะ", message: "อย่าลืมพักสายตาและดื่มน้ำด้วยนะ 💧", note: "✨ พักเบรกสักนิด จะได้มีแรงลุยต่อค่ะ" },
    { key: "afternoon", period: "ช่วงบ่าย", title: "สวัสดีช่วงบ่ายค่ะ", message: "เหลืออีกไม่กี่ช่วงแล้ว ค่อย ๆ ปิดงานทีละชิ้นนะ 🌤️", note: "✨ ถ้างานเยอะ ลองเลือกแค่สิ่งที่สำคัญที่สุดก่อนค่ะ" },
    { key: "evening", period: "ช่วงเย็น", title: "สวัสดีช่วงเย็นค่ะ", message: "วันนี้ทำมาเยอะแล้ว ลองเช็กงานที่ต้องปิดก่อนพักนะ 🌙", note: "✨ งานที่ยังไม่จบ สามารถจัดไว้ต่อพรุ่งนี้ได้ค่ะ" }
  ];
  const thaiClock = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Bangkok", hour: "2-digit", hourCycle: "h23" });

  function currentGreeting(now = new Date()) {
    const hour = Number(thaiClock.format(now));
    if (hour >= 5 && hour < 11) return greetings[0];
    if (hour >= 11 && hour < 14) return greetings[1];
    if (hour >= 14 && hour < 18) return greetings[2];
    return greetings[3];
  }

  function updateGreeting(now = new Date()) {
    const greeting = currentGreeting(now);
    const nameSuffix = state.activeMember && state.activeMember.greeting_name_th ? " " + state.activeMember.greeting_name_th : "";
    document.getElementById("greetingPeriod").textContent = greeting.period;
    document.getElementById("greetingTitle").textContent = greeting.title + nameSuffix;
    document.getElementById("greetingCopy").textContent = greeting.message;
    document.getElementById("greetingNote").textContent = greeting.note;
    document.getElementById("greetingCard").style.setProperty("--greeting-image", `url("assets/greeting/${greeting.key}.webp")`);
  }

  function renderAvatarInto(container, member) {
    container.textContent = "";
    if (!member) {
      container.style.background = "#5c88f8";
      container.textContent = "OS";
      return;
    }
    container.style.background = member.profile_color || "#5c88f8";
    if (member.avatar_url) {
      const img = document.createElement("img");
      img.src = member.avatar_url;
      img.alt = member.display_name || "";
      container.appendChild(img);
    } else {
      container.textContent = member.initials || (member.display_name || "?").slice(0, 2);
    }
  }

  function renderStaticGrids() {
    document.getElementById("projectMessage").textContent = `${projects.length} Project ตัวอย่าง`;
    const projectGrid = document.getElementById("projectGrid");
    projectGrid.textContent = "";
    projects.forEach((project) => {
      const card = document.createElement("article");
      card.className = "project-card";
      card.dataset.projectId = project.project_id;
      const strong = document.createElement("strong");
      strong.textContent = project.project_name;
      const small = document.createElement("small");
      small.className = "project-count";
      small.dataset.projectCount = project.project_id;
      small.textContent = "0 งาน";
      const dates = project.dates?.event ? [formatThaiDateShort(project.dates.event)] : [];
      const eventLine = document.createElement("div");
      eventLine.className = "project-event-date" + (dates.length ? "" : " is-empty");
      eventLine.textContent = "วัน Event · " + (dates.length ? [...new Set(dates)].join(" / ") : "ยังไม่ระบุ");
      card.append(strong, eventLine, small);
      card.addEventListener("click", () => {
        state.selectedProjectId = project.project_id;
        state.view = "projects";
        renderCurrentView();
      });
      projectGrid.appendChild(card);
    });

    document.getElementById("memberCountLabel").textContent = String(members.length);
    const memberGrid = document.getElementById("memberGrid");
    memberGrid.textContent = "";
    members.forEach((member) => {
      const card = document.createElement("article");
      card.className = "member-card";
      card.dataset.memberId = member.member_id;

      const avatar = document.createElement("span");
      avatar.className = "member-avatar";
      renderAvatarInto(avatar, member);

      const info = document.createElement("div");
      info.className = "member-info";
      const nameRow = document.createElement("div");
      nameRow.className = "member-name-row";
      const strong = document.createElement("strong");
      strong.textContent = member.display_name;
      const badge = document.createElement("span");
      badge.className = `role-badge role-${member.role}`;
      badge.textContent = member.role === "admin" ? "ผู้ดูแล" : "สมาชิก";
      nameRow.append(strong, badge);

      const small = document.createElement("small");
      small.textContent = [member.greeting_name_th, member.department, member.job_title].filter(Boolean).join(" · ");
      info.append(nameRow, small);

      card.append(avatar, info);
      memberGrid.appendChild(card);
    });
  }

  function resolveInitialMember() {
    let savedId = "";
    try { savedId = localStorage.getItem(activeMemberKey) || ""; } catch (e) {}
    if (viewer.canSwitchProfile && savedId && memberById.has(savedId)) return memberById.get(savedId);
    if (viewer.defaultMemberId && memberById.has(viewer.defaultMemberId)) return memberById.get(viewer.defaultMemberId);
    return null;
  }

  function applyActiveMember(member, persist = true) {
    state.activeMember = member || null;
    renderAvatarInto(document.getElementById("profilePillAvatar"), state.activeMember);
    const pillName = document.getElementById("profilePillName");
    const pillRole = document.getElementById("profilePillRole");
    if (state.activeMember) {
      pillName.textContent = state.activeMember.display_name;
      const roleLabel = state.activeMember.role === "admin" ? "ผู้ดูแล" : "สมาชิก";
      pillRole.textContent = state.activeMember.department ? `${roleLabel} · ${state.activeMember.department}` : roleLabel;
      if (persist) {
        try { localStorage.setItem(activeMemberKey, state.activeMember.member_id); } catch (e) {}
      }
    } else {
      pillName.textContent = "เลือกโปรไฟล์";
      pillRole.textContent = "โหมดตัวอย่าง";
    }
    document.querySelectorAll(".member-card[data-member-id]").forEach((card) => {
      card.classList.toggle("is-current", Boolean(state.activeMember && card.dataset.memberId === state.activeMember.member_id));
    });
    updateGreeting();
    renderCurrentView();
  }

  // Profile modal
  const profileModal = document.getElementById("profileModal");
  const profilePickerGrid = document.getElementById("profilePickerGrid");
  const profileModalClose = document.getElementById("profileModalClose");

  function renderProfilePicker() {
    profilePickerGrid.textContent = "";
    members.forEach((member) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "profile-option" + (state.activeMember && state.activeMember.member_id === member.member_id ? " selected" : "");
      const avatar = document.createElement("span");
      avatar.className = "member-avatar";
      renderAvatarInto(avatar, member);
      const copy = document.createElement("span");
      copy.className = "profile-option-copy";
      const strong = document.createElement("strong");
      strong.textContent = member.display_name;
      const small = document.createElement("small");
      small.textContent = [member.greeting_name_th, member.department].filter(Boolean).join(" · ");
      copy.append(strong, small);
      btn.append(avatar, copy);
      btn.addEventListener("click", () => {
        applyActiveMember(member, true);
        closeProfileModal();
      });
      profilePickerGrid.appendChild(btn);
    });
  }

  function openProfileModal() {
    renderProfilePicker();
    profileModal.hidden = false;
  }
  function closeProfileModal() {
    profileModal.hidden = true;
  }

  document.getElementById("profilePill").addEventListener("click", openProfileModal);
  document.getElementById("openProfilePickerBtn").addEventListener("click", openProfileModal);
  profileModalClose.addEventListener("click", closeProfileModal);
  profileModal.addEventListener("click", (e) => { if (e.target === profileModal) closeProfileModal(); });

  // Populate filter dropdowns & modal selects
  function initDropdowns() {
    const projFilter = document.getElementById("projectFilter");
    const taskProj = document.getElementById("taskProjectInput");
    taskProj.textContent = "";
    const blankProj = document.createElement("option");
    blankProj.value = "";
    blankProj.textContent = "— ไม่ระบุ Project —";
    taskProj.appendChild(blankProj);

    projects.forEach((p) => {
      const o1 = document.createElement("option");
      o1.value = p.project_id;
      o1.textContent = p.project_name;
      projFilter.appendChild(o1);
      taskProj.appendChild(o1.cloneNode(true));
    });

    const memFilter = document.getElementById("memberFilter");
    const taskOwner = document.getElementById("taskOwnerInput");
    const leaveMember = document.getElementById("leaveMemberInput");
    taskOwner.textContent = "";
    const blankOwner = document.createElement("option");
    blankOwner.value = "";
    blankOwner.textContent = "— ยังไม่มอบหมาย —";
    taskOwner.appendChild(blankOwner);
    if (leaveMember) leaveMember.textContent = "";

    members.forEach((m) => {
      const o1 = document.createElement("option");
      o1.value = m.member_id;
      o1.textContent = m.display_name;
      memFilter.appendChild(o1);
      taskOwner.appendChild(o1.cloneNode(true));
      if (leaveMember) leaveMember.appendChild(o1.cloneNode(true));
    });
  }

  // Filtering
  function getFilteredTasks() {
    const q = document.getElementById("searchInput").value.trim().toLowerCase();
    const pf = document.getElementById("projectFilter").value;
    const mf = document.getElementById("memberFilter").value;
    const sf = document.getElementById("statusFilter").value;

    return state.tasks.filter((t) => {
      if (state.view === "my-tasks" && state.activeMember) {
        const mid = state.activeMember.member_id;
        const isMine = t.owner_member_id === mid || (t.collaborator_member_ids || []).includes(mid);
        if (!isMine) return false;
      }
      if (q && !t.title.toLowerCase().includes(q) && !(t.description || "").toLowerCase().includes(q)) return false;
      if (pf && t.project_id !== pf) return false;
      if (mf && t.owner_member_id !== mf && !(t.collaborator_member_ids || []).includes(mf)) return false;
      if (sf && t.status !== sf) return false;
      return true;
    });
  }

  function updateMetrics(list) {
    const all = list.length;
    const active = list.filter((t) => t.status === "not_started" || t.status === "in_progress").length;
    const review = list.filter((t) => t.status === "review" || t.status === "waiting").length;
    const urgent = list.filter((t) => t.priority === "urgent" && t.status !== "completed").length;
    document.getElementById("metricAll").textContent = String(all);
    document.getElementById("metricActive").textContent = String(active);
    document.getElementById("metricReview").textContent = String(review);
    document.getElementById("metricUrgent").textContent = String(urgent);
  }

  function getHolidaysOnDate(iso) { return state.holidays.filter((h) => h.start_date <= iso && h.end_date >= iso); }
  function getLeavesOnDate(iso) { return state.leaves.filter((lv) => lv.start_date <= iso && lv.end_date >= iso); }
  function getLeavesForMemberOnDate(memberId, iso) { return state.leaves.filter((lv) => lv.member_id === memberId && lv.start_date <= iso && lv.end_date >= iso); }
  function formatThaiDateShort(iso) {
    if (!iso) return "";
    const p = iso.split("-").map(Number);
    const m = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
    return `${p[2]} ${m[p[1] - 1] || ""} ${p[0] + 543}`;
  }
  function formatThaiDateRange(s, e) { return (!e || s === e) ? formatThaiDateShort(s) : `${formatThaiDateShort(s)} – ${formatThaiDateShort(e)}`; }

  function renderWeeklyMatrix(list) {
    const wrap = document.getElementById("weeklyMatrixView");
    wrap.textContent = "";
    const days = getWeekDays(state.weekOffset);
    document.getElementById("weekRangeText").textContent = `${days[0].shortDate}–${days[4].shortDate}`;
    document.getElementById("weekTodayBtn").textContent =
      state.weekOffset === 0 ? "สัปดาห์นี้" : (state.weekOffset > 0 ? `+${state.weekOffset} สัปดาห์` : `${state.weekOffset} สัปดาห์`);

    const mf = document.getElementById("memberFilter").value;
    const visibleMembers = mf ? members.filter((m) => m.member_id === mf) : members;

    const scroller = document.createElement("div");
    scroller.className = "weekly-matrix-scroll";

    const table = document.createElement("table");
    table.className = "weekly-matrix-table";

    const thead = document.createElement("thead");
    const hrow = document.createElement("tr");
    const corner = document.createElement("th");
    corner.className = "wm-corner";
    hrow.appendChild(corner);

    days.forEach((day) => {
      const th = document.createElement("th");
      const dh = getHolidaysOnDate(day.iso);
      th.className = "wm-day-th" + (day.isToday ? " is-today" : "") + (dh.length ? " is-holiday" : "");
      const hTag = dh.length ? `<span class="wm-holiday-tag">วันหยุด · ${dh.map((x) => x.holiday_name).join(", ")}</span>` : "";
      th.innerHTML = `<span class="wm-day-name">${day.label}</span><span class="wm-day-date">${day.shortDate}</span>${hTag}`;
      hrow.appendChild(th);
    });
    thead.appendChild(hrow);
    table.appendChild(thead);

    const tbody = document.createElement("tbody");
    const placedTaskIds = new Set();

    visibleMembers.forEach((member, memberIdx) => {
      const tr = document.createElement("tr");
      const style = MEMBER_ROW_PALETTE[memberIdx % MEMBER_ROW_PALETTE.length] || {
        bg: "#f1f5f9",
        accent: member.profile_color || "#5c88f8"
      };

      const mtd = document.createElement("th");
      mtd.scope = "row";
      mtd.className = "wm-member-cell";
      mtd.style.background = style.bg;
      mtd.style.borderLeftColor = style.accent;
      mtd.textContent = member.display_name;
      tr.appendChild(mtd);

      days.forEach((day) => {
        const td = document.createElement("td");
        const dh = getHolidaysOnDate(day.iso);
        const ml = getLeavesForMemberOnDate(member.member_id, day.iso);
        td.className = "wm-day-cell" + (day.isToday ? " is-today" : "") + (dh.length ? " is-holiday" : "") + (ml.length ? " is-leave" : "");
        ml.forEach((lv) => { const p = document.createElement("div"); p.className = "wm-leave-pill"; p.textContent = lv.leave_type; td.appendChild(p); });

        const cellTasks = list.filter((t) => {
          const taskDate = t.scheduled_date || t.due_date;
          if (taskDate !== day.iso) return false;
          const isOwner = t.owner_member_id === member.member_id;
          const isCollab = (t.collaborator_member_ids || []).includes(member.member_id);
          return isOwner || isCollab;
        });

        const stack = document.createElement("div");
        stack.className = "wm-cell-tasks";
        cellTasks.forEach((task) => {
          placedTaskIds.add(task.task_id);
          const card = document.createElement("button");
          card.type = "button";
          card.className = "wm-task-card" + (task.status === "completed" ? " is-done" : "");
          const stMeta = STATUS_META[task.status] || STATUS_META.not_started;
          card.style.borderLeftColor = stMeta.color;

          const titleEl = document.createElement("div");
          titleEl.className = "wm-task-title";
          titleEl.textContent = task.title;
          card.appendChild(titleEl);

          const sub = document.createElement("div");
          sub.className = "wm-task-sub";
          const proj = projectById.get(task.project_id);
          const bits = [];
          if (proj) bits.push(proj.project_name);
          bits.push(stMeta.label);
          if (task.owner_member_id !== member.member_id) bits.push("ร่วม");
          sub.textContent = bits.join(" · ");
          card.appendChild(sub);

          card.addEventListener("click", () => openTaskModal(task));
          stack.appendChild(card);
        });
        availability.filter(x=>x.start<=day.iso && day.iso<=x.end &&
        (x.status==="active" || (x.status==="approved" && x.member===member.member_id)))
         .forEach(x=>{
          const leave = x.status==="approved";
          if (leave) td.classList.add("is-on-leave");
          opsElement(td,"small",leave ? "ลาเต็มวัน" : x.name).className = leave ? "leave-mark" : "availability-mark";
        });
      td.appendChild(stack);

        const addBtn = document.createElement("button");
        addBtn.type = "button";
        addBtn.className = "wm-cell-add";
        addBtn.title = `เพิ่มงานให้ ${member.display_name} วันที่ ${day.shortDate}`;
        addBtn.setAttribute("aria-label", `เพิ่มงานให้ ${member.display_name} วันที่ ${day.shortDate}`);
        addBtn.textContent = "+";
        addBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          const rect = td.getBoundingClientRect();
          state.composer = {
            memberId: member.member_id,
            memberName: member.display_name,
            dateIso: day.iso,
            dayLabel: `${day.label} ${day.shortDate}`,
            anchorRect: { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom },
            value: "",
            message: ""
          };
          renderInlineComposerPopover();
        });
        td.appendChild(addBtn);

        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });

    table.appendChild(tbody);
    scroller.appendChild(table);
    wrap.appendChild(scroller);

    const unplaced = list.filter((t) => !placedTaskIds.has(t.task_id));
    if (unplaced.length) {
      const extra = document.createElement("div");
      extra.className = "wm-extra-box";
      const head = document.createElement("div");
      head.className = "wm-extra-head";
      head.textContent = `งานสัปดาห์อื่น หรือยังไม่ระบุวัน (${unplaced.length} งาน)`;
      extra.appendChild(head);
      const chips = document.createElement("div");
      chips.className = "wm-extra-list";
      unplaced.forEach((task) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "wm-extra-chip";
        const owner = memberById.get(task.owner_member_id);
        const stMeta = STATUS_META[task.status] || STATUS_META.not_started;
        btn.style.borderLeftColor = stMeta.color;
        btn.textContent = [task.title, owner ? owner.display_name : "", task.due_date || "ยังไม่ระบุวัน"].filter(Boolean).join(" · ");
        btn.addEventListener("click", () => openTaskModal(task));
        chips.appendChild(btn);
      });
      extra.appendChild(chips);
      wrap.appendChild(extra);
    }
  }

  function projectDisplayLabel(project) {
    return project && project.project_name === "อื่นๆ" ? "งานทั่วไป" : (project ? project.project_name : "งานทั่วไป");
  }

  function getInlineProjectOptions(queryText) {
    const q = String(queryText || "").trim().toLowerCase();
    const list = projects.slice().sort((a, b) => {
      if (a.project_name === "อื่นๆ") return -1;
      if (b.project_name === "อื่นๆ") return 1;
      return 0;
    });
    if (!q) return list.slice(0, 6);
    return list.filter((p) => {
      const label = projectDisplayLabel(p).toLowerCase();
      return label.includes(q) || p.project_name.toLowerCase().includes(q);
    }).slice(0, 6);
  }

  function parseProjectColonTask(rawText) {
    const text = String(rawText || "").trim();
    if (!text) return { error: "กรุณาพิมพ์ชื่องาน" };
    const generalProj = projects.find((p) => p.project_name === "อื่นๆ");
    const colonIdx = text.indexOf(":");
    if (colonIdx === -1) {
      return { project_id: generalProj ? generalProj.project_id : "", title: text };
    }
    const projQuery = text.slice(0, colonIdx).trim();
    const taskTitle = text.slice(colonIdx + 1).trim();
    if (!taskTitle) return { error: "กรุณาพิมพ์ชื่องานหลังเครื่องหมาย :" };

    const pqLower = projQuery.toLowerCase();
    let matched = projects.find((p) => {
      const lbl = projectDisplayLabel(p).toLowerCase();
      return lbl === pqLower || p.project_name.toLowerCase() === pqLower;
    });
    if (!matched && pqLower) {
      matched = projects.find((p) => {
        const lbl = projectDisplayLabel(p).toLowerCase();
        return lbl.includes(pqLower) || p.project_name.toLowerCase().includes(pqLower);
      });
    }
    return {
      project_id: matched ? matched.project_id : (generalProj ? generalProj.project_id : ""),
      title: matched ? taskTitle : text
    };
  }

  // In-memory mock API for public preview
  let demoCounter = initialTasks.length + 1;

  function mockCreateTask(payload) {
    const id = `DEMO-${String(demoCounter++).padStart(3, "0")}`;
    const due = payload.due_date || "";
    state.tasks.push({
      task_id: id,
      task_kind: payload.task_kind || "standalone",
      title: payload.title,
      project_id: payload.project_id || "",
      owner_member_id: payload.owner_member_id || "",
      collaborator_member_ids: Array.isArray(payload.collaborator_member_ids) ? payload.collaborator_member_ids.slice() : [],
      status: payload.status || "not_started",
      priority: payload.priority || "normal",
      scheduled_date: payload.scheduled_date || due,
      start_date: payload.start_date || "",
      due_date: due,
      description: payload.description || ""
    });
    return { ok: true, task_id: id };
  }

  function mockUpdateTask(payload) {
    const task = state.tasks.find((t) => t.task_id === payload.task_id);
    if (!task) return { ok: false };
    if (Object.prototype.hasOwnProperty.call(payload, "title")) task.title = payload.title;
    if (Object.prototype.hasOwnProperty.call(payload, "project_id")) task.project_id = payload.project_id;
    if (Object.prototype.hasOwnProperty.call(payload, "owner_member_id")) task.owner_member_id = payload.owner_member_id;
    if (Object.prototype.hasOwnProperty.call(payload, "collaborator_member_ids")) {
      task.collaborator_member_ids = Array.isArray(payload.collaborator_member_ids) ? payload.collaborator_member_ids.slice() : [];
    }
    if (Object.prototype.hasOwnProperty.call(payload, "status")) task.status = payload.status;
    if (Object.prototype.hasOwnProperty.call(payload, "task_kind")) task.task_kind = payload.task_kind;
    if (Object.prototype.hasOwnProperty.call(payload, "priority")) task.priority = payload.priority;
    if (Object.prototype.hasOwnProperty.call(payload, "start_date")) task.start_date = payload.start_date;
    if (Object.prototype.hasOwnProperty.call(payload, "due_date")) {
      task.due_date = payload.due_date;
      task.scheduled_date = payload.due_date;
    }
    if (Object.prototype.hasOwnProperty.call(payload, "description")) task.description = payload.description;
    return { ok: true, task_id: task.task_id };
  }

  function mockDeleteTask(taskId) {
    state.tasks = state.tasks.filter((t) => t.task_id !== taskId);
    return { ok: true, task_id: taskId };
  }

  function closeInlineComposerPopover() {
    state.composer = null;
    const existing = document.getElementById("inlineComposerOverlay");
    if (existing) existing.remove();
  }

  function renderInlineComposerPopover() {
    const existing = document.getElementById("inlineComposerOverlay");
    if (existing) existing.remove();
    if (!state.composer) return;

    const overlay = document.createElement("div");
    overlay.id = "inlineComposerOverlay";
    overlay.className = "task-composer-overlay";
    overlay.addEventListener("click", closeInlineComposerPopover);

    const composer = createInlineComposer(state.composer.memberId, state.composer.dateIso);
    overlay.appendChild(composer);
    document.body.appendChild(overlay);

    const width = Math.min(320, window.innerWidth - 24);
    const estHeight = 320;
    const rect = state.composer.anchorRect || { left: window.innerWidth / 2 - width / 2, top: 140 };
    const left = Math.max(12, Math.min(rect.left, window.innerWidth - width - 12));
    const top = Math.max(12, Math.min(rect.top, window.innerHeight - estHeight - 12));
    composer.style.left = `${Math.round(left)}px`;
    composer.style.top = `${Math.round(top)}px`;
  }

  function createInlineComposer(memberId, dateIso) {
    const composer = document.createElement("div");
    composer.className = "task-composer";
    composer.addEventListener("click", (e) => e.stopPropagation());

    const head = document.createElement("div");
    head.className = "task-composer-head";
    const label = document.createElement("span");
    label.textContent = "เพิ่มงานด่วน";
    const badge = document.createElement("span");
    badge.className = "task-composer-badge";
    badge.textContent = [state.composer && state.composer.memberName, state.composer && state.composer.dayLabel].filter(Boolean).join(" · ");
    head.append(label, badge);

    const input = document.createElement("textarea");
    input.className = "task-composer-input";
    input.rows = 2;
    input.autocomplete = "off";
    input.placeholder = "พิมพ์ Project : ชื่องาน...";
    input.value = (state.composer && state.composer.value) || "";

    const options = document.createElement("div");
    options.className = "task-project-options";

    const help = document.createElement("div");
    help.className = "task-composer-help";
    help.hidden = !(state.composer && state.composer.message);
    help.textContent = (state.composer && state.composer.message) || "";

    let visibleOpts = [];
    let activeIdx = 0;

    function fillProject(proj) {
      if (!proj) return;
      input.value = `${projectDisplayLabel(proj)} : `;
      if (state.composer) {
        state.composer.value = input.value;
        state.composer.message = "";
      }
      help.hidden = true;
      renderOpts();
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
    }

    function renderOpts() {
      options.textContent = "";
      if (input.value.indexOf(":") !== -1) {
        options.hidden = true;
        return;
      }
      visibleOpts = getInlineProjectOptions(input.value);
      options.hidden = visibleOpts.length === 0;
      activeIdx = Math.max(0, Math.min(activeIdx, visibleOpts.length - 1));
      visibleOpts.forEach((proj, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "task-project-option" + (idx === activeIdx ? " is-active" : "");
        btn.textContent = projectDisplayLabel(proj);
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          fillProject(proj);
        });
        options.appendChild(btn);
      });
    }

    function cancelComposer() {
      closeInlineComposerPopover();
    }

    function commitComposer() {
      const parsed = parseProjectColonTask(input.value);
      if (parsed.error) {
        help.textContent = parsed.error;
        help.hidden = false;
        input.focus();
        return;
      }
      mockCreateTask({
        title: parsed.title,
        project_id: parsed.project_id,
        owner_member_id: memberId,
        collaborator_member_ids: [],
        status: "not_started",
        priority: "normal",
        due_date: dateIso,
        scheduled_date: dateIso
      });
      closeInlineComposerPopover();
      showToast(`เพิ่มงาน "${parsed.title}" แล้ว ✓ (โหมดตัวอย่าง)`);
      renderCurrentView();
    }

    input.addEventListener("input", () => {
      if (state.composer) state.composer.value = input.value;
      help.hidden = true;
      activeIdx = 0;
      renderOpts();
    });

    input.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        cancelComposer();
      } else if (e.key === "ArrowDown" && !options.hidden && visibleOpts.length) {
        e.preventDefault();
        activeIdx = (activeIdx + 1) % visibleOpts.length;
        renderOpts();
      } else if (e.key === "ArrowUp" && !options.hidden && visibleOpts.length) {
        e.preventDefault();
        activeIdx = (activeIdx - 1 + visibleOpts.length) % visibleOpts.length;
        renderOpts();
      } else if (e.key === "Tab" && !options.hidden && visibleOpts.length) {
        e.preventDefault();
        fillProject(visibleOpts[activeIdx]);
      } else if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        commitComposer();
      }
    });

    const actions = document.createElement("div");
    actions.className = "task-composer-actions";
    const cancelBtn = document.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.className = "task-composer-cancel";
    cancelBtn.textContent = "ยกเลิก";
    cancelBtn.addEventListener("click", cancelComposer);

    const saveBtn = document.createElement("button");
    saveBtn.type = "button";
    saveBtn.className = "task-composer-save";
    saveBtn.textContent = "เพิ่มงาน";
    saveBtn.addEventListener("click", commitComposer);

    actions.append(cancelBtn, saveBtn);
    composer.append(head, input, options, help, actions);
    renderOpts();
    setTimeout(() => {
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
    }, 0);
    return composer;
  }

  function showToast(text, isError = false) {
    const el = document.getElementById("statusToast");
    if (!text) { el.hidden = true; return; }
    el.textContent = text;
    el.classList.toggle("error-message", isError);
    el.hidden = false;
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => { el.hidden = true; }, 4000);
  }

  function buildAvatarBadge(memberId) {
    const m = memberById.get(memberId);
    const span = document.createElement("span");
    span.className = "mini-avatar";
    span.title = m ? m.display_name : memberId;
    renderAvatarInto(span, m);
    return span;
  }

  function quickChangeStatus(task, newStatus) {
    if (task.status === newStatus) return;
    mockUpdateTask({ task_id: task.task_id, status: newStatus });
    showToast("อัปเดตสถานะแล้ว ✓ (โหมดตัวอย่าง)");
    renderCurrentView();
  }

  function renderTaskListInto(wrap, list, emptySubText) {
    wrap.textContent = "";
    if (!list.length) {
      const empty = document.createElement("div");
      empty.className = "empty-state";
      const h4 = document.createElement("h4");
      h4.textContent = "ยังไม่มีงานในมุมมองนี้";
      const p = document.createElement("p");
      p.textContent = emptySubText || 'กดปุ่ม "+ สร้างงานใหม่" ด้านบนเพื่อเพิ่มงานตัวอย่างได้เลย';
      empty.append(h4, p);
      wrap.appendChild(empty);
      return;
    }

    const listEl = document.createElement("div");
    listEl.className = "task-list";
    list.forEach((task) => {
      const card = document.createElement("article");
      card.className = "task-row-card" + (task.status === "completed" ? " is-done" : "");

      const main = document.createElement("div");
      main.className = "task-row-main";
      const titleBtn = document.createElement("button");
      titleBtn.type = "button";
      titleBtn.className = "task-title-btn";
      titleBtn.textContent = task.title;
      titleBtn.addEventListener("click", () => openTaskModal(task));

      const meta = document.createElement("div");
      meta.className = "task-meta-line";
      const proj = projectById.get(task.project_id);
      if (proj) {
        const chip = document.createElement("span");
        chip.className = "meta-chip";
        chip.textContent = proj.project_name;
        meta.appendChild(chip);
      }
      const prio = PRIORITY_META[task.priority] || PRIORITY_META.normal;
      const pChip = document.createElement("span");
      pChip.className = "meta-chip " + prio.cls;
      pChip.textContent = prio.label;
      meta.appendChild(pChip);

      if (task.due_date) {
        const dChip = document.createElement("span");
        dChip.className = "meta-chip";
        dChip.textContent = "ส่ง " + task.due_date;
        meta.appendChild(dChip);
      }

      main.append(titleBtn, meta);

      const right = document.createElement("div");
      right.className = "task-row-right";

      const avatars = document.createElement("div");
      avatars.className = "avatar-stack";
      if (task.owner_member_id) avatars.appendChild(buildAvatarBadge(task.owner_member_id));
      (task.collaborator_member_ids || []).forEach((cid) => avatars.appendChild(buildAvatarBadge(cid)));
      right.appendChild(avatars);

      const statusSel = document.createElement("select");
      statusSel.className = "inline-status-select";
      statusSel.setAttribute("aria-label", "สถานะงาน");
      STATUS_ORDER.forEach((st) => {
        const opt = document.createElement("option");
        opt.value = st;
        opt.textContent = STATUS_META[st].label;
        if (st === task.status) opt.selected = true;
        statusSel.appendChild(opt);
      });
      statusSel.addEventListener("change", () => quickChangeStatus(task, statusSel.value));
      right.appendChild(statusSel);

      card.append(main, right);
      listEl.appendChild(card);
    });
    wrap.appendChild(listEl);
  }

  function renderTaskList(list) {
    renderTaskListInto(document.getElementById("taskListView"), list);
  }

  function renderProjectDetail() {
    const pid = state.selectedProjectId;
    const gridWrap = document.getElementById("projectGridWrap");
    const detailWrap = document.getElementById("projectDetailWrap");
    if (!pid || !projectById.has(pid)) {
      gridWrap.hidden = false;
      detailWrap.hidden = true;
      return;
    }
    const proj = projectById.get(pid);
    const projectTasks = state.tasks.filter((t) => t.project_id === pid);
    const doneCount = projectTasks.filter((t) => t.status === "completed").length;

    gridWrap.hidden = true;
    detailWrap.hidden = false;
    document.getElementById("projectDetailTitle").textContent = proj.project_name;
    document.getElementById("projectDetailMeta").textContent = `${projectTasks.length} งาน · เสร็จแล้ว ${doneCount}`;
    updateMetrics(projectTasks);
    renderTaskListInto(
      document.getElementById("projectDetailTaskList"),
      projectTasks,
      'ยังไม่มีงานใน Project นี้ กดปุ่ม "+ เพิ่มงานใน Project นี้" ด้านบนเพื่อสร้างงานได้เลย'
    );
  }

  function renderKanban(list) {
    const board = document.getElementById("kanbanView");
    board.textContent = "";
    STATUS_ORDER.forEach((st) => {
      const col = document.createElement("div");
      col.className = "kanban-col";
      const items = list.filter((t) => t.status === st);

      const head = document.createElement("div");
      head.className = "kanban-col-head";
      head.innerHTML = `<span class="kanban-dot" style="background:${STATUS_META[st].color}"></span><strong>${STATUS_META[st].label}</strong><span class="kanban-count">${items.length}</span>`;
      col.appendChild(head);

      const body = document.createElement("div");
      body.className = "kanban-col-body";
      items.forEach((task) => {
        const card = document.createElement("article");
        card.className = "kanban-card";
        const title = document.createElement("button");
        title.type = "button";
        title.className = "kanban-card-title";
        title.textContent = task.title;
        title.addEventListener("click", () => openTaskModal(task));
        card.appendChild(title);

        const sub = document.createElement("div");
        sub.className = "kanban-card-sub";
        const proj = projectById.get(task.project_id);
        sub.textContent = [proj ? proj.project_name : "", task.due_date ? "ส่ง " + task.due_date : ""].filter(Boolean).join(" · ");
        card.appendChild(sub);

        const foot = document.createElement("div");
        foot.className = "kanban-card-foot";
        const av = document.createElement("div");
        av.className = "avatar-stack";
        if (task.owner_member_id) av.appendChild(buildAvatarBadge(task.owner_member_id));
        (task.collaborator_member_ids || []).forEach((cid) => av.appendChild(buildAvatarBadge(cid)));
        foot.appendChild(av);

        const sel = document.createElement("select");
        sel.className = "inline-status-select compact";
        STATUS_ORDER.forEach((s2) => {
          const o = document.createElement("option");
          o.value = s2;
          o.textContent = STATUS_META[s2].label;
          if (s2 === task.status) o.selected = true;
          sel.appendChild(o);
        });
        sel.addEventListener("change", () => quickChangeStatus(task, sel.value));
        foot.appendChild(sel);

        card.appendChild(foot);
        body.appendChild(card);
      });
      col.appendChild(body);
      board.appendChild(col);
    });
  }

  function updateProjectCounts() {
    const counts = new Map();
    state.tasks.forEach((t) => {
      if (!t.project_id) return;
      const prev = counts.get(t.project_id) || { total: 0, done: 0 };
      prev.total += 1;
      if (t.status === "completed") prev.done += 1;
      counts.set(t.project_id, prev);
    });
    document.querySelectorAll("[data-project-count]").forEach((el) => {
      const pid = el.dataset.projectCount;
      const c = counts.get(pid) || { total: 0, done: 0 };
      el.textContent = c.total ? `${c.total} งาน (เสร็จ ${c.done})` : "0 งาน · คลิกเพื่อดูหรือเพิ่มงาน";
    });
  }

  function renderCalendar(list) {
    const grid = document.getElementById("calendarGrid");
    grid.textContent = "";
    const year = state.calYear;
    const month = state.calMonth;
    const monthNames = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"];
    document.getElementById("calMonthLabel").textContent = `${monthNames[month]} ${year + 543}`;

    ["จ.", "อ.", "พ.", "พฤ.", "ศ.", "ส.", "อา."].forEach((d) => {
      const h = document.createElement("div");
      h.className = "cal-day-head";
      h.textContent = d;
      grid.appendChild(h);
    });

    const first = new Date(year, month, 1);
    const startOffset = (first.getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const byDate = new Map();
    list.forEach((t) => {
      const d = t.due_date || t.scheduled_date;
      if (!d) return;
      if (!byDate.has(d)) byDate.set(d, []);
      byDate.get(d).push(t);
    });

    for (let i = 0; i < startOffset; i += 1) {
      const blank = document.createElement("div");
      blank.className = "cal-cell is-blank";
      grid.appendChild(blank);
    }
    const todayStr = getBangkokTodayIso();
    for (let day = 1; day <= daysInMonth; day += 1) {
      const mm = String(month + 1).padStart(2, "0");
      const dd = String(day).padStart(2, "0");
      const key = `${year}-${mm}-${dd}`;
      const cell = document.createElement("div");
      const dayHolidays = getHolidaysOnDate(key);
      cell.className = "cal-cell" + (key === todayStr ? " is-today" : "") + (dayHolidays.length ? " is-holiday" : "");
      const num = document.createElement("div");
      num.className = "cal-date-num";
      num.textContent = String(day);
      cell.appendChild(num);
    availability.filter(x=>x.start<=key && key<=x.end && ["active","approved"].includes(x.status))
      .forEach(x=>opsElement(cell,"small",x.name || "ลา · "+(memberById.get(x.member)?.display_name || "สมาชิก")).className=x.status==="approved" ? "leave-mark" : "availability-mark");

      (byDate.get(key) || []).forEach((task) => {
        const pill = document.createElement("button");
        pill.type = "button";
        pill.className = "cal-task-pill";
        pill.style.borderLeftColor = (STATUS_META[task.status] || STATUS_META.not_started).color;
        pill.textContent = task.title;
        pill.addEventListener("click", () => openTaskModal(task));
        cell.appendChild(pill);
      });
      grid.appendChild(cell);
    }
  }

  let availability = [];
function opsElement(parent, tag, text) {
  const el = document.createElement(tag);
  el.textContent = text;
  parent.appendChild(el);
  return el;
}
function renderOps(view) {
  const box = document.getElementById("opsView");
  box.hidden = false;
  box.replaceChildren();
  if (view === "production") {
    const tasks = state.tasks.filter(t=>t.task_kind==="production");
    opsElement(box,"button","＋ เพิ่มงาน Production").onclick = ()=>openTaskModal();
    if (!tasks.length) opsElement(box,"p","เพิ่มงานจากหน้านี้เพื่อรวมงานผลิตจากทุก Project");
    tasks
      .sort((a,b)=>(a.due_date||"9999").localeCompare(b.due_date||"9999")).forEach(t=>{
        const row = opsElement(box,"div","");
        opsElement(row,"button",t.title).onclick=()=>openTaskModal(t);
        opsElement(row,"span",projectById.get(t.project_id)?.project_name || "ไม่มี Project");
        opsElement(row,"span",t.due_date || "ไม่มีกำหนด");
        opsElement(row,"span",STATUS_META[t.status]?.label || t.status);
      });
    return;
  }
  const member = viewer.authMode==="member" ? memberById.get(viewer.defaultMemberId) : state.activeMember;
  const owner = true;
  const form = opsElement(box,"form","");
  form.innerHTML = '<select name="kind" aria-label="ประเภทลา"><option value="vacation">พักร้อน</option><option value="personal">ลากิจ</option><option value="sick">ลาป่วย</option><option value="other">อื่น ๆ</option></select><label>จาก <input type="date" name="start" required></label><label>ถึง <input type="date" name="end" required></label><button>บันทึกวันลาเต็มวัน</button>';
  form.prepend(document.createTextNode(member?.display_name || "เลือกโปรไฟล์ก่อนลา"));
  form.elements.start.value = form.elements.end.value = getBangkokTodayIso();
  form.elements.start.onchange=()=>{if(form.elements.end.value<form.elements.start.value) form.elements.end.value=form.elements.start.value;};
  const msg = opsElement(box,"p","");
  msg.role="status";
  function save(data) {
    const buttons = box.querySelectorAll("button");
    buttons.forEach(b=>b.disabled=true);
    function fail(e){msg.textContent=e.message;buttons.forEach(b=>b.disabled=false);}
    function done(rows){
      availability=rows;
      renderCurrentView();
      if(state.view==="time-off") box.querySelector("p").textContent=data.id?"อัปเดตแล้ว":"บันทึกแล้ว · แสดงในปฏิทินรวมและ Task Weekly";
    }
    if(data.id) availability.find(x=>x.id===data.id).status=data.status;
    else {
      if(availability.some(x=>x.member===data.member && x.status==="approved" && x.start<=data.end && x.end>=data.start))
        return fail(new Error("ช่วงวันลาซ้ำ"));
      availability.push({...data,id:String(Date.now()),status:"approved"});
    }
    done(availability);
  }
  form.onsubmit=e=>{
    e.preventDefault();
    if(!member) return msg.textContent="กรุณาเลือกโปรไฟล์";
    const data=Object.fromEntries(new FormData(form));
    if(data.start>data.end) return msg.textContent="กรุณาตรวจสอบวันที่";
    save({...data,member:member.member_id});
  };
  for(const holiday of [false,true]){
    opsElement(box,"h3",holiday?"วันหยุด":"รายการลา");
    const rows=availability.filter(x=>Boolean(x.name)===holiday).sort((a,b)=>a.start.localeCompare(b.start));
    if(!rows.length) opsElement(box,"p","ยังไม่มีรายการที่แสดงได้");
    rows.forEach(x=>{
      const row=opsElement(box,"div","");
      opsElement(row,"span",x.start===x.end?x.start:x.start+" – "+x.end);
      opsElement(row,"strong",x.name || members.find(m=>m.member_id===x.member)?.display_name || "สมาชิก");
      opsElement(row,"span",({active:"วันหยุด",approved:"บันทึกแล้ว",pending:"รอยืนยัน",cancelled:"ยกเลิกแล้ว"})[x.status] || x.status);
      if(owner && !holiday && x.status==="approved"){
        opsElement(row,"button","ยกเลิกวันลา").onclick=()=>{
          if(confirm("ยกเลิกวันลา "+x.start+"?")) save({id:x.id,status:"cancelled"});
        };
      }
    });
  }
}

function renderCurrentView() {
    const view = state.view;
    const page = pages[view];
    if (!page) return;

    document.querySelectorAll("[data-view]").forEach((btn) => {
      const active = btn.dataset.view === view;
      btn.classList.toggle("active", active);
      if (active) btn.setAttribute("aria-current", "page");
      else btn.removeAttribute("aria-current");
    });

    document.getElementById("pageTitle").textContent = page.title;
    document.getElementById("sectionTitle").textContent = page.title;
  document.getElementById("projectDashboardBtn").hidden = view !== "projects" || !projectById.has(state.selectedProjectId);
    document.getElementById("sectionEyebrow").textContent = page.eyebrow;
    document.getElementById("panelTitle").textContent = view === "weekly" && state.weeklyTab === "kanban" ? "Weekly Kanban" : page.title;
    document.getElementById("panelEyebrow").textContent = view === "weekly" && state.weeklyTab === "kanban" ? "WEEKLY KANBAN" : page.title.toUpperCase();
    document.title = `FocusOS · ${page.title}`;

    document.getElementById("weeklyTabs").hidden = view !== "weekly";
    document.querySelectorAll("[data-week-tab]").forEach((b) => {
      const act = b.dataset.weekTab === state.weeklyTab;
      b.classList.toggle("active", act);
      b.setAttribute("aria-pressed", String(act));
    });
    document.getElementById("weekNav").hidden = !(view === "weekly" && state.weeklyTab === "overview");
    const showFilters = view === "weekly" || view === "my-tasks" || view === "calendar";
    document.getElementById("filterBar").hidden = !showFilters;
    document.getElementById("memberFilter").hidden = view === "my-tasks";
    document.getElementById("metricsBar").hidden = view === "settings" || view === "timeline" || view === "time-off" || view === "production";

    document.getElementById("weeklyMatrixView").hidden = true;
    document.getElementById("taskListView").hidden = true;
    document.getElementById("kanbanView").hidden = true;
    document.getElementById("projectsView").hidden = true;
    document.getElementById("productionView").hidden = true;
    document.getElementById("calendarView").hidden = true;
    document.getElementById("opsView").hidden = true;
  document.getElementById("placeholderView").hidden = true;
    document.getElementById("settingsPanel").hidden = true;

    const filtered = getFilteredTasks();
    updateMetrics(filtered);
    updateProjectCounts();

    if (view === "weekly") {
      if (state.weeklyTab === "kanban") {
        document.getElementById("kanbanView").hidden = false;
        renderKanban(filtered);
      } else {
        document.getElementById("weeklyMatrixView").hidden = false;
        renderWeeklyMatrix(filtered);
      }
    } else if (view === "my-tasks") {
      document.getElementById("taskListView").hidden = false;
      renderTaskList(filtered);
    } else if (view === "projects") {
      document.getElementById("projectsView").hidden = false;
      renderStaticGrids();
      renderProjectDetail();
    } else if (view === "production") {
      document.getElementById("productionView").hidden = false;
      const prod = filtered.filter((t) => t.task_kind === "production");
      document.getElementById("productionCountLabel").textContent = String(prod.length);
      updateMetrics(prod);
      renderTaskListInto(document.getElementById("productionTaskList"), prod, 'ยังไม่มีงาน Production ตัวอย่าง');
    } else if (view === "calendar") {
      document.getElementById("calendarView").hidden = false;
      renderCalendar(filtered);
    } else if (view === "production" || view === "time-off") {
    renderOps(view);
  } else if (view === "settings") {
      document.getElementById("settingsPanel").hidden = false;
    } else {
      document.getElementById("placeholderView").hidden = false;
      document.getElementById("placeholderTitle").textContent = page.title;
      document.getElementById("placeholderCopy").textContent = "หน้านี้เตรียมไว้สำหรับขั้นตอนถัดไป (TW-14)";
    }
  }

  // Task Modal
  const taskModal = document.getElementById("taskModal");
  const taskForm = document.getElementById("taskForm");
  const taskFormStatus = document.getElementById("taskFormStatus");
  const deleteTaskBtn = document.getElementById("deleteTaskBtn");

  function openTaskModal(task = null, presetProjectId = "", presetOwnerId = "", presetDueDate = "", presetTaskKind = "standalone") {
    taskFormStatus.textContent = "";
    const isEdit = Boolean(task && task.task_id);
    document.getElementById("taskModalEyebrow").textContent = isEdit ? `EDIT TASK · ${task.task_id}` : "NEW TASK";
    document.getElementById("taskModalTitle").textContent = isEdit ? "แก้ไขงาน" : "สร้างงานใหม่";
    document.getElementById("taskIdInput").value = isEdit ? task.task_id : "";
    document.getElementById("taskTitleInput").value = isEdit ? task.title : "";
    document.getElementById("taskProjectInput").value = isEdit ? (task.project_id || "") : (presetProjectId || document.getElementById("projectFilter").value || "");
    document.getElementById("taskOwnerInput").value = isEdit
      ? (task.owner_member_id || "")
      : (presetOwnerId || (state.activeMember ? state.activeMember.member_id : ""));
    document.getElementById("taskStatusInput").value = isEdit ? task.status : "not_started";
    document.getElementById("taskStartDateInput").value = isEdit ? (task.start_date || "") : "";
    document.getElementById("taskDueDateInput").value = isEdit ? (task.due_date || "") : (presetDueDate || "");
    const prodChk = document.getElementById("taskIsProductionInput"); if (prodChk) prodChk.checked = isEdit ? (task.task_kind === "production") : (presetTaskKind === "production");
    document.getElementById("taskDescInput").value = isEdit ? (task.description || "") : "";

    deleteTaskBtn.hidden = !isEdit;
    taskModal.hidden = false;
    document.getElementById("taskTitleInput").focus();
  }

  function closeTaskModal() {
    taskModal.hidden = true;
  }

  document.getElementById("newTaskBtn").addEventListener("click", () => openTaskModal(null));
  document.getElementById("taskModalClose").addEventListener("click", closeTaskModal);
  document.getElementById("cancelTaskBtn").addEventListener("click", closeTaskModal);
  taskModal.addEventListener("click", (e) => { if (e.target === taskModal) closeTaskModal(); });

  taskForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const taskId = document.getElementById("taskIdInput").value.trim();
    const payload = {
      task_id: taskId,
    task_kind: state.view==="production" ? "production" : "standalone",
      title: document.getElementById("taskTitleInput").value.trim(),
      project_id: document.getElementById("taskProjectInput").value,
      owner_member_id: document.getElementById("taskOwnerInput").value,
      status: document.getElementById("taskStatusInput").value,
      start_date: document.getElementById("taskStartDateInput").value,
      due_date: document.getElementById("taskDueDateInput").value,
      task_kind: document.getElementById("taskIsProductionInput") && document.getElementById("taskIsProductionInput").checked ? "production" : "standalone",
      description: document.getElementById("taskDescInput").value.trim()
    };
    if (!payload.title) {
      taskFormStatus.textContent = "กรุณาระบุชื่องาน";
      return;
    }

    const res = taskId ? mockUpdateTask(payload) : mockCreateTask(payload);
    taskModal.hidden = true;
    showToast(taskId ? `อัปเดตงาน ${res.task_id} แล้ว ✓ (โหมดตัวอย่าง)` : `สร้างงาน ${res.task_id} แล้ว ✓ (โหมดตัวอย่าง)`);
    renderCurrentView();
  });

  deleteTaskBtn.addEventListener("click", () => {
    const taskId = document.getElementById("taskIdInput").value.trim();
    if (!taskId) return;
    if (!confirm(`ยืนยันลบงานตัวอย่าง ${taskId}?`)) return;
    mockDeleteTask(taskId);
    taskModal.hidden = true;
    showToast(`ลบงาน ${taskId} แล้ว (โหมดตัวอย่าง)`);
    renderCurrentView();
  });

  const leaveModal = document.getElementById("leaveModal");
  const leaveForm = document.getElementById("leaveForm");
  const leaveFormStatus = document.getElementById("leaveFormStatus");
  function openLeaveModal() {
    leaveFormStatus.textContent = "";
    const today = getBangkokTodayIso();
    document.getElementById("leaveMemberInput").value = state.activeMember ? state.activeMember.member_id : members[0].member_id;
    document.getElementById("leaveTypeInput").value = "ลาพักร้อน";
    document.getElementById("leaveStartDateInput").value = today;
    document.getElementById("leaveEndDateInput").value = today;
    document.getElementById("leaveNotesInput").value = "";
    leaveModal.hidden = false;
  }
  function closeLeaveModal() { leaveModal.hidden = true; }
  document.getElementById("openLeaveModalBtn").addEventListener("click", openLeaveModal);
  document.getElementById("leaveModalClose").addEventListener("click", closeLeaveModal);
  document.getElementById("cancelLeaveModalBtn").addEventListener("click", closeLeaveModal);
  leaveModal.addEventListener("click", (e) => { if (e.target === leaveModal) closeLeaveModal(); });
  leaveForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const memberId = document.getElementById("leaveMemberInput").value;
    const startDate = document.getElementById("leaveStartDateInput").value;
    const endDate = document.getElementById("leaveEndDateInput").value || startDate;
    if (endDate < startDate) { leaveFormStatus.textContent = "วันที่สิ้นสุดต้องไม่ก่อนวันที่เริ่มต้น"; return; }
    if (state.leaves.some((lv) => lv.member_id === memberId && lv.start_date <= endDate && lv.end_date >= startDate)) {
      leaveFormStatus.textContent = "มีวันลาซ้ำในช่วงวันที่เลือกแล้ว"; return;
    }
    state.leaves.push({ leave_id: `DEMO-LV${demoLeaveCounter++}`, member_id: memberId, leave_type: document.getElementById("leaveTypeInput").value, start_date: startDate, end_date: endDate, status: "approved", notes: document.getElementById("leaveNotesInput").value.trim() });
    leaveModal.hidden = true; showToast("บันทึกวันลาแล้ว ✓ (โหมดตัวอย่าง)"); renderCurrentView();
  });

  // P1 Sample bindings (Projects CRUD / Archive / Delete & Production)
  const projModal = document.getElementById("projectModal");
  const projForm = document.getElementById("projectForm");
  let demoProjCounter = projects.length + 1;
  const projectStages = ["setup","event","teardown"];
function fillProjectFields(p) {
  document.getElementById("projectFormStatus").textContent = "";
  document.getElementById("projectClient").value = p?.client_name || "";
  document.getElementById("projectVenue").value = p?.venue || "";
  const owner = document.getElementById("projectOwner");
  owner.replaceChildren(new Option("เลือกผู้รับผิดชอบ",""));
  members.forEach(m => owner.add(new Option(m.display_name,m.member_id)));
  if (p?.owner_member_id && !members.some(m=>m.member_id===p.owner_member_id))
    owner.add(new Option("ผู้รับผิดชอบเดิม (ไม่อยู่ในทีม)",p.owner_member_id));
  owner.value = p?.owner_member_id || "";
  for (const key of projectStages) {
    const field = document.getElementById("project-"+key);
    const events = (state.projectEvents || []).filter(e=>e.project_id===p?.project_id && e.event_type===key);
    field.value = p?.dates?.[key] || events[0]?.start_date || "";
    field.disabled = events.length>1 || events.some(e=>e.end_date && e.end_date!==e.start_date);
    if(field.disabled) document.getElementById("projectFormStatus").textContent="วันที่มีหลายรายการหรือหลายวัน ให้แก้ไขใน Timeline";
  }
}
function readProjectFields() {
  const dates = {};
  let previous = "";
  for(const key of projectStages) {
    const field = document.getElementById("project-"+key);
    if(field.disabled) continue;
    if(field.value && field.value<previous) {
      document.getElementById("projectFormStatus").textContent="กรุณาเรียงวัน Setup → Event → รื้อถอน";
      field.focus();
      return null;
    }
    dates[key]=field.value;
    if(field.value) previous=field.value;
  }
  return {dates,client_name:document.getElementById("projectClient").value.trim(),
    venue:document.getElementById("projectVenue").value.trim(),owner_member_id:document.getElementById("projectOwner").value};
}

function openProjectModal(proj = null) {
    const isEdit = Boolean(proj && proj.project_id);
    document.getElementById("projectModalTitle").textContent = isEdit ? "แก้ไข Project" : "เพิ่ม Project ใหม่";
    document.getElementById("projectIdInput").value = isEdit ? proj.project_id : "";
    document.getElementById("projectNameInput").value = isEdit ? proj.project_name : "";
    fillProjectFields(proj);
    document.getElementById("projectModalEyebrow").textContent=isEdit?"EDIT PROJECT":"NEW PROJECT";
    projModal.hidden = false;
  }
  document.getElementById("newProjectBtn").addEventListener("click", () => openProjectModal(null));
  document.getElementById("projectModalClose").addEventListener("click", () => { projModal.hidden = true; });
  document.getElementById("cancelProjectModalBtn").addEventListener("click", () => { projModal.hidden = true; });
  document.getElementById("projectEditBtn").addEventListener("click", () => { const p = projectById.get(state.selectedProjectId); if (p) openProjectModal(p); });
  document.getElementById("projectArchiveBtn").addEventListener("click", () => {
    const p = projectById.get(state.selectedProjectId); if (!p) return;
    p.status = p.status === "archived" ? "active" : "archived";
    showToast("อัปเดตสถานะ Archive แล้ว ✓ (โหมดตัวอย่าง)"); renderCurrentView();
  });
  document.getElementById("projectDeleteBtn").addEventListener("click", () => {
    const p = projectById.get(state.selectedProjectId); if (!p) return;
    const cnt = state.tasks.filter((t) => t.project_id === p.project_id).length;
    if (!confirm(`ยืนยันลบ Project "${p.project_name}" พร้อมงาน ${cnt} งาน? (โหมดตัวอย่าง)`)) return;
    projects = projects.filter((x) => x.project_id !== p.project_id);
    state.tasks = state.tasks.filter((t) => t.project_id !== p.project_id);
    state.selectedProjectId = ""; rebuildLookups(); renderCurrentView();
    showToast(`ลบ Project "${p.project_name}" แล้ว (โหมดตัวอย่าง)`);
  });
  projForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const id = document.getElementById("projectIdInput").value.trim();
    const name = document.getElementById("projectNameInput").value.trim();
    const fields = readProjectFields();
    if(!fields) return;
    if (!name) return;
    if (id && projectById.has(id)) { const p = projectById.get(id); p.project_name = name; Object.assign(p,fields); }
    else { projects.push({ project_id: `PRJ-DEMO-${demoProjCounter++}`, project_name: name, ...fields, status: "active" }); }
    projModal.hidden = true; rebuildLookups(); renderCurrentView();
    showToast("บันทึก Project แล้ว ✓ (โหมดตัวอย่าง)");
  });
  document.getElementById("newProductionTaskBtn").addEventListener("click", () => openTaskModal(null, "", "", "", "production"));

  // Event bindings
  document.querySelectorAll("[data-view]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (btn.dataset.view === "projects") state.selectedProjectId = "";
      state.view = btn.dataset.view;
      renderCurrentView();
    });
  });

  document.querySelectorAll("[data-week-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.weeklyTab = btn.dataset.weekTab;
      renderCurrentView();
    });
  });

  document.getElementById("projectDashboardBtn").addEventListener("click", () => {
  document.getElementById("projectBackBtn").click();
  document.getElementById("newProjectBtn").focus({preventScroll:true});
  document.getElementById("sectionTitle").scrollIntoView({block:"start"});
});
document.getElementById("projectBackBtn").addEventListener("click", () => {
    state.selectedProjectId = "";
    renderCurrentView();
  });

  document.getElementById("projectAddTaskBtn").addEventListener("click", () => {
    openTaskModal(null, state.selectedProjectId || "");
  });

  ["searchInput", "projectFilter", "memberFilter", "statusFilter"].forEach((id) => {
    document.getElementById(id).addEventListener("input", renderCurrentView);
    document.getElementById(id).addEventListener("change", renderCurrentView);
  });

  document.getElementById("weekPrevBtn").addEventListener("click", () => {
    state.weekOffset -= 1;
    renderCurrentView();
  });
  document.getElementById("weekNextBtn").addEventListener("click", () => {
    state.weekOffset += 1;
    renderCurrentView();
  });
  document.getElementById("weekTodayBtn").addEventListener("click", () => {
    state.weekOffset = 0;
    renderCurrentView();
  });

  document.getElementById("calPrevBtn").addEventListener("click", () => {
    state.calMonth -= 1;
    if (state.calMonth < 0) { state.calMonth = 11; state.calYear -= 1; }
    renderCurrentView();
  });
  document.getElementById("calNextBtn").addEventListener("click", () => {
    state.calMonth += 1;
    if (state.calMonth > 11) { state.calMonth = 0; state.calYear += 1; }
    renderCurrentView();
  });
  document.getElementById("calTodayBtn").addEventListener("click", () => {
    const parts = getBangkokTodayIso().split("-").map(Number);
    state.calYear = parts[0];
    state.calMonth = parts[1] - 1;
    renderCurrentView();
  });

  document.getElementById("navToggle").addEventListener("click", (event) => {
    const collapsed = document.getElementById("appFrame").classList.toggle("nav-collapsed");
    event.currentTarget.setAttribute("aria-expanded", String(!collapsed));
    event.currentTarget.setAttribute("aria-label", collapsed ? "ขยายเมนู" : "ย่อเมนู");
    event.currentTarget.title = collapsed ? "ขยายเมนู" : "ย่อเมนู";
  });

  renderStaticGrids();
  initDropdowns();
  applyActiveMember(resolveInitialMember(), false);
  setInterval(updateGreeting, 60000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) updateGreeting(); });
})();
