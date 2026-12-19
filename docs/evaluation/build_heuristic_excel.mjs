import ExcelJS from "exceljs";
import { mkdir } from "node:fs/promises";
import path from "node:path";

const outDir = path.resolve("docs/evaluation");
await mkdir(outDir, { recursive: true });
const outFile = path.join(outDir, "heuristic_evaluation_form.xlsx");

const workbook = new ExcelJS.Workbook();
workbook.creator = "Student Project Tracker";
workbook.created = new Date();
workbook.calcProperties.fullCalcOnLoad = true;

const navy = "1F4E79";
const headerFill = "1F4E79";
const headerFont = "FFFFFF";
const altRow = "F2F6FB";
const yellow = "FFF2CC";
const sev = {
  0: "E7E6E6",
  1: "C6EFCE",
  2: "FFEB9C",
  3: "F8CBAD",
  4: "FF6B6B",
};

const heuristics = [
  {
    code: "H1",
    nameTh: "การแสดงสถานะของระบบ",
    nameEn: "Visibility of system status",
    question:
      "เมื่อเข้าสู่ระบบ โหลดข้อมูล สร้างโครงงาน ส่งงาน หรืออาจารย์ตรวจงาน ระบบแสดงให้เห็นหรือไม่ว่ากำลังดำเนินการอยู่ และแจ้งผลหลังทำรายการชัดเจนหรือไม่",
  },
  {
    code: "H2",
    nameTh: "ความสอดคล้องกับโลกจริง",
    nameEn: "Match between system and the real world",
    question:
      "ชื่อเมนู คำสั่ง และสถานะ เช่น “รออนุมัติ” หรือ “ขอแก้ไข” สื่อความหมายที่นักศึกษา อาจารย์ และผู้ดูแลระบบเข้าใจได้หรือไม่",
  },
  {
    code: "H3",
    nameTh: "การควบคุมและอิสระของผู้ใช้",
    nameEn: "User control and freedom",
    question:
      "ผู้ใช้ยกเลิกการกรอก ปิดหน้าต่าง หรือย้อนกลับจากขั้นตอนที่เริ่มไปแล้วได้สะดวกหรือไม่ และแก้ไขงานที่อาจารย์ขอให้ปรับปรุงได้หรือไม่",
  },
  {
    code: "H4",
    nameTh: "ความสม่ำเสมอและมาตรฐาน",
    nameEn: "Consistency and standards",
    question:
      "เมนู ปุ่ม สี และคำเรียกที่มีความหมายเหมือนกัน ใช้รูปแบบสอดคล้องกันในหน้าต่าง ๆ ของระบบหรือไม่",
  },
  {
    code: "H5",
    nameTh: "การป้องกันข้อผิดพลาด",
    nameEn: "Error prevention",
    question:
      "ระบบช่วยป้องกันข้อมูลผิดหรือรายการที่ไม่ตั้งใจหรือไม่ เช่น แจ้งเมื่อกรอกข้อมูลไม่ครบ ตรวจสอบวันที่ และถามยืนยันก่อนลบข้อมูล",
  },
  {
    code: "H6",
    nameTh: "การจดจำมากกว่าการระลึก",
    nameEn: "Recognition rather than recall",
    question:
      "ผู้ใช้ดูสถานะโครงงาน งานที่ต้องทำ กำหนดส่ง และข้อมูลที่เกี่ยวข้องได้จากหน้าจอ โดยไม่ต้องจำข้อมูลจากหน้าอื่นหรือไม่",
  },
  {
    code: "H7",
    nameTh: "ความยืดหยุ่นและประสิทธิภาพ",
    nameEn: "Flexibility and efficiency of use",
    question:
      "ผู้ใช้ค้นหาและกรองโครงงาน หรือสลับมุมมองแต่ละฟังก์ชัน เช่น Kanban ปฏิทิน และ Timeline ได้สะดวกหรือไม่",
  },
  {
    code: "H8",
    nameTh: "การออกแบบที่เรียบง่าย",
    nameEn: "Aesthetic and minimalist design",
    question:
      "แต่ละหน้าจอจัดข้อมูลให้อ่านง่ายหรือไม่ และมีองค์ประกอบที่ไม่จำเป็นจนทำให้หาปุ่มหรือข้อมูลสำคัญยากหรือไม่",
  },
  {
    code: "H9",
    nameTh: "การช่วยแก้ข้อผิดพลาด",
    nameEn: "Help users recognize, diagnose, and recover from errors",
    question:
      "เมื่อเข้าสู่ระบบไม่ได้ ส่งงานไม่สำเร็จ หรือทำรายการไม่ได้ ระบบบอกสาเหตุและวิธีแก้ไขที่ผู้ใช้เข้าใจได้หรือไม่",
  },
  {
    code: "H10",
    nameTh: "ความช่วยเหลือและเอกสารประกอบ",
    nameEn: "Help and documentation",
    question:
      "ในขั้นตอน สมัครบัญชี สร้างโครงงาน ส่งงาน หรือตรวจงาน มีคำแนะนำที่หาเจอและเข้าใจง่ายหรือไม่",
  },
];

