# ml-service/eval_hybrid.py
# ML-only vs HYBRID (ML + rules) ka comparison, "challenge set" pe.
#
# challenge_set.csv ke 60 messages model ki training mein NAHI hain (model sirf train.csv +
# test.csv pe seekha hai), isliye ye fair test hai. Sach mein aur fair test ke liye apne
# 15-20 NAYE messages (apne SMS/WhatsApp se, personal info hata ke) is file ke neeche jodo.
#
# Chalao (ml-service folder se):  python eval_hybrid.py

import joblib
import pandas as pd
from sklearn.metrics import precision_recall_fscore_support

from scoring import analyze
from text_utils import clean_text

FLAG_AT = 50   # score >= 50 ho toh "flag" (Suspicious ka upar wala hissa ya Scam)
STRICT_AT = 70 # score >= 70 = "Scam" level

model = joblib.load("models/scam_model.joblib")
df = pd.read_csv("data/challenge_set.csv")
df["target"] = (df["label"] == "scam").astype(int)

ml_scores, hy_scores, reasons = [], [], []
for text in df["text"]:
    res = analyze(text, model, clean_text(text))
    ml_scores.append(res["ml_score"])
    hy_scores.append(res["risk_score"])
    reasons.append("; ".join(r["text"] for r in res["reasons"] if r["type"] == "risk")[:90])
df["ml"], df["hybrid"], df["why"] = ml_scores, hy_scores, reasons


def prf(y, p):
    a, b, c, _ = precision_recall_fscore_support(y, p, labels=[1], zero_division=0)
    return round(a[0], 3), round(b[0], 3), round(c[0], 3)


def report(col, thr):
    pred = (df[col] >= thr).astype(int)
    return prf(df["target"], pred)


print("================ OVERALL (60 messages) ================")
print(f"{'':28s} precision  recall  f1")
for name, col in [("ML only", "ml"), ("Hybrid (ML + rules)", "hybrid")]:
    for thr in (FLAG_AT, STRICT_AT):
        p, r, f = report(col, thr)
        print(f"{name:20s} (>= {thr})   {p:8.3f} {r:7.3f} {f:6.3f}")

print("\n================ LANGUAGE-WISE (flag at >= 50): F1 ================")
rows = []
for lang, g in df.groupby("lang"):
    ml = prf(g["target"], (g["ml"] >= FLAG_AT).astype(int))[2]
    hy = prf(g["target"], (g["hybrid"] >= FLAG_AT).astype(int))[2]
    rows.append({"lang": lang, "n": len(g), "ML_f1": ml, "Hybrid_f1": hy})
print(pd.DataFrame(rows).to_string(index=False))

print("\n================ HYBRID KI GALTIYAN (>= 50) ================")
bad = df[(df["hybrid"] >= FLAG_AT).astype(int) != df["target"]]
if bad.empty:
    print("Koi galti nahi (par ye mat bhoolna: rules aur set dono ek hi insaan ne likhe hain)")
for _, r in bad.iterrows():
    kind = "MISSED SCAM" if r["target"] == 1 else "FALSE ALARM"
    print(f"[{kind}] ml={r['ml']} hybrid={r['hybrid']} ({r['lang']}) {r['text'][:100]}")

print("\n================ ML SE HYBRID MEIN KYA BADLA ================")
fixed = df[((df["ml"] >= FLAG_AT).astype(int) != df["target"]) & ((df["hybrid"] >= FLAG_AT).astype(int) == df["target"])]
broke = df[((df["ml"] >= FLAG_AT).astype(int) == df["target"]) & ((df["hybrid"] >= FLAG_AT).astype(int) != df["target"])]
print(f"Rules ne theek kiye: {len(fixed)} | Rules ne bigade: {len(broke)}")
for _, r in fixed.head(8).iterrows():
    print(f"  FIXED  ml={r['ml']} -> hybrid={r['hybrid']} ({r['lang']}) {r['text'][:80]}")
for _, r in broke.iterrows():
    print(f"  BROKE  ml={r['ml']} -> hybrid={r['hybrid']} ({r['lang']}) {r['text'][:80]}")
