# Task Weekly 2027

Repository สำหรับ **FocusOS Task Weekly 2027** ประกอบด้วย 2 ส่วนหลัก (ปลอดข้อมูลจริงของทีมและข้อมูลการเชื่อมต่อ):

1. **GitHub Pages Preview (Root directory)** — หน้าเว็บตัวอย่างแบบ Interactive ที่ตรงกับ **Apps Script v16** โดยใช้ข้อมูลจำลองในหน่วยความจำเท่านั้น (`index.html`, `styles.css`, `v16-styles.css`, `app.js`, `assets/`)
2. **Apps Script Source (`apps-script/`)** — ซอร์สโค้ด Google Apps Script เวอร์ชัน **v16** ที่แยกข้อมูลส่วนตัวของทีม อีเมล และ Spreadsheet ID ออกแล้ว

> **ข้อควรระวัง (Public Repository):** ห้ามอัปโหลดข้อมูลจริงของทีม รายชื่อ/อีเมลจริง รูปสมาชิก Spreadsheet ID, Script ID (`.clasp.json`), หรือ Web App URL ลงใน repository นี้

## โครงสร้างไฟล์

- `index.html`, `app.js`, `styles.css`, `v16-styles.css`, `assets/` — หน้า Preview บน GitHub Pages (หมายเหตุ: `styles.css` และ `assets/` ถูกใช้งานร่วมกับ Apps Script Web App ด้วย กรุณารักษาความเข้ากันได้ของ `styles.css`)
- `apps-script/` — ซอร์สโค้ด Apps Script v16 (`Code.gs`, `Index.html`, `Styles.html`, `Client.html`, `AccessDenied.html`, `appsscript.json`)
- `.github/workflows/deploy-pages.yml` — GitHub Actions สำหรับ Deploy หน้า Preview ไปยัง GitHub Pages อัตโนมัติเมื่อ push ขึ้น `main`

## กติกาสำหรับ Dev (Sync Workflow)

ทุกครั้งที่มีการแก้ไขระบบ ต้องอัปเดตให้ตรงกันทั้ง 3 ที่:
1. **Google Apps Script** — ทดสอบ `verifyRender()` และ Deploy เฉพาะเมื่อมีการแก้โค้ดระบบจริง
2. **GitHub** — แยกข้อมูลจริง/ข้อมูลการเชื่อมต่อออกก่อน commit และอัปเดตทั้ง `apps-script/` และหน้า Preview ให้ตรงกัน
3. **Dev_Log** — บันทึก Commit ID และ Deployment Version ที่เกี่ยวข้องทุกครั้ง

## Local preview

```bash
python3 -m http.server 8000
```

เปิด `http://localhost:8000` เพื่อทดสอบหน้า Preview แบบใช้ข้อมูลตัวอย่าง