function styleHeader(row, fill = headerFill) {
  row.eachCell((cell) => {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: fill } };
    cell.font = { bold: true, color: { argb: headerFont }, name: "TH Sarabun New", size: 14 };
    cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
    cell.border = thinBorder();
  });
}

function thinBorder() {
  const s = { style: "thin", color: { argb: "B0B0B0" } };
  return { top: s, left: s, bottom: s, right: s };
}

function bodyFont(cell, opts = {}) {
  cell.font = { name: "TH Sarabun New", size: opts.size || 14, bold: !!opts.bold, color: opts.color };
  cell.alignment = {
    vertical: "middle",
    wrapText: true,
    horizontal: opts.horizontal || "left",
  };
  cell.border = thinBorder();
}

function addTitle(ws, text, merge, height = 28) {
  ws.mergeCells(merge);
  const cell = ws.getCell(merge.split(":")[0]);
  cell.value = text;
  cell.font = { name: "TH Sarabun New", size: 18, bold: true, color: { argb: "FFFFFF" } };
  cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: navy } };
  cell.alignment = { vertical: "middle", horizontal: "left", wrapText: true };
  ws.getRow(Number(merge.match(/\d+/)[0])).height = height;
}

// ---------- Sheet 1: เกณฑ์ ----------
const wsGuide = workbook.addWorksheet("เกณฑ์ความรุนแรง", {
  pageSetup: { paperSize: 9, orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 1 },
});
wsGuide.properties.defaultRowHeight = 22;
wsGuide.columns = [
  { width: 14 },
  { width: 42 },
  { width: 72 },
  { width: 38 },
];

addTitle(
  wsGuide,
  "แบบประเมิน Heuristic Evaluation ตามหลัก Nielsen’s 10 Usability Heuristics",
  "A1:D1",
  32
);
wsGuide.mergeCells("A2:D2");
wsGuide.getCell("A2").value =
  "โครงงาน: การประเมินความสามารถในการใช้งาน (Usability) ของเว็บแอปพลิเคชันระบบติดตามความก้าวหน้าโครงงานของนักศึกษา";
bodyFont(wsGuide.getCell("A2"));
wsGuide.getCell("A2").font = { name: "TH Sarabun New", size: 14, italic: true };

const meta = [
  ["ผู้ประเมิน 1", ""],
  ["ผู้ประเมิน 2", ""],
  ["รอบการประเมิน (เลือก 1 หรือ 2)", ""],
  ["วันที่ประเมิน", ""],
];
wsGuide.getRow(3).values = ["ข้อมูลการประเมิน", "กรอกที่นี่", "คำอธิบาย", "หมายเหตุ"];
styleHeader(wsGuide.getRow(3));
meta.forEach((row, i) => {
  const r = wsGuide.getRow(4 + i);
  r.values = [
    row[0],
    "",
    i === 2 ? "พิมพ์ 1 = ก่อนปรับปรุงระบบ, 2 = หลังปรับปรุงระบบ" : "",
    "",
  ];
  r.eachCell((c) => bodyFont(c));
  r.getCell(2).fill = { type: "pattern", pattern: "solid", fgColor: { argb: yellow } };
});

