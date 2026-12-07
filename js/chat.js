/* Abel Ester Portfolio - chat assistant
   - Tries the AI assistant (Netlify Function at /.netlify/functions/chat).
   - If that is not available (site opened locally, no API key, offline),
     it answers from the built-in knowledge below, so the chat always works. */

(function () {
  "use strict";

  var ENDPOINT = "/.netlify/functions/chat";
  var MAX_HISTORY = 12; // messages sent to the AI (keeps cost low)

  /* ---------- Built-in answers (used when AI is not available) ---------- */
  var CONTACT = "Email: [abelndayambekwa@gmail.com](mailto:abelndayambekwa@gmail.com)\nPhone / WhatsApp: [081 475 4863](tel:+264814754863)";

  var KNOWLEDGE = [
    {
      keys: ["hello", "hi", "hey", "good morning", "good afternoon", "ola", "olá", "bom dia", "boa tarde"],
      answer: "Hello! I can tell you about Abel's projects, experience, certificate, events and how to get in touch. What would you like to know?"
    },
    {
      keys: ["final year", "aes", "schedul", "workshop management", "thesis", "dissertation", "projeto final", "python", "streamlit", "excel", "ai"],
      answer: "Abel's Final Year Project (Distinction, NUST 2026) is the AES Workshop Management System: AI-driven scheduling for Namibian SMEs, with booking, scheduling, manager control, reports and instant quotes. Supervisor: Prof Michael Mutingi.\nSee [Final Year Project](#final)."
    },
    {
      keys: ["result", "results", "outcome", "achieve", "number", "makespan", "impact", "save", "percent", "%", "resultado"],
      answer: "Tested on 200 jobs and 1398 operations:\n- 73% shorter makespan (Run 1)\n- 58% shorter makespan (Run 2)\n- 85% lower modelled daily loss\n- Excel 144.0h to AES 60.5h\nSee [the results](#final)."
    },
    {
      keys: ["reservoir", "shell", "namcor", "halliburton", "win", "won", "award", "prize", "competition", "prémio", "premio"],
      answer: "Abel was Project Manager of the winning team in the Reservoir Project, run by NUST Innovation Hub with Shell Namibia, NAMCOR and Halliburton. Abel led the planning, timeline and final delivery.\nSee [Reservoir Project](#reservoir)."
    },
    {
      keys: ["cnc", "milling", "machin", "manufactur", "hands-on", "hands on", "practical", "oficina"],
      answer: "Abel has hands-on CNC and milling experience at the NUST workshop: machine setup and operation, tolerances and measurement, safety and maintenance, and production planning.\nSee [CNC and Milling](#cnc)."
    },
    {
      keys: ["solar", "energy", "renewable", "heat pump", "solsquare", "energia"],
      answer: "At Solsquare Namibia, Abel studied solar water heating and heat pump systems, which are 3 to 4 times more efficient than a normal electric geyser.\nSee [Solar and Energy](#solar)."
    },
    {
      keys: ["certificate", "certification", "course", "geoscience", "petroleum", "training", "certificado"],
      answer: "Abel holds the Shell Namibia certificate Introduction to Petroleum Geoscience for Engineers (March 2026), offered by Rikkert Moeys, Principal Geoscientist at Shell.\nSee [Certificate](#certificate)."
    },
    {
      keys: ["nogc", "conference", "event", "oil and gas", "oil", "gas", "delegate", "fpso", "nipdb", "windhoek club", "conferência", "conferencia"],
      answer: "Abel attended NOGC August 2026 as an Executive Delegate, and the Oil and Gas Conference at Windhoek Club Resort (NIPDB, November 2026).\nSee [Industry Events](#events)."
    },
    {
      keys: ["nusties", "leader", "society", "exco", "club", "volunteer", "coordinator", "liderança", "lideranca"],
      answer: "Abel is a founding EXCO member and Event Coordinator of NUSTIES, the NUST Industrial Engineering Society, and organised a successful networking event connecting students with industry.\nSee [Leadership](#leadership)."
    },
    {
      keys: ["skill", "strength", "good at", "competenc", "tool", "software", "competência", "competencia"],
      answer: "Key skills: production scheduling and process optimization, Python and Streamlit, data analysis, CNC and milling, project management, and event leadership.\nSee [Projects](#projects) and [Experience](#experience)."
    },
    {
      keys: ["study", "student", "degree", "nust", "university", "education", "beng", "curso", "universidade"],
      answer: "Abel is a final year BEng Industrial Engineering student at NUST (Namibia University of Science and Technology)."
    },
    {
      keys: ["contact", "email", "phone", "call", "whatsapp", "reach", "hire", "interview", "job", "internship", "work with", "contacto", "contato", "telefone"],
      answer: "Abel is open to work, internships and projects.\n" + CONTACT + "\nOr go to [Contact](#contact)."
    },
    {
      keys: ["where", "location", "based", "live", "relocat", "onde", "windhoek", "namibia"],
      answer: "Abel is based in Windhoek, Namibia, and open to work across Namibia and beyond."
    },
    {
      keys: ["cv", "resume", "résumé", "currículo", "curriculo"],
      answer: "The CV is not on the website yet. You can request it directly:\n" + CONTACT
    }
  ];

  var FALLBACK = "I am not sure about that one. I can help with Abel's projects, skills, certificate, events or contact details. For anything else, please reach out directly:\n" + CONTACT;

  var SUGGESTIONS = ["Final year project", "Key results", "Skills", "How to contact Abel?"];

  var WELCOME = "Hi! I'm Abel's assistant. Ask me about Abel's projects, experience, skills or how to get in touch.";

  /* ---------- State ---------- */
  var history = [];          // [{role: "user"|"assistant", content: "..."}]
  var aiAvailable = location.protocol !== "file:";
  var busy = false;

  /* ---------- Elements ---------- */
  var root, panel, launcher, closeBtn, list, form, input, sendBtn, chips;

  document.addEventListener("DOMContentLoaded", function () {
    root = document.getElementById("chat");
    if (!root) return;
    panel = document.getElementById("chatPanel");
    launcher = document.getElementById("chatLauncher");
    closeBtn = document.getElementById("chatClose");
    list = document.getElementById("chatMessages");
    form = document.getElementById("chatForm");
    input = document.getElementById("chatInput");
    sendBtn = form.querySelector("button");
    chips = document.getElementById("chatSuggestions");

    launcher.addEventListener("click", function () { toggle(); });
    closeBtn.addEventListener("click", function () { toggle(false); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !panel.hidden) toggle(false);
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      send(input.value);
    });

    // Links inside answers that point to a section close the chat on small screens
    list.addEventListener("click", function (e) {
      var a = e.target.closest("a");
      if (a && a.getAttribute("href").charAt(0) === "#" && window.innerWidth <= 600) toggle(false);
    });
  });

  function toggle(force) {
    var open = typeof force === "boolean" ? force : panel.hidden;
    panel.hidden = !open;
    root.classList.toggle("open", open);
    launcher.setAttribute("aria-expanded", String(open));
    launcher.setAttribute("aria-label", open ? "Close chat assistant" : "Open chat assistant");
    if (open) {
      if (!list.children.length) {
        addMessage("bot", WELCOME);
        renderSuggestions();
      }
      input.focus();
    } else {
      launcher.focus();
    }
  }

  function renderSuggestions() {
    chips.textContent = "";
    SUGGESTIONS.forEach(function (text) {
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = text;
      b.addEventListener("click", function () { send(text); });
      chips.appendChild(b);
    });
  }

  /* ---------- Sending ---------- */
  function send(raw) {
    var text = (raw || "").trim().slice(0, 500);
    if (!text || busy) return;

    chips.textContent = "";
    input.value = "";
    addMessage("user", text);
    history.push({ role: "user", content: text });

    busy = true;
    sendBtn.disabled = true;
    var typing = addTyping();

    getReply().then(function (reply) {
      typing.remove();
      addMessage("bot", reply);
      history.push({ role: "assistant", content: reply });
    }).finally(function () {
      busy = false;
      sendBtn.disabled = false;
      input.focus();
    });
  }

  function getReply() {
    var lastQuestion = history[history.length - 1].content;
    if (!aiAvailable) return delay(localAnswer(lastQuestion));

    return fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: history.slice(-MAX_HISTORY) })
    }).then(function (res) {
      if (res.status === 404 || res.status === 503) aiAvailable = false; // AI not set up: stop trying
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    }).then(function (data) {
      if (!data || typeof data.reply !== "string" || !data.reply.trim()) throw new Error("Empty reply");
      return data.reply.trim();
    }).catch(function () {
      return localAnswer(lastQuestion);
    });
  }

  function localAnswer(question) {
    var q = question.toLowerCase();
    var best = null;
    var bestScore = 0;
    KNOWLEDGE.forEach(function (item) {
      var score = 0;
      item.keys.forEach(function (k) {
        if (k.length <= 3) {
          // short keys must match a whole word (so "ai" does not match "email")
          if (new RegExp("(^|[^a-z])" + k.replace(/[.*+?^${}()|[\]\\%]/g, "\\$&") + "([^a-z]|$)").test(q)) score += 1;
        } else if (q.indexOf(k) !== -1) {
          score += k.length > 6 ? 2 : 1;
        }
      });
      if (score > bestScore) { bestScore = score; best = item; }
    });
    return best ? best.answer : FALLBACK;
  }

  function delay(value) {
    return new Promise(function (resolve) { setTimeout(function () { resolve(value); }, 450); });
  }

  /* ---------- Rendering ---------- */
  function addMessage(who, text) {
    var div = document.createElement("div");
    div.className = "chat-msg " + who;
    if (who === "bot") renderRichText(div, text);
    else div.textContent = text;
    list.appendChild(div);
    list.scrollTop = list.scrollHeight;
    return div;
  }

  function addTyping() {
    var div = document.createElement("div");
    div.className = "chat-msg bot chat-typing";
    div.setAttribute("aria-label", "Assistant is typing");
    div.innerHTML = "<span></span><span></span><span></span>";
    list.appendChild(div);
    list.scrollTop = list.scrollHeight;
    return div;
  }

  // Safe renderer: plain text + [label](link) for section, mailto and tel links.
  // Never uses innerHTML for message text.
  function renderRichText(el, text) {
    var clean = text.replace(/\*\*(.+?)\*\*/g, "$1");
    var re = /\[([^\]]+)\]\(([^)\s]+)\)/g;
    var last = 0;
    var m;
    while ((m = re.exec(clean)) !== null) {
      el.appendChild(document.createTextNode(clean.slice(last, m.index)));
      var href = m[2];
      if (/^(#[\w-]+|mailto:[^\s]+|tel:\+?[\d]+)$/.test(href)) {
        var a = document.createElement("a");
        a.href = href;
        a.textContent = m[1];
        el.appendChild(a);
      } else {
        el.appendChild(document.createTextNode(m[1]));
      }
      last = re.lastIndex;
    }
    el.appendChild(document.createTextNode(clean.slice(last)));
  }
})();
