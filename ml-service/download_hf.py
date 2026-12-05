# ml-service/download_hf.py
# Hugging Face se datasets download karke CSV mein save karta hai
import os
from datasets import load_dataset

os.makedirs("data/raw", exist_ok=True)  # folder na ho toh bana do

# Dataset ke repo id (HF page ke URL se milte hain)
DATASETS = {
    "bolewara_hinglish": "bolewara/hinglish-scam-text-dataset",
    "clove_india_spam": "CloveAI/india-spam-sms",
}

for name, repo_id in DATASETS.items():
    try:
        ds = load_dataset(repo_id)  # saare splits (train/test) aa jaate hain
        for split_name, split in ds.items():
            path = f"data/raw/{name}_{split_name}.csv"
            split.to_csv(path, index=False)  # CSV mein save
            print(f"Saved {path} | rows: {len(split)}")
            print("Columns:", split.column_names)  # yeh mujhe bhejna
    except Exception as e:
        # Ek dataset fail ho toh baaki chalte rahein
        print(f"FAILED {repo_id}: {e}")