wsGuide.mergeCells("A8:D8");
wsGuide.getCell("A8").value = "ระดับความรุนแรงของปัญหา (Severity Rating)";
wsGuide.getCell("A8").font = { name: "TH Sarabun New", size: 16, bold: true, color: { argb: "FFFFFF" } };
wsGuide.getCell("A8").fill = { type: "pattern", pattern: "solid", fgColor: { argb: navy } };

wsGuide.getRow(9).values = ["ระดับ", "ความหมาย", "คำอธิบาย", "แนวทางการแก้ไข"];
styleHeader(wsGuide.getRow(9));

const severityRows = [
  [0, "ไม่ถือว่าเป็นปัญหา (Not a usability problem)", "ไม่พบปัญหา หรือไม่เห็นด้วยว่าเป็นปัญหาการใช้งาน", "ไม่ต้องแก้ไข"],
  [1, "ปัญหาเล็กน้อยเชิงความสวยงาม (Cosmetic)", "ไม่กระทบการใช้งาน เห็นแล้วไม่สวยหรือไม่สอดคล้องเล็กน้อย", "แก้เมื่อมีเวลาเหลือ"],
  [2, "ปัญหาการใช้งานระดับรอง (Minor)", "ผู้ใช้ใช้งานต่อได้ แต่อาจสะดุดหรือสับสนเล็กน้อย", "ควรแก้ไขในลำดับรอง"],
  [3, "ปัญหาการใช้งานระดับสำคัญ (Major)", "ผู้ใช้สับสนหรือทำผิดพลาดได้ง่าย", "ควรแก้ไขอย่างเร่งด่วน"],
  [4, "ปัญหาวิกฤต (Usability catastrophe)", "ขัดขวางงานหลักจนใช้ต่อได้ยากหรือใช้ต่อไม่ได้", "ต้องแก้ไขทันทีก่อนใช้งานจริง"],
];
severityRows.forEach((row, i) => {
  const r = wsGuide.getRow(10 + i);
  r.values = row;
  r.height = 36;
  r.eachCell((c, col) => {
    bodyFont(c, { horizontal: col === 1 ? "center" : "left", bold: col === 1 });
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: sev[row[0]] } };
  });
});

wsGuide.mergeCells("A16:D16");
wsGuide.getCell("A16").value =
  "วิธีให้คะแนน: ผู้ประเมินแต่ละคนทดลองใช้ระบบจริง แล้วให้คะแนนความรุนแรงสูงสุดที่พบในแต่ละข้อ H1–H10 (0 = ไม่พบปัญหา, 1–4 = พบปัญหา) จากนั้นบันทึกรายละเอียดปัญหาในชีท “บันทึกปัญหา”";
bodyFont(wsGuide.getCell("A16"));
wsGuide.getRow(16).height = 40;

wsGuide.mergeCells("A17:D17");
wsGuide.getCell("A17").value =
  "ขอบเขตที่ต้องตรวจ: 1) สมัคร/เข้าสู่ระบบ 2) หน้า Admin 3) สร้างโครงงาน 4) หน้าโครงงาน (Kanban, ปฏิทิน, Timeline) 5) ส่งงานและตรวจงาน 6) โปรไฟล์และการแจ้งเตือน";
bodyFont(wsGuide.getCell("A17"));
wsGuide.getRow(17).height = 36;

wsGuide.views = [{ state: "frozen", ySplit: 3, showGridLines: false }];

