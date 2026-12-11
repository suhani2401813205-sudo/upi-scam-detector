// server/services/mlClient.js
// FastAPI (ML service) ko call karne wala chhota client.
// Express (Node) -> HTTP request -> FastAPI (Python). Isse "microservice" architecture kehte hain.

// 127.0.0.1 use kiya (localhost nahi), kyunki Windows pe Node kabhi localhost ko IPv6 (::1) bana deta hai
// aur FastAPI IPv4 pe sun raha hota hai.
const ML_URL = process.env.ML_SERVICE_URL || "http://127.0.0.1:8000";
// Free hosting pe ML service 15 min idle ke baad so jaati hai aur jagne mein ~1 minute lagta hai.
// Isliye timeout lamba rakha hai (70 sec), warna pehli request hamesha fail hoti.
const TIMEOUT_MS = 70000;

async function analyzeText(text) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    // Node 18+ mein fetch built-in hota hai, alag package nahi chahiye
    const res = await fetch(`${ML_URL}/predict`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
      signal: controller.signal,
    });

    if (!res.ok) {
      const err = new Error(`ML service responded ${res.status}`);
      err.code = "ML_BAD_RESPONSE";
      err.status = res.status;
      throw err;
    }
    return await res.json();
  } catch (e) {
    if (e.code === "ML_BAD_RESPONSE") throw e;
    if (e.name === "AbortError") {
      const err = new Error("ML service timed out");
      err.code = "ML_TIMEOUT";
      throw err;
    }
    const err = new Error("ML service is unreachable");
    err.code = "ML_DOWN";
    throw err;
  } finally {
    clearTimeout(timer); // timer saaf karo
  }
}

// ML service ko chupchap jagane ke liye (jawab ka intezaar nahi karte, galti ko ignore karte hain)
function warmUpML() {
  fetch(`${ML_URL}/`, { signal: AbortSignal.timeout(90000) }).catch(() => {});
}

module.exports = { analyzeText, warmUpML };
