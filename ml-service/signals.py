# ml-service/signals.py
# Rule-based signals: ML model ke saath milke kaam karte hain (hybrid approach).
#
# Kyun chahiye? ML sirf wahi pakadta hai jo usne training mein dekha. Kuch scam ke "patterns"
# (arrest ki dhamki, OTP maangna, fee bhejna, fake link) itne clear hain ki unhe seedha rules
# se pakad sakte hain, chahe language Hindi ho, Marathi ho ya Hinglish. Aur har rule ek
# "reason" bhi banta hai, jo user ko dikhta hai (explainability).
#
# Teen tarah ke signals:
#   1. RISK signals    : scam ki taraf (weight = kitna strong signal, 0 se 1)
#   2. SAFE signals    : genuine message ki taraf (jaise "OTP kisi ko share na karein")
#   3. URL signals     : link ka analysis (fake bank/gov domain, shortener, suspicious TLD)

import re
from urllib.parse import urlparse

F = re.IGNORECASE | re.UNICODE


def rx(pattern: str) -> re.Pattern:
    return re.compile(pattern, F)


# ------------------------------------------------------------------
# Negation: "OTP share KARO" scam hai, par "OTP share NA karein" genuine warning hai.
# Isliye OTP-request match hone par dekhte hain ki beech mein koi "na/never/mat/नका" to nahi.
# ------------------------------------------------------------------
NEGATION = rx(r"\b(do not|don't|dont|never|na|mat|nahi|nahin|kabhi)\b|नका|नको|नहीं|नही|मत|न करें|ना करें|न बताएं|साझा न|कधीही|कधीच")