// ---------- Sheet 2: แบบประเมิน ----------
const wsForm = workbook.addWorksheet("แบบประเมิน H1-H10", {
  pageSetup: {
    paperSize: 9,
    orientation: "landscape",
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 1,
    printTitlesRow: "1:3",
  },
});
wsForm.properties.defaultRowHeight = 22;
wsForm.columns = [
  { width: 10 },
  { width: 28 },
  { width: 28 },
  { width: 62 },
  { width: 16 },
  { width: 16 },
  { width: 16 },
  { width: 16 },
  { width: 36 },
];

addTitle(wsForm, "ตารางให้คะแนนตามหลัก Nielsen’s 10 Usability Heuristics", "A1:I1", 30);
wsForm.mergeCells("A2:I2");
wsForm.getCell("A2").value =
  'กรอกคะแนน 0–4 ในคอลัมน์ผู้ประเมิน  |  0 = ไม่พบปัญหา   1 = Cosmetic   2 = Minor   3 = Major   4 = Catastrophe  |  ค่าเฉลี่ยและสรุปร่วมคำนวณอัตโนมัติ';
bodyFont(wsForm.getCell("A2"), { horizontal: "left" });
wsForm.getCell("A2").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "D6EAF8" } };

wsForm.getRow(3).values = [
  "ข้อ",
  "หลักการ (ภาษาไทย)",
  "Heuristic (English)",
  "คำถามที่ใช้ประเมินระบบ",
  "ผู้ประเมิน 1\n(0–4)",
  "ผู้ประเมิน 2\n(0–4)",
  "ค่าเฉลี่ย",
  "สรุปร่วม\n(ปัดเป็นจำนวนเต็ม)",
  "หมายเหตุ / หน้าจอที่พบ",
];
wsForm.getRow(3).height = 32;
styleHeader(wsForm.getRow(3));

heuristics.forEach((h, i) => {
  const rowNum = 4 + i;
  const r = wsForm.getRow(rowNum);
  r.values = [h.code, h.nameTh, h.nameEn, h.question, "", "", null, null, ""];
  r.height = 48;
  r.eachCell((c) => bodyFont(c));
  r.getCell(1).alignment = { vertical: "middle", horizontal: "center" };
  r.getCell(1).font = { name: "TH Sarabun New", size: 14, bold: true };
  r.getCell(7).value = { formula: `IF(COUNT(E${rowNum}:F${rowNum})=0,"",ROUND(AVERAGE(E${rowNum}:F${rowNum}),2))` };
  r.getCell(8).value = { formula: `IF(COUNT(E${rowNum}:F${rowNum})=0,"",ROUND(AVERAGE(E${rowNum}:F${rowNum}),0))` };
  r.getCell(7).alignment = { vertical: "middle", horizontal: "center" };
  r.getCell(8).alignment = { vertical: "middle", horizontal: "center" };
  ["E", "F", "I"].forEach((col) => {
    r.getCell(col).fill = { type: "pattern", pattern: "solid", fgColor: { argb: yellow } };
  });
  if (i % 2 === 1) {
    ["A", "B", "C", "D"].forEach((col) => {
      r.getCell(col).fill = { type: "pattern", pattern: "solid", fgColor: { argb: altRow } };
    });
  }
  [5, 6].forEach((col) => {
    r.getCell(col).dataValidation = {
      type: "list",
      allowBlank: true,
      formulae: ['"0,1,2,3,4"'],
      showErrorMessage: true,
      errorTitle: "คะแนนไม่ถูกต้อง",
      error: "กรุณาเลือก 0, 1, 2, 3 หรือ 4 เท่านั้น",
    };
    r.getCell(col).alignment = { vertical: "middle", horizontal: "center" };
  });
});

