# Slip2Go สำหรับ n8n

ทดลองตรวจสลิปกับออเดอร์จำลอง 3 รายการได้ทันที หรือเลือกดู workflow สำหรับเชื่อมต่อ Slip2Go ทั้ง 11 API

**[ดาวน์โหลด ZIP ชุดทดสอบและคู่มือ](https://github.com/Slip2Go/slip2go-n8n-templates/archive/refs/heads/feat/n8n-templates.zip)** · [เปิดตัวอย่างทั้งหมด](https://github.com/Slip2Go/slip2go-n8n-templates/tree/feat/n8n-templates) · [ดู Pull requests](https://github.com/Slip2Go/slip2go-n8n-templates/pulls)

## เริ่มโดยไม่ใช้ Secret Key

1. แตก ZIP แล้วเปิด workflow ว่างใน n8n
2. เลือกเมนู **⋯ → Import from File** หรือ **Import JSON** แล้วเลือก `00-start-here.json` ที่ชั้นแรก
3. กด **Execute workflow** แล้วเปิด **Review outcomes → Output** จะพบ `valid`, `amount_mismatch` และ `duplicate`

ไฟล์ 00 ใช้ข้อมูลจำลองในเครื่อง ส่วนไฟล์ 01–11 ในโฟลเดอร์ `workflows/` เชื่อมต่อบริการจริงและอาจใช้โควตาร้าน แม้เรียกผ่าน Test URL

[วิธีติดตั้งและทดลอง](https://github.com/Slip2Go/slip2go-n8n-templates/blob/feat/n8n-templates/README.md) · [ตั้งค่า Live](https://github.com/Slip2Go/slip2go-n8n-templates/blob/feat/n8n-templates/LIVE.md) · [คู่มือ Slip2Go](https://slip2go.com/guide)
