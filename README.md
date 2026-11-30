# 🛒 DukaanVoice (दुकान वॉयस)
### Multilingual Voice-First AI Kirana Assistant & Smart POS

> **Hackathon Prototype**: Built for India's 13+ million local Kirana store owners. Run billing, stock checks, pricing inquiries, and customer credit ledger (उधारी खाता) entirely through natural spoken voice in Hindi, Hinglish, and regional Indian languages powered by **Google Gemini API**.

---

## 🌟 Key Features

1. **🎙️ Voice-First Kirana Billing (आवाज़ से बिलिंग)**
   - Speak naturally: *"2 किलो चीनी और एक पैकेट मैगी बिल में जोड़ो"*
   - Automatically identifies items, weights, units (`kg`, `packet`, `litre`, `gram`), calculates totals, and prepares the cart in real-time.
   - Generates itemized GST-ready printable receipts with WhatsApp sharing.

2. **🤖 Google Gemini Multimodal Voice Engine**
   - **Gemini 2.5 / 2.0 Flash**: Processes audio and multimodal speech commands with native Hindi/English code-switching understanding.
   - **Secure Key Management**: `GEMINI_API_KEY` is loaded securely on the backend via `os.getenv("GEMINI_API_KEY")` from `backend/.env`. Never exposed in frontend code.
   - **Zero-Friction Fallback**: Seamless hybrid design with local Kirana NLP and browser Web Audio/Speech API if an API key is not yet configured.

3. **📦 Smart Inventory & Stock Alerts**
   - Voice stock inquiry: *"आशीर्वाद आटा का कितना स्टॉक बचा है?"*
   - Voice stock restock: *"दूध का स्टॉक 10 पैकेट बढ़ाओ"*
   - Low-stock visual alert badges in the catalog.

4. **📒 Digital Bahi-Khata (उधारी खाता बही)**
   - Voice credit recording: *"रमेश को 400 रुपये उधार लिखो"*
   - Voice payment recording: *"सुरेश ने 500 रुपये जमा किए"*
   - Tracks customer balances and transaction history in SQLite.

5. **✨ Visually Impressive POS Interface**
   - Live microphone sound wave visualizer reacting to ambient speech.
   - One-click quick voice prompt chips for hackathon testing.
   - Confetti celebration upon bill generation.

---

## 🏗️ Technical Architecture

- **Frontend**: React 18 + Vite + Tailwind CSS + Lucide Icons + Canvas Audio Visualizer
- **Backend**: Python 3 + Flask + Flask-CORS + SQLite3
- **Voice / AI**: Google Gemini API (`gemini-2.5-flash`, `gemini-2.0-flash`) via `google-genai` SDK + Custom Indian Kirana NLP Parser (Hindi number mapping, unit resolution, fuzzy catalog matching)
- **Database**: SQLite3 (`dukaanvoice.db` with `products`, `sales`, `sale_items`, `khata`, `khata_transactions`, `voice_logs`)

---

## 🚀 Quick Start Guide

### 1. Prerequisites
- Python 3.10+
- Node.js 18+

### 2. Configure Google Gemini API (Optional but Recommended)
Set your Gemini API key in `backend/.env`:
```env
GEMINI_API_KEY=your_gemini_api_key_here
PORT=5000
```
*(If no key is provided, the app automatically runs in smart fallback mode with local NLP and browser speech synthesis).*

### 3. Run Backend & Frontend

#### Option A: Unified Server (Recommended)
```bash
# Double click start.bat or run:
python backend/app.py
```
Open your browser at: **`http://localhost:5000`**

#### Option B: Development Mode with Vite HMR
```bash
# Terminal 1: Backend
python backend/app.py

# Terminal 2: Frontend
cd frontend
npm run dev
```
Open your browser at: **`http://localhost:3000`**

---

## 🧪 Testing the Voice Commands

Try speaking or clicking these sample commands:

| Action | Sample Voice Input | What Happens |
| :--- | :--- | :--- |
| **Multi-Item Billing** | *"2 किलो चीनी और 1 पैकेट मैगी बिल में जोड़ो"* | Adds 2 kg Sugar and 1 Maggi to POS cart, calculates ₹110 |
| **Check Stock** | *"आशीर्वाद आटा का कितना स्टॉक बचा है?"* | Queries SQLite and speaks: *"आशीर्वाद आटा का स्टॉक 35 packet उपलब्ध है"* |
| **Check Price** | *"तूर दाल का क्या भाव है?"* | Speaks: *"तूर दाल का भाव ₹175 प्रति kg है"* |
| **Record Udhaar (Credit)** | *"रमेश को 400 रुपये उधार लिखो"* | Updates Ramesh's Khata balance by +₹400 |
| **Record Jama (Payment)** | *"सुरेश ने 500 रुपये जमा किए"* | Deducts ₹500 from Suresh's balance |
| **Clear Cart** | *"बिल क्लियर करो"* | Empties the active bill |
| **Finalize Bill** | *"पक्का बिल बनाओ कैश में"* | Confirms sale, updates SQLite stock, and generates receipt |

---

## 📁 Project Structure

```
DukaanVoice/
├── .gitignore                # Protects .env from git
├── backend/
│   ├── app.py                # Flask REST APIs & static server
│   ├── database.py           # SQLite database schema & 25+ seed Kirana items
│   ├── gemini_client.py      # Google Gemini Multimodal Audio & Text Client
│   ├── nlp_parser.py         # Kirana NLP engine (numbers, units, intents)
│   ├── test_apis.py          # Automated 8-suite test script
│   ├── requirements.txt      # Python dependencies
│   └── .env                  # GEMINI_API_KEY configuration
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Header.jsx           # Multilingual selector & Gemini status
│   │   │   ├── VoiceOrb.jsx         # Live microphone visualizer & chips
│   │   │   ├── BillingPOS.jsx       # Interactive Kirana cart & checkout
│   │   │   ├── ProductCatalog.jsx   # Inventory cards & low-stock alerts
│   │   │   ├── KhataLedger.jsx      # Digital customer credit ledger
│   │   │   ├── InvoiceModal.jsx     # Printable bill receipt & WhatsApp
│   │   │   └── SettingsModal.jsx    # Live Gemini API key manager
│   │   ├── hooks/
│   │   │   └── useVoiceRecorder.js  # Web Audio API + MediaRecorder hook
│   │   ├── App.jsx                  # Main application state orchestrator
│   │   ├── index.css                # Tailwind glassmorphism styles
│   │   └── main.jsx
│   ├── package.json
│   ├── vite.config.js
│   └── tailwind.config.js
├── start.bat                 # 1-click startup batch script
└── README.md
```