wsForm.getRow(14).values = ["", "", "", "คะแนนรวม (ยิ่งสูง ปัญหารุนแรงรวมยิ่งมาก)", null, null, null, "", ""];
wsForm.mergeCells("A14:D14");
bodyFont(wsForm.getCell("A14"), { bold: true, horizontal: "right" });
wsForm.getCell("E14").value = { formula: "SUM(E4:E13)" };
wsForm.getCell("F14").value = { formula: "SUM(F4:F13)" };
wsForm.getCell("G14").value = { formula: 'IF(COUNT(G4:G13)=0,"",ROUND(AVERAGE(G4:G13),2))' };
["E", "F", "G"].forEach((col) => {
  bodyFont(wsForm.getCell(`${col}14`), { bold: true, horizontal: "center" });
});

wsForm.getRow(15).values = [];
wsForm.mergeCells("A15:I15");
wsForm.getCell("A15").value =
  "สรุปร่วม: หากคะแนนสองคนต่างกันเกิน 1 ระดับ ให้ปรึกษาแล้วเลือกค่าร่วมในคอลัมน์ H หรือปรับคะแนนเดิมให้ใกล้กันก่อนนำไปเขียนบทที่ 4";
bodyFont(wsForm.getCell("A15"));
wsForm.getRow(15).height = 28;

for (let i = 4; i <= 13; i++) {
  const cell = wsForm.getCell(`H${i}`);
  cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "E2EFDA" } };
}

wsForm.views = [{ state: "frozen", ySplit: 3, xSplit: 1 }];
wsForm.autoFilter = { from: "A3", to: "I13" };

// ---------- Sheet 3: บันทึกปัญหา ----------
const wsLog = workbook.addWorksheet("บันทึกปัญหา", {
  pageSetup: { paperSize: 9, orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
});
wsLog.columns = [
  { width: 12 },
  { width: 28 },
  { width: 16 },
  { width: 18 },
  { width: 52 },
  { width: 14 },
  { width: 18 },
  { width: 42 },
];
addTitle(wsLog, "ตารางบันทึกปัญหาที่พบ (Heuristic Issue Log) — เรียงระดับความรุนแรง 4 → 1", "A1:H1", 30);
wsLog.mergeCells("A2:H2");
wsLog.getCell("A2").value =
  "บันทึกเฉพาะปัญหาที่พบ (ระดับ 1–4) ห้ามเว้นว่างรายละเอียด  |  คอลัมน์ G จัดลำดับอัตโนมัติ: 4 วิกฤต → 1 เล็กน้อย  |  หลังกรอกครบ ให้ Sort ตามคอลัมน์ G จากมากไปน้อย";
bodyFont(wsLog.getCell("A2"));
wsLog.getCell("A2").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "D6EAF8" } };

wsLog.getRow(3).values = [
  "รหัสปัญหา",
  "หน้าจอ / ตำแหน่งที่พบ",
  "Heuristic ที่ละเมิด",
  "ผู้ประเมินที่พบ",
  "รายละเอียดปัญหาที่พบ",
  "ระดับความรุนแรง (1–4)",
  "ลำดับความสำคัญ",
  "แนวทางปรับปรุงระบบ",
];
wsLog.getRow(3).height = 32;
styleHeader(wsLog.getRow(3));

const sample = [
  ["HE-01", "ตัวอย่าง: แท็บส่งงาน & Feedback", "H1, H9", "ทั้งคู่", "เมื่ออัปโหลดไฟล์ไม่สำเร็จ ระบบไม่แสดงข้อความแจ้งเตือน", 3, null, "แสดงข้อความ error ใต้ฟอร์มส่งงาน"],
  ["HE-02", "", "", "", "", "", null, ""],
];

