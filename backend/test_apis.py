import sys
import os
import json

sys.path.insert(0, os.path.dirname(__file__))

from app import app
from database import get_db_connection

def run_tests():
    print("=================== DukaanVoice End-to-End API Tests ===================")
    client = app.test_client()

    # 1. Test /api/status
    res = client.get("/api/status")
    assert res.status_code == 200, f"Status failed: {res.status_code}"
    status_data = res.get_json()
    print("1. /api/status -> OK:", status_data["stats"])

    # 2. Test /api/products
    res = client.get("/api/products?search=chini")
    assert res.status_code == 200
    prod_data = res.get_json()
    assert prod_data["count"] > 0, "Product search failed"
    print(f"2. /api/products?search=chini -> OK ({prod_data['count']} items found)")

    # 3. Test Voice Text Processing: Multi-item Kirana Bill
    voice_input = "2 kilo chini aur 1 packet maggi bill me jodo"
    res = client.post("/api/voice/process-text", json={"text": voice_input, "language_code": "hi-IN"})
    assert res.status_code == 200
    voice_data = res.get_json()
    assert voice_data["intent"] == "ADD_TO_CART", f"Wrong intent: {voice_data['intent']}"
    assert len(voice_data["entities"]["items"]) == 2, f"Expected 2 items, got {len(voice_data['entities']['items'])}"
    print(f"3. /api/voice/process-text -> OK! Intent: {voice_data['intent']}")
    print(f"   Message: {voice_data['message']}")
    print(f"   Audio Generated: {bool(voice_data.get('audio_response'))}")

    # 4. Test Stock Check Voice Command
    stock_input = "आटा का कितना स्टॉक बचा है"
    res = client.post("/api/voice/process-text", json={"text": stock_input, "language_code": "hi-IN"})
    assert res.status_code == 200
    stock_data = res.get_json()
    assert stock_data["intent"] == "CHECK_STOCK", f"Wrong intent: {stock_data['intent']}"
    print(f"4. /api/voice/process-text (Stock Check) -> OK! Intent: {stock_data['intent']}")
    print(f"   Message: {stock_data['message']}")

    # 5. Test Khata Voice Credit & Payment
    khata_credit_input = "Ramesh ko 250 rupaye udhaar likho"
    res = client.post("/api/voice/process-text", json={"text": khata_credit_input, "language_code": "hi-IN"})
    assert res.status_code == 200
    khata_data = res.get_json()
    assert khata_data["intent"] == "KHATA_CREDIT", f"Wrong intent: {khata_data['intent']}"
    print(f"5. /api/voice/process-text (Khata Credit) -> OK! Intent: {khata_data['intent']}")
    print(f"   Message: {khata_data['message']}")

    # 6. Test Sales Creation / Checkout
    # Get current stock of Sugar before sale
    conn = get_db_connection()
    c = conn.cursor()
    c.execute("SELECT stock_quantity FROM products WHERE name_hi LIKE '%चीनी%'")
    stock_before = c.fetchone()[0]
    conn.close()

    sale_payload = {
        "items": [
            {
                "product_id": 2, # Sugar
                "product_name": "चीनी / Madhur Sugar",
                "quantity": 2.0,
                "unit": "kg",
                "unit_price": 48.0
            },
            {
                "product_id": 5, # Maggi
                "product_name": "मैगी / Maggi Noodles",
                "quantity": 3.0,
                "unit": "packet",
                "unit_price": 14.0
            }
        ],
        "customer_name": "Sharma Ji",
        "customer_phone": "9876543210",
        "payment_mode": "Cash",
        "discount": 5.0
    }
    res = client.post("/api/sales", json=sale_payload)
    assert res.status_code == 201, f"Sales checkout failed: {res.text}"
    sale_res = res.get_json()
    assert sale_res["success"] is True
    assert sale_res["total_amount"] == (2 * 48.0 + 3 * 14.0 - 5.0) # 96 + 42 - 5 = 133
    print(f"6. /api/sales (Checkout) -> OK! Invoice: {sale_res['invoice_number']}, Total: ₹{sale_res['total_amount']}")

    # Verify Stock Deduction in SQLite
    conn = get_db_connection()
    c = conn.cursor()
    c.execute("SELECT stock_quantity FROM products WHERE name_hi LIKE '%चीनी%'")
    stock_after = c.fetchone()[0]
    conn.close()
    assert stock_after == stock_before - 2.0, f"Stock deduction failed: before={stock_before}, after={stock_after}"
    print(f"   Stock deduction verified: Sugar stock went from {stock_before} to {stock_after} kg")

    # 7. Test Khata Transactions API
    res = client.get("/api/khata")
    assert res.status_code == 200
    khata_list = res.get_json()
    assert khata_list["count"] > 0
    print(f"7. /api/khata (List Customers) -> OK ({khata_list['count']} customers found)")

    # 8. Test TTS API
    res = client.post("/api/tts", json={"text": "दुकान वॉयस पूरी तरह तैयार है", "language_code": "hi-IN"})
    assert res.status_code == 200
    tts_data = res.get_json()
    print("8. /api/tts (Audio Synthesis) -> OK! Handled gracefully:", tts_data)

    print("\nALL 8 END-TO-END TEST SUITES PASSED FLAWLESSLY!")

if __name__ == "__main__":
    run_tests()
