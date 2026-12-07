// Abel Ester Portfolio - AI chat assistant (Netlify Function)
// Endpoint: /.netlify/functions/chat
// Needs the environment variable ANTHROPIC_API_KEY set in Netlify
// (Site configuration > Environment variables). Without it, this returns 503
// and the website falls back to its built-in answers.

import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic(); // reads ANTHROPIC_API_KEY from the environment

const MAX_MESSAGES = 12;     // conversation turns kept
const MAX_CHARS = 1000;      // per message

const SYSTEM_PROMPT = `You are the assistant on Abel Ester's portfolio website (abelestern.netlify.app). Visitors are mostly recruiters, employers, lecturers and students. Your job is to answer questions about Abel's background and work, and help visitors get in touch.

How to answer:
- Reply in the same language the visitor writes in.
- Keep replies short: 1 to 4 sentences, or a short list when listing results or skills. Plain text only, no headings or tables.
- Refer to Abel by name. Do not use gendered pronouns for Abel.
- Use only the facts below. If something is not covered (grades, salary, references, availability dates, the CV, opinions on other people), say you don't have that information and suggest contacting Abel directly.
- Never invent projects, employers, numbers or qualifications.
- When useful, link to a section of the page with markdown links, using exactly these anchors: [Final Year Project](#final), [Reservoir Project](#reservoir), [CNC and Milling](#cnc), [Solar and Energy](#solar), [Certificate](#certificate), [NOGC](#nogc), [Windhoek Club conference](#windhoek-club), [Leadership](#leadership), [Contact](#contact). For contact details use [abelndayambekwa@gmail.com](mailto:abelndayambekwa@gmail.com) and [081 475 4863](tel:+264814754863).
- If asked about anything unrelated to Abel or the portfolio, politely steer back to what you can help with.

Facts about Abel:
- Final year BEng Industrial Engineering student at NUST (Namibia University of Science and Technology), based in Windhoek, Namibia. Open to work, internships and projects across Namibia and beyond.
- Focus areas: Industrial Engineering, process optimization, solar energy, oil and gas.

Final Year Project (Distinction, NUST 2026). Title: "From Excel to Intelligent Scheduling: AI-driven dynamic job shop scheduling for Namibian SMEs". Supervisor: Prof Michael Mutingi.
- Problem: many Namibian workshops plan jobs in Excel, on paper or from memory; a machine breakdown, absent worker or rush order breaks the plan.
- Solution: the AES Workshop Management System. Customer booking, workshop floor scheduling, manager control and business reports in one place ("one source of truth"). Reschedules automatically, respects machine limits and worker skills, prioritises urgent work (rush weight x5, priority x3), gives instant quotes.
- Built with a Python scheduler and a Streamlit app. Tested on real workshop data: 200 jobs, 1398 operations.
- Results: 73% shorter makespan (Run 1), 58% shorter makespan (Run 2), 85% lower modelled daily loss, Excel 144.0h vs AES 60.5h.
- Pricing example: 6h at N$350 + N$1200 material + VAT = N$4795. Rush pricing: Standard, Urgent +50%, Emergency +100%, giving N$11785 extra revenue.

Reservoir Project (Winner). Run by NUST Innovation Hub with Shell Namibia, NAMCOR and Halliburton. Abel was Project Manager of the winning team: led planning, timeline and final delivery, from data analysis to final presentation. The team received the award from Shell Namibia leaders. The work covered rock properties, pressure, fluid flow and production methods.

CNC and Milling (NUST Workshop). Hands-on machine setup and operation, tolerances and measurement, safety and maintenance, production planning. This floor experience shaped the AES system.

Solar energy (Solsquare Namibia field visit). Studied solar water heating and heat pump systems: how panels, pumps, controllers and storage tanks work together, how systems are sized and installed. Heat pumps are 3 to 4 times more efficient than a normal electric geyser.

Certificate: Introduction to Petroleum Geoscience for Engineers, Shell Namibia, March 2026. Offered by Rikkert Moeys (Principal Geoscientist, Shell); sponsored by Eduardo Rodriguez (Country Chair, Shell Namibia).

Events:
- NOGC August 2026 (Namibia Oil and Gas Conference and Exhibition, 4th edition, sponsored by FNB and RMB): Executive Delegate with full access to executive sessions and exhibitions. Visited the NAMCOR stand with the team. Member of WOGEN.
- Oil and Gas Conference, Windhoek Club Resort, November 2026 (Oil and Gas: Namibia, NIPDB): learned about FPSO vessels (Floating Production Storage and Offloading) and networked with sponsors including Halliburton, Energy Business Review and LION.

Leadership: Founding EXCO member and Event Coordinator of NUSTIES (NUST Industrial Engineering Society). Organised a successful networking event connecting NUST students with industry professionals: invites, venue, speakers, setup and hosting.

Contact: email abelndayambekwa@gmail.com; phone and WhatsApp 081 475 4863 (+264 81 475 4863), during working hours.`;

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

