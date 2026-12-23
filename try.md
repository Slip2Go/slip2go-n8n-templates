# คำสั่งทดสอบ n8n ทีละเส้น • Bash

ใช้หลัง [ตั้งค่า Credential](README.md) คัดลอก inputs ไป private และแทนค่าตัวอย่างด้วยข้อมูลจริงก่อนใช้ ไฟล์ private/slip.png ต้องเป็น PNG จริง กำหนด TEST_URL เป็น Test URL **เต็มของแต่ละ Workflow** และ WEBHOOK_KEY เป็นค่าลับของร้าน ทั้งสองค่ามาจากสภาพแวดล้อมของ backend เปลี่ยน TEST_URL ทุกครั้งเมื่อสลับ Workflow ห้ามใช้ REST หรือ Queue key ที่นี่

ใช้ jq สำหรับตัวอย่างอัปโหลดภาพ ทุกรายการอาจกระทบโควตาจริงและพิมพ์ข้อมูลส่วนตัว อย่าใช้ใน log สาธารณะ

## 01 • ตรวจข้อความ QR ธนาคาร

[ข้อมูลเข้า Webhook](inputs/qr-code.json)

~~~bash
curl -sS --max-time 75 "$TEST_URL" -H "X-Webhook-Key: $WEBHOOK_KEY" -H 'Content-Type: application/json' --data-binary @private/qr-code.json
~~~

## 02 • อัปโหลดภาพธนาคาร

[ข้อมูลเข้า Webhook](inputs/image.json)

~~~bash
curl -sS --max-time 75 "$TEST_URL" -H "X-Webhook-Key: $WEBHOOK_KEY" -F 'file=@private/slip.png;type=image/png' --form-string "payload=$(jq -c . private/image.json)"
~~~

## 03 • ตรวจลิงก์ภาพ

[ข้อมูลเข้า Webhook](inputs/image-url.json)

~~~bash
curl -sS --max-time 75 "$TEST_URL" -H "X-Webhook-Key: $WEBHOOK_KEY" -H 'Content-Type: application/json' --data-binary @private/image-url.json
~~~

## 04 • ตรวจภาพ Base64

[ข้อมูลเข้า Webhook](inputs/base64.json)

~~~bash
curl -sS --max-time 75 "$TEST_URL" -H "X-Webhook-Key: $WEBHOOK_KEY" -H 'Content-Type: application/json' --data-binary @private/base64.json
~~~

## 05 • ส่งคิว QR ธนาคาร

[ข้อมูลเข้า Webhook](inputs/queue.json)

~~~bash
curl -sS --max-time 75 "$TEST_URL" -H "X-Webhook-Key: $WEBHOOK_KEY" -H 'Content-Type: application/json' --data-binary @private/queue.json
~~~

## 06 • ตรวจ QR TrueMoney

[ข้อมูลเข้า Webhook](inputs/truemoney-qr.json)

~~~bash
curl -sS --max-time 75 "$TEST_URL" -H "X-Webhook-Key: $WEBHOOK_KEY" -H 'Content-Type: application/json' --data-binary @private/truemoney-qr.json
~~~

## 07 • อัปโหลดภาพ TrueMoney

[ข้อมูลเข้า Webhook](inputs/truemoney-image.json)

~~~bash
curl -sS --max-time 75 "$TEST_URL" -H "X-Webhook-Key: $WEBHOOK_KEY" -F 'file=@private/slip.png;type=image/png' --form-string "payload=$(jq -c . private/truemoney-image.json)"
~~~

## 08 • สร้างข้อมูล QR พร้อมเพย์

[ข้อมูลเข้า Webhook](inputs/promptpay-qr.json)

~~~bash
curl -sS --max-time 75 "$TEST_URL" -H "X-Webhook-Key: $WEBHOOK_KEY" -H 'Content-Type: application/json' --data-binary @private/promptpay-qr.json
~~~

## 09 • สร้างลิงก์รูป QR พร้อมเพย์

[ข้อมูลเข้า Webhook](inputs/promptpay-qr-url.json)

~~~bash
curl -sS --max-time 75 "$TEST_URL" -H "X-Webhook-Key: $WEBHOOK_KEY" -H 'Content-Type: application/json' --data-binary @private/promptpay-qr-url.json
~~~

## 10 • อ่านประวัติด้วย referenceId

[ข้อมูลเข้า Webhook](inputs/slip-history.json)

~~~bash
curl -sS --max-time 75 "$TEST_URL" -H "X-Webhook-Key: $WEBHOOK_KEY" -H 'Content-Type: application/json' --data-binary @private/slip-history.json
~~~

## 11 • ดูข้อมูลบัญชีและโควตา

[ข้อมูลเข้า Webhook](inputs/account-info.json)

~~~bash
curl -sS --max-time 75 "$TEST_URL" -H "X-Webhook-Key: $WEBHOOK_KEY" -H 'Content-Type: application/json' --data-binary @private/account-info.json
~~~