# ------------------------------------------------------------------
# 1. RISK SIGNALS
# Har entry: code, label (user ko dikhega), weight, strong, supporting, regex
#   strong     = ye fire ho toh "safe context" wali kami (reduction) nahi lagegi
#   supporting = kamzor signal (jaise urgency): akele kuch nahi, doosre signal ke saath hi gino
# ------------------------------------------------------------------
RISK_RULES = [
    dict(code="threat_arrest", label="Threatens arrest, warrant or police/legal action",
         weight=0.65, strong=True, supporting=False, pattern=rx(
        r"\b(arrest(ed)?|warrant|giraft(aar|ari)|money laundering|digital arrest|jail|court notice|"
        r"illegal (parcel|activity|transaction|goods)|drugs?|narcotics|police (case|complaint)|crime branch)\b"
        r"|अटक|गिरफ़?्?तार|गिरफ्तारी|वारंट|वारण्ट|पोलिस कारवाई|पोलिस तक्रार|बेकायदेशीर|अवैध|गुन्हा|मनी लॉन्ड्रिंग|मनी लाँडरिंग"
        r"|(case|केस|मामला|खटला).{0,12}(darj|दर्ज|registered|filed|दाखल|नोंद)|fir (darj|hogi|register)")),

    dict(code="secrecy", label="Tells you to keep it secret from family/others",
         weight=0.5, strong=True, supporting=False, pattern=rx(
        r"(kisi ko|kisiko|doosre ko|anyone|anybody).{0,25}(batana mat|mat batana|mat batao|nahi batana|na batana)"
        r"|(do not|don't|never) tell|keep.{0,15}(secret|confidential)|kisi se baat mat|"
        r"किसी को.{0,15}(मत|न) ?बता|कोणालाही? सांगू नका|कोणाला.{0,10}सांगू नका|गुपित")),

    dict(code="otp_request", label="Asks you to send/share OTP, PIN, CVV or card details",
         weight=0.6, strong=True, supporting=False, pattern=None),  # special handling (negation check)

    dict(code="payment_demand", label="Demands a fee or payment before giving anything",
         weight=0.55, strong=True, supporting=False, pattern=rx(
        r"((processing|registration|delivery|approval|clearance|activation|release|handling|verification|claim|joining)\s*(fee|fees|charge|charges)"
        r"|(प्रोसेसिंग|नोंदणी|रजिस्ट्रेशन|पंजीकरण|क्लिअरन्स)\s*(फी|फीस|शुल्क)"
        r"|(fee|फी|फीस|शुल्क)\s*.{0,15}(bhej|pay|transfer|भरा|भेज|जमा|पाठवा)"
        r"|(pay|transfer|bhej\w*|deposit|send)\s*(rs\.?|inr|₹)\s*[\d,]+"
        r"|(rs\.?|₹)\s*[\d,]+.{0,20}(transfer|bhej\w*|pay now|भरा|भेजें|भेजिए|पाठवा|जमा करें|ट्रांसफर)"
        r"|(wapas|वापस|परत).{0,6}(bhej|भेज|पाठव))")),

    dict(code="prize", label="Claims you won a lottery/prize you never entered",
         weight=0.55, strong=True, supporting=False, pattern=rx(
        r"\b(lottery|lucky draw|kbc|jackpot|free iphone|gift voucher)\b|\byou('ve| have)? won\b.{0,30}(rs|₹|inr|lakh|crore|prize|lottery|iphone|cash|voucher|gift)"
        r"|aapne.{0,35}(jeet|jeeti|jita|jite)|लॉटरी|जिंकली|जिंकले|बक्षीस|इनाम|जीता है|जीती है|लकी ड्रा")),

    dict(code="job_scheme", label="Promises easy daily income / work-from-home earnings",
         weight=0.5, strong=True, supporting=False, pattern=rx(
        r"work from home|part[- ]?time job|ghar baithe|घर बैठे|घरबसल्या|घरून काम|daily (earn|income)|"
        r"roz.{0,15}kam(a|ay)|रोज.{0,10}(कमवा|कमाएं|कमाएँ)|"
        r"earn (up to |upto )?(rs\.?|₹)?\s*[\d,]+.{0,20}(daily|per day|weekly|a week|per week|roz)|"
        r"youtube videos? like|rating products|like karo")),

    dict(code="investment", label="Promises guaranteed returns / doubling money",
         weight=0.5, strong=True, supporting=False, pattern=rx(
        r"guaranteed (return|profit)|(paisa|money|paise) double|double (your )?(money|paisa)|"
        r"invest.{0,40}(double|guarantee|profit)|crypto.{0,40}(invest|double|profit)|trading group")),

    dict(code="kyc_block", label="Threatens to block account/service unless you act",
         weight=0.45, strong=True, supporting=False, pattern=rx(
        r"\bkyc\b.{0,60}(expire|expired|update|verify|pending|incomplete|adhura|अपडेट|अपूर्ण|बंद|block)|"
        r"(account|khata|खाते|खात|खाता).{0,40}(block|band ho|freeze|frozen|suspend|बंद होईल|बंद हो जाएगा|बंद हो जाएगी|गोठवले|ब्लॉक|suspended)|"
        r"(sim|connection|atm|card|number|सिम|सीम|कनेक्शन|कार्ड|नंबर|नंबर).{0,40}(block|band ho|disconnect|reactivate|कापले|बंद होईल|बंद हो|ब्लॉक)|"
        r"(bijli|electricity|वीज|बिजली).{0,50}(kat|cut|disconnect|band|कापले|तोडले|कट|बंद)")),

    dict(code="sensitive_info", label="Asks for Aadhaar, PAN or bank details",
         weight=0.5, strong=True, supporting=False, pattern=rx(
        r"(aadhaar|aadhar|pan( card)?|bank details|bank account number|account number|card details|आधार|बँक तपशील|बैंक विवरण)"
        r".{0,45}(bhej|send|share kar|submit|batao|batayein|daalein|पाठवा|भेजें|भेजिए|द्या|बताएं)")),

    dict(code="refund_claim", label="Offers a refund/cashback/subsidy you must 'claim'",
         weight=0.45, strong=True, supporting=False, pattern=rx(
        r"(refund|cashback|subsidy|reward points?|bonus|रिफंड|कॅशबॅक|कैशबैक|सब्सिडी|सबसिडी|पॉइंट्स).{0,60}"
        r"(claim|pin|link|submit|details|bhej\w*|daal\w*|enter|click|accept|मिळवण्यासाठी|टाका|पाठवा|दर्ज|क्लिक|redeem|रिडीम)")),

    dict(code="collect_request", label="Tricks you into approving a payment request / scanning a QR to 'receive' money",
         weight=0.6, strong=True, supporting=False, pattern=rx(
        r"(scan.{0,30}qr|qr.{0,30}scan).{0,60}(receive|paisa|money|pin|मिळवा|पैसे)|collect request|"
        r"approve.{0,25}(request|collect)|request approve")),

    dict(code="callback_number", label="Pushes you to call/WhatsApp an unknown mobile number",
         weight=0.3, strong=True, supporting=False, pattern=rx(
        r"(call|contact|whatsapp|संपर्क|कॉल|कोल|sampark).{0,40}(\+?91[\s-]?)?\b[6-9]\d{9}\b|"
        r"(call|contact|whatsapp|संपर्क|कॉल|sampark).{0,40}\b[6-9]\d[xX]{8}\b|"
        r"\b[6-9]\d{9}\b.{0,30}(call|whatsapp|कॉल|संपर्क)")),

    dict(code="authority", label="Pretends to be police, CBI, TRAI, RBI or another authority",
         weight=0.2, strong=False, supporting=True, pattern=rx(
        r"\b(cbi|ed officer|police|cyber ?cell|cyber ?crime|trai|rbi|customs|income tax (officer|department)|supreme court|ncb)\b|"
        r"सीबीआई|पुलिस|पोलिस|पोलीस|सायबर|कस्टम")),

    dict(code="urgency", label="Creates false urgency (act now / within hours)",
         weight=0.2, strong=False, supporting=True, pattern=rx(
        r"\b(urgent|urgently|immediately|turant|right now|within \d+ (hours?|hrs?|minutes?|mins?)|"
        r"\d+ (ghante|ghanta|hours?) mein|aaj raat|today only|last chance|expires? today|aaj hi|final notice)\b|"
        r"आत्ताच|तातडीने|तुरंत|अभी|आज रात्री|आज रात|आज ही|आजच")),
]