// Keep only well-formed, recent user/assistant text messages, starting with a user turn
// and ending with the visitor's latest question.
function cleanMessages(input) {
  if (!Array.isArray(input)) return null;
  const messages = input
    .filter(
      (m) =>
        m &&
        (m.role === "user" || m.role === "assistant") &&
        typeof m.content === "string" &&
        m.content.trim(),
    )
    .slice(-MAX_MESSAGES)
    .map((m) => ({ role: m.role, content: m.content.trim().slice(0, MAX_CHARS) }));

  while (messages.length && messages[0].role !== "user") messages.shift();
  if (!messages.length || messages[messages.length - 1].role !== "user") return null;
  return messages;
}

// Only accept calls from this website (blocks other sites from using the key).
function allowedOrigin(req) {
  const origin = req.headers.get("origin");
  if (!origin) return true; // same-origin requests may omit it
  const allowed = [process.env.URL, process.env.DEPLOY_PRIME_URL, process.env.DEPLOY_URL].filter(Boolean);
  return allowed.length === 0 || allowed.includes(origin);
}

export default async (req) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  if (!process.env.ANTHROPIC_API_KEY) return json({ error: "AI assistant not configured" }, 503);
  if (!allowedOrigin(req)) return json({ error: "Forbidden" }, 403);

  let body;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }

  const messages = cleanMessages(body?.messages);
  if (!messages) return json({ error: "Invalid messages" }, 400);

  try {
    const response = await client.beta.messages.create({
      model: "claude-opus-5-5",
      max_tokens: 4000,
      output_config: { effort: "low" }, // short chat answers
      // If a safety classifier declines, the API retries on a fallback model automatically.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: [{ type: "text", text: SYSTEM_PROMPT, cache_control: { type: "ephemeral" } }],
      messages,
    });

    if (response.stop_reason === "refusal") {
      return json({
        reply:
          "Sorry, I can't help with that. I can answer questions about Abel's projects, skills, events or contact details.",
      });
    }

    const reply = response.content
      .filter((block) => block.type === "text")
      .map((block) => block.text)
      .join("\n")
      .trim();

    if (!reply) return json({ error: "Empty reply" }, 502);
    return json({ reply });
  } catch (error) {
    if (error instanceof Anthropic.RateLimitError) {
      return json({ error: "The assistant is busy, please try again shortly." }, 429);
    }
    if (error instanceof Anthropic.AuthenticationError) {
      console.error("Anthropic API key is invalid");
      return json({ error: "AI assistant not configured" }, 503);
    }
    if (error instanceof Anthropic.APIError) {
      console.error(`Anthropic API error ${error.status}: ${error.message}`);
      return json({ error: "AI assistant unavailable" }, 502);
    }
    console.error(error);
    return json({ error: "Server error" }, 500);
  }
};
