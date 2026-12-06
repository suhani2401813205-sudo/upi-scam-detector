# ml-service/text_utils.py
# Text cleaning ka EK hi function, jo teeno jagah use hoga:
#   build_dataset.py (training data), train_model.py, aur main.py (live predictions)
# Rule: training aur prediction mein cleaning EXACTLY same honi chahiye, warna model ko
# alag type ka text milega aur accuracy gir jaayegi. Isliye ek hi jagah rakha hai.
import re


def clean_text(t: str) -> str:
    t = str(t).lower()
    # Link ko ek token banao: model ko "yahan link hai" ka signal mile, exact URL ka nahi
    t = re.sub(r"(https?://\S+|www\.\S+|bit\.ly/\S+|t\.me/\S+|wa\.me/\S+)", " urltoken ", t)
    # Bina http wale fake domains bhi pakdo, jaise kyc-update.in, bijli-kyc.co.in
    t = re.sub(r"\b[\w-]+(\.[\w-]+)*\.(in|com|co|net|live|xyz|info|top|club)\b(/\S*)?", " urltoken ", t)
    # Lambe numbers (phone, ref no) ko token banao
    t = re.sub(r"\d{6,}", " longnumtoken ", t)
    # Extra spaces hatao
    t = re.sub(r"\s+", " ", t).strip()
    return t