OTP_REQUEST_PATTERNS = [
    rx(r"(otp|pin|पिन|ओटीपी|cvv|password|card number|card details|upi pin)\b.{0,40}"
       r"\b(bhej\w*|send|share kar(o|ein)?|share करा|शेअर करा|batayein|batao|bataye|bataiye|daalein|dalo|enter|submit|"
       r"टाका|पाठवा|बताएं|बताइए|बताएँ|बताओ|सांगा|भेजें|भेजिए|डालें|साझा करें)"),
    rx(r"\b(send|share|enter|bhej\w*|bata\w*|daal\w*)\b.{0,25}\b(otp|pin|cvv|card number)"),
    rx(r"(card number|OTP|ओटीपी)\s*(aur|and|आणि|और)\s*(otp|cvv|pin|ओटीपी).{0,25}(bhej\w*|send|पाठवा|भेज\w*)"),
]

# Text mein OTP/PIN/password ka zikr hai ya nahi (genuine "share na karein" warning ke liye zaroori)
OTP_MENTION = rx(r"otp|\bpin\b|पिन|ओटीपी|cvv|password|पासवर्ड")

# Video call + authority/threat = "digital arrest" pattern (combo signal)
VIDEO_CALL = rx(r"video call|skype|zoom|camera on|वीडियो कॉल|व्हिडिओ कॉल|कॅमेरा|कैमरा")

