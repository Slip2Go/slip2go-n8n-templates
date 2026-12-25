# Slip2Go สำหรับ n8n

เริ่มที่ [00-start-here.json](./00-start-here.json) เพื่อดูตัวอย่างออเดอร์สามรายการ ใช้ข้อมูลจำลองทั้งหมด ไม่ต้องมีบัญชี Slip2Go และไม่มีการเรียก API ภายนอกจาก workflow นี้

| ต้องการลองอะไร | เปิดไฟล์ | สิ่งที่ต้องใช้ |
| --- | --- | --- |
| ดูผลตรวจ 3 ออเดอร์ | [00-start-here.json](./00-start-here.json) | n8n เท่านั้น |
| ต่อกับระบบร้านค้า | [เลือกจาก 11 workflow](./routes.md) | [ตั้งค่า Webhook และ Credential](./LIVE.md) |
| ส่งข้อมูลเข้า Webhook | [ตัวอย่างคำสั่งและข้อมูล](./try.md) | Test URL และคีย์รับ Webhook ของร้าน |

ไฟล์ 01–11 เป็น **Live** แม้ใช้ Test URL ก็อาจใช้โควตาจริง

## 1. เปิด n8n

ถ้ามี n8n อยู่แล้ว ให้สร้าง workflow ว่างในพื้นที่ทดสอบแล้วไปขั้นที่ 2 หากต้องการเปิดเฉพาะในเครื่อง ให้ใช้ Node.js 24 และรันคำสั่งสำหรับเครื่องของคุณ ชุดนี้ทดสอบกับ n8n 2.49.9 ใช้โฟลเดอร์ข้อมูลใหม่สำหรับการทดลองเพื่อแยกจากงานเดิม

**macOS หรือ Linux**

~~~sh
mkdir -p "$HOME/slip2go-n8n-demo"
N8N_USER_FOLDER="$HOME/slip2go-n8n-demo" N8N_LISTEN_ADDRESS=127.0.0.1 npx n8n@2.49.9
~~~

**Windows PowerShell**

~~~powershell
$env:N8N_USER_FOLDER = Join-Path $HOME 'slip2go-n8n-demo'
$env:N8N_LISTEN_ADDRESS = '127.0.0.1'
npx n8n@2.49.9
~~~

