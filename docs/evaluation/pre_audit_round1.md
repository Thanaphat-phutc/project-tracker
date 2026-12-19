# ผลการตรวจวิเคราะห์ระบบเบื้องต้น (Pre-Audit จากโค้ดและสคีมาฐานข้อมูล — รอบที่ 1)

เอกสารนี้รวบรวมข้อค้นพบที่ได้จากการตรวจสอบโค้ดจริงใน `frontend/src/` และสคีมา SQL ใน `supabase/migrations/` รวมถึงผลการสั่ง Build (`tsc -b && vite build`) และ Lint (`oxlint`) เพื่อใช้เป็นแนวทางสำหรับผู้ประเมิน 2 คนในการทดสอบหน้าจอจริงและบันทึกผลรอบที่ 1 (ก่อนปรับปรุงระบบ)

---

## 1. สถานะการคอมไพล์และเครื่องมือตรวจสอบเบื้องต้น

- `npm run build` (`tsc -b && vite build`): **ผ่าน (Exit code 0)** ไม่พบ TypeScript / Build error
- `npm run lint` (`oxlint`): **0 errors**, พบ **9 warnings** (ส่วนใหญ่เป็น `react-hooks/exhaustive-deps` และ `only-export-components`)
- การเชื่อมต่อ: ไฟล์ `frontend/.env` มีการตั้งค่า `VITE_SUPABASE_URL` และ `VITE_SUPABASE_ANON_KEY` แล้ว *(ยังไม่ได้ทดสอบเชื่อมต่อกับบัญชีผู้ใช้จริงบน Supabase Cloud ในรายงานนี้ — ต้องทดสอบจริงผ่านเบราว์เซอร์ตาม [blackbox_test_cases.md](file:///c:/Thanaphat/project/project/docs/evaluation/blackbox_test_cases.md))*

---

## 2. ปัญหาด้าน Usability และตรรกะที่พบจากการตรวจโค้ด (สำหรับรอบที่ 1: Before)

| รหัสอ้างอิง | ตำแหน่งไฟล์ที่พบ | Heuristic ที่เกี่ยวข้อง | รายละเอียดปัญหาที่พบจริงในโค้ด | ระดับความรุนแรงเบื้องต้น | แนวทางแก้ไข (สำหรับรอบปรับปรุง) |
| :---: | :--- | :---: | :--- | :---: | :--- |
| **PA-01** | [Milestones.tsx](file:///c:/Thanaphat/project/project/frontend/src/components/Milestones.tsx#L50-L66) | H1, H9 | เมื่อนักศึกษาแนบไฟล์ส่งงานแล้ว `supabase.storage.from("milestone-files").upload(...)` เกิด error (เช่น ไฟล์ใหญ่เกิน, bucket/policy มีปัญหา) โค้ด `return` ออกไปเงียบ ๆ โดยไม่แสดงข้อความผิดพลาดให้ผู้ใช้ทราบ | **3 (Major)** | เพิ่ม state แสดงข้อความ error ชัดเจนใต้ฟอร์มส่งงานเมื่ออัปโหลดไม่สำเร็จ |
| **PA-02** | [ProjectPage.tsx](file:///c:/Thanaphat/project/project/frontend/src/pages/ProjectPage.tsx#L379-L416) | H1, H9 | ใน `createMilestone` และ `submitMilestone` หากบันทึกข้อมูลลง Supabase ไม่สำเร็จ โค้ด fallback ไปเก็บลง `localStorage` แล้วอัปเดตหน้าจอเหมือนสำเร็จ ทำให้นักศึกษาเข้าใจว่าส่งงานแล้วแต่อาจารย์และเพื่อนร่วมทีมไม่เห็นงานในฐานข้อมูล | **4 (Catastrophe)** | ยกเลิก `localStorage` fallback ที่ปิดบัง error และแสดงข้อความแจ้งเตือนจริงเมื่อบันทึกไม่สำเร็จ |
| **PA-03** | [ProjectPage.tsx](file:///c:/Thanaphat/project/project/frontend/src/pages/ProjectPage.tsx#L831), [20260817_milestones_and_feedback.sql](file:///c:/Thanaphat/project/project/supabase/migrations/20260817_milestones_and_feedback.sql#L62-L64) | H5, H9 | หน้าจอกำหนด `canManage={!isAdvisor}` ทำให้สมาชิกทีมที่ถูกเพิ่มภายหลัง (ไม่ใช่ `creator_id`) เห็นฟอร์มสร้างหมุดหมาย แต่ RLS ในฐานข้อมูลอนุญาตเฉพาะผู้สร้างโครงงาน (หรือ Admin) เท่านั้น | **3 (Major)** | ปรับให้ตรวจสอบสิทธิ์ตรงกัน (ให้แสดงเฉพาะผู้สร้างโครงงาน หรืออัปเดต RLS ให้สมาชิกในโครงงานสร้างหมุดหมายได้) |
| **PA-04** | [Milestones.tsx](file:///c:/Thanaphat/project/project/frontend/src/components/Milestones.tsx#L71-L80), [Milestones.tsx](file:///c:/Thanaphat/project/project/frontend/src/components/Milestones.tsx#L313-L330) | H1, H5 | ปุ่ม "ขอแก้ไข" และ "อนุมัติ" ของอาจารย์ไม่มีสถานะกำลังบันทึก (`loading` / `disabled`) ระหว่างรอ `await onFeedback(...)` ทำให้กดซ้ำได้ | **2 (Minor)** | เพิ่มสถานะ `reviewing` เพื่อปิดปุ่มชั่วคราวและแสดงข้อความกำลังบันทึก |
| **PA-05** | [ProjectPage.tsx](file:///c:/Thanaphat/project/project/frontend/src/pages/ProjectPage.tsx#L1002-L1055), [ProjectPage.tsx](file:///c:/Thanaphat/project/project/frontend/src/pages/ProjectPage.tsx#L680-L684) | H2, H3, H5 | ยังไม่มี UI สำหรับเพิ่ม/แก้ไขรายชื่ออาจารย์ที่ปรึกษาภายหลังจากสร้างโครงงานไปแล้ว และหัวโครงงานแสดงชื่ออาจารย์เพียงคนแรก (`project.advisor.name`) ทั้งที่ฐานข้อมูลรองรับหลายคน (`project.advisors`) | **3 (Major)** | เพิ่มส่วนจัดการอาจารย์ที่ปรึกษาใน Modal แก้ไขโครงงาน และแสดงรายชื่ออาจารย์ที่ปรึกษาทั้งหมด |
| **PA-06** | [IssueDetailPanel.tsx](file:///c:/Thanaphat/project/project/frontend/src/components/IssueDetailPanel.tsx#L120-L125) | H3, H5 | เมื่อกดปุ่มถังขยะเพื่อลบงานจากหน้าต่างรายละเอียดงาน โค้ดเรียก `onDelete(task.id); onClose();` ทันที ทำให้หน้าต่างรายละเอียดปิดตัวลงแม้ผู้ใช้จะกด "ยกเลิก" ในหน้าต่างยืนยัน (`confirm`) | **2 (Minor)** | ให้ `deleteTask` คืนค่าผลลัพธ์ (boolean) หรือปิด Panel เฉพาะเมื่อยืนยันลบสำเร็จแล้วเท่านั้น |
| **PA-07** | [ProjectPage.tsx](file:///c:/Thanaphat/project/project/frontend/src/pages/ProjectPage.tsx#L427-L617), [ProfilePage.tsx](file:///c:/Thanaphat/project/project/frontend/src/pages/ProfilePage.tsx#L41) | H4, H9 | การแจ้งเตือนข้อผิดพลาดไม่สม่ำเสมอ บางหน้าใช้ Inline Error Message ใน UI แต่หลายจุดใน `ProjectPage` และ `ProfilePage` ใช้ `window.alert(...)` และบางฟังก์ชัน (`createTask`, `handleEditProject`) ไม่แจ้งเตือนผู้ใช้เลยเมื่อบันทึกพลาด | **2 (Minor)** | ปรับมาใช้ระบบ Inline Alert / Toast ในแอปให้เป็นมาตรฐานเดียวกันทั้งหมด |
| **PA-08** | [DashboardPage.tsx](file:///c:/Thanaphat/project/project/frontend/src/pages/DashboardPage.tsx#L269-L284) | H5, H6 | ช่องกรอกวันที่สร้างโครงงานไม่มี `label` กำกับชัดเจน (ผู้ใช้ต้องเดาว่าช่องซ้ายคือวันเริ่ม ช่องขวาคือวันสิ้นสุด) และไม่กำหนด `min={form.startDate}` ให้วันสิ้นสุด จึงเลือกวันสิ้นสุดก่อนวันเริ่มได้ | **2 (Minor)** | เพิ่ม Label "วันเริ่มต้น" / "วันกำหนดส่ง" และตรวจสอบเงื่อนไข `endDate >= startDate` |
| **PA-09** | [AdminUsersPage.tsx](file:///c:/Thanaphat/project/project/frontend/src/pages/AdminUsersPage.tsx#L19), [Layout.tsx](file:///c:/Thanaphat/project/project/frontend/src/components/Layout.tsx#L44-L46), [ProfilePage.tsx](file:///c:/Thanaphat/project/project/frontend/src/pages/ProfilePage.tsx#L89) | H1, H4 | ในหน้า Admin การเปลี่ยนบทบาทใน `<select>` บันทึกทันทีโดยไม่มี Feedback แจ้งว่าบันทึกแล้ว และใน `Layout` / `ProfilePage` ใช้เงื่อนไข ternary เช็กเฉพาะ `ADVISOR` กับ `นักศึกษา` (ไม่ครอบคลุมกรณี `ADMIN`) | **1–2 (Cosmetic/Minor)** | เพิ่มข้อความแจ้งยืนยันเมื่อเปลี่ยนบทบาทใน Admin และเพิ่มการแสดงผลชื่อบทบาท `ผู้ดูแลระบบ` ให้ครบ 3 บทบาท |

---

## 3. สิ่งที่ผู้ประเมินต้องดำเนินการต่อในรอบที่ 1 (Manual Testing)

1. รันเว็บแอปพลิเคชัน (`cd frontend && npm run dev`) และเตรียมบัญชีทดสอบจริงทั้ง `ADMIN`, `STUDENT`, และ `ADVISOR`
2. ทดสอบฟังก์ชันทั้งหมดตาม [blackbox_test_cases.md](file:///c:/Thanaphat/project/project/docs/evaluation/blackbox_test_cases.md) (`BB-01` – `BB-33`) เพื่อยืนยันผลจริงบน Supabase (เช่น การสมัครสมาชิก, อีเมลยืนยัน, อัปโหลดไฟล์เข้า Storage, Realtime)
3. ให้ผู้ประเมินทั้ง 2 คนตรวจสอบหน้าจอจริงตาม [heuristic_evaluation_form.md](file:///c:/Thanaphat/project/project/docs/evaluation/heuristic_evaluation_form.md) (สามารถนำรายการ `PA-01` – `PA-09` ไปเทียบตรวจและเพิ่มเติมจุดที่พบจากการใช้งานจริง เช่น การจัดวางบนมือถือ, สี, ความเข้าใจง่ายของข้อความ) พร้อมแคปภาพหน้าจอ **ก่อนปรับปรุง (Before)** เก็บไว้
4. เมื่อเก็บผลรอบที่ 1 ครบแล้ว จึงนำรายการปัญหาไปแก้ไขในโค้ด และทดสอบซ้ำรอบที่ 2 (**After**)
