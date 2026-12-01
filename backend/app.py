import os
import sys
import io
import json
import uuid
import datetime

# Ensure backend directory is in python path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from flask import Flask, request, jsonify, send_file, send_from_directory
from flask_cors import CORS
from dotenv import load_dotenv

from database import get_db_connection, init_db
from gemini_client import GeminiClient
from nlp_parser import parse_voice_command, normalize_text

load_dotenv()

FRONTEND_DIST = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "frontend", "dist")

app = Flask(__name__, static_folder=FRONTEND_DIST if os.path.exists(FRONTEND_DIST) else None)
CORS(
    app,
    resources={r"/api/*": {"origins": "*"}},
    methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization", "X-Requested-With"]
)

# Initialize Database and Google Gemini AI Client
init_db()
gemini = GeminiClient()

@app.route("/healthz", methods=["GET"])
def health_check():
    return jsonify({"status": "healthy", "service": "dukaanvoice-backend"}), 200

@app.route("/", defaults={"path": ""})
@app.route("/<path:path>")
def serve_frontend(path):
    if os.path.exists(FRONTEND_DIST):
        if path != "" and os.path.exists(os.path.join(FRONTEND_DIST, path)):
            return send_from_directory(FRONTEND_DIST, path)
        return send_from_directory(FRONTEND_DIST, "index.html")
    return jsonify({"message": "DukaanVoice API is running. Build frontend with 'npm run build' to serve UI from port 5000."})

def get_all_products_dict():
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM products WHERE is_active = 1")
    rows = cursor.fetchall()
    products = [dict(r) for r in rows]
    conn.close()
    return products

# ==================== SYSTEM & CONFIG APIS ====================

@app.route("/api/status", methods=["GET"])
def get_status():
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT COUNT(*) FROM products WHERE is_active = 1")
    product_count = cursor.fetchone()[0]

    today_str = datetime.date.today().isoformat()
    cursor.execute("SELECT COUNT(*), COALESCE(SUM(total_amount), 0) FROM sales WHERE DATE(created_at) = DATE(?)", (today_str,))
    today_sales_count, today_sales_sum = cursor.fetchone()

    cursor.execute("SELECT COUNT(*), COALESCE(SUM(balance), 0) FROM khata WHERE balance > 0")
    khata_debtors_count, total_udhaar = cursor.fetchone()
    conn.close()

    return jsonify({
        "status": "online",
        "app_name": "DukaanVoice (दुकान वॉयस)",
        "version": "1.0.0",
        "ai_engine": "Google Gemini",
        "gemini_configured": gemini.is_configured(),
        "stats": {
            "total_products": product_count,
            "today_sales_count": today_sales_count,
            "today_sales_revenue": round(today_sales_sum, 2),
            "khata_pending_customers": khata_debtors_count,
            "total_pending_udhaar": round(total_udhaar, 2)
        }
    })

@app.route("/api/config", methods=["GET", "POST"])
def manage_config():
    if request.method == "POST":
        data = request.json or {}
        new_key = data.get("gemini_api_key", "").strip()
        gemini.set_api_key(new_key)
        # Update .env file
        env_path = os.path.join(os.path.dirname(__file__), ".env")
        with open(env_path, "w", encoding="utf-8") as f:
            f.write(f"GEMINI_API_KEY={new_key}\nPORT=5000\n")
        return jsonify({
            "success": True,
            "message": "Gemini API Key updated successfully",
            "gemini_configured": gemini.is_configured()
        })
    return jsonify({
        "gemini_configured": gemini.is_configured(),
        "masked_key": f"{gemini.api_key[:4]}...{gemini.api_key[-4:]}" if len(gemini.api_key) > 8 else ("Configured" if gemini.api_key else "Not Set")
    })

# ==================== PRODUCTS / CATALOG APIS ====================