ครั้งแรกต้องใช้อินเทอร์เน็ตเพื่อดาวน์โหลดโปรแกรม เปิด [http://localhost:5678](http://localhost:5678) และสร้างบัญชีเจ้าของในเครื่องเมื่อระบบขอ หากพอร์ต 5678 ถูกใช้งานอยู่ ให้ตั้ง N8N_PORT เป็นพอร์ตอื่นและเปิดตามที่ Terminal แสดง กด Ctrl+C เมื่อต้องการปิด

[n8n Community Edition](https://docs.n8n.io/hosting/community-edition-features/) แบบติดตั้งเองใช้ได้ฟรี ค่าเครื่องหรือโฮสติ้งขึ้นอยู่กับที่ติดตั้ง ส่วน n8n Cloud อาจนับ execution ตามแพ็กเกจ แม้ workflow จะใช้ข้อมูลจำลอง อ่านเพิ่มเติมใน [คู่มือ npm](https://docs.n8n.io/hosting/installation/npm/)

## 2. ลองแบบไม่ใช้คีย์

1. แตก ZIP เลือก New workflow แล้วเปิดเมนู ⋯ เลือก Import from File หรือ Import JSON ตามเวอร์ชันที่ใช้ [คู่มือนำเข้า](https://docs.n8n.io/workflows/export-import/)
2. เลือกเฉพาะ 00-start-here.json ที่อยู่ชั้นแรก ห้ามเลือกไฟล์ใน inputs
3. กด Execute workflow จากหน้า canvas ได้เลย ไม่ต้องตั้ง Credential หรือ Publish
4. เปิด node **Review outcomes** แล้วดู Output แบบ Table หรือ JSON ต้องเห็น 3 รายการตามตาราง

| orderId | ยอดที่กำหนด | ยอดในสลิปจำลอง | code | state |
| --- | ---: | ---: | --- | --- |
| DEMO-1 | 199 | 199 | 200200 | valid |
| DEMO-2 | 250 | 199 | 200402 | amount_mismatch |
| DEMO-3 | 199 | 199 | 200501 | duplicate |

ลองเปิด **Sample orders** เปลี่ยน expectedAmount ของ DEMO-2 จาก 250 เป็น 199 กด Execute workflow อีกครั้ง ผล DEMO-2 จะเปลี่ยนเป็น valid ส่วน DEMO-3 ยังซ้ำอยู่ เปิด **Build QR request** เพื่อดู payload และ **Simulate Slip2Go** เพื่อดูผลตอบกลับจำลองที่ตัดมาเฉพาะฟิลด์ที่ใช้ในบทเรียน

ตัวอย่างนี้ใช้สลิปสมมติและตัวแปร used เพื่อสาธิตเงื่อนไข ห้ามนำผลไปยืนยันการรับเงินจริง

## 3. ลองเชื่อมต่อจริงทีละเส้น

**ไฟล์ 01–11 ใน workflows เป็น Live ทุกไฟล์** คำว่า Test URL ใน n8n หมายถึง URL สำหรับทดสอบ Webhook ถ้าข้อมูลผ่านการตรวจแล้ว node ถัดไปยังสามารถส่งคำขอจริงและใช้โควตา Slip2Go ได้

1. อ่าน [วิธีตั้งค่า Credential](./LIVE.md) ใช้คีย์รับ Webhook ที่ร้านสร้างเองแยกจาก REST และ Queue Secret Key เสมอ
2. เริ่มจาก [01-qr-code.json](./workflows/01-qr-code.json) เปิด Receive qr-code คัดลอก Test URL กด Execute workflow แล้ว POST ข้อมูลว่าง `{}` พร้อม X-Webhook-Key ที่ถูกต้อง ควรได้ HTTP 400 และ INVALID_INPUT โดยไม่เรียก Call Slip2Go
3. เมื่อต้องการตรวจการเชื่อมต่อของจริง เลือก [11-account-info.json](./workflows/11-account-info.json) แล้วส่ง `{}` ไปที่ Test URL ของไฟล์นี้ ผลสำเร็จจะมี state เป็น info และมีข้อมูลส่วนตัวของร้าน อย่าแชร์ภาพผลลัพธ์
4. หากต้องการตรวจสลิปจริง เลือก 01 และแทนค่าข้อความ QR ในสำเนา [inputs/qr-code.json](./inputs/qr-code.json) ด้วยข้อมูลที่ใช้ได้และปรับเงื่อนไขให้ตรงออเดอร์ กด Execute workflow ใหม่ก่อนส่ง ห้ามใช้สลิปจริงในไฟล์ที่จะแจก
5. ดู [ตัวอย่าง curl ทุกเส้น](./try.md) และ [รายการ API ทั้ง 11 เส้น](./routes.md) คำสั่งตัวอย่างใช้ Bash บน Windows สามารถใช้ Postman ส่ง POST พร้อม Header และ Body เดียวกันได้

สำหรับการลองข้อ 2 หรือ 3 ด้วย Postman ให้ใส่ URL ที่คัดลอกจาก node นั้น เลือก POST ตั้ง Header ชื่อ X-Webhook-Key เป็นค่ารับ Webhook ของร้าน เลือก Body → raw → JSON แล้วใส่ `{}` โดยไม่ส่ง REST Secret Key จาก Postman

คิวในไฟล์ 05 ตอบ 200202 เมื่อรับงาน ต้องบันทึก queueId จับคู่กับออเดอร์และตรวจผล Callback ภายหลัง การรับ Callback จริงต้องมี HTTPS URL ที่ Slip2Go เข้าถึงได้และตรวจสอบแหล่งที่มาตาม [LIVE.md](./LIVE.md) อย่าใช้ localhost รับ Callback จากภายนอก อย่าอนุมัติออเดอร์จาก HTTP 200, 200202 หรือผลสาธิต

## 4. ตรวจไฟล์บนเครื่อง

ใช้ Node.js 24 รัน `node --test tests/*.cjs` ในโฟลเดอร์ที่แตกไฟล์ ชุดทดสอบตรวจ JSON และโค้ดแปลงข้อมูลโดยไม่เรียก Connect ดูสถานะที่ทดสอบจริงใน [VALIDATION.md](./VALIDATION.md)

เอกสารอ้างอิงสำหรับ [Webhook ของ n8n](https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.webhook/) และ [Header Auth](https://docs.n8n.io/integrations/builtin/credentials/httprequest/)

## English quick start

Import [00-start-here.json](./00-start-here.json) into a blank n8n workflow and click **Execute workflow**. Open **Review outcomes** to inspect three simulated orders. No credentials or external API calls are needed. Change the expected amount of DEMO-2 from 250 to 199 in **Sample orders** and run it again.

The [11 Live templates](./routes.md) can send real requests even through an n8n Test URL. Keep the inbound webhook secret separate from the Slip2Go REST and Queue keys. Queue acceptance is provisional. Wait for the verified callback before fulfilling an order.

[Slip2Go API documentation](https://slip2go.com/guide/api-documentation/rest-api/qr-code) · [More examples](https://github.com/Slip2Go/slip2go-examples)
