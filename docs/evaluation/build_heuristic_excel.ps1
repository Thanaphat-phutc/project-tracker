$ErrorActionPreference = "Stop"
$out1 = "C:\Thanaphat\project\project\docs\evaluation\heuristic_evaluation_form.xlsx"
$out2 = "C:\Users\Admin\Downloads\heuristic_evaluation_form.xlsx"

function Release-Com($obj) {
  if ($null -ne $obj) { [void][System.Runtime.InteropServices.Marshal]::ReleaseComObject($obj) }
}

Get-Process excel -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowTitle -eq "" } | Stop-Process -Force -ErrorAction SilentlyContinue
Start-Sleep -Milliseconds 500

$excel = New-Object -ComObject Excel.Application
$excel.Visible = $false
$excel.DisplayAlerts = $false
$excel.ScreenUpdating = $false

$wb = $excel.Workbooks.Add()
while ($wb.Worksheets.Count -lt 4) { [void]$wb.Worksheets.Add() }

$wsGuide = $wb.Worksheets.Item(1)
$wsForm = $wb.Worksheets.Item(2)
$wsLog = $wb.Worksheets.Item(3)
$wsSum = $wb.Worksheets.Item(4)
$wsGuide.Name = "เกณฑ์ความรุนแรง"
$wsForm.Name = "แบบประเมิน H1-H10"
$wsLog.Name = "บันทึกปัญหา"
$wsSum.Name = "สรุปผล"

function Set-RangeFont($range, $size = 14, $bold = $false, $color = 0) {
  $range.Font.Name = "TH Sarabun New"
  $range.Font.Size = $size
  $range.Font.Bold = $bold
  if ($color -ne 0) { $range.Font.Color = $color }
}

function Header-Fill($range) {
  $range.Interior.Color = 0x794E1F
  $range.Font.Color = 0xFFFFFF
  $range.Font.Bold = $true
  $range.Font.Name = "TH Sarabun New"
  $range.Font.Size = 14
  $range.HorizontalAlignment = -4108
  $range.VerticalAlignment = -4108
  $range.WrapText = $true
}

function Yellow-Input($range) {
  $range.Interior.Color = 0xCCF2FF
}

# ===== Sheet 1 =====
$wsGuide.Cells.Item(1,1) = "แบบประเมิน Heuristic Evaluation ตามหลัก Nielsen's 10 Usability Heuristics"
$wsGuide.Range("A1:D1").Merge()
Header-Fill $wsGuide.Range("A1:D1")
$wsGuide.Range("A1").HorizontalAlignment = -4131
$wsGuide.Rows.Item(1).RowHeight = 32

$wsGuide.Cells.Item(2,1) = "โครงงาน: การประเมินความสามารถในการใช้งาน (Usability) ของเว็บแอปพลิเคชันระบบติดตามความก้าวหน้าโครงงานของนักศึกษา"
$wsGuide.Range("A2:D2").Merge()
Set-RangeFont $wsGuide.Range("A2") 14
$wsGuide.Range("A2").WrapText = $true

$wsGuide.Cells.Item(3,1) = "ข้อมูลการประเมิน"
$wsGuide.Cells.Item(3,2) = "กรอกที่นี่"
$wsGuide.Cells.Item(3,3) = "คำอธิบาย"
$wsGuide.Cells.Item(3,4) = "หมายเหตุ"
Header-Fill $wsGuide.Range("A3:D3")

$meta = @(
  @("ผู้ประเมิน 1",""),
  @("ผู้ประเมิน 2",""),
  @("รอบการประเมิน","พิมพ์ 1 = ก่อนปรับปรุงระบบ, 2 = หลังปรับปรุงระบบ"),
  @("วันที่ประเมิน","")
)
for ($i=0; $i -lt $meta.Count; $i++) {
  $r = 4 + $i
  $wsGuide.Cells.Item($r,1) = $meta[$i][0]
  $wsGuide.Cells.Item($r,2) = ""
  $wsGuide.Cells.Item($r,3) = $meta[$i][1]
  Set-RangeFont $wsGuide.Range("A$r`:D$r") 14
  Yellow-Input $wsGuide.Range("B$r")
}

