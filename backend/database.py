import sqlite3
import os
import json
from datetime import datetime

DB_FILE = os.environ.get("DB_PATH", os.path.join(os.path.dirname(os.path.abspath(__file__)), "dukaanvoice.db"))

def get_db_connection():
    db_dir = os.path.dirname(DB_FILE)
    if db_dir and not os.path.exists(db_dir):
        os.makedirs(db_dir, exist_ok=True)
    conn = sqlite3.connect(DB_FILE)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db_connection()
    cursor = conn.cursor()

    # Products Table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS products (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name_en TEXT NOT NULL,
        name_hi TEXT NOT NULL,
        aliases TEXT,
        category TEXT NOT NULL,
        price REAL NOT NULL,
        cost_price REAL DEFAULT 0.0,
        stock_quantity REAL NOT NULL DEFAULT 0.0,
        unit TEXT NOT NULL DEFAULT 'packet',
        min_stock_alert REAL DEFAULT 5.0,
        barcode TEXT,
        is_active INTEGER DEFAULT 1,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
    """)

    # Sales Table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS sales (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        invoice_number TEXT UNIQUE NOT NULL,
        customer_name TEXT DEFAULT 'Walk-in Customer / नकद ग्राहक',
        customer_phone TEXT DEFAULT '',
        subtotal REAL NOT NULL,
        discount REAL DEFAULT 0.0,
        total_amount REAL NOT NULL,
        payment_mode TEXT DEFAULT 'Cash',
        payment_status TEXT DEFAULT 'Completed',
        transcript TEXT,
        voice_command TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
    """)

    # Sale Items Table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS sale_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        sale_id INTEGER NOT NULL,
        product_id INTEGER NOT NULL,
        product_name TEXT NOT NULL,
        quantity REAL NOT NULL,
        unit TEXT NOT NULL,
        unit_price REAL NOT NULL,
        total_price REAL NOT NULL,
        FOREIGN KEY (sale_id) REFERENCES sales (id) ON DELETE CASCADE,
        FOREIGN KEY (product_id) REFERENCES products (id)
    )
    """)

    # Khata (Customer Ledger) Table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS khata (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        customer_name TEXT UNIQUE NOT NULL,
        phone TEXT DEFAULT '',
        balance REAL DEFAULT 0.0,
        notes TEXT DEFAULT '',
        last_transaction_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
    """)

    # Khata Transactions
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS khata_transactions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        khata_id INTEGER NOT NULL,
        type TEXT NOT NULL, -- 'credit' (udhaar), 'payment' (jama)
        amount REAL NOT NULL,
        note TEXT DEFAULT '',
        invoice_number TEXT DEFAULT '',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (khata_id) REFERENCES khata (id) ON DELETE CASCADE
    )
    """)

    # Voice Logs Table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS voice_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        raw_transcript TEXT,
        detected_language TEXT DEFAULT 'hi-IN',
        intent TEXT,
        parsed_payload TEXT,
        response_audio_available INTEGER DEFAULT 0,
        response_text TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
    """)

    # Seed initial Kirana store catalog if empty
    cursor.execute("SELECT COUNT(*) FROM products")
    count = cursor.fetchone()[0]
    if count == 0:
        seed_products = [
            ("Aashirvaad Shudh Chakki Atta 5kg", "आशीर्वाद शुद्ध चक्की आटा 5 किग्रा", "atta, chakki atta, aashirvaad aata, flour, gehu ka atta", "Grains & Flours", 260.0, 235.0, 35, "packet", 5),
            ("Madhur Pure & Hygienic Sugar", "मधुर चीनी / शक्कर", "sugar, chini, shukkar, shakkar, cheeni", "Daily Essentials", 48.0, 42.0, 85, "kg", 15),
            ("Fortune Sunlite Refined Sunflower Oil 1L", "फॉर्च्यून सनफ्लावर तेल 1 लीटर", "oil, tel, refine tel, sunflower oil, fortune tel", "Cooking Oils", 145.0, 130.0, 40, "litre", 8),
            ("Tata Salt Vacuum Evaporated 1kg", "टाटा नमक 1 किग्रा", "salt, namak, tata namak", "Daily Essentials", 28.0, 24.0, 120, "packet", 20),
            ("Maggi 2-Minute Masala Noodles 70g", "मैगी 2-मिनट मसाला नूडल्स", "maggi, noodles, maggie, megi, do minute maggi", "Snacks & Instant", 14.0, 11.5, 150, "packet", 25),
            ("Amul Taaza Homogenised Toned Milk 1L", "अमूल ताज़ा टोंड दूध 1 लीटर", "milk, doodh, amul doodh, amul milk, taza milk", "Dairy Products", 74.0, 68.0, 24, "packet", 6),
            ("Amul Butter Pasteurised 100g", "अमूल मक्खन 100 ग्राम", "butter, makkhan, amul butter, maska", "Dairy Products", 58.0, 52.0, 30, "packet", 5),
            ("Tata Sampann Unpolished Toor Dal 1kg", "टाटा सम्पन्न अरहर / तूर दाल 1 किग्रा", "toor dal, arhar dal, dal, peeli dal, tuar dal", "Grains & Flours", 175.0, 155.0, 45, "kg", 10),
            ("India Gate Basmati Rice Feast Rozzana 1kg", "इण्डिया गेट बासमती चावल 1 किग्रा", "rice, chawal, basmati, basmati chawal", "Grains & Flours", 110.0, 95.0, 50, "kg", 10),
            ("Everest Turmeric Powder Haldi 100g", "एवरेस्ट हल्दी पाउडर 100 ग्राम", "haldi, turmeric, haldi powder, everest haldi", "Spices & Masala", 36.0, 30.0, 60, "packet", 10),
            ("Everest Red Chilli Powder Lal Mirch 100g", "एवरेस्ट लाल मिर्च पाउडर 100 ग्राम", "mirchi, lal mirch, chilli powder, mirch powder", "Spices & Masala", 48.0, 40.0, 55, "packet", 10),
            ("Tata Tea Premium 250g", "टाटा टी प्रीमियम चायपत्ती 250 ग्राम", "chai, tea, chai patti, chai tea, tata chai", "Beverages", 125.0, 110.0, 40, "packet", 8),
            ("Parle-G Original Glucose Biscuits 80g", "पारले-जी बिस्कुट", "parle g, biscuit, parle, biskut", "Snacks & Instant", 10.0, 8.5, 200, "packet", 30),
            ("Good Day Cashew Cookies 100g", "गुड डे काजू बिस्कुट 100 ग्राम", "good day, kaju biscuit, cashew biscuit", "Snacks & Instant", 30.0, 25.0, 70, "packet", 15),
            ("Colgate Strong Teeth Toothpaste 100g", "कोलगेट स्ट्रांग टीथ टूथपेस्ट", "toothpaste, colgate, paste, tooth paste, danto ka paste", "Personal Care", 65.0, 55.0, 45, "packet", 10),
            ("Dettol Original Bathing Soap 75g", "डेटॉल ओरिजिनल साबुन", "soap, sabun, dettol sabun, nahane ka sabun", "Personal Care", 40.0, 34.0, 80, "piece", 15),
            ("Surf Excel Quick Wash Detergent 500g", "सर्फ एक्सेल डिटर्जेंट पाउडर 500 ग्राम", "surf, detergent, surf excel, kapde dhone ka powder", "Cleaning & Household", 75.0, 66.0, 50, "packet", 10),
            ("Vim Dishwash Bar 135g", "विम डिशवॉश बार", "vim, bartan ka sabun, dishwash, bartan bar", "Cleaning & Household", 20.0, 17.0, 90, "piece", 20),
            ("Kissan Fresh Tomato Ketchup 500g", "किसान फ्रेश टोमैटो केचप 500 ग्राम", "ketchup, kissan sauce, tamatar sauce, tomato sauce", "Snacks & Instant", 95.0, 82.0, 30, "packet", 5),
            ("Catch Coriander Powder Dhaniya 100g", "कैच धनिया पाउडर 100 ग्राम", "dhaniya, dhaniya powder, coriander", "Spices & Masala", 34.0, 28.0, 50, "packet", 10),
            ("MDH Garam Masala 100g", "एमडीएच गरम मसाला 100 ग्राम", "garam masala, mdh masala, masala", "Spices & Masala", 98.0, 85.0, 40, "packet", 8),
            ("Haldiram Bhujia Sev 200g", "हल्दीराम भुजिया सेव 200 ग्राम", "bhujia, sev, haldiram bhujia, namkeen", "Snacks & Instant", 60.0, 50.0, 65, "packet", 12),
            ("Lays India Magic Masala Chips 50g", "लेज़ मैजिक मसाला चिप्स", "chips, lays, wafers, kurkure, potato chips", "Snacks & Instant", 20.0, 17.0, 80, "packet", 15),
            ("Brooke Bond Red Label Natural Care 250g", "रेड लेबल नेचुरल केयर चाय 250 ग्राम", "red label, red label chai, masala tea", "Beverages", 160.0, 140.0, 35, "packet", 6),
            ("Taj Mahal Tea 250g", "ताज महल चाय 250 ग्राम", "taj mahal, taj tea, premium tea", "Beverages", 195.0, 170.0, 25, "packet", 5)
        ]

        cursor.executemany("""
        INSERT INTO products (name_en, name_hi, aliases, category, price, cost_price, stock_quantity, unit, min_stock_alert)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, seed_products)

        # Seed initial customers for Khata (Credit Ledger)
        seed_khata = [
            ("Ramesh Kumar (शर्मा जी)", "9876543210", 650.0, "पड़ोस वाले शर्मा जी, महीने के अंत में हिसाब"),
            ("Suresh Patel (पटेल भाई)", "9812345678", 1200.0, "किराना उधारी, शुक्रवार को देंगे"),
            ("Anita Verma (अनिता दीदी)", "9789012345", 350.0, "दूध और ब्रेड का बाकी"),
            ("Vikram Singh (सिंह साहब)", "9654321987", 0.0, "पूरा भुगतान हो चुका है")
        ]

        cursor.executemany("""
        INSERT INTO khata (customer_name, phone, balance, notes)
        VALUES (?, ?, ?, ?)
        """, seed_khata)

        # Add sample khata transactions
        cursor.execute("SELECT id, balance FROM khata WHERE customer_name LIKE '%Ramesh%'")
        row = cursor.fetchone()
        if row:
            cursor.execute("""
            INSERT INTO khata_transactions (khata_id, type, amount, note, invoice_number)
            VALUES (?, 'credit', 650.0, 'शाम का राशन - आटा, चीनी, दाल', 'DV-2026-0001')
            """, (row[0],))

        cursor.execute("SELECT id, balance FROM khata WHERE customer_name LIKE '%Suresh%'")
        row = cursor.fetchone()
        if row:
            cursor.execute("""
            INSERT INTO khata_transactions (khata_id, type, amount, note, invoice_number)
            VALUES (?, 'credit', 1200.0, 'मासिक तेल और रिफाइंड डिब्बा', 'DV-2026-0002')
            """, (row[0],))

    conn.commit()
    conn.close()

if __name__ == "__main__":
    init_db()
    print("DukaanVoice database initialized successfully!")
