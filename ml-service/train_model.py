# ml-service/train_model.py
# Day 4: ML baseline model (TF-IDF + Logistic Regression)
#
# Ye script:
#   1. train.csv / test.csv padhta hai (build_dataset.py ne banayi thi)
#   2. Model train karta hai (word + character n-grams, taaki Hinglish/Marathi bhi chale)
#   3. Overall score + SOURCE-WISE score + tumhare 80 samples ka cross-validation score dikhata hai
#   4. Model ko models/scam_model.joblib mein save karta hai (main.py isse use karega)
#
# Chalao (ml-service folder se):  python train_model.py

import json
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import classification_report, confusion_matrix, precision_recall_fscore_support
from sklearn.model_selection import StratifiedKFold
from sklearn.pipeline import FeatureUnion, Pipeline

SEED = 42
MINE_WEIGHT = 3.0   # tumhare hand-written samples ko 3x importance (kyunki wo kam hain aur sabse real hain)
                    # Experiment: isko 1.0 karke dobara chalao aur score ka farak dekho
MODEL_PATH = Path("models/scam_model.joblib")
METRICS_PATH = Path("models/metrics.json")


# ------------------------------------------------------------------
# 1. MODEL BANANE WALA FUNCTION
# ------------------------------------------------------------------
def make_pipeline() -> Pipeline:
    """
    Text -> numbers (TF-IDF) -> Logistic Regression.

    TF-IDF kya hai? Har word/akshar-group ko ek number deta hai:
    jo word kisi message mein zyada aaye par poore data mein kam, uska number bada.
    ("kyc" aur "urgent" ka number bada, "the" ya "hai" ka chhota.)

    Do tarah ke features jode hain:
      - word  : poore words aur 2-word jodi ("account block")
      - char  : 2 se 5 akshar ke tukde. Ye spelling variations ("bhejein" / "bhejo") aur
                Marathi (Devanagari) text ke liye zaroori hai, kyunki default word split
                Devanagari ki matras pe words tod deta hai.
    """
    word = TfidfVectorizer(
        token_pattern=r"[^\s.,:;!?()\[\]\"'/]+",  # space aur punctuation pe todo (Devanagari safe)
        ngram_range=(1, 2),
        min_df=2,            # kam se kam 2 messages mein aaye tabhi word ginna
        sublinear_tf=True,
    )
    char = TfidfVectorizer(
        analyzer="char_wb",
        ngram_range=(2, 5),
        min_df=3,
        sublinear_tf=True,
        max_features=60000,
    )
    features = FeatureUnion([("word", word), ("char", char)])

    # class_weight="balanced": scam kam hain (~18%), toh unki galti ko zyada sazaa do,
    # warna model "sab safe" bolke bhi 82% accuracy le leta
    clf = LogisticRegression(class_weight="balanced", max_iter=2000, C=3.0, random_state=SEED)
    return Pipeline([("features", features), ("clf", clf)])


def sample_weights(df: pd.DataFrame) -> np.ndarray:
    """Apne samples (source == mine) ko zyada weight, baaki ko 1."""
    return np.where(df["source"] == "mine", MINE_WEIGHT, 1.0)


def fit_model(df: pd.DataFrame) -> Pipeline:
    model = make_pipeline()
    # "clf__sample_weight" = pipeline ke 'clf' step ko sample_weight bhejna
    model.fit(df["clean_text"], df["target"], clf__sample_weight=sample_weights(df))
    return model


def scam_prf(y_true, y_pred):
    """Scam class (1) ka precision, recall, F1."""
    p, r, f, _ = precision_recall_fscore_support(y_true, y_pred, labels=[1], zero_division=0)
    return p[0], r[0], f[0]


def table_by(df: pd.DataFrame, col: str, pred_col: str) -> pd.DataFrame:
    """Kisi column (source / lang) ke hisaab se scam-class score table."""
    rows = []
    for key, g in df.groupby(col):
        p, r, f = scam_prf(g["target"], g[pred_col])
        rows.append({col: key, "n": len(g), "scam_n": int(g["target"].sum()),
                     "precision": round(p, 3), "recall": round(r, 3), "f1": round(f, 3)})
    return pd.DataFrame(rows)


# ------------------------------------------------------------------
# 2. DATA LOAD
# ------------------------------------------------------------------
train = pd.read_csv("data/train.csv")
test = pd.read_csv("data/test.csv")
print(f"Train: {len(train)} | Test: {len(test)}")

# ------------------------------------------------------------------
# 3. TRAIN + TEST EVALUATION
# ------------------------------------------------------------------
model = fit_model(train)
test = test.copy()
test["prob"] = model.predict_proba(test["clean_text"])[:, 1]   # scam hone ki probability
test["pred"] = (test["prob"] >= 0.5).astype(int)