# ------------------------------------------------------------------
# 2. SAFE-CONTEXT SIGNALS (genuine message ki nishani). Strength s: 0 se 1
# ------------------------------------------------------------------
SAFE_RULES = [
    dict(code="warns_not_to_share", label="Warns you NOT to share your OTP/PIN (typical of genuine bank notices)",
         strength=0.5, pattern=rx(
        r"(do not|don't|never|kabhi na|kabhi nahi).{0,25}(share|tell|give|disclose|ask)|share na karein|share mat|"
        r"na batayein|mat batao|na batayen|banks? (will )?never ask|bank (kabhi|never).{0,30}(nahi|not).{0,15}(maangta|poochta|maangti|ask)|"
        r"कोणाशीही.{0,25}(करू नका|नका)|कोणालाही.{0,10}सांगू नका|कधीच.{0,15}मागत नाही|कधीही.{0,15}मागत नाही|"
        r"साझा न करें|शेयर न करें|कभी.{0,15}नहीं मांगता")),
    dict(code="official_channel", label="Points you to an official app/website/helpline",
         strength=0.3, pattern=rx(
        r"official (app|website|portal|helpline|channel)|number on the back of your card|अधिकृत|आधिकारिक|official app")),
    dict(code="txn_alert", label="Looks like a standard transaction/balance alert",
         strength=0.35, pattern=rx(
        r"(debited|credited|debit hue|credit hue|डेबिट झाले|क्रेडिट झाले|डेबिट हुए|क्रेडिट हुए|जमा झाला|जमा हुए|withdrawn)|"
        r"(a/c|acct|account)\s*(no\.?\s*)?(xx|\*{2,}|x{2})\d+|avl\.? ?bal|available balance|upi ref|ref(erence)? ?no|balance (is|rs)|"
        r"शिल्लक|बैलेंस|salary credit|salary.{0,15}(credit|जमा)")),
]

# ------------------------------------------------------------------
# 3. URL SIGNALS
# ------------------------------------------------------------------
URL_RE = re.compile(
    r"(?:https?://|www\.)[^\s<>\"']+|"
    r"\b[\w-]+(?:\.[\w-]+)*\.(?:in|com|co|net|org|live|xyz|info|top|club|online|site|click|link|app|me|ly|gl|icu|buzz|sbi)\b(?:/[^\s<>\"']*)?",
    re.IGNORECASE,
)
# Official domains: inpe aur inke subdomains safe maane jaate hain
OFFICIAL_DOMAINS = [
    "gov.in", "nic.in", "sbi.co.in", "onlinesbi.sbi", "sbi", "hdfcbank.com", "icicibank.com", "axisbank.com",
    "kotak.com", "paytm.com", "phonepe.com", "npci.org.in", "amazon.in", "amazon.com", "flipkart.com",
    "google.com", "swiggy.com", "zomato.com", "jio.com", "airtel.in", "irctc.co.in", "uidai.gov.in",
]
SHORTENERS = {"bit.ly", "tinyurl.com", "t.co", "goo.gl", "cutt.ly", "rb.gy", "is.gd", "shorturl.at", "t.me", "wa.me"}
SUSPICIOUS_TLDS = (".xyz", ".top", ".club", ".live", ".info", ".online", ".site", ".click", ".link", ".icu", ".buzz")
BRAND_WORDS = re.compile(
    r"(sbi|hdfc|icici|axis|kotak|paytm|phonepe|gpay|npci|upi|kyc|refund|gov|incometax|itd|epfo|uidai|aadhaar|aadhar|"
    r"amazon|flipkart|jio|airtel|bijli|electricity|court|police|pan|yono|reward|redeem|bank|verify|secure|fastag|recharge)", re.IGNORECASE)


def _host(url: str) -> str:
    u = url if re.match(r"https?://", url, re.I) else "http://" + url
    return (urlparse(u).hostname or "").lower().strip(".")


def _is_official(host: str) -> bool:
    return any(host == d or host.endswith("." + d) for d in OFFICIAL_DOMAINS)


