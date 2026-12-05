# ml-service/build_dataset.py
# Kaam: 3-4 sources ko merge karke ek clean train.csv + test.csv banana
#   1. Tumhare hand-written Hinglish/Marathi samples   (data/hinglish_samples.csv)
#   2. Bolewara Hinglish+English scam dataset          (data/raw/bolewara_hinglish_train.csv)
#   3. CloveAI india-spam-sms (synthetic/templated)    (data/raw/clove_india_spam_train.csv)
#   4. UCI SMS Spam (OPTIONAL, agar download ho gaya)  (data/raw/SMSSpamCollection)
#
# Chalao (ml-service folder se):  python build_dataset.py

import ast
import os
import re

import pandas as pd
from sklearn.model_selection import train_test_split

RAW = "data/raw"
SEED = 42            # random_state: har baar same split mile
CLOVE_MAX = 4000     # Clove bahut templated hai, isliye sirf itne rows lenge (warna model sirf templates ratega)


# ------------------------------------------------------------------
# 1. LOADERS: har source ko same format mein laate hain
#    columns: text, target (1 = scam, 0 = safe), source, lang
# ------------------------------------------------------------------
def load_mine():
    """Tumhare apne samples. Labels strings mein hain: scam / safe."""
    df = pd.read_csv("data/hinglish_samples.csv")
    df["target"] = (df["label"].str.strip().str.lower() == "scam").astype(int)
    df["source"] = "mine"
    return df[["text", "target", "source", "lang"]]


def load_bolewara():
    """
    Bolewara CSV mein sirf ek column 'rows' hai, jisme har cell ek dict ka string hai:
    "{'text': 'Lol u still feeling sick?', 'label': 0}"
    Isko ast.literal_eval se asli dict banate hain (eval se safe hai).
    """
    raw = pd.read_csv(f"{RAW}/bolewara_hinglish_train.csv")
    texts, labels, bad = [], [], 0
    for cell in raw["rows"]:
        try:
            d = ast.literal_eval(cell)
            texts.append(d["text"])
            labels.append(int(d["label"]))
        except Exception:
            bad += 1  # kharab row skip karo, poora script na ruke
    if bad:
        print(f"[bolewara] {bad} rows parse nahi hui, skip ki")
    df = pd.DataFrame({"text": texts, "target": labels})
    df["source"] = "bolewara"
    df["lang"] = "english_hinglish"  # isme English zyada hai, Hinglish sirf kuch rows
    return df


def load_clove():
    """Clove: columns pehle se text, label (1 = scam). Dedupe + sample karte hain."""
    df = pd.read_csv(f"{RAW}/clove_india_spam_train.csv")
    df = df.dropna(subset=["text", "label"])
    df = df.drop_duplicates(subset=["text"])
    df = df.rename(columns={"label": "target"})
    df["target"] = df["target"].astype(int)

    # Stratified sample: scam:safe ka ratio same rakhte hue CLOVE_MAX rows
    if len(df) > CLOVE_MAX:
        df, _ = train_test_split(
            df, train_size=CLOVE_MAX, random_state=SEED, stratify=df["target"]
        )
    df["source"] = "clove"
    df["lang"] = "english_india"
    return df[["text", "target", "source", "lang"]]


def load_uci():
    """UCI file optional hai. Nahi mili toh skip."""
    path = f"{RAW}/SMSSpamCollection"
    if not os.path.exists(path):
        print("[uci] file nahi mili, skip (Bolewara mein English base already hai)")
        return None
    df = pd.read_csv(path, sep="\t", names=["label", "text"], encoding="latin-1")
    df["target"] = (df["label"] == "spam").astype(int)
    df["source"] = "uci"
    df["lang"] = "english"
    return df[["text", "target", "source", "lang"]]


# ------------------------------------------------------------------
# 2. CLEANING
# ------------------------------------------------------------------
def clean_text(t: str) -> str:
    t = str(t).lower()
    # Link ko ek token banao: model ko "yahan link hai" ka signal mile, exact URL ka nahi
    t = re.sub(r"(https?://\S+|www\.\S+|bit\.ly/\S+|t\.me/\S+|wa\.me/\S+)", " urltoken ", t)
    # Bina http wale fake domains bhi pakdo, jaise kyc-update.in, bijli-kyc.co.in
    t = re.sub(r"\b[\w-]+(\.[\w-]+)*\.(in|com|co|net|live|xyz|info|top|club)\b(/\S*)?", " urltoken ", t)
    # Lambe numbers (phone, ref no, amount ke saath chipke digits) ko token banao
    t = re.sub(r"\d{6,}", " longnumtoken ", t)
    # Extra spaces hatao
    t = re.sub(r"\s+", " ", t).strip()
    return t


# ------------------------------------------------------------------
# 3. MERGE
# ------------------------------------------------------------------
parts = [load_mine(), load_bolewara(), load_clove(), load_uci()]
parts = [p for p in parts if p is not None]

# Order important hai: duplicate milne par pehla row bachta hai,
# toh tumhare apne samples ko priority milti hai.
df = pd.concat(parts, ignore_index=True)
df = df.dropna(subset=["text", "target"])
df["clean_text"] = df["text"].apply(clean_text)
df = df[df["clean_text"].str.len() > 0]

# Clean hone ke BAAD dedupe karo: isse "same message, alag number/link" wale
# near-duplicates bhi hat jaate hain, aur train/test mein leakage nahi hoti
before = len(df)
df = df.drop_duplicates(subset=["clean_text"]).reset_index(drop=True)
print(f"Dedupe: {before} -> {len(df)} rows")

df["label"] = df["target"].map({1: "scam", 0: "safe"})


# ------------------------------------------------------------------
# 4. TRAIN / TEST SPLIT
# ------------------------------------------------------------------
# Stratify source + target dono pe, taaki tumhare Hinglish/Marathi samples
# test set mein bhi aaye (warna test sirf English templates ka hota)
strat = df["source"] + "_" + df["target"].astype(str)
counts = strat.value_counts()
strat = strat.where(strat.map(counts) >= 2, "rare")  # 1 row wale groups split nahi ho paate

try:
    train, test = train_test_split(df, test_size=0.2, random_state=SEED, stratify=strat)
except ValueError:
    # Fallback: sirf scam/safe ratio pe stratify
    train, test = train_test_split(df, test_size=0.2, random_state=SEED, stratify=df["target"])

cols = ["text", "clean_text", "target", "label", "source", "lang"]
train[cols].to_csv("data/train.csv", index=False)
test[cols].to_csv("data/test.csv", index=False)


# ------------------------------------------------------------------
# 5. SUMMARY (yeh output mujhe bhejna)
# ------------------------------------------------------------------
print("\nTotal samples:", len(df))
print("\nSource x label (poora data):")
print(pd.crosstab(df["source"], df["label"]))
print("\nLanguage counts:")
print(df["lang"].value_counts())
print(f"\nTrain: {len(train)} | Test: {len(test)}")
print("\nTest set source x label:")
print(pd.crosstab(test["source"], test["label"]))