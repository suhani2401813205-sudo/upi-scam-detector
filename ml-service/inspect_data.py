# ml-service/inspect_data.py
# Dono CSV ka structure dekhne ke liye (sirf padhta hai, kuch badalta nahi)
import pandas as pd

pd.set_option("display.max_colwidth", 150)  # lamba text poora dikhe

# ---------- Bolewara (nested 'rows' column) ----------
b = pd.read_csv("data/raw/bolewara_hinglish_train.csv")
print("BOLEWARA shape:", b.shape)
print("BOLEWARA columns:", b.columns.tolist())
# Pehli 2 rows ka raw content dekho (type + shuruaat ka text)
for i in range(2):
    v = b.iloc[i, 0]
    print(f"\nrow {i} type:", type(v).__name__)
    print(f"row {i} value:", str(v)[:300])

# ---------- Clove (text + label) ----------
c = pd.read_csv("data/raw/clove_india_spam_train.csv")
print("\nCLOVE shape:", c.shape)
print("CLOVE label counts:\n", c["label"].value_counts())
print("CLOVE duplicate texts:", c.duplicated("text").sum())
print("\nCLOVE sample (label 1):")
print(c[c["label"] == 1]["text"].head(5).to_string())
print("\nCLOVE sample (label 0):")
print(c[c["label"] == 0]["text"].head(5).to_string())