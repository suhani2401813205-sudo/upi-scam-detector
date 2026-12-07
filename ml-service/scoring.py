# ml-service/scoring.py
# ML score + rule signals ko jodke final risk score, level, reasons aur highlights banata hai.
#
# Idea (noisy-OR): har independent signal "risk" badhata hai.
#   p_final = 1 - (1 - p_ml) * (1 - p_rules)
# Jaise 2 alag guard bole "chor hai", toh chance badhta hai. Ek signal akela kam hota hai,
# lekin kai signals saath mein aaye toh score tezi se upar jaata hai.
# Safe-context (jaise "OTP share na karein") score ko neeche laata hai,
# lekin sirf tab jab koi STRONG scam signal fire nahi hua.

import re

from signals import detect

# Tunable constants: inhe badal ke experiment kar sakti ho
SAFE_REDUCTION_CAP = 0.7       # safe-context se maximum itna risk kam hoga
SUPPORT_MIN_ML = 0.35          # kamzor (supporting) signals tabhi gino jab ML bhi thoda suspicious ho
# Highlight mein ye words nahi dikhane: ya toh token hain, ya bahut common (Hinglish/English) words
IGNORE_WORDS = {
    "urltoken", "longnumtoken",
    "aapka", "aapke", "aapki", "aap", "tumhara", "tumhare", "tera", "mera", "hai", "hain", "ho", "hoon", "ka", "ke", "ki", "ko",
    "se", "pe", "par", "mein", "toh", "to", "ya", "aur", "bhi", "kya", "ye", "wo", "is", "us",
    "the", "is", "of", "at", "and", "you", "your", "to", "a", "i", "me", "my", "in", "on", "for", "it",
}


def level_from_score(score: int) -> str:
    """Risk bands (UI ke saath same): 0-30 Safe, 31-69 Suspicious, 70-100 Scam"""
    if score >= 70:
        return "Scam"
    if score >= 31:
        return "Suspicious"
    return "Safe"


def severity(weight: float) -> str:
    return "high" if weight >= 0.5 else ("medium" if weight >= 0.3 else "low")


# ------------------------------------------------------------------
# Language detection (simple heuristic, ML nahi)
# ------------------------------------------------------------------
MARATHI_MARKERS = re.compile(r"आहे|आहेत|तुमचा|तुमचे|तुमची|करा|नका|होईल|आणि|साठी|मध्ये|कृपया|तुम्ही|झाले|पाठवा")
HINDI_MARKERS = re.compile(r"है|हैं|आपका|आपके|आपकी|करें|नहीं|और|के लिए|में|कृपया|रहा|जाएगा|भेजें")
HINGLISH_WORDS = re.compile(
    r"\b(aapka|aapke|aapki|aap|hai|hain|ho|hoon|karein|kar|nahi|mein|ko|ka|ke|ki|se|pe|par|bhai|yaar|abhi|turant|"
    r"bhejein|bhejo|batayein|kal|aaj|tu|tum|mera|meri|raha|rahi|gaya|gayi|warna|toh|bhi|kya|kab|kahan)\b", re.IGNORECASE)


def detect_language(text: str) -> str:
    dev = len(re.findall(r"[\u0900-\u097F]", text))
    lat = len(re.findall(r"[A-Za-z]", text))
    if dev > lat:  # zyada Devanagari
        return "Marathi" if len(MARATHI_MARKERS.findall(text)) > len(HINDI_MARKERS.findall(text)) else "Hindi"
    if len(HINGLISH_WORDS.findall(text)) >= 2:
        return "Hinglish"
    return "English"


# ------------------------------------------------------------------
# ML se top words (explainability): kaun se words ne risk badhaya
# ------------------------------------------------------------------
def top_words(model, cleaned: str, k: int = 5) -> list:
    feats = model.named_steps["features"]
    X = feats.transform([cleaned]).tocoo()
    names = feats.get_feature_names_out()
    coefs = model.named_steps["clf"].coef_[0]
    contrib = {}
    for j, v in zip(X.col, X.data):
        n = names[j]
        if n.startswith("word__") and " " not in n:     # sirf single words
            w = n[len("word__"):]
            if w not in IGNORE_WORDS and len(w) > 1:
                contrib[w] = float(v * coefs[j])
    ranked = sorted(((c, w) for w, c in contrib.items() if c > 0.05), reverse=True)
    return [w for _, w in ranked[:k]]


# ------------------------------------------------------------------
# MAIN: poora analysis
# ------------------------------------------------------------------
def combine(p_ml: float, found: dict) -> dict:
    """p_ml (0 se 1) + rule signals -> final probability aur rule/safe breakdown."""
    risk, safe = found["risk"], found["safe"]

    # Kamzor signals tabhi gino jab koi normal signal ho ya ML thoda suspicious ho
    has_main = any(not s["supporting"] for s in risk)
    counted = [s for s in risk if (not s["supporting"]) or has_main or p_ml >= SUPPORT_MIN_ML]

    p_rules = 1.0
    for s in counted:
        p_rules *= (1.0 - s["weight"])
    p_rules = 1.0 - p_rules

    p = 1.0 - (1.0 - p_ml) * (1.0 - p_rules)

    strong_fired = any(s["strong"] for s in counted)
    reduction = 0.0
    if safe and not strong_fired:
        keep = 1.0
        for s in safe:
            keep *= (1.0 - s["strength"])
        reduction = min(SAFE_REDUCTION_CAP, 1.0 - keep)
        p = p * (1.0 - reduction)

    return {"p": p, "p_rules": p_rules, "reduction": reduction, "counted": counted}


def analyze(text: str, model, cleaned: str) -> dict:
    p_ml = float(model.predict_proba([cleaned])[0][1])
    found = detect(text)
    res = combine(p_ml, found)

    score = round(res["p"] * 100)
    level = level_from_score(score)

    reasons = []
    for s in sorted(res["counted"], key=lambda s: -s["weight"]):
        reasons.append({"type": "risk", "text": s["label"], "severity": severity(s["weight"])})
    if p_ml >= 0.6:
        reasons.append({"type": "risk", "text": "Wording is very similar to known scam messages",
                        "severity": "high" if p_ml >= 0.85 else "medium"})
    if res["reduction"] > 0:
        for s in found["safe"]:
            reasons.append({"type": "safe", "text": s["label"], "severity": "low"})
    if not reasons and level == "Safe":
        reasons.append({"type": "safe", "text": "No common scam patterns found", "severity": "low"})

    # Highlights: rules ke matched phrases + ML ke top words (UI mein inhe highlight karenge)
    highlights = []
    for s in res["counted"]:
        ev = s.get("evidence")
        # Lamba (30+ akshar) match highlight ke liye kharab dikhta hai (beech se kata hua), isliye chhode
        if ev and len(ev) <= 30 and ev not in highlights:
            highlights.append(ev)
    if p_ml >= 0.5:
        for w in top_words(model, cleaned):
            if re.search(re.escape(w), text, re.IGNORECASE) and w not in highlights:
                highlights.append(w)

    return {
        "risk_score": score,
        "level": level,
        "probability": round(res["p"], 4),
        "ml_score": round(p_ml * 100),
        "rules_score": round(res["p_rules"] * 100),
        "language": detect_language(text),
        "reasons": reasons,
        "highlights": highlights[:8],
    }