@app.route("/api/products", methods=["GET", "POST"])
def list_or_create_products():
    conn = get_db_connection()
    cursor = conn.cursor()

    if request.method == "POST":
        data = request.json or {}
        name_en = data.get("name_en", "").strip()
        name_hi = data.get("name_hi", "").strip() or name_en
        category = data.get("category", "General").strip()
        price = float(data.get("price", 0.0))
        cost_price = float(data.get("cost_price", 0.0))
        stock_quantity = float(data.get("stock_quantity", 0.0))
        unit = data.get("unit", "packet").strip()
        min_stock_alert = float(data.get("min_stock_alert", 5.0))
        aliases = data.get("aliases", "")

        cursor.execute("""
        INSERT INTO products (name_en, name_hi, aliases, category, price, cost_price, stock_quantity, unit, min_stock_alert)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (name_en, name_hi, aliases, category, price, cost_price, stock_quantity, unit, min_stock_alert))
        conn.commit()
        new_id = cursor.lastrowid
        conn.close()

        return jsonify({"success": True, "id": new_id, "message": "Product added successfully"}), 201

    search = request.args.get("search", "").strip()
    category = request.args.get("category", "").strip()

    query = "SELECT * FROM products WHERE is_active = 1"
    params = []

    if search:
        query += " AND (name_en LIKE ? OR name_hi LIKE ? OR aliases LIKE ?)"
        term = f"%{search}%"
        params.extend([term, term, term])

    if category:
        query += " AND category = ?"
        params.append(category)

    query += " ORDER BY name_en ASC"
    cursor.execute(query, params)
    rows = cursor.fetchall()
    products = [dict(r) for r in rows]
    conn.close()
    return jsonify({"products": products, "count": len(products)})

@app.route("/api/products/<int:product_id>", methods=["PUT", "DELETE"])
def update_or_delete_product(product_id):
    conn = get_db_connection()
    cursor = conn.cursor()

    if request.method == "DELETE":
        cursor.execute("UPDATE products SET is_active = 0 WHERE id = ?", (product_id,))
        conn.commit()
        conn.close()
        return jsonify({"success": True, "message": "Product removed"})

    data = request.json or {}
    fields = []
    params = []
    for key in ["name_en", "name_hi", "category", "price", "cost_price", "stock_quantity", "unit", "min_stock_alert", "aliases"]:
        if key in data:
            fields.append(f"{key} = ?")
            params.append(data[key])

    if fields:
        params.append(product_id)
        cursor.execute(f"UPDATE products SET {', '.join(fields)}, updated_at = CURRENT_TIMESTAMP WHERE id = ?", params)
        conn.commit()

    conn.close()
    return jsonify({"success": True, "message": "Product updated"})

# ==================== VOICE PROCESSING APIS ====================

@app.route("/api/voice/process-audio", methods=["POST"])
def process_voice_audio():
    """
    Accepts recorded voice audio (WAV/WEBM) directly from microphone recording.
    1. Uses Google Gemini multimodal audio understanding (or Google STT fallback)
    2. Identifies Kirana store intent & entities (Items, quantities, khata, stocks)
    3. Executes database actions where appropriate
    4. Generates conversational auditory response in Hindi/Indian English
    """
    if "audio" not in request.files:
        return jsonify({"success": False, "error": "No audio file provided"}), 400

    audio_file = request.files["audio"]
    audio_bytes = audio_file.read()
    lang = request.form.get("language_code", "hi-IN")
    mime_type = audio_file.content_type or "audio/webm"

    products = get_all_products_dict()

    # 1. Process with Google Gemini Multimodal Audio
    gemini_res = gemini.process_voice_audio_with_gemini(audio_bytes, mime_type=mime_type, products_catalog=products, language_code=lang)

    raw_transcript = gemini_res.get("transcript", "").strip()
    intent = gemini_res.get("intent")
    parsed_entities = gemini_res.get("entities", {})
    spoken_text = gemini_res.get("message", "")

    # If Gemini returned partial info or fallback was used, route through Kirana NLP parser
    if not intent or intent == "UNKNOWN" or not parsed_entities:
        if raw_transcript:
            local_parsed = parse_voice_command(raw_transcript, products)
            if local_parsed.get("intent") != "UNKNOWN":
                intent = local_parsed.get("intent")
                parsed_entities = local_parsed.get("entities", {})
                spoken_text = local_parsed.get("message", "")

    if not raw_transcript:
        msg = "आवाज़ स्पष्ट नहीं सुनाई दी, कृपया पुनः बोलें / Could not hear clearly, please speak again."
        tts_audio = gemini.text_to_speech(msg, language_code=lang)
        return jsonify({
            "success": False,
            "transcript": "",
            "message": msg,
            "audio_response": tts_audio
        })

    # 2. Handle Auto-actions (Khata/Stock)
    action_result = {}

    if intent == "KHATA_PAYMENT":
        customer = parsed_entities.get("customer_name")
        amount = parsed_entities.get("amount", 0.0)
        if customer and amount > 0:
            action_result = record_khata_transaction(customer, "payment", amount, "Voice recorded payment")

    elif intent == "KHATA_CREDIT":
        customer = parsed_entities.get("customer_name")
        amount = parsed_entities.get("amount", 0.0)
        if customer and amount > 0:
            action_result = record_khata_transaction(customer, "credit", amount, "Voice recorded udhaar")

    elif intent == "ADD_STOCK":
        product = parsed_entities.get("product")
        qty = parsed_entities.get("quantity", 0.0)
        if product and qty > 0:
            conn = get_db_connection()
            cursor = conn.cursor()
            cursor.execute("UPDATE products SET stock_quantity = stock_quantity + ? WHERE id = ?", (qty, product["id"]))
            conn.commit()
            conn.close()

    # 3. Spoken Auditory Response (TTS)
    tts_audio = gemini.text_to_speech(spoken_text, language_code=lang)

    # 4. Log Voice Interaction
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("""
        INSERT INTO voice_logs (raw_transcript, detected_language, intent, parsed_payload, response_audio_available, response_text)
        VALUES (?, ?, ?, ?, ?, ?)
        """, (raw_transcript, lang, intent, json.dumps({"intent": intent, "entities": parsed_entities}), 1 if tts_audio else 0, spoken_text))
        conn.commit()
        conn.close()
    except Exception as e:
        print(f"Logging error: {e}")

    return jsonify({
        "success": True,
        "transcript": raw_transcript,
        "language_code": lang,
        "intent": intent,
        "entities": parsed_entities,
        "message": spoken_text,
        "audio_response": tts_audio,
        "action_result": action_result
    })

@app.route("/api/voice/process-text", methods=["POST"])
def process_voice_text():
    """
    Direct text/WebSpeech transcript processing using Google Gemini + Local Kirana NLP
    """
    data = request.json or {}
    text = data.get("text", "").strip()
    lang = data.get("language_code", "hi-IN")

    if not text:
        return jsonify({"success": False, "error": "No text provided"}), 400

    products = get_all_products_dict()

    # Try Google Gemini first if configured
    gemini_parsed = gemini.process_text_with_gemini(text, products, language_code=lang)

    if gemini_parsed and gemini_parsed.get("intent") and gemini_parsed.get("intent") != "UNKNOWN":
        intent = gemini_parsed.get("intent")
        entities = gemini_parsed.get("entities", {})
        spoken_text = gemini_parsed.get("message", "")
    else:
        # High precision Kirana NLP parser
        parsed = parse_voice_command(text, products)
        intent = parsed.get("intent")
        entities = parsed.get("entities", {})
        spoken_text = parsed.get("message", "")

    # Auto actions
    action_result = {}
    if intent == "KHATA_PAYMENT":
        customer = entities.get("customer_name")
        amount = entities.get("amount", 0.0)
        if customer and amount > 0:
            action_result = record_khata_transaction(customer, "payment", amount, "Voice recorded payment")

    elif intent == "KHATA_CREDIT":
        customer = entities.get("customer_name")
        amount = entities.get("amount", 0.0)
        if customer and amount > 0:
            action_result = record_khata_transaction(customer, "credit", amount, "Voice recorded udhaar")

    elif intent == "ADD_STOCK":
        product = entities.get("product")
        qty = entities.get("quantity", 0.0)
        if product and qty > 0:
            conn = get_db_connection()
            cursor = conn.cursor()
            cursor.execute("UPDATE products SET stock_quantity = stock_quantity + ? WHERE id = ?", (qty, product["id"]))
            conn.commit()
            conn.close()

    tts_audio = gemini.text_to_speech(spoken_text, language_code=lang)

    return jsonify({
        "success": True,
        "transcript": text,
        "language_code": lang,
        "intent": intent,
        "entities": entities,
        "message": spoken_text,
        "audio_response": tts_audio,
        "action_result": action_result
    })

# ==================== SALES & BILLING APIS ====================

@app.route("/api/sales", methods=["GET", "POST"])
def handle_sales():
    conn = get_db_connection()
    cursor = conn.cursor()

    if request.method == "POST":
        data = request.json or {}
        items = data.get("items", [])
        customer_name = data.get("customer_name", "Walk-in Customer / नकद ग्राहक").strip()
        customer_phone = data.get("customer_phone", "").strip()
        payment_mode = data.get("payment_mode", "Cash") # Cash, UPI, Khata
        discount = float(data.get("discount", 0.0))
        voice_command = data.get("voice_command", "")

        if not items:
            conn.close()
            return jsonify({"success": False, "error": "Cannot create bill with 0 items"}), 400

        subtotal = sum(item["quantity"] * item["unit_price"] for item in items)
        total_amount = max(0.0, subtotal - discount)
        invoice_num = f"DV-{datetime.datetime.now().strftime('%Y%m%d')}-{uuid.uuid4().hex[:4].upper()}"

        cursor.execute("""
        INSERT INTO sales (invoice_number, customer_name, customer_phone, subtotal, discount, total_amount, payment_mode, payment_status, voice_command)
        VALUES (?, ?, ?, ?, ?, ?, ?, 'Completed', ?)
        """, (invoice_num, customer_name, customer_phone, subtotal, discount, total_amount, payment_mode, voice_command))
        sale_id = cursor.lastrowid

        for item in items:
            cursor.execute("""
            INSERT INTO sale_items (sale_id, product_id, product_name, quantity, unit, unit_price, total_price)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """, (sale_id, item.get("product_id", 0), item["product_name"], item["quantity"], item["unit"], item["unit_price"], item["quantity"] * item["unit_price"]))

            if item.get("product_id"):
                cursor.execute("""
                UPDATE products SET stock_quantity = MAX(0, stock_quantity - ?) WHERE id = ?
                """, (item["quantity"], item["product_id"]))

        if payment_mode.lower() in ["khata", "udhaar", "credit"]:
            record_khata_transaction(customer_name, "credit", total_amount, f"Invoice {invoice_num}", phone=customer_phone, conn_passed=conn)

        conn.commit()
        conn.close()

        conf_msg = f"बिल सफलतापूर्वक बन गया है। कुल राशि ₹{total_amount:.2f} रुपये। धन्यवाद!"
        tts_audio = gemini.text_to_speech(conf_msg, language_code="hi-IN")

        return jsonify({
            "success": True,
            "sale_id": sale_id,
            "invoice_number": invoice_num,
            "subtotal": subtotal,
            "discount": discount,
            "total_amount": total_amount,
            "payment_mode": payment_mode,
            "customer_name": customer_name,
            "message": conf_msg,
            "audio_response": tts_audio
        }), 201

    cursor.execute("""
    SELECT s.*, 
           COUNT(si.id) as item_count,
           GROUP_CONCAT(si.product_name || ' (' || si.quantity || ' ' || si.unit || ')') as items_summary
    FROM sales s
    LEFT JOIN sale_items si ON s.id = si.sale_id
    GROUP BY s.id
    ORDER BY s.created_at DESC
    LIMIT 50
    """)
    rows = cursor.fetchall()
    sales = [dict(r) for r in rows]
    conn.close()
    return jsonify({"sales": sales, "count": len(sales)})

@app.route("/api/sales/<int:sale_id>", methods=["GET"])
def get_sale_detail(sale_id):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM sales WHERE id = ?", (sale_id,))
    sale = cursor.fetchone()
    if not sale:
        conn.close()
        return jsonify({"error": "Sale not found"}), 404

    cursor.execute("SELECT * FROM sale_items WHERE sale_id = ?", (sale_id,))
    items = [dict(r) for r in cursor.fetchall()]
    conn.close()

    result = dict(sale)
    result["items"] = items
    return jsonify(result)

# ==================== KHATA / LEDGER APIS ====================

def record_khata_transaction(customer_name, txn_type, amount, note="", phone="", conn_passed=None):
    should_close = False
    if conn_passed is None:
        conn = get_db_connection()
        should_close = True
    else:
        conn = conn_passed

    cursor = conn.cursor()
    cursor.execute("SELECT id, balance FROM khata WHERE customer_name = ?", (customer_name,))
    row = cursor.fetchone()

    if not row:
        cursor.execute("INSERT INTO khata (customer_name, phone, balance, notes) VALUES (?, ?, 0.0, ?)", (customer_name, phone, note))
        khata_id = cursor.lastrowid
        current_balance = 0.0
    else:
        khata_id = row[0]
        current_balance = row[1]

    if txn_type == "credit":
        new_balance = current_balance + amount
    else:
        new_balance = current_balance - amount

    cursor.execute("""
    INSERT INTO khata_transactions (khata_id, type, amount, note)
    VALUES (?, ?, ?, ?)
    """, (khata_id, txn_type, amount, note))

    cursor.execute("""
    UPDATE khata SET balance = ?, last_transaction_at = CURRENT_TIMESTAMP WHERE id = ?
    """, (new_balance, khata_id))

    if should_close:
        conn.commit()
        conn.close()

    return {
        "khata_id": khata_id,
        "customer_name": customer_name,
        "type": txn_type,
        "amount": amount,
        "new_balance": round(new_balance, 2)
    }

@app.route("/api/khata", methods=["GET", "POST"])
def handle_khata_list():
    conn = get_db_connection()
    cursor = conn.cursor()

    if request.method == "POST":
        data = request.json or {}
        name = data.get("customer_name", "").strip()
        phone = data.get("phone", "").strip()
        balance = float(data.get("initial_balance", 0.0))
        notes = data.get("notes", "").strip()

        if not name:
            conn.close()
            return jsonify({"error": "Customer name is required"}), 400

        try:
            cursor.execute("INSERT INTO khata (customer_name, phone, balance, notes) VALUES (?, ?, ?, ?)", (name, phone, balance, notes))
            conn.commit()
            new_id = cursor.lastrowid
            conn.close()
            return jsonify({"success": True, "id": new_id, "message": "Customer added to Khata"}), 201
        except Exception as e:
            conn.close()
            return jsonify({"error": f"Customer may already exist: {e}"}), 400

    cursor.execute("""
    SELECT k.*, 
           (SELECT COUNT(*) FROM khata_transactions WHERE khata_id = k.id) as transaction_count
    FROM khata k
    ORDER BY k.balance DESC, k.last_transaction_at DESC
    """)
    rows = cursor.fetchall()
    customers = [dict(r) for r in rows]
    conn.close()
    return jsonify({"customers": customers, "count": len(customers)})

@app.route("/api/khata/<int:customer_id>", methods=["GET"])
def get_customer_khata(customer_id):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM khata WHERE id = ?", (customer_id,))
    cust = cursor.fetchone()
    if not cust:
        conn.close()
        return jsonify({"error": "Customer not found"}), 404

    cursor.execute("""
    SELECT * FROM khata_transactions WHERE khata_id = ? ORDER BY created_at DESC
    """, (customer_id,))
    txns = [dict(r) for r in cursor.fetchall()]
    conn.close()

    res = dict(cust)
    res["transactions"] = txns
    return jsonify(res)

@app.route("/api/khata/<int:customer_id>/transaction", methods=["POST"])
def add_customer_transaction(customer_id):
    data = request.json or {}
    txn_type = data.get("type", "payment")
    amount = float(data.get("amount", 0.0))
    note = data.get("note", "").strip()

    if amount <= 0:
        return jsonify({"error": "Amount must be greater than zero"}), 400

    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT customer_name, balance FROM khata WHERE id = ?", (customer_id,))
    cust = cursor.fetchone()
    if not cust:
        conn.close()
        return jsonify({"error": "Customer not found"}), 404

    cust_name, current_balance = cust[0], cust[1]
    if txn_type == "credit":
        new_balance = current_balance + amount
    else:
        new_balance = current_balance - amount

    cursor.execute("""
    INSERT INTO khata_transactions (khata_id, type, amount, note)
    VALUES (?, ?, ?, ?)
    """, (customer_id, txn_type, amount, note))

    cursor.execute("""
    UPDATE khata SET balance = ?, last_transaction_at = CURRENT_TIMESTAMP WHERE id = ?
    """, (new_balance, customer_id))

    conn.commit()
    conn.close()

    action_word = "उधारी जोड़ी गई" if txn_type == "credit" else "जमा दर्ज हुआ"
    spoken_text = f"{cust_name} के खाते में ₹{amount:.2f} {action_word}। अब कुल बाकी ₹{new_balance:.2f} रुपये।"
    tts_audio = gemini.text_to_speech(spoken_text, language_code="hi-IN")

    return jsonify({
        "success": True,
        "customer_id": customer_id,
        "customer_name": cust_name,
        "type": txn_type,
        "amount": amount,
        "new_balance": round(new_balance, 2),
        "message": spoken_text,
        "audio_response": tts_audio
    })

# ==================== TEXT TO SPEECH API ====================

@app.route("/api/tts", methods=["POST"])
def direct_tts():
    data = request.json or {}
    text = data.get("text", "").strip()
    lang = data.get("language_code", "hi-IN")

    if not text:
        return jsonify({"error": "No text provided"}), 400

    audio_base64 = gemini.text_to_speech(text, language_code=lang)
    return jsonify({
        "success": bool(audio_base64),
        "text": text,
        "audio_base64": audio_base64
    })

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    print(f"Starting DukaanVoice Flask Backend on port {port}...")
    app.run(host="0.0.0.0", port=port, debug=False)