for (let i = 0; i < 20; i++) {
  const rowNum = 4 + i;
  const r = wsLog.getRow(rowNum);
  const src = sample[i] || ["HE-" + String(i + 1).padStart(2, "0"), "", "", "", "", "", null, ""];
  r.values = src;
  r.height = 32;
  r.eachCell((c) => bodyFont(c));
  r.getCell(6).dataValidation = {
    type: "list",
    allowBlank: true,
    formulae: ['"1,2,3,4"'],
    showErrorMessage: true,
    errorTitle: "ระดับไม่ถูกต้อง",
    error: "กรุณาเลือกระดับความรุนแรง 1, 2, 3 หรือ 4",
  };
  r.getCell(6).alignment = { vertical: "middle", horizontal: "center" };
  r.getCell(6).fill = { type: "pattern", pattern: "solid", fgColor: { argb: yellow } };
  r.getCell(3).dataValidation = {
    type: "list",
    allowBlank: true,
    formulae: ['"H1,H2,H3,H4,H5,H6,H7,H8,H9,H10"'],
    showDropDown: true,
  };
  r.getCell(4).dataValidation = {
    type: "list",
    allowBlank: true,
    formulae: ['"ผู้ประเมิน 1,ผู้ประเมิน 2,ทั้งคู่"'],
  };
  r.getCell(7).value = { formula: `IF(F${rowNum}="","",F${rowNum})` };
  r.getCell(7).alignment = { vertical: "middle", horizontal: "center" };
  ["B", "C", "D", "E", "H"].forEach((col) => {
    if (!r.getCell(col).value) {
      r.getCell(col).fill = { type: "pattern", pattern: "solid", fgColor: { argb: yellow } };
    }
  });
}

wsLog.mergeCells("A24:H24");
wsLog.getCell("A24").value =
  "วิธีเรียงใน Excel: เลือกตาราง HE-01 ถึง HE-20 → แท็บ Data → Sort → เรียงคอลัมน์ “ลำดับความสำคัญ” จาก Largest to Smallest เพื่อให้ปัญหาวิกฤต (4) ขึ้นก่อน";
bodyFont(wsLog.getCell("A24"));
wsLog.views = [{ state: "frozen", ySplit: 3 }];
wsLog.autoFilter = { from: "A3", to: "H23" };

// ---------- Sheet 4: สรุปผล ----------
const wsSum = workbook.addWorksheet("สรุปผล", {
  pageSetup: { paperSize: 9, orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 1 },
});
wsSum.columns = [
  { width: 42 },
  { width: 22 },
  { width: 22 },
  { width: 22 },
  { width: 36 },
];
addTitle(wsSum, "สรุปผลการประเมินสำหรับนำไปเขียนบทที่ 4", "A1:E1", 30);

wsSum.getRow(3).values = ["ตัวชี้วัด", "จำนวน / ค่า", "หน่วย", "", "สูตรที่ใช้"];
styleHeader(wsSum.getRow(3));

const summaryRows = [
  ["จำนวนข้อที่ประเมิน (H1–H10)", { formula: "10" }, "ข้อ", "", "คงที่"],
  ["ค่าเฉลี่ยความรุนแรงทั้งฉบับ (ผู้ประเมิน 1)", { formula: "IF(COUNT('แบบประเมิน H1-H10'!E4:E13)=0,\"\",ROUND(AVERAGE('แบบประเมิน H1-H10'!E4:E13),2))" }, "คะแนน 0–4", "", "AVERAGE ของคอลัมน์ผู้ประเมิน 1"],
  ["ค่าเฉลี่ยความรุนแรงทั้งฉบับ (ผู้ประเมิน 2)", { formula: "IF(COUNT('แบบประเมิน H1-H10'!F4:F13)=0,\"\",ROUND(AVERAGE('แบบประเมิน H1-H10'!F4:F13),2))" }, "คะแนน 0–4", "", "AVERAGE ของคอลัมน์ผู้ประเมิน 2"],
  ["ค่าเฉลี่ยร่วมทั้งฉบับ", { formula: "IF(COUNT('แบบประเมิน H1-H10'!G4:G13)=0,\"\",ROUND(AVERAGE('แบบประเมิน H1-H10'!G4:G13),2))" }, "คะแนน 0–4", "", "AVERAGE ของคอลัมน์ค่าเฉลี่ย"],
  ["ข้อที่พบปัญหารุนแรงสุด (ค่าสรุปร่วมสูงสุด)", { formula: 'IF(COUNT(\'แบบประเมิน H1-H10\'!H4:H13)=0,"",INDEX(\'แบบประเมิน H1-H10\'!A4:A13,MATCH(MAX(\'แบบประเมิน H1-H10\'!H4:H13),\'แบบประเมิน H1-H10\'!H4:H13,0)))' }, "รหัส H", "", "MAX ของสรุปร่วม"],
];
summaryRows.forEach((row, i) => {
  const r = wsSum.getRow(4 + i);
  r.values = row;
  r.height = 24;
  r.eachCell((c) => bodyFont(c));
  r.getCell(2).alignment = { vertical: "middle", horizontal: "center" };
  r.getCell(2).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "E2EFDA" } };
});

