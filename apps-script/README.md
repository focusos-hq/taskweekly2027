# FocusOS Task Weekly 2027 — Google Apps Script (v16)

ซอร์สโค้ดนี้ถูกซิงก์จาก Google Apps Script **v16** (`Project Detail Task List view v16`) โดยแยกข้อมูลจริงของทีมและข้อมูลการเชื่อมต่อออกแล้ว

## การตั้งค่าเมื่อนำไปใช้งาน

1. ตั้งค่า **Script Properties** ใน Apps Script:
   - `TASK_WEEKLY_SPREADSHEET_ID`: รหัส Google Sheets ฐานข้อมูลหลัก
   - `TASK_WEEKLY_OWNER_EMAIL` (ทางเลือก): อีเมลเจ้าของระบบสำรอง หากไม่ได้กำหนดในแท็บ `Settings`
2. ตั้งค่าในแท็บ **`Settings`** ของ Google Sheets:
   - `owner_email`: อีเมลเจ้าของระบบ (Admin)
   - `allowed_shared_emails`: อีเมลกลางของทีม (คั่นด้วย `,`)
3. เปิดใช้งาน Advanced Service **Google Sheets API (`v4`)** ตาม `appsscript.json`
4. ห้ามนำไฟล์ `.clasp.json` หรือข้อมูลจริงของทีมเข้ามาใน public repository
