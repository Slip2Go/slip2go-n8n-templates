# ใช้ Slip2Go ผ่าน n8n • 11 ตัวอย่าง

ดาวน์โหลด ZIP แล้วแตกไฟล์ก่อน [เลือก JSON ใน workflows](routes.md) ไฟล์ใน inputs เป็นข้อมูลทดสอบสำหรับส่งเข้า Webhook ห้าม import แทน Workflow ใครมี backend อยู่แล้วสามารถเรียก [API ตรง](https://slip2go.com/guide/api-documentation/rest-api/qr-code) ได้

**ชุด Live มีการเรียก API จริงเมื่อข้อมูลผ่านการตรวจ แม้ใช้ Test URL ให้เริ่มที่ [00](README.md) เมื่อต้องการลองโดยไม่ใช้คีย์**

## ตั้งค่าเพียงครั้งเดียว

1. ใช้ n8n ที่ดูแลเองหรือ n8n Cloud ของร้าน สร้าง Workflow ว่าง เลือกเมนู ⋯ → Import from File → เลือก workflows/01-qr-code.json เพื่อเริ่มตรวจข้อมูลว่างในขั้นแรก
2. เพิ่ม Credentials แบบ Header Auth แยกตามตาราง ห้ามให้ผู้เรียก webhook ถือคีย์ Slip2Go ควรวางไว้หลังระบบยืนยันตัวตนของร้านและจำกัดจำนวนครั้ง
3. เปิด node ตามตาราง เลือก Credential ของตัวเองทุกจุด โดยเฉพาะ 02 และ 07 ที่มี HTTP Request สองตัว
4. คัดลอก Test URL จาก Receive แล้วกด Execute workflow ที่ canvas ทั้งชุด ส่งจาก backend ตาม [คำสั่งทีละไฟล์](try.md) กด Execute ใหม่เมื่อต้องการลองซ้ำ
5. หลังตรวจข้อมูลว่างใน 01 ให้ลอง 11-account-info.json ด้วย {} เมื่อต้องการตรวจคีย์จริง หลังตรวจข้อมูลว่างใน 01 ให้ลอง 11-account-info.json ด้วย {} เมื่อต้องการตรวจคีย์จริง ถ้าได้ state เป็น info จาก 11 ให้ลอง 01 หรือ 02 ด้วยรายการที่ได้รับอนุญาต การทดสอบจริงอาจใช้โควตา ผลลัพธ์มีข้อมูลส่วนบุคคล จำกัดสิทธิ์อ่านเสมอ
6. เช็กสิทธิ์ ความถูกต้องของข้อมูล และตั้งค่าการเก็บ execution ก่อนเผยแพร่ ตัวอย่างปิดบันทึกผลสำเร็จ ล้มเหลว และ manual ไว้ เมื่อทดสอบครบจึง Publish บน HTTPS แล้วเปลี่ยนผู้เรียกเป็น Production URL ระวัง path ชนกับ Workflow เดิม

| จุดตั้งค่า | Header Name | Value |
|---|---|---|
| Receive ทุกตัว ยกเว้น Receive Queue Callback | X-Webhook-Key | ค่าสุ่มยาวที่ร้านสร้างเอง เก็บใน backend |
| Call Slip2Go และ Call Slip2Go With Conditions | Authorization | Bearer ตามด้วยช่องว่างและ REST key |
| Call Slip2Go ใน 05 เท่านั้น | Authorization | Bearer ตามด้วยช่องว่างและ Queue key |

## รูปแบบข้อมูล

- **01 / 03 / 04 / 05 / 06** ส่ง JSON จาก inputs ด้วย POST ได้ทั้งแบบแบนและห่อ payload ค่า checkCondition จะอยู่ข้างใน payload เมื่อส่งไป API ตรวจสลิป
- **02 / 07** ส่ง multipart ชื่อ file เป็น JPEG หรือ PNG และ payload เป็นข้อความ JSON เงื่อนไขจาก inputs ส่งเงื่อนไขโดยตรงทั้งธนาคารและ TrueMoney ไม่ต้องห่อ checkCondition กรณีตรวจผู้รับ TrueMoney ใช้ checkReceiver เป็น array ของ object ที่ระบุ mobileNumber
- **08 / 09** ส่ง promptPayType, promptPayCode, accountName, amount เป็น string ระดับบนสุด รับ data.qrCode หรือ data.qrImageLink การสร้าง QR ยังไม่ได้รับเงิน
- **10 / 11** ส่ง POST พร้อม referenceId หรือ {} เข้า Webhook แล้ว Workflow จึงเรียก GET ไปยัง Slip2Go ผลเป็นข้อมูลส่วนตัว ห้ามเปิด Webhook สาธารณะโดยไม่มีการจำกัดสิทธิ์

## 05 Queue มีสองทางเข้า

เส้นบนรับ qrCode ด้วย X-Webhook-Key แล้วส่งไป Queue API ส่วนเส้นล่างรับ callback จาก Slip2Go โดยตรง ห้ามส่งคีย์ร้านให้ผู้ใช้ปลายทาง

- ก่อน Publish เปลี่ยน IP(s) Allowlist ที่ Receive Queue Callback จาก 192.0.2.1 (IP ตัวอย่างที่ตั้งใจบล็อกไว้) เป็น IP ผู้ส่งที่ยืนยันล่าสุดกับ Slip2Go ตรวจ trusted proxy และทดสอบว่าบุคคลอื่นเรียกไม่ได้ ห้ามปล่อยว่างหรือเชื่อ header ที่ผู้ส่งกำหนดเอง
- หลัง Publish นำ Production URL ของ Receive Queue Callback ไปลงทะเบียนใน Slip2Go สำหรับ Queue key ดังกล่าว localhost รับ callback จากอินเทอร์เน็ตไม่ได้
- เก็บ data.queueId จากคำตอบแรกคู่กับ orderId เมื่อ code 200202 ผลรอบนี้คือ queued ให้เพิ่มขั้นบันทึกผลในฐานข้อมูลหลัง Callback Result ก่อน Acknowledge Callback และป้องกันผลซ้ำด้วย unique key ก่อนมีผลกับออเดอร์
- ตัวอย่างตอบ ACK เมื่อแปลข้อมูลได้ ไม่ได้เก็บถาวร สถานะ unclassified อาจเป็น probe ตอนลงทะเบียน และ uncorrelated ต้องรอตรวจสอบ อย่าอนุมัติจาก ACK หรือ callback ที่พิสูจน์แหล่งที่มาไม่ได้

## ทดสอบโดยไม่เสียโควตา API

นำเข้า 01 และตั้ง Credential แล้วส่ง {} ไปที่ Test URL พร้อม X-Webhook-Key ที่ถูกต้อง ควรได้ HTTP 400 และ INVALID_INPUT โดยไม่เข้า Call Slip2Go ถ้าได้ 401/403 ให้ตรวจ Header Auth ถ้า 404 ให้ตรวจโหมด Test/Production และการรอรับ webhook รอบใหม่ การเรียก n8n Cloud ให้ดูเงื่อนไขการนับ execution ของแพ็กเกจด้วย

ก่อนใช้จริงให้กำหนดเงื่อนไขจากระบบร้านที่เชื่อถือได้ [อ่านผลลัพธ์ตัวอย่าง](README.md) ตัวอย่างไม่สั่งส่งสินค้า ไม่ตรวจฐานข้อมูลออเดอร์ และไม่ retry ให้เอง
