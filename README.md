# English Voice Helper (Chrome Extension)

## Overview / ภาพรวม

**English Voice Helper** is a lightweight Manifest V3 Chrome Side Panel extension that assists Thai speakers during live English voice conversations. It listens via the browser's Web Speech API, translates incoming English speech into Thai, extracts key vocabulary with Thai meanings and examples, and drafts a natural spoken-style English reply using **Google AI Studio (Gemini)** or **Anthropic Claude**—with optional text-to-speech playback.

> **English Voice Helper** เป็นส่วนขยาย Chrome (Manifest V3 Side Panel) ขนาดกะทัดรัดสำหรับช่วยสื่อสารภาษาอังกฤษแบบเรียลไทม์ ระบบจะรับเสียงพูดภาษาอังกฤษผ่าน Web Speech API ของเบราว์เซอร์ แปลเป็นภาษาไทย สรุปคำศัพท์สำคัญพร้อมความหมายและตัวอย่างประโยค และร่างคำตอบภาษาอังกฤษที่เป็นธรรมชาติด้วย **Google AI Studio (Gemini)** หรือ **Anthropic Claude** พร้อมตัวเลือกอ่านออกเสียงคำตอบอัตโนมัติ

![English Voice Helper Preview](docs/preview.png)

## Workflow / ขั้นตอนการทำงาน

```mermaid
flowchart LR
    A[Click Start] -->|Web Speech API en-US| B[Speech Transcript]
    B --> C{API Provider}
    C -->|AIza...| D[Google AI Studio / Gemini]
    C -->|sk-ant-...| E[Anthropic Claude]
    D --> F[JSON: Thai Translation + Vocab + Reply]
    E --> F
    F --> G[Render Cards in Side Panel]
    G -->|Optional| H[Speak Reply via SpeechSynthesis]
```

1. **Configure API Key:** Open **Settings** (`options.html`) and save a Google AI Studio key (`AIza...`) or Claude key (`sk-ant-...`).
2. **Start Listening:** Click **Start** in the Side Panel to transcribe incoming English speech.
3. **Optional Intent:** Type or speak your intended reply in Thai before or during the conversation.
4. **Review & Reply:** View the Thai translation, vocabulary table, and drafted English reply in the conversation thread, with one-click copy and audio playback.

> 1. **ตั้งค่า API Key:** เปิดหน้า **ตั้งค่า API key** (`options.html`) แล้วบันทึกคีย์จาก Google AI Studio (`AIza...`) หรือ Claude (`sk-ant-...`)
> 2. **เริ่มฟังเสียง:** กดปุ่ม **Start** ใน Side Panel เพื่อถอดเสียงภาษาอังกฤษที่รับเข้ามา
> 3. **ระบุความต้องการตอบ (ไม่บังคับ):** พิมพ์หรือกดปุ่มไมค์เพื่อพูดสิ่งที่ต้องการตอบเป็นภาษาไทย
> 4. **ดูคำแปลและตอบกลับ:** ตรวจสอบคำแปลไทย ตารางคำศัพท์ และร่างคำตอบภาษาอังกฤษในพื้นที่สนทนา พร้อมปุ่มคัดลอกและปุ่มอ่านออกเสียง

## Security & Privacy / ความปลอดภัยและความเป็นส่วนตัว

- **No hardcoded secrets:** API keys are never stored in the extension source code.
- **Local-only storage:** Keys are saved locally in `chrome.storage.local` on your own machine and are sent only to the selected AI provider (`generativelanguage.googleapis.com` or `api.anthropic.com`).
- **No backend server:** The extension communicates directly from the browser without any intermediary server.

> - **ไม่มีการฝังคีย์ในโค้ด:** ไม่มีการเก็บ API key ไว้ในซอร์สโค้ดของ extension
> - **เก็บข้อมูลเฉพาะในเครื่อง:** คีย์ถูกบันทึกไว้ใน `chrome.storage.local` บนเครื่องของผู้ใช้เท่านั้น และส่งตรงไปยังผู้ให้บริการ AI ที่เลือก (`generativelanguage.googleapis.com` หรือ `api.anthropic.com`)
> - **ไม่ต้องรันเซิร์ฟเวอร์กลาง:** ส่วนขยายทำงานแบบ local ในเบราว์เซอร์โดยตรง

## Installation & Usage / การติดตั้งและการใช้งาน

1. Open Chrome and navigate to `chrome://extensions`.
2. Enable **Developer mode** (top-right toggle).
3. Click **Load unpacked** and select the `english-helper-extension` folder.
4. Click the extension icon in the Chrome toolbar to open the Side Panel.
5. Click **ตั้งค่า API key**, paste your `AIza...` (Google AI Studio) or `sk-ant-...` (Claude) key, and click **Save**.

> 1. เปิด Chrome แล้วไปที่ `chrome://extensions`
> 2. เปิดสวิตช์ **Developer mode** (มุมขวาบน)
> 3. กด **Load unpacked** แล้วเลือกโฟลเดอร์ `english-helper-extension`
> 4. กดไอคอนส่วนขยายที่แถบเครื่องมือด้านบนเพื่อเปิด Side Panel
> 5. กด **ตั้งค่า API key** วางคีย์ `AIza...` (Google AI Studio) หรือ `sk-ant-...` (Claude) แล้วกดบันทึก

## Known Limitations / ข้อจำกัดปัจจุบัน

1. **Browser support:** Requires Chrome or Edge (Web Speech API `SpeechRecognition` is required for voice input).
2. **Audio routing:** For video calls, use headphones or a virtual audio cable so the microphone does not pick up speaker echo.
3. **Session history:** Conversation history is kept in memory for context during the current session and resets when the panel is closed or cleared.

> 1. **เบราว์เซอร์ที่รองรับ:** ต้องใช้ Chrome หรือ Edge (อาศัย Web Speech API `SpeechRecognition` สำหรับรับเสียง)
> 2. **การจัดการเสียง:** หากใช้ร่วมกับวิดีโอคอล ควรใช้หูฟังหรือ virtual audio cable เพื่อป้องกันไมโครโฟนรับเสียงสะท้อนจากลำโพง
> 3. **ประวัติสนทนา:** ประวัติบทสนทนาจะถูกเก็บไว้ในหน่วยความจำชั่วคราวระหว่างใช้งาน และจะถูกล้างเมื่อปิดแผงหรือกดเริ่มบทสนทนาใหม่

## License / สัญญาอนุญาต

Licensed under the [MIT License](LICENSE).

> เผยแพร่ภายใต้สัญญาอนุญาต [MIT License](LICENSE)
