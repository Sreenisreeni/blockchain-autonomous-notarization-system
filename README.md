# 🔗 BANS — Blockchain Autonomous Notarization System
### Final Year Project · Django 4.2 + React 18 + Ethereum + IPFS

---

## 📁 Full Project Structure

```
bans_project/
├── backend/
│   ├── bans_backend/         ← Django config (settings, urls, wsgi)
│   ├── authentication/       ← User model, eID verify, JWT login/register
│   ├── documents/            ← Upload, SHA-256 hash, IPFS storage
│   ├── notarization/         ← Blockchain notarize + verify + history
│   ├── requirements.txt
│   ├── manage.py
│   └── .env.example
│
├── frontend/
│   ├── public/index.html
│   ├── src/
│   │   ├── App.jsx            ← Routes (React Router v6)
│   │   ├── index.js / index.css
│   │   ├── context/AuthContext.jsx   ← Global auth state
│   │   ├── services/api.js           ← All Axios API calls
│   │   └── pages/
│   │       ├── LoginPage.jsx
│   │       ├── RegisterPage.jsx
│   │       ├── HomePage.jsx
│   │       ├── UploadPage.jsx        ← Drag-and-drop, SHA-256, IPFS
│   │       ├── NotarizePage.jsx      ← Blockchain TX + result
│   │       ├── VerifyPage.jsx        ← Re-hash + compare
│   │       ├── HistoryPage.jsx       ← All TX + verification logs
│   │       └── AdminPage.jsx         ← Staff-only dashboard
│   ├── package.json
│   └── tailwind.config.js
│
└── blockchain/
    ├── contracts/Notarization.sol    ← Solidity smart contract
    └── scripts/deploy.py             ← Deploy to Ganache
```

---

## ⚙️ SETUP — Step by Step (VS Code)

### STEP 1 — Open project in VS Code
```
File → Open Folder → select bans_project/
```
Open two terminals (Terminal → Split Terminal).

---

### STEP 2 — Backend Setup (Terminal 1)

```bash
cd backend

# Create virtual environment
python -m venv venv

# Activate it
# Windows:
venv\Scripts\activate
# Mac/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Create .env file
cp .env.example .env
# (edit .env if needed — defaults work for local dev)

# Run migrations
python manage.py makemigrations authentication
python manage.py makemigrations documents
python manage.py makemigrations notarization
python manage.py migrate

# Create admin user
python manage.py createsuperuser
# Email: admin@bans.com  |  Password: admin1234

# Start Django server
python manage.py runserver
```
✅ Backend: **http://localhost:8000**
✅ Admin panel: **http://localhost:8000/admin/**

---

### STEP 3 — Frontend Setup (Terminal 2)

```bash
cd frontend
npm install
npm start
```
✅ Frontend: **http://localhost:3000**

---

### STEP 4 — Blockchain (Optional — for real transactions)

```bash
# Install Ganache CLI globally
npm install -g ganache

# Terminal 3 — Start local Ethereum blockchain
ganache --port 8545

# Install py-solc-x for deployment
pip install py-solc-x

# Deploy the smart contract
cd backend
python ../blockchain/scripts/deploy.py

# Copy the printed CONTRACT_ADDRESS into backend/.env
# CONTRACT_ADDRESS=0x...
```

---

## 🌐 API Reference

| Method | Endpoint                        | Auth | Description                  |
|--------|---------------------------------|------|------------------------------|
| POST   | `/api/auth/register/`           | No   | Register + eID verification  |
| POST   | `/api/auth/login/`              | No   | Login → JWT tokens           |
| GET    | `/api/auth/profile/`            | Yes  | Current user profile         |
| POST   | `/api/auth/token/refresh/`      | No   | Refresh access token         |
| GET    | `/api/auth/admin/stats/`        | Admin| System statistics            |
| POST   | `/api/documents/upload/`        | Yes  | Upload + hash + IPFS store   |
| GET    | `/api/documents/`               | Yes  | List own documents           |
| GET    | `/api/documents/<id>/`          | Yes  | Document detail              |
| GET    | `/api/documents/admin/all/`     | Admin| All documents                |
| POST   | `/api/notarization/notarize/`   | Yes  | Notarize on blockchain       |
| POST   | `/api/notarization/verify/`     | Yes  | Verify document integrity    |
| GET    | `/api/notarization/history/`    | Yes  | Own TX + verify logs         |
| GET    | `/api/notarization/admin/logs/` | Admin| All TX + verify logs         |

---

## 🔐 How National eID Works (Simulation)

1. User registers with a **12-digit eID number** (like Aadhaar)
2. Backend validates format, then calls `simulate_eid_verification()`
3. A **SHA-256 hash of the eID** generates a deterministic:
   - Wallet address: `0x<first-40-chars-of-hash>`
   - DID (Decentralized Identifier): `did:ethr:0x<hash>`
4. User is marked `eid_verified = True`

**To use real Aadhaar UIDAI API in production**, replace `simulate_eid_verification()` in `authentication/services.py` with actual API calls.

---

## ⛓ How Blockchain Works

| Ganache Running? | Contract Deployed? | Behaviour |
|:-:|:-:|---|
| ✅ | ✅ | Real Ethereum transactions |
| ✅ | ❌ | Simulation fallback |
| ❌ | ❌ | Simulation fallback |

Simulation generates realistic TX hashes, block numbers, and gas usage so the app is fully demonstrable without Ganache.

---

## 🛠 Tech Stack

| Layer      | Technology                                    |
|------------|-----------------------------------------------|
| Frontend   | React 18, React Router 6, Tailwind CSS, Axios |
| Backend    | Django 4.2, Django REST Framework, JWT Auth   |
| Blockchain | Ethereum (Ganache local), Web3.py, Solidity   |
| Storage    | IPFS (simulated), SQLite (dev) / PostgreSQL   |
| Auth       | National eID simulation + JWT tokens          |
| Fonts      | Orbitron, Rajdhani, JetBrains Mono            |

---

## 🎓 For University Demo

1. Start backend → `python manage.py runserver`
2. Start frontend → `npm start`
3. Register with any 12-digit number as eID
4. Upload a PDF → it gets SHA-256 hashed + IPFS CID
5. Notarize → blockchain TX is recorded (simulated or real)
6. Verify → re-upload same file → shows AUTHENTIC ✅
7. Modify the file → re-upload → shows TAMPERED ❌
8. Login as admin (superuser) → see all users, docs, TX logs