def url_signals(text: str) -> list:
    """Message ke andar ke links ko check karta hai. Har suspicious link ke liye signals dega."""
    out, seen = [], set()
    for m in URL_RE.finditer(text):
        raw = m.group(0).rstrip(".,;:!?)")
        host = _host(raw)
        if not host or host in seen or "." not in host:
            continue
        seen.add(host)
        if _is_official(host):
            continue  # official domain: koi risk nahi
        if host in SHORTENERS:
            out.append(dict(code="url_shortener", label="Contains a shortened/hidden link (%s)" % host,
                            weight=0.3, strong=True, supporting=False, evidence=raw))
        elif re.fullmatch(r"\d{1,3}(\.\d{1,3}){3}", host):
            out.append(dict(code="url_ip", label="Link points to a raw IP address", weight=0.4,
                            strong=True, supporting=False, evidence=raw))
        else:
            if BRAND_WORDS.search(host):
                out.append(dict(code="url_lookalike",
                                label="Link looks like a bank/government site but is not official (%s)" % host,
                                weight=0.5, strong=True, supporting=False, evidence=raw))
            elif host.endswith(SUSPICIOUS_TLDS):
                out.append(dict(code="url_tld", label="Link uses a suspicious domain ending (%s)" % host,
                                weight=0.3, strong=True, supporting=False, evidence=raw))
            if host.endswith(SUSPICIOUS_TLDS) and BRAND_WORDS.search(host):
                out.append(dict(code="url_tld", label="Link uses a suspicious domain ending (%s)" % host,
                                weight=0.2, strong=True, supporting=False, evidence=raw))
    return out


def _snippet(m: re.Match, limit: int = 40) -> str:
    return m.group(0).strip()[:limit]


def detect(text: str) -> dict:
    """
    Text par saare rules chalata hai.
    Return: {"risk": [signals], "safe": [signals]}
    """
    risk, safe = [], []

    # --- normal risk rules ---
    for r in RISK_RULES:
        if r["pattern"] is None:
            continue
        m = r["pattern"].search(text)
        if m:
            risk.append({**{k: r[k] for k in ("code", "label", "weight", "strong", "supporting")},
                         "evidence": _snippet(m)})

    # --- OTP request (negation check ke saath) ---
    otp_hit = None
    for pat in OTP_REQUEST_PATTERNS:
        for m in pat.finditer(text):
            if not NEGATION.search(m.group(0)):   # "share NA karein" jaisa ho toh ye request nahi hai
                otp_hit = m
                break
        if otp_hit:
            break
    if otp_hit:
        spec = next(r for r in RISK_RULES if r["code"] == "otp_request")
        risk.append({**{k: spec[k] for k in ("code", "label", "weight", "strong", "supporting")},
                     "evidence": _snippet(otp_hit)})

    # --- combo: authority/threat + video call = digital arrest pattern ---
    codes = {s["code"] for s in risk}
    vm = VIDEO_CALL.search(text)
    if vm and ({"authority", "threat_arrest"} & codes):
        risk.append(dict(code="video_call_pressure", label="Forces you onto a video call (digital-arrest style)",
                         weight=0.45, strong=True, supporting=False, evidence=_snippet(vm)))

    # --- URL signals ---
    risk.extend(url_signals(text))

    # --- safe-context rules ---
    otp_context = bool(OTP_MENTION.search(text))
    for r in SAFE_RULES:
        m = r["pattern"].search(text)
        if not m:
            continue
        # "Kisi ko mat batao" jaisi warning tabhi genuine maanenge jab OTP/PIN ka context ho.
        # Warna scammer ka "kisi ko mat batana" (secrecy) bhi safe lagne lagega.
        if r["code"] == "warns_not_to_share" and not otp_context:
            continue
        safe.append(dict(code=r["code"], label=r["label"], strength=r["strength"], evidence=_snippet(m)))

    # OTP warning wale message mein "kisi ko mat batao" scam-secrecy nahi, bank ki salaah hai
    if any(s["code"] == "warns_not_to_share" for s in safe):
        risk = [s for s in risk if s["code"] != "secrecy"]

    return {"risk": risk, "safe": safe}
