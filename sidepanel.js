const CLAUDE_MODEL = "claude-haiku-5-5";
const GEMINI_MODEL = "gemini-2.5-flash";

const SYSTEM_PROMPT = `You help a Thai user who understands English but sometimes misses word meanings hold a live spoken English conversation.
You receive the incoming English message (transcribed from speech, so it may have small transcription errors; interpret the most likely meaning), optionally the user's intent in Thai, and the earlier turns for context.
Return ONLY a JSON object (no markdown, no code fences) with this shape:
{
  "translation_th": "natural Thai translation of the incoming message",
  "vocabulary": [{"word": "English word or phrase from the message that may be hard", "meaning_th": "Thai meaning", "example": "short example sentence in English"}],
  "reply_en": "a natural spoken-style English reply that fits the conversation so far and expresses the user's intent. Keep it short enough to say in one breath.",
  "reply_th": "Thai translation of reply_en"
}
Pick 0 to 6 vocabulary items that are genuinely useful. Keep replies conversational and concise.`;

const $ = (id) => document.getElementById(id);
const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
const history = [];
let listening = false;
let busy = false;
let recog = null;

// ---------- Options link ----------
$("openOptions").addEventListener("click", (e) => {
  e.preventDefault();
  chrome.runtime.openOptionsPage();
});

if (!SpeechRec) {
  setStatus("เบราว์เซอร์นี้ไม่รองรับการฟังเสียง");
  $("listenBtn").disabled = true;
  $("intentMicBtn").disabled = true;
}

function setStatus(t) { $("status").textContent = t; }

async function getApiKey() {
  const { apiKey } = await chrome.storage.local.get("apiKey");
  return apiKey || "";
}

function createRecognizer(lang, continuous) {
  const r = new SpeechRec();
  r.lang = lang;
  r.continuous = continuous;
  r.interimResults = true;
  r.maxAlternatives = 1;
  return r;
}

// ---------- Listening to English ----------
function startMic() {
  if (!recog) return;
  try { recog.start(); } catch (e) { /* already running */ }
}

function ensureRecognizer() {
  if (recog) return;
  recog = createRecognizer("en-US", false);
  recog.onresult = (e) => {
    const r = e.results[e.results.length - 1];
    const text = r[0].transcript.trim();
    if (r.isFinal) {
      $("live").textContent = "";
      if (text) processIncoming(text);
    } else {
      $("live").textContent = text;
    }
  };
  recog.onend = () => {
    if (listening && !busy) startMic();
  };
  recog.onerror = (e) => {
    if (e.error === "not-allowed" || e.error === "service-not-allowed") {
      listening = false;
      setStatus("ไม่ได้รับสิทธิ์ใช้ไมค์ กรุณาอนุญาตแล้วลองใหม่");
      updateListenBtn();
    }
  };
}

function updateListenBtn() {
  const btn = $("listenBtn");
  btn.textContent = listening ? "⏹ Stop" : "🎙 Start";
  btn.classList.toggle("on", listening);
}

$("listenBtn").addEventListener("click", async () => {
  if (listening) {
    listening = false;
    if (recog) recog.stop();
    setStatus("หยุดฟังแล้ว");
  } else {
    if (!(await getApiKey())) {
      setStatus("ยังไม่ได้ตั้งค่า API key กดลิงก์ด้านบนเพื่อตั้งค่าก่อนครับ");
      return;
    }
    ensureRecognizer();
    listening = true;
    setStatus("กำลังฟัง... ให้คู่สนทนาพูดได้เลย");
    startMic();
  }
  updateListenBtn();
});

// ---------- Speaking Thai intent ----------
$("intentMicBtn").addEventListener("click", () => {
  const r = createRecognizer("th-TH", false);
  r.onresult = (e) => {
    const r0 = e.results[0];
    if (r0.isFinal) $("intent").value = r0[0].transcript.trim();
  };
  r.onend = () => setStatus(listening ? "กำลังฟัง... ให้คู่สนทนาพูดได้เลย" : "กดปุ่มเพื่อเริ่มฟังคู่สนทนาพูด");
  r.start();
  setStatus("กำลังฟังคำที่คุณอยากตอบ...");
});

// ---------- Speaking the reply ----------
function speakReply(text, onDone) {
  if (!("speechSynthesis" in window)) { onDone(); return; }
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "en-US";
  u.rate = 0.95;
  u.onend = onDone;
  u.onerror = onDone;
  speechSynthesis.speak(u);
}

// ---------- Rendering ----------
function scrollToBottom() {
  const t = $("thread");
  t.scrollTop = t.scrollHeight;
}

function hideEmpty() {
  const e = $("emptyMsg");
  if (e) e.remove();
}

