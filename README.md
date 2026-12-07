# UPI Scam Detector

An explainable scam and phishing detector for Indian SMS/WhatsApp messages. Paste a suspicious message or link, get a **risk score** and the **reasons** behind it, in English, Hinglish and Marathi.

> **Status:** 🚧 In active development (10-day build). See the [progress checklist](#progress) below.
> **Live demo:** _coming soon_ <!-- TODO: add Vercel link -->

<!-- TODO: add a demo GIF or screenshot here -->
<!-- ![Demo](docs/demo.gif) -->

---

## Problem Statement

India's UPI and digital payments ecosystem is growing fast, and so are scams delivered through SMS, WhatsApp and links: fake KYC updates, lottery prizes, electricity disconnection threats, and "enter your UPI PIN to receive a refund" messages. Many users, especially first-time digital users, cannot easily tell a genuine message from a fake one.

Existing solutions fall short in two ways:

1. **Language gap.** Most spam filters are built for English, while many Indian scams arrive in **Hinglish or regional languages** such as Marathi.
2. **Black-box output.** Most tools only say "spam" or "not spam" without explaining why, so users don't learn to spot scams themselves.

## Solution

A full-stack web app where a user pastes a suspicious message, link or UPI ID, and the system:

- returns a **risk score (0-100)**,
- shows **human-readable reasons** (for example: urgent language, fake KYC link, suspicious domain),
- supports **English, Hinglish and Marathi**,
- saves a per-user **history** of checks behind authentication.

## Features

| Feature | Status |
|---|---|
| User signup / login (JWT, bcrypt) | ✅ Done |
| Protected API routes | ✅ Done |
| Dataset pipeline (merge, clean, dedupe, split) | ✅ Done |
| Text classifier (TF-IDF + Logistic Regression) | ⏳ Planned |
| URL feature analysis | ⏳ Planned |
| Risk score with explanations | ⏳ Planned |
| React UI (paste box, risk meter, history) | ⏳ Planned |
| Dashboard and "report a scam" | ⏳ Planned |
| Deployment (Vercel, Render, Atlas, HF Spaces) | ⏳ Planned |

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React |
| Backend | Node.js, Express, JWT, bcrypt |
| Database | MongoDB Atlas (Mongoose) |
| ML service | Python, FastAPI, scikit-learn |
| Deployment | Vercel (frontend), Render (backend), Hugging Face Spaces or Render (ML) |

## Architecture

```
┌──────────┐      ┌────────────────┐      ┌────────────────┐
│  Client  │ ───▶ │ Express server │ ───▶ │ FastAPI (ML)   │
│  (React) │ ◀─── │ auth + history │ ◀─── │ /predict       │
└──────────┘      └───────┬────────┘      └────────────────┘
                          │
                  ┌───────▼────────┐
                  │ MongoDB Atlas  │
                  │ users, checks  │
                  └────────────────┘
```

1. The user submits a message from the React client.
2. The Express server authenticates the request (JWT) and forwards the text to the ML service.
3. The ML service returns a risk score and reasons.
4. The server stores the result in MongoDB and sends it back to the client.

## Project Structure

```
upi-scam-detector/
├── client/                  # React frontend
├── server/                  # Node + Express API
│   ├── config/db.js         # MongoDB connection
│   ├── middleware/auth.js   # JWT guard
│   ├── models/User.js
│   ├── routes/auth.js
│   └── server.js
├── ml-service/              # FastAPI + ML pipeline
│   ├── data/
│   │   └── hinglish_samples.csv   # hand-written Hinglish/Marathi samples
│   ├── download_hf.py       # downloads public datasets
│   ├── build_dataset.py     # merge, clean, dedupe, split
│   └── main.py              # FastAPI app
└── README.md
```

## API Reference

Base URL (local): `http://localhost:5000/api`

| Method | Endpoint | Auth | Description | Status |
|---|---|---|---|---|
| POST | `/auth/signup` | No | Create account, returns JWT | ✅ |
| POST | `/auth/login` | No | Login, returns JWT | ✅ |
| GET | `/auth/me` | Bearer token | Current user profile | ✅ |
| POST | `/check` | Bearer token | Analyse a message, return risk score and reasons | ⏳ |
| GET | `/history` | Bearer token | List the user's past checks | ⏳ |

**Example: signup**

```bash
curl -X POST http://localhost:5000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"name":"Asha","email":"asha@example.com","password":"secret123"}'
```

## Dataset

The model is trained on a merge of public datasets plus hand-written samples. Data is cleaned (URLs and long numbers are replaced with tokens), de-duplicated after cleaning, and split with stratification so that every source appears in both train and test.

| Source | Role | Notes |
|---|---|---|
| Hand-written Hinglish / Marathi / Indian English samples (80) | Core test for regional languages | Balanced 40 scam / 40 safe |
| [Hinglish & English Financial Scam/Fraud Text Dataset](https://huggingface.co/bolewara/hinglish-scam-text-dataset) (Anuj Bolewar) | English base and a few Hinglish samples | English part is derived from the UCI SMS Spam Collection |
| [india-spam-sms](https://huggingface.co/datasets/CloveAI/india-spam-sms) (CloveAI) | Indian bank alerts and scam templates | Appears template-generated, so it is capped at 4,000 rows to stop it dominating |
| UCI SMS Spam Collection (optional) | English baseline | Almeida, Gómez Hidalgo & Yamakami (2011), CC BY 4.0 |

**Current merged dataset:** about 6,900 messages (roughly 18% scam), 5,515 train / 1,379 test.

> Please check each dataset's own license and terms before reusing or redistributing the data.

## Getting Started

### Prerequisites

- Node.js 18+
- Python 3.10+
- A free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster (M0)

### 1. Clone

```bash
git clone https://github.com/<your-username>/upi-scam-detector.git
cd upi-scam-detector
```

### 2. Backend

```bash
cd server
npm install
```

Create `server/.env` (never commit this file):

```dotenv
PORT=5000
MONGO_URI=mongodb+srv://<user>:<password>@<cluster-address>/scamdetector?retryWrites=true&w=majority
JWT_SECRET=<a-long-random-string>
```

Generate a secret with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Start the server:

```bash
node server.js
```

### 3. ML service

```bash
cd ml-service
python -m pip install fastapi uvicorn pandas scikit-learn datasets

# Download public datasets into data/raw/
python download_hf.py

# Build train.csv and test.csv
python build_dataset.py

# Run the API
uvicorn main:app --reload --port 8000
```

Interactive docs are available at `http://localhost:8000/docs`.

## Progress

- [x] Day 1: Project setup (Express, FastAPI skeletons)
- [x] Day 2: JWT authentication with MongoDB Atlas
- [x] Day 3: Dataset collection and build pipeline
- [ ] Day 4: ML baseline (TF-IDF + Logistic Regression)
- [ ] Day 5: URL features, risk score and explanations
- [ ] Day 6: Express ↔ FastAPI integration, history in MongoDB
- [ ] Day 7: React UI
- [ ] Day 8: Dashboard, validation, rate limiting
- [ ] Day 9: Deployment
- [ ] Day 10: Docs, demo and testing

## Model Evaluation

_To be filled in after Day 4._ Results will be reported per source (hand-written Hinglish/Marathi vs. public English data), because the public Indian-English data is template-generated and can give overly optimistic scores.

| Source | Precision | Recall | F1 |
|---|---|---|---|
| Hand-written (Hinglish / Marathi / English) | TBD | TBD | TBD |
| Bolewara | TBD | TBD | TBD |
| Clove | TBD | TBD | TBD |

## Limitations

- This is an **assistive tool, not a guarantee**. Always verify with your bank's official app or helpline before acting on a message.
- The hand-written regional-language set is small, so accuracy on Hinglish and Marathi may be lower than on English.
- Public Indian SMS data is limited and partly synthetic, so real-world performance can differ from test scores.
- It does not read a user's SMS inbox or monitor bank transactions.

## Roadmap

- Browser extension or "share to app" quick check
- Transformer model (for example DistilBERT) for better Hinglish understanding
- Wider Marathi and other regional language coverage
- Community scam reporting to grow the dataset

## Acknowledgements

- Almeida, T. A., Gómez Hidalgo, J. M., Yamakami, A. (2011). *Contributions to the Study of SMS Spam Filtering: New Collection and Results.* ACM DocEng.
- Anuj Bolewar, Hinglish & English Financial Scam/Fraud Text Dataset (Hugging Face).
- CloveAI, india-spam-sms (Hugging Face).

## Author

**Suhani**, Computer Engineering student.
<!-- TODO: add LinkedIn / GitHub / portfolio links -->

## License

<!-- TODO: choose a license, for example MIT -->