$wsGuide.Cells.Item(8,1) = "ระดับความรุนแรงของปัญหา (Severity Rating) เรียง 1-4 และมี 0 เมื่อไม่พบปัญหา"
$wsGuide.Range("A8:D8").Merge()
Header-Fill $wsGuide.Range("A8:D8")
$wsGuide.Range("A8").HorizontalAlignment = -4131

$wsGuide.Cells.Item(9,1) = "ระดับ"
$wsGuide.Cells.Item(9,2) = "ความหมาย"
$wsGuide.Cells.Item(9,3) = "คำอธิบาย"
$wsGuide.Cells.Item(9,4) = "แนวทางการแก้ไข"
Header-Fill $wsGuide.Range("A9:D9")

$sev = @(
  @(0, "ไม่ถือว่าเป็นปัญหา (Not a usability problem)", "ไม่พบปัญหา หรือไม่เห็นด้วยว่าเป็นปัญหาการใช้งาน", "ไม่ต้องแก้ไข", 0xE6E6E7),
  @(1, "ปัญหาเล็กน้อยเชิงความสวยงาม (Cosmetic)", "ไม่กระทบการใช้งาน เห็นแล้วไม่สวยหรือไม่สอดคล้องเล็กน้อย", "แก้เมื่อมีเวลาเหลือ", 0xCEEFC6),
  @(2, "ปัญหาการใช้งานระดับรอง (Minor)", "ผู้ใช้ใช้งานต่อได้ แต่อาจสะดุดหรือสับสนเล็กน้อย", "ควรแก้ไขในลำดับรอง", 0x9CEBFF),
  @(3, "ปัญหาการใช้งานระดับสำคัญ (Major)", "ผู้ใช้สับสนหรือทำผิดพลาดได้ง่าย", "ควรแก้ไขอย่างเร่งด่วน", 0xADCBF8),
  @(4, "ปัญหาวิกฤต (Usability catastrophe)", "ขัดขวางงานหลักจนใช้ต่อได้ยากหรือใช้ต่อไม่ได้", "ต้องแก้ไขทันทีก่อนใช้งานจริง", 0x6B6BFF)
)
for ($i=0; $i -lt $sev.Count; $i++) {
  $r = 10 + $i
  $wsGuide.Cells.Item($r,1) = $sev[$i][0]
  $wsGuide.Cells.Item($r,2) = $sev[$i][1]
  $wsGuide.Cells.Item($r,3) = $sev[$i][2]
  $wsGuide.Cells.Item($r,4) = $sev[$i][3]
  $wsGuide.Range("A$r`:D$r").Interior.Color = $sev[$i][4]
  Set-RangeFont $wsGuide.Range("A$r`:D$r") 14
  $wsGuide.Range("A$r").HorizontalAlignment = -4108
  $wsGuide.Range("A$r").Font.Bold = $true
  $wsGuide.Rows.Item($r).RowHeight = 36
  $wsGuide.Range("A$r`:D$r").WrapText = $true
}

$wsGuide.Cells.Item(16,1) = "วิธีให้คะแนน: ผู้ประเมินแต่ละคนทดลองใช้ระบบจริง แล้วให้คะแนนความรุนแรงสูงสุดที่พบในแต่ละข้อ H1-H10 (0 = ไม่พบปัญหา, 1-4 = พบปัญหา) จากนั้นบันทึกรายละเอียดปัญหาในชีท ""บันทึกปัญหา"" และเรียงจากระดับ 4 ลงมา 1"
$wsGuide.Range("A16:D16").Merge()
Set-RangeFont $wsGuide.Range("A16") 14
$wsGuide.Range("A16").WrapText = $true
$wsGuide.Rows.Item(16).RowHeight = 42

$wsGuide.Cells.Item(17,1) = "ขอบเขตที่ต้องตรวจ: 1) สมัคร/เข้าสู่ระบบ 2) หน้า Admin 3) สร้างโครงงาน 4) หน้าโครงงาน (Kanban, ปฏิทิน, Timeline) 5) ส่งงานและตรวจงาน 6) โปรไฟล์และการแจ้งเตือน"
$wsGuide.Range("A17:D17").Merge()
Set-RangeFont $wsGuide.Range("A17") 14
$wsGuide.Range("A17").WrapText = $true
$wsGuide.Rows.Item(17).RowHeight = 36