print("\n================ OVERALL (test set) ================")
print(classification_report(test["target"], test["pred"], target_names=["safe", "scam"], digits=3))
print("Confusion matrix (rows = asli, cols = predicted) [safe, scam]:")
print(confusion_matrix(test["target"], test["pred"]))

print("\n================ SOURCE-WISE (scam class) ================")
print(table_by(test, "source", "pred").to_string(index=False))
print("Dhyan: 'clove' synthetic hai, uska score jhootha tasalli de sakta hai.")

# ------------------------------------------------------------------
# 4. TUMHARE SAMPLES PE ASLI TEST (cross-validation)
# Test set mein tumhare sirf ~16 samples hain, isliye score noisy hai.
# Yahan 5-fold CV: tumhare 80 samples ko 5 hisson mein baanto; har baar 1 hissa chhupa ke
# (baaki sab pe train karke) usi pe test karo. Is tarah saare 80 par fair score milta hai.
# ------------------------------------------------------------------
all_df = pd.concat([train, test.drop(columns=["prob", "pred"])], ignore_index=True)
mine = all_df[all_df["source"] == "mine"].reset_index(drop=True)
others = all_df[all_df["source"] != "mine"]

skf = StratifiedKFold(n_splits=5, shuffle=True, random_state=SEED)
mine["pred"] = 0
for tr_idx, te_idx in skf.split(mine, mine["target"]):
    fold_train = pd.concat([others, mine.iloc[tr_idx]], ignore_index=True)
    fold_model = fit_model(fold_train)
    mine.loc[te_idx, "pred"] = fold_model.predict(mine.loc[te_idx, "clean_text"])

print("\n================ TUMHARE 80 SAMPLES (5-fold CV) ================")
print(table_by(mine, "lang", "pred").to_string(index=False))
p, r, f = scam_prf(mine["target"], mine["pred"])
print(f"Overall (mine): precision={p:.3f} recall={r:.3f} f1={f:.3f}")
print("Caveat: mere likhe samples ek jaise patterns follow karte hain, isliye ye score thoda optimistic hoga.")

# ------------------------------------------------------------------
# 5. ERROR ANALYSIS: model kahan galat hai?
# ------------------------------------------------------------------
print("\n================ GALAT PREDICTIONS (tumhare samples, CV) ================")
wrong_mine = mine[mine["target"] != mine["pred"]]
if wrong_mine.empty:
    print("Koi galti nahi")
for _, row in wrong_mine.head(10).iterrows():
    kind = "MISSED SCAM (false negative)" if row["target"] == 1 else "FALSE ALARM (false positive)"
    print(f"[{kind}] ({row['lang']}) {row['text'][:110]}")

print("\n================ MISSED SCAMS (test set, sabse badi galtiyan) ================")
missed = test[(test["target"] == 1) & (test["pred"] == 0)].sort_values("prob").head(5)
for _, row in missed.iterrows():
    print(f"[p={row['prob']:.2f}] ({row['source']}) {row['text'][:110]}")

# ------------------------------------------------------------------
# 6. TOP WORDS: model ne kya seekha? (Day 5 ki explainability yahin se banegi)
# Logistic Regression ke coefficients: positive = scam ki taraf, negative = safe ki taraf
# ------------------------------------------------------------------
names = model.named_steps["features"].get_feature_names_out()
coefs = model.named_steps["clf"].coef_[0]
word_idx = [i for i, n in enumerate(names) if n.startswith("word__")]
order = sorted(word_idx, key=lambda i: coefs[i])
print("\n================ TOP SCAM WORDS ================")
print(", ".join(names[i].replace("word__", "") for i in order[::-1][:20]))
print("\n================ TOP SAFE WORDS ================")
print(", ".join(names[i].replace("word__", "") for i in order[:20]))

# ------------------------------------------------------------------
# 7. SAVE: model aur metrics
# ------------------------------------------------------------------
# Final model ko train + test dono pe dobara train karte hain (zyada data = behtar model)
# Pehle ki scores upar wale (sirf-train) model ki hain, wahi sahi evaluation hai.
final_model = fit_model(all_df)
MODEL_PATH.parent.mkdir(exist_ok=True)
joblib.dump(final_model, MODEL_PATH)

tp, tr_, tf = scam_prf(test["target"], test["pred"])
metrics = {
    "test_scam_precision": round(tp, 3), "test_scam_recall": round(tr_, 3), "test_scam_f1": round(tf, 3),
    "mine_cv_scam_precision": round(p, 3), "mine_cv_scam_recall": round(r, 3), "mine_cv_scam_f1": round(f, 3),
    "mine_weight": MINE_WEIGHT, "train_rows": int(len(train)), "test_rows": int(len(test)),
}
METRICS_PATH.write_text(json.dumps(metrics, indent=2))
print(f"\nModel saved: {MODEL_PATH}")
print(f"Metrics saved: {METRICS_PATH}")