function renderTurn(incomingText, data) {
  hideEmpty();
  const turn = document.createElement("div");
  turn.style.display = "flex";
  turn.style.flexDirection = "column";
  turn.style.gap = "8px";

  const inc = document.createElement("div");
  inc.className = "bubble incoming";
  inc.innerHTML = '<div class="label">คู่สนทนาพูดว่า</div>';
  const incTxt = document.createElement("div");
  incTxt.className = "text";
  incTxt.textContent = incomingText;
  inc.appendChild(incTxt);
  const incTh = document.createElement("div");
  incTh.className = "text th";
  incTh.textContent = data.translation_th || "";
  inc.appendChild(incTh);

  if (data.vocabulary && data.vocabulary.length) {
    const table = document.createElement("table");
    table.innerHTML = "<thead><tr><th style='width:30%'>คำ</th><th>ความหมาย</th></tr></thead>";
    const tbody = document.createElement("tbody");
    data.vocabulary.forEach((v) => {
      const tr = document.createElement("tr");
      const tdW = document.createElement("td");
      tdW.textContent = v.word || "";
      const tdM = document.createElement("td");
      const m = document.createElement("div");
      m.textContent = v.meaning_th || "";
      tdM.appendChild(m);
      if (v.example) {
        const ex = document.createElement("div");
        ex.className = "example";
        ex.textContent = "e.g. " + v.example;
        tdM.appendChild(ex);
      }
      tr.appendChild(tdW);
      tr.appendChild(tdM);
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    inc.appendChild(table);
  }
  turn.appendChild(inc);

  const rep = document.createElement("div");
  rep.className = "bubble reply";
  rep.innerHTML = '<div class="label">คำตอบของคุณ</div>';
  const repEn = document.createElement("div");
  repEn.className = "text";
  repEn.textContent = data.reply_en || "";
  rep.appendChild(repEn);
  const repTh = document.createElement("div");
  repTh.className = "text th";
  repTh.textContent = data.reply_th || "";
  rep.appendChild(repTh);

  const actions = document.createElement("div");
  actions.className = "reply-actions";
  const playBtn = document.createElement("button");
  playBtn.className = "secondary";
  playBtn.textContent = "🔊 อ่านอีกครั้ง";
  playBtn.addEventListener("click", () => speakReply(data.reply_en || "", () => {}));
  const copyBtn = document.createElement("button");
  copyBtn.className = "secondary";
  copyBtn.textContent = "คัดลอก";
  copyBtn.addEventListener("click", async () => {
    await navigator.clipboard.writeText(data.reply_en || "");
    copyBtn.textContent = "คัดลอกแล้ว";
    setTimeout(() => { copyBtn.textContent = "คัดลอก"; }, 1500);
  });
  actions.appendChild(playBtn);
  actions.appendChild(copyBtn);
  rep.appendChild(actions);
  turn.appendChild(rep);

  $("thread").appendChild(turn);
  scrollToBottom();
  return repEn.textContent;
}

function renderError(msg) {
  hideEmpty();
  const e = document.createElement("div");
  e.className = "error";
  e.textContent = msg;
  $("thread").appendChild(e);
  scrollToBottom();
}

function parseJsonFromText(text) {
  const cleaned = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
  return JSON.parse(cleaned);
}

function resumeAfterTurn() {
  busy = false;
  if (listening) {
    setStatus("กำลังฟัง... ให้คู่สนทนาพูดได้เลย");
    startMic();
  } else {
    setStatus("กดปุ่มเพื่อเริ่มฟังคู่สนทนาพูด");
  }
}

async function callGemini(apiKey, messages) {
  const contents = messages.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }]
  }));
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
      contents,
      generationConfig: {
        responseMimeType: "application/json",
        maxOutputTokens: 1000
      }
    })
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error("Gemini API error " + res.status + ": " + errText);
  }
  const payload = await res.json();
  const parts = payload.candidates?.[0]?.content?.parts || [];
  return parts.map((p) => p.text || "").join("");
}

async function callClaude(apiKey, messages) {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "anthropic-dangerous-direct-browser-access": "true",
      "content-type": "application/json"
    },
    body: JSON.stringify({
      model: CLAUDE_MODEL,
      max_tokens: 1000,
      system: SYSTEM_PROMPT,
      messages
    })
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error("Claude API error " + res.status + ": " + errText);
  }
  const payload = await res.json();
  return (payload.content || []).filter((b) => b.type === "text").map((b) => b.text).join("");
}

// ---------- Core ----------
async function processIncoming(incoming) {
  if (busy) return;
  const apiKey = await getApiKey();
  if (!apiKey) {
    renderError("ยังไม่ได้ตั้งค่า API key กรุณากดลิงก์ 'ตั้งค่า API key' ด้านบน");
    return;
  }

  busy = true;
  if (recog) { try { recog.stop(); } catch (e) {} }
  setStatus("กำลังแปลและร่างคำตอบ...");

  const intent = $("intent").value.trim();
  const userContent = `Incoming message (speech transcript):\n${incoming}\n\nUser's intent (Thai, optional):\n${intent || "(none)"}`;
  const messages = [...history, { role: "user", content: userContent }];

  try {
    const text = apiKey.startsWith("AIza")
      ? await callGemini(apiKey, messages)
      : await callClaude(apiKey, messages);
    const data = parseJsonFromText(text);

    history.push({ role: "user", content: userContent });
    history.push({ role: "assistant", content: text });

    const replyEn = renderTurn(incoming, data);
    $("intent").value = "";

    if ($("autoSpeak").checked && replyEn) {
      setStatus("กำลังอ่านคำตอบให้ฟัง...");
      speakReply(replyEn, resumeAfterTurn);
    } else {
      resumeAfterTurn();
    }
  } catch (err) {
    renderError("เกิดข้อผิดพลาด: " + err.message);
    resumeAfterTurn();
  }
}

$("clearBtn").addEventListener("click", () => {
  history.length = 0;
  $("thread").innerHTML = '<div class="empty" id="emptyMsg">เริ่มบทสนทนาใหม่แล้วค่ะ</div>';
});