$wsGuide.Columns.Item(1).ColumnWidth = 14
$wsGuide.Columns.Item(2).ColumnWidth = 48
$wsGuide.Columns.Item(3).ColumnWidth = 62
$wsGuide.Columns.Item(4).ColumnWidth = 36
$wsGuide.Range("A1:D17").VerticalAlignment = -4108

# ===== Sheet 2 =====
$wsForm.Cells.Item(1,1) = "ตารางให้คะแนนตามหลัก Nielsen's 10 Usability Heuristics"
$wsForm.Range("A1:I1").Merge()
Header-Fill $wsForm.Range("A1:I1")
$wsForm.Range("A1").HorizontalAlignment = -4131
$wsForm.Rows.Item(1).RowHeight = 30

$wsForm.Cells.Item(2,1) = "กรอกคะแนน 0-4 ในคอลัมน์ผู้ประเมิน  |  0 = ไม่พบปัญหา   1 = Cosmetic   2 = Minor   3 = Major   4 = Catastrophe  |  ค่าเฉลี่ยและสรุปร่วมคำนวณอัตโนมัติ"
$wsForm.Range("A2:I2").Merge()
Set-RangeFont $wsForm.Range("A2") 14
$wsForm.Range("A2").Interior.Color = 0xF8EAD6

$headers = @("ข้อ","หลักการ (ภาษาไทย)","Heuristic (English)","คำถามที่ใช้ประเมินระบบ","ผู้ประเมิน 1 (0-4)","ผู้ประเมิน 2 (0-4)","ค่าเฉลี่ย","สรุปร่วม (ปัดเป็นจำนวนเต็ม)","หมายเหตุ / หน้าจอที่พบ")
for ($c=1; $c -le 9; $c++) { $wsForm.Cells.Item(3,$c) = $headers[$c-1] }
Header-Fill $wsForm.Range("A3:I3")
$wsForm.Rows.Item(3).RowHeight = 32

$items = @(
  @("H1","การแสดงสถานะของระบบ","Visibility of system status","เมื่อเข้าสู่ระบบ โหลดข้อมูล สร้างโครงงาน ส่งงาน หรืออาจารย์ตรวจงาน ระบบแสดงให้เห็นหรือไม่ว่ากำลังดำเนินการอยู่ และแจ้งผลหลังทำรายการชัดเจนหรือไม่"),
  @("H2","ความสอดคล้องกับโลกจริง","Match between system and the real world","ชื่อเมนู คำสั่ง และสถานะ เช่น ""รออนุมัติ"" หรือ ""ขอแก้ไข"" สื่อความหมายที่นักศึกษา อาจารย์ และผู้ดูแลระบบเข้าใจได้หรือไม่"),
  @("H3","การควบคุมและอิสระของผู้ใช้","User control and freedom","ผู้ใช้ยกเลิกการกรอก ปิดหน้าต่าง หรือย้อนกลับจากขั้นตอนที่เริ่มไปแล้วได้สะดวกหรือไม่ และแก้ไขงานที่อาจารย์ขอให้ปรับปรุงได้หรือไม่"),
  @("H4","ความสม่ำเสมอและมาตรฐาน","Consistency and standards","เมนู ปุ่ม สี และคำเรียกที่มีความหมายเหมือนกัน ใช้รูปแบบสอดคล้องกันในหน้าต่าง ๆ ของระบบหรือไม่"),
  @("H5","การป้องกันข้อผิดพลาด","Error prevention","ระบบช่วยป้องกันข้อมูลผิดหรือรายการที่ไม่ตั้งใจหรือไม่ เช่น แจ้งเมื่อกรอกข้อมูลไม่ครบ ตรวจสอบวันที่ และถามยืนยันก่อนลบข้อมูล"),
  @("H6","การจดจำมากกว่าการระลึก","Recognition rather than recall","ผู้ใช้ดูสถานะโครงงาน งานที่ต้องทำ กำหนดส่ง และข้อมูลที่เกี่ยวข้องได้จากหน้าจอ โดยไม่ต้องจำข้อมูลจากหน้าอื่นหรือไม่"),
  @("H7","ความยืดหยุ่นและประสิทธิภาพ","Flexibility and efficiency of use","ผู้ใช้ค้นหาและกรองโครงงาน หรือสลับมุมมองแต่ละฟังก์ชัน เช่น Kanban ปฏิทิน และ Timeline ได้สะดวกหรือไม่"),
  @("H8","การออกแบบที่เรียบง่าย","Aesthetic and minimalist design","แต่ละหน้าจอจัดข้อมูลให้อ่านง่ายหรือไม่ และมีองค์ประกอบที่ไม่จำเป็นจนทำให้หาปุ่มหรือข้อมูลสำคัญยากหรือไม่"),
  @("H9","การช่วยแก้ข้อผิดพลาด","Help users recognize, diagnose, and recover from errors","เมื่อเข้าสู่ระบบไม่ได้ ส่งงานไม่สำเร็จ หรือทำรายการไม่ได้ ระบบบอกสาเหตุและวิธีแก้ไขที่ผู้ใช้เข้าใจได้หรือไม่"),
  @("H10","ความช่วยเหลือและเอกสารประกอบ","Help and documentation","ในขั้นตอน สมัครบัญชี สร้างโครงงาน ส่งงาน หรือตรวจงาน มีคำแนะนำที่หาเจอและเข้าใจง่ายหรือไม่")
)

