# Student Project Tracker

ระบบติดตามและบริหารจัดการโครงงานนักศึกษา (Student Project Tracker) พัฒนาด้วยสถาปัตยกรรม **Backend-as-a-Service (BaaS)** โดยใช้ **React (Vite)** ร่วมกับ **Supabase** เต็มรูปแบบ

---

## 🏗️ สถาปัตยกรรมระบบ (Architecture)

โครงงานนี้ใช้สถาปัตยกรรมฝั่ง Client เชื่อมต่อโดยตรงกับ Supabase Cloud Services (Database, Auth, Storage, Realtime)

| หมวด | เครื่องมือ / เทคโนโลยี | หน้าที่ในระบบ |
| :--- | :--- | :--- |
| **Frontend Framework** | **React 19** | พัฒนาส่วนต่อประสานผู้ใช้ (User Interface) |
| **Programming Language** | **TypeScript** | พัฒนาเว็บแอปพลิเคชันแบบ Type-Safe |
| **Build Tool** | **Vite** | Bundler และ Development Server |
| **Styling** | **Tailwind CSS 4** | จัดการธีมและการออกแบบ UI แบบ Responsive |
| **Backend & Database** | **Supabase (PostgreSQL)** | จัดการฐานข้อมูล, Row Level Security (RLS) |
| **Authentication** | **Supabase Auth** | ระบบยืนยันตัวตน (Login, Register, Session) |
| **Storage** | **Supabase Storage** | จัดเก็บไฟล์เอกสารและผลงานของนักศึกษา |
| **Realtime** | **Supabase Realtime** | ซิงค์การอัปเดตข้อมูล Task และบอร์ดแบบสด |
| **Drag & Drop** | **@dnd-kit** | ฟังก์ชันลาก-วางการ์ดงานใน Kanban Board |
| **Icons** | **Lucide React** | ชุดไอคอนสำหรับแสดงผลในระบบ |

---

## 📁 โครงสร้างโปรเจกต์

```text
project/
├── docs/                 # เอกสารอ้างอิงและรายงานโครงงาน
│   └── reference/
├── supabase/             # โค้ดฐานข้อมูล SQL Migrations และ RLS Policies
│   ├── migrations/       # ประวัติการปรับปรุงตารางและ schema
│   └── README.md
└── frontend/             # เว็บแอปพลิเคชัน React + Vite
    ├── src/
    │   ├── components/   # ส่วนประกอบ UI (Kanban, Risk Dashboard, ฯลฯ)
    │   ├── context/      # AuthContext และ Global State
    │   ├── lib/          # Supabase Client (`supabase.ts`) และ Helpers
    │   ├── pages/        # หน้าเพจหลัก (Dashboard, Project, Admin, ฯลฯ)
    │   └── types/        # Type Definitions (Project, Task, User, ฯลฯ)
    ├── .env              # การตั้งค่า VITE_SUPABASE_URL และ ANON_KEY
    ├── .env.example      # ตัวอย่างการตั้งค่า Environment Variables
    └── package.json
```

---

## 🚀 วิธีการติดตั้งและรันโปรเจกต์

### 1. ติดตั้ง Dependencies
เปิด Terminal ในโฟลเดอร์ `frontend`:

```bash
cd frontend
npm install
```

### 2. ตั้งค่า Environment Variables
ตรวจสอบไฟล์ `frontend/.env`:

```env
VITE_SUPABASE_URL="https://<your-project>.supabase.co"
VITE_SUPABASE_ANON_KEY="<your-anon-key>"
```

### 3. เริ่มต้นรันระบบ
```bash
npm run dev
```

เปิดเว็บเบราว์เซอร์และเข้าไปที่ `http://localhost:5173/`

