(function () {
  if (!("speechSynthesis" in window)) return;

  const synth = window.speechSynthesis;
  let chunks = [];
  let idx = 0;
  let isPaused = false;

  const bar = document.createElement("div");
  bar.id = "examAudioBar";
  bar.innerHTML = `
    <style>
      #examAudioBar {
        position: fixed;
        left: 12px;
        right: 12px;
        bottom: 14px;
        z-index: 9999;
        background: #0f172a;
        color: #fff;
        border: 1px solid rgba(255,255,255,0.16);
        border-radius: 14px;
        padding: 10px 12px;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        box-shadow: 0 10px 25px rgba(0,0,0,0.28);
        font-family: system-ui, -apple-system, sans-serif;
      }
      #examAudioBar .lbl { font-size: 13px; font-weight: 700; }
      #examAudioBar .controls { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; }
      #examAudioBar button, #examAudioBar select {
        border: 0;
        border-radius: 8px;
        padding: 6px 10px;
        font-size: 12.5px;
        font-weight: 700;
        cursor: pointer;
      }
      #eaPlay { background: #16a34a; color: #fff; }
      #eaPause { background: #f59e0b; color: #111827; }
      #eaStop { background: #dc2626; color: #fff; }
      #eaRate { background: #1e293b; color: #fff; border: 1px solid #475569 !important; }
    </style>
    <div class="lbl" id="eaStatus">🎧 Notes Audio Reader</div>
    <div class="controls">
      <button type="button" id="eaPlay">🔊 सुनें</button>
      <button type="button" id="eaPause">⏸️ Pause</button>
      <button type="button" id="eaStop">⏹️ Stop</button>
      <select id="eaRate" aria-label="Speed">
        <option value="0.85">0.85x</option>
        <option value="1" selected>1x</option>
        <option value="1.2">1.2x</option>
      </select>
    </div>
  `;
  document.body.appendChild(bar);

  const statusEl = document.getElementById("eaStatus");
  const rateEl = document.getElementById("eaRate");

  function getReadableChunks() {
    const activeSec = document.querySelector(".sec-card.active");
    const detailView = document.querySelector(".detail.show");
    const root = detailView || activeSec || document.querySelector(".container") || document.querySelector(".wrap") || document.body;

    const rawText = root.innerText
      .replace(/\s+/g, " ")
      .replace(/←\s*Current Affairs|←\s*Home|Top|↑/g, " ")
      .trim();

    if (!rawText) return [];
    const parts = rawText.match(/[^.!?।]+[.!?।]?/g) || [rawText];
    const out = [];
    let buf = "";

    for (const p of parts) {
      if ((buf + " " + p).length > 260) {
        if (buf.trim()) out.push(buf.trim());
        buf = p.trim();
      } else {
        buf += " " + p.trim();
      }
    }
    if (buf.trim()) out.push(buf.trim());
    return out;
  }

  function pickVoice(text) {
    const voices = synth.getVoices();
    const wantsHindi = /[\u0900-\u097F]/.test(text);
    if (wantsHindi) {
      return voices.find(v => /hi(-|_)?in/i.test(v.lang)) || voices.find(v => /hindi/i.test(v.name)) || null;
    }
    return voices.find(v => /en(-|_)?in/i.test(v.lang)) || voices.find(v => /en/i.test(v.lang)) || null;
  }

  function speakNext() {
    if (idx >= chunks.length) {
      statusEl.textContent = "✅ सुनना पूरा हुआ";
      return;
    }
    const text = chunks[idx];
    const utter = new SpeechSynthesisUtterance(text);
    const voice = pickVoice(text);
    if (voice) utter.voice = voice;
    utter.lang = voice ? voice.lang : (/[\u0900-\u097F]/.test(text) ? "hi-IN" : "en-IN");
    utter.rate = parseFloat(rateEl.value || "1");

    utter.onstart = () => {
      statusEl.textContent = `🔊 चल रहा है (${idx + 1}/${chunks.length})`;
    };
    utter.onend = () => {
      idx += 1;
      speakNext();
    };
    utter.onerror = () => {
      idx += 1;
      speakNext();
    };

    synth.speak(utter);
  }

  document.getElementById("eaPlay").addEventListener("click", () => {
    if (synth.paused && isPaused) {
      synth.resume();
      isPaused = false;
      return;
    }
    synth.cancel();
    chunks = getReadableChunks();
    idx = 0;
    isPaused = false;
    if (!chunks.length) {
      statusEl.textContent = "⚠️ पढ़ने के लिए टेक्स्ट नहीं मिला";
      return;
    }
    speakNext();
  });

  document.getElementById("eaPause").addEventListener("click", () => {
    if (synth.speaking && !synth.paused) {
      synth.pause();
      isPaused = true;
      statusEl.textContent = "⏸️ Pause किया गया";
    }
  });

  document.getElementById("eaStop").addEventListener("click", () => {
    synth.cancel();
    isPaused = false;
    idx = 0;
    statusEl.textContent = "⏹️ रोका गया";
  });

  window.addEventListener("beforeunload", () => synth.cancel());
})();