$xlValidateList = 3
$xlValidAlertStop = 1
$xlBetween = 1

for ($i=0; $i -lt $items.Count; $i++) {
  $r = 4 + $i
  $wsForm.Cells.Item($r,1) = $items[$i][0]
  $wsForm.Cells.Item($r,2) = $items[$i][1]
  $wsForm.Cells.Item($r,3) = $items[$i][2]
  $wsForm.Cells.Item($r,4) = $items[$i][3]
  $wsForm.Cells.Item($r,7).Formula = "=IF(COUNT(E$r`:F$r)=0,"""",ROUND(AVERAGE(E$r`:F$r),2))"
  $wsForm.Cells.Item($r,8).Formula = "=IF(COUNT(E$r`:F$r)=0,"""",ROUND(AVERAGE(E$r`:F$r),0))"
  Set-RangeFont $wsForm.Range("A$r`:I$r") 14
  $wsForm.Range("A$r`:I$r").WrapText = $true
  $wsForm.Range("A$r`:I$r").VerticalAlignment = -4108
  $wsForm.Range("A$r").Font.Bold = $true
  $wsForm.Range("A$r").HorizontalAlignment = -4108
  $wsForm.Range("E$r`:F$r").HorizontalAlignment = -4108
  $wsForm.Range("G$r`:H$r").HorizontalAlignment = -4108
  Yellow-Input $wsForm.Range("E$r`:F$r")
  Yellow-Input $wsForm.Range("I$r")
  $wsForm.Range("H$r").Interior.Color = 0xDAEFE2
  $wsForm.Rows.Item($r).RowHeight = 52
  if ($i % 2 -eq 1) { $wsForm.Range("A$r`:D$r").Interior.Color = 0xFBF6F2 }
  foreach ($col in @("E","F")) {
    $cell = $wsForm.Range("$col$r")
    [void]$cell.Validation.Delete()
    [void]$cell.Validation.Add($xlValidateList, $xlValidAlertStop, $xlBetween, "0,1,2,3,4")
    $cell.Validation.IgnoreBlank = $true
    $cell.Validation.InCellDropdown = $true
    $cell.Validation.ErrorTitle = "คะแนนไม่ถูกต้อง"
    $cell.Validation.ErrorMessage = "กรุณาเลือก 0, 1, 2, 3 หรือ 4 เท่านั้น"
  }
}

