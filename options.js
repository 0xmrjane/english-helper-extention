const input = document.getElementById("apiKey");
const msg = document.getElementById("msg");

chrome.storage.local.get("apiKey").then(({ apiKey }) => {
  if (apiKey) input.value = apiKey;
});

document.getElementById("saveBtn").addEventListener("click", async () => {
  const key = input.value.trim();
  const isGemini = key.startsWith("AIza");
  const isClaude = key.startsWith("sk-ant-");
  if (!isGemini && !isClaude) {
    msg.className = "msg err";
    msg.textContent = "รูปแบบคีย์ไม่ถูกต้อง ควรขึ้นต้นด้วย AIza (Google AI Studio) หรือ sk-ant- (Claude)";
    return;
  }
  await chrome.storage.local.set({ apiKey: key });
  msg.className = "msg ok";
  msg.textContent = `บันทึกแล้ว (${isGemini ? "Google AI Studio / Gemini" : "Claude"})`;
});