wsSum.getRow(10).values = ["จำนวนปัญหาใน Issue Log จำแนกตามระดับความรุนแรง 1–4", "", "", "", ""];
wsSum.mergeCells("A10:E10");
wsSum.getCell("A10").font = { name: "TH Sarabun New", size: 16, bold: true, color: { argb: "FFFFFF" } };
wsSum.getCell("A10").fill = { type: "pattern", pattern: "solid", fgColor: { argb: navy } };

wsSum.getRow(11).values = ["ระดับความรุนแรง", "จำนวนรายการ", "ร้อยละ", "ความหมาย", "นำไปเขียนบทที่ 4"];
styleHeader(wsSum.getRow(11));

const countRows = [
  [4, "ปัญหาวิกฤต (Catastrophe)", "ต้องแก้ทันที"],
  [3, "ปัญหาสำคัญ (Major)", "แก้เร่งด่วน"],
  [2, "ปัญหาระดับรอง (Minor)", "แก้ลำดับรอง"],
  [1, "ปัญหาความสวยงาม (Cosmetic)", "แก้เมื่อมีเวลา"],
];
countRows.forEach((row, i) => {
  const r = wsSum.getRow(12 + i);
  const level = row[0];
  r.values = [
    `${level} — ${row[1]}`,
    { formula: `COUNTIF('บันทึกปัญหา'!F4:F23,${level})` },
    { formula: `IF(COUNTA('บันทึกปัญหา'!F4:F23)=0,"",ROUND(B${12 + i}/COUNTA('บันทึกปัญหา'!F4:F23)*100,1))` },
    row[1],
    row[2],
  ];
  r.height = 26;
  r.eachCell((c) => bodyFont(c));
  r.getCell(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: sev[level] } };
  r.getCell(2).alignment = { vertical: "middle", horizontal: "center" };
  r.getCell(3).alignment = { vertical: "middle", horizontal: "center" };
});

wsSum.getRow(16).values = [
  "รวมปัญหาที่พบทั้งหมด (ระดับ 1–4)",
  { formula: "COUNTA('บันทึกปัญหา'!F4:F23)" },
  { formula: 'IF(B16=0,"",100)' },
  "รายการใน Issue Log ที่มีคะแนน",
  "ใช้เป็นจำนวนปัญหาทั้งหมด",
];
wsSum.getRow(16).eachCell((c) => bodyFont(c, { bold: true }));
wsSum.getCell("B16").fill = { type: "pattern", pattern: "solid", fgColor: { argb: yellow } };

wsSum.mergeCells("A18:E18");
wsSum.getCell("A18").value =
  "หลังกรอกครบ: คัดลอกตารางสรุปนี้ไปใส่ตารางที่ 4.2 และ 4.6 ในบทที่ 4 แล้วเรียงปัญหาในชีทบันทึกปัญหาจากระดับ 4 ลงมา 1 ตามวิธีในบทที่ 3";
bodyFont(wsSum.getCell("A18"));
wsSum.getRow(18).height = 32;

await workbook.xlsx.writeFile(outFile);
console.log("Wrote", outFile);