$wsForm.Cells.Item(14,4) = "คะแนนรวม (ยิ่งสูง ปัญหารุนแรงรวมยิ่งมาก)"
$wsForm.Cells.Item(14,5).Formula = "=SUM(E4:E13)"
$wsForm.Cells.Item(14,6).Formula = "=SUM(F4:F13)"
$wsForm.Cells.Item(14,7).Formula = "=IF(COUNT(G4:G13)=0,"""",ROUND(AVERAGE(G4:G13),2))"
Set-RangeFont $wsForm.Range("A14:I14") 14 $true
$wsForm.Range("E14:G14").HorizontalAlignment = -4108

$wsForm.Cells.Item(15,1) = "สรุปร่วม: หากคะแนนสองคนต่างกันเกิน 1 ระดับ ให้ปรึกษาแล้วเลือกค่าร่วม หรือปรับคะแนนเดิมให้ใกล้กันก่อนนำไปเขียนบทที่ 4"
$wsForm.Range("A15:I15").Merge()
Set-RangeFont $wsForm.Range("A15") 14
$wsForm.Rows.Item(15).RowHeight = 28

$wsForm.Columns.Item(1).ColumnWidth = 8
$wsForm.Columns.Item(2).ColumnWidth = 28
$wsForm.Columns.Item(3).ColumnWidth = 28
$wsForm.Columns.Item(4).ColumnWidth = 62
$wsForm.Columns.Item(5).ColumnWidth = 16
$wsForm.Columns.Item(6).ColumnWidth = 16
$wsForm.Columns.Item(7).ColumnWidth = 12
$wsForm.Columns.Item(8).ColumnWidth = 16
$wsForm.Columns.Item(9).ColumnWidth = 32
$wsForm.Range("A3:I13").AutoFilter() | Out-Null
$wsForm.Activate()
$excel.ActiveWindow.SplitRow = 3
$excel.ActiveWindow.FreezePanes = $true

# ===== Sheet 3 =====
$wsLog.Cells.Item(1,1) = "ตารางบันทึกปัญหาที่พบ (Heuristic Issue Log) — เรียงระดับความรุนแรง 4 → 1"
$wsLog.Range("A1:H1").Merge()
Header-Fill $wsLog.Range("A1:H1")
$wsLog.Range("A1").HorizontalAlignment = -4131

$wsLog.Cells.Item(2,1) = "บันทึกเฉพาะปัญหาที่พบ (ระดับ 1-4)  |  คอลัมน์ G คัดลอกค่าระดับเพื่อใช้ Sort จากมากไปน้อย: 4 วิกฤต → 1 เล็กน้อย"
$wsLog.Range("A2:H2").Merge()
Set-RangeFont $wsLog.Range("A2") 14
$wsLog.Range("A2").Interior.Color = 0xF8EAD6

$logH = @("รหัสปัญหา","หน้าจอ / ตำแหน่งที่พบ","Heuristic ที่ละเมิด","ผู้ประเมินที่พบ","รายละเอียดปัญหาที่พบ","ระดับความรุนแรง (1-4)","ลำดับความสำคัญ","แนวทางปรับปรุงระบบ")
for ($c=1; $c -le 8; $c++) { $wsLog.Cells.Item(3,$c) = $logH[$c-1] }
Header-Fill $wsLog.Range("A3:H3")
$wsLog.Rows.Item(3).RowHeight = 32

$wsLog.Cells.Item(4,1) = "HE-01"
$wsLog.Cells.Item(4,2) = "ตัวอย่าง: แท็บส่งงาน และ Feedback"
$wsLog.Cells.Item(4,3) = "H1"
$wsLog.Cells.Item(4,4) = "ทั้งคู่"
$wsLog.Cells.Item(4,5) = "เมื่ออัปโหลดไฟล์ไม่สำเร็จ ระบบไม่แสดงข้อความแจ้งเตือน"
$wsLog.Cells.Item(4,6) = 3
$wsLog.Cells.Item(4,8) = "แสดงข้อความ error ใต้ฟอร์มส่งงาน"

for ($i=0; $i -lt 20; $i++) {
  $r = 4 + $i
  if ($i -gt 0) { $wsLog.Cells.Item($r,1) = ("HE-{0:D2}" -f ($i+1)) }
  $wsLog.Cells.Item($r,7).Formula = "=IF(F$r="""","""",F$r)"
  Set-RangeFont $wsLog.Range("A$r`:H$r") 14
  $wsLog.Range("A$r`:H$r").WrapText = $true
  $wsLog.Range("A$r`:H$r").VerticalAlignment = -4108
  $wsLog.Rows.Item($r).RowHeight = 30
  Yellow-Input $wsLog.Range("B$r`:F$r")
  Yellow-Input $wsLog.Range("H$r")
  $wsLog.Range("F$r").HorizontalAlignment = -4108
  $wsLog.Range("G$r").HorizontalAlignment = -4108

  $f = $wsLog.Range("F$r")
  [void]$f.Validation.Delete()
  [void]$f.Validation.Add($xlValidateList, $xlValidAlertStop, $xlBetween, "1,2,3,4")
  $f.Validation.IgnoreBlank = $true
  $f.Validation.InCellDropdown = $true
  $f.Validation.ErrorTitle = "ระดับไม่ถูกต้อง"
  $f.Validation.ErrorMessage = "กรุณาเลือกระดับความรุนแรง 1, 2, 3 หรือ 4"

  $h = $wsLog.Range("C$r")
  [void]$h.Validation.Delete()
  [void]$h.Validation.Add($xlValidateList, $xlValidAlertStop, $xlBetween, "H1,H2,H3,H4,H5,H6,H7,H8,H9,H10")
  $h.Validation.IgnoreBlank = $true
  $h.Validation.InCellDropdown = $true

  $p = $wsLog.Range("D$r")
  [void]$p.Validation.Delete()
  [void]$p.Validation.Add($xlValidateList, $xlValidAlertStop, $xlBetween, "ผู้ประเมิน 1,ผู้ประเมิน 2,ทั้งคู่")
  $p.Validation.IgnoreBlank = $true
  $p.Validation.InCellDropdown = $true
}

$wsLog.Cells.Item(24,1) = "วิธีเรียงใน Excel: เลือก A3:H23 → แท็บ Data → Sort → เรียงคอลัมน์ ""ลำดับความสำคัญ"" จาก Largest to Smallest เพื่อให้ปัญหาวิกฤต (4) ขึ้นก่อน แล้วตามด้วย 3, 2, 1"
$wsLog.Range("A24:H24").Merge()
Set-RangeFont $wsLog.Range("A24") 14
$wsLog.Range("A24").WrapText = $true
$wsLog.Rows.Item(24).RowHeight = 32

$wsLog.Columns.Item(1).ColumnWidth = 12
$wsLog.Columns.Item(2).ColumnWidth = 28
$wsLog.Columns.Item(3).ColumnWidth = 18
$wsLog.Columns.Item(4).ColumnWidth = 18
$wsLog.Columns.Item(5).ColumnWidth = 52
$wsLog.Columns.Item(6).ColumnWidth = 18
$wsLog.Columns.Item(7).ColumnWidth = 16
$wsLog.Columns.Item(8).ColumnWidth = 36
$wsLog.Range("A3:H23").AutoFilter() | Out-Null

# ===== Sheet 4 =====
$wsSum.Cells.Item(1,1) = "สรุปผลการประเมินสำหรับนำไปเขียนบทที่ 4"
$wsSum.Range("A1:E1").Merge()
Header-Fill $wsSum.Range("A1:E1")
$wsSum.Range("A1").HorizontalAlignment = -4131

$wsSum.Cells.Item(3,1) = "ตัวชี้วัด"
$wsSum.Cells.Item(3,2) = "จำนวน / ค่า"
$wsSum.Cells.Item(3,3) = "หน่วย"
$wsSum.Cells.Item(3,5) = "สูตรที่ใช้"
Header-Fill $wsSum.Range("A3:E3")

$wsSum.Cells.Item(4,1) = "จำนวนข้อที่ประเมิน (H1-H10)"
$wsSum.Cells.Item(4,2) = 10
$wsSum.Cells.Item(4,3) = "ข้อ"
$wsSum.Cells.Item(4,5) = "คงที่"

$wsSum.Cells.Item(5,1) = "ค่าเฉลี่ยความรุนแรงทั้งฉบับ (ผู้ประเมิน 1)"
$wsSum.Cells.Item(5,2).Formula = '=IF(COUNT(''แบบประเมิน H1-H10''!E4:E13)=0,"",ROUND(AVERAGE(''แบบประเมิน H1-H10''!E4:E13),2))'
$wsSum.Cells.Item(5,3) = "คะแนน 0-4"
$wsSum.Cells.Item(5,5) = "AVERAGE ของคอลัมน์ผู้ประเมิน 1"

$wsSum.Cells.Item(6,1) = "ค่าเฉลี่ยความรุนแรงทั้งฉบับ (ผู้ประเมิน 2)"
$wsSum.Cells.Item(6,2).Formula = '=IF(COUNT(''แบบประเมิน H1-H10''!F4:F13)=0,"",ROUND(AVERAGE(''แบบประเมิน H1-H10''!F4:F13),2))'
$wsSum.Cells.Item(6,3) = "คะแนน 0-4"
$wsSum.Cells.Item(6,5) = "AVERAGE ของคอลัมน์ผู้ประเมิน 2"

$wsSum.Cells.Item(7,1) = "ค่าเฉลี่ยร่วมทั้งฉบับ"
$wsSum.Cells.Item(7,2).Formula = '=IF(COUNT(''แบบประเมิน H1-H10''!G4:G13)=0,"",ROUND(AVERAGE(''แบบประเมิน H1-H10''!G4:G13),2))'
$wsSum.Cells.Item(7,3) = "คะแนน 0-4"
$wsSum.Cells.Item(7,5) = "AVERAGE ของคอลัมน์ค่าเฉลี่ย"

$wsSum.Cells.Item(8,1) = "ข้อที่พบปัญหารุนแรงสุด (ค่าสรุปร่วมสูงสุด)"
$wsSum.Cells.Item(8,2).Formula = '=IF(COUNT(''แบบประเมิน H1-H10''!H4:H13)=0,"",INDEX(''แบบประเมิน H1-H10''!A4:A13,MATCH(MAX(''แบบประเมิน H1-H10''!H4:H13),''แบบประเมิน H1-H10''!H4:H13,0)))'
$wsSum.Cells.Item(8,3) = "รหัส H"
$wsSum.Cells.Item(8,5) = "MAX ของสรุปร่วม"

Set-RangeFont $wsSum.Range("A4:E8") 14
$wsSum.Range("B4:B8").Interior.Color = 0xDAEFE2
$wsSum.Range("B4:B8").HorizontalAlignment = -4108

$wsSum.Cells.Item(10,1) = "จำนวนปัญหาใน Issue Log จำแนกตามระดับความรุนแรง 1-4 (เรียงจากรุนแรงสุด)"
$wsSum.Range("A10:E10").Merge()
Header-Fill $wsSum.Range("A10:E10")
$wsSum.Range("A10").HorizontalAlignment = -4131

$wsSum.Cells.Item(11,1) = "ระดับความรุนแรง"
$wsSum.Cells.Item(11,2) = "จำนวนรายการ"
$wsSum.Cells.Item(11,3) = "ร้อยละ"
$wsSum.Cells.Item(11,4) = "ความหมาย"
$wsSum.Cells.Item(11,5) = "นำไปเขียนบทที่ 4"
Header-Fill $wsSum.Range("A11:E11")

$wsSum.Cells.Item(12,1) = "4 — ปัญหาวิกฤต (Catastrophe)"
$wsSum.Cells.Item(12,2).Formula = "=COUNTIF('บันทึกปัญหา'!F4:F23,4)"
$wsSum.Cells.Item(12,3).Formula = '=IF(COUNTA(''บันทึกปัญหา''!F4:F23)=0,"",ROUND(B12/COUNTA(''บันทึกปัญหา''!F4:F23)*100,1))'
$wsSum.Cells.Item(12,4) = "ปัญหาวิกฤต"
$wsSum.Cells.Item(12,5) = "ต้องแก้ทันที"
$wsSum.Range("A12:E12").Interior.Color = 0x6B6BFF

$wsSum.Cells.Item(13,1) = "3 — ปัญหาสำคัญ (Major)"
$wsSum.Cells.Item(13,2).Formula = "=COUNTIF('บันทึกปัญหา'!F4:F23,3)"
$wsSum.Cells.Item(13,3).Formula = '=IF(COUNTA(''บันทึกปัญหา''!F4:F23)=0,"",ROUND(B13/COUNTA(''บันทึกปัญหา''!F4:F23)*100,1))'
$wsSum.Cells.Item(13,4) = "ปัญหาสำคัญ"
$wsSum.Cells.Item(13,5) = "แก้เร่งด่วน"
$wsSum.Range("A13:E13").Interior.Color = 0xADCBF8

$wsSum.Cells.Item(14,1) = "2 — ปัญหาระดับรอง (Minor)"
$wsSum.Cells.Item(14,2).Formula = "=COUNTIF('บันทึกปัญหา'!F4:F23,2)"
$wsSum.Cells.Item(14,3).Formula = '=IF(COUNTA(''บันทึกปัญหา''!F4:F23)=0,"",ROUND(B14/COUNTA(''บันทึกปัญหา''!F4:F23)*100,1))'
$wsSum.Cells.Item(14,4) = "ปัญหาระดับรอง"
$wsSum.Cells.Item(14,5) = "แก้ลำดับรอง"
$wsSum.Range("A14:E14").Interior.Color = 0x9CEBFF

$wsSum.Cells.Item(15,1) = "1 — ปัญหาความสวยงาม (Cosmetic)"
$wsSum.Cells.Item(15,2).Formula = "=COUNTIF('บันทึกปัญหา'!F4:F23,1)"
$wsSum.Cells.Item(15,3).Formula = '=IF(COUNTA(''บันทึกปัญหา''!F4:F23)=0,"",ROUND(B15/COUNTA(''บันทึกปัญหา''!F4:F23)*100,1))'
$wsSum.Cells.Item(15,4) = "ปัญหาความสวยงาม"
$wsSum.Cells.Item(15,5) = "แก้เมื่อมีเวลา"
$wsSum.Range("A15:E15").Interior.Color = 0xCEEFC6

$wsSum.Cells.Item(16,1) = "รวมปัญหาที่พบทั้งหมด (ระดับ 1-4)"
$wsSum.Cells.Item(16,2).Formula = "=COUNTA('บันทึกปัญหา'!F4:F23)"
$wsSum.Cells.Item(16,3).Formula = '=IF(B16=0,"",100)'
$wsSum.Cells.Item(16,4) = "รายการใน Issue Log ที่มีคะแนน"
$wsSum.Cells.Item(16,5) = "ใช้เป็นจำนวนปัญหาทั้งหมด"
Yellow-Input $wsSum.Range("B16")

Set-RangeFont $wsSum.Range("A12:E16") 14
$wsSum.Range("B12:C16").HorizontalAlignment = -4108
$wsSum.Range("A16:E16").Font.Bold = $true

$wsSum.Cells.Item(18,1) = "หลังกรอกครบ: คัดลอกตารางสรุปนี้ไปใส่ตารางที่ 4.2 และ 4.6 ในบทที่ 4 แล้วเรียงปัญหาในชีทบันทึกปัญหาจากระดับ 4 ลงมา 1 ตามวิธีในบทที่ 3"
$wsSum.Range("A18:E18").Merge()
Set-RangeFont $wsSum.Range("A18") 14
$wsSum.Range("A18").WrapText = $true
$wsSum.Rows.Item(18).RowHeight = 32

$wsSum.Columns.Item(1).ColumnWidth = 48
$wsSum.Columns.Item(2).ColumnWidth = 18
$wsSum.Columns.Item(3).ColumnWidth = 14
$wsSum.Columns.Item(4).ColumnWidth = 22
$wsSum.Columns.Item(5).ColumnWidth = 36

$wsGuide.PageSetup.Orientation = 2
$wsForm.PageSetup.Orientation = 2
$wsLog.PageSetup.Orientation = 2
$wsSum.PageSetup.Orientation = 2
$wsGuide.PageSetup.FitToPagesWide = 1
$wsForm.PageSetup.FitToPagesWide = 1
$wsLog.PageSetup.FitToPagesWide = 1
$wsSum.PageSetup.FitToPagesWide = 1
$wsGuide.PageSetup.Zoom = $false
$wsForm.PageSetup.Zoom = $false
$wsLog.PageSetup.Zoom = $false
$wsSum.PageSetup.Zoom = $false

$wsGuide.Move($wb.Worksheets.Item(1))
$wsForm.Activate()

$xlOpenXMLWorkbook = 51
if (Test-Path $out1) { Remove-Item $out1 -Force }
if (Test-Path $out2) { Remove-Item $out2 -Force }
$wb.SaveAs($out1, $xlOpenXMLWorkbook)
$wb.SaveAs($out2, $xlOpenXMLWorkbook)
$wb.Close($false)
$excel.Quit()
Release-Com $wsSum
Release-Com $wsLog
Release-Com $wsForm
Release-Com $wsGuide
Release-Com $wb
Release-Com $excel
[GC]::Collect()
[GC]::WaitForPendingFinalizers()
Write-Output "SAVED $out1"
Write-Output "SAVED $out2"
