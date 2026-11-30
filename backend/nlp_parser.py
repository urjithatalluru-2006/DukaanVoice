import re
import unicodedata

# Hindi Number mapping
HINDI_NUMBER_WORDS = {
    "आधा": 0.5, "aadha": 0.5, "adha": 0.5, "half": 0.5,
    "पाव": 0.25, "paav": 0.25, "pao": 0.25, "pav": 0.25, "quarter": 0.25,
    "सवा": 1.25, "sawwa": 1.25, "sawa": 1.25,
    "डेढ़": 1.5, "dedh": 1.5, "derh": 1.5, "deedh": 1.5,
    "ढाई": 2.5, "dhai": 2.5, "dhaai": 2.5,
    "एक": 1, "ek": 1, "one": 1,
    "दो": 2, "do": 2, "two": 2,
    "तीन": 3, "teen": 3, "three": 3,
    "चार": 4, "char": 4, "chaar": 4, "four": 4,
    "पाँच": 5, "पांच": 5, "paanch": 5, "panch": 5, "five": 5,
    "छह": 6, "छः": 6, "che": 6, "chhah": 6, "six": 6,
    "सात": 7, "saat": 7, "seven": 7,
    "आठ": 8, "aath": 8, "eight": 8,
    "नौ": 9, "nau": 9, "nine": 9,
    "दस": 10, "dus": 10, "das": 10, "ten": 10,
    "ग्यारह": 11, "gyarah": 11, "eleven": 11,
    "बारह": 12, "barah": 12, "twelve": 12,
    "तेरह": 13, "terah": 13,
    "चौदह": 14, "chaudah": 14,
    "पंद्रह": 15, "pandrah": 15, "fifteen": 15,
    "सोलह": 16, "solah": 16,
    "सत्रह": 17, "satrah": 17,
    "अठारह": 18, "atharah": 18,
    "उन्नीस": 19, "unnees": 19,
    "बीस": 20, "bees": 20, "twenty": 20,
    "पच्चीस": 25, "pachis": 25, "pachhis": 25, "twenty five": 25,
    "तीस": 30, "tees": 30, "thirty": 30,
    "चालीस": 40, "chalis": 40, "forty": 40,
    "पचास": 50, "pachas": 50, "fifty": 50,
    "सौ": 100, "sau": 100, "hundred": 100,
    "दो सौ": 200, "do sau": 200,
    "पांच सौ": 500, "paanch sau": 500,
    "हज़ार": 1000, "hazar": 1000, "thousand": 1000
}

UNIT_WORDS = {
    "kilo": "kg", "kg": "kg", "किलो": "kg", "किग्रा": "kg", "kgs": "kg",
    "gram": "gram", "gm": "gram", "ग्राम": "gram", "gms": "gram",
    "packet": "packet", "pkt": "packet", "पैकेट": "packet", "packets": "packet", "packetts": "packet",
    "litre": "litre", "ltr": "litre", "लीटर": "litre", "litres": "litre", "l": "litre",
    "piece": "piece", "pc": "piece", "पीस": "piece", "नग": "piece", "nag": "piece", "pieces": "piece",
    "dabba": "packet", "डिब्बा": "packet", "botal": "piece", "बोतल": "piece", "bottle": "piece"
}

def normalize_text(text):
    if not text:
        return ""
    text = text.lower().strip()
    text = re.sub(r'[,.!?\'";:]', ' ', text)
    text = re.sub(r'\s+', ' ', text)
    return text

def parse_number_and_unit(phrase):
    """
    Extracts numerical quantity and unit from phrases like:
    '2 kilo', 'aadha kg', 'ek packet', '500 gram', '5'
    """
    phrase = phrase.strip().lower()
    
    # Check multi-word numbers first (e.g., 'do sau', 'dhai kilo')
    qty = None
    unit = None

    # Check direct digits
    digit_match = re.search(r'(\d+(?:\.\d+)?)\s*([a-zA-Z\u0900-\u097F]+)?', phrase)
    if digit_match:
        qty = float(digit_match.group(1))
        unit_raw = digit_match.group(2)
        if unit_raw and unit_raw in UNIT_WORDS:
            unit = UNIT_WORDS[unit_raw]
        return qty, unit

    # Check word numbers
    words = phrase.split()
    for word in words:
        if word in HINDI_NUMBER_WORDS:
            qty = HINDI_NUMBER_WORDS[word]
            break

    for word in words:
        if word in UNIT_WORDS:
            unit = UNIT_WORDS[word]
            break

    return qty, unit

STOP_WORDS = {
    "me", "mein", "में", "ka", "ki", "ke", "ko", "se", "ne", "par", "pe", "bhi", "to", "hi",
    "aur", "and", "or", "tatha", "evam", "hai", "hain", "tha", "the", "thi",
    "karo", "kar", "do", "de", "dijiye", "dena", "le", "lo", "lijiye",
    "jodo", "add", "daalo", "dalo", "lagao", "chadao", "likho", "likh", "banao",
    "chahiye", "packet", "pack", "pkt", "packets", "पैकेट", "kilo", "kg", "kgs", "किलो",
    "gram", "gm", "gms", "ग्राम", "litre", "ltr", "litres", "लीटर", "piece", "pc", "पीस",
    "ek", "do", "teen", "char", "paanch", "che", "saat", "aath", "nau", "dus",
    "aadha", "paav", "derh", "dhaai", "bill", "cart"
}

def clean_product_query(text):
    """Remove numbers, units, action verbs and stop words to isolate product name."""
    clean = normalize_text(text)
    # Remove digits and decimals
    clean = re.sub(r'\b\d+(?:\.\d+)?\b', ' ', clean)
    tokens = clean.split()
    meaningful = [t for t in tokens if t not in STOP_WORDS and len(t) > 1]
    return " ".join(meaningful)

def match_product(query, products_list):
    """
    Find best matching product from the catalog with intelligent scoring.
    """
    if not query:
        return None

    # First clean out stop words and quantity numbers
    isolated_query = clean_product_query(query)
    target_query = isolated_query if isolated_query else normalize_text(query)
    query_tokens = [t for t in target_query.split() if len(t) > 1]

    if not query_tokens:
        return None

    best_match = None
    best_score = 0

    for p in products_list:
        p_en = normalize_text(p["name_en"])
        p_hi = normalize_text(p["name_hi"])
        aliases = [normalize_text(a) for a in (p["aliases"] or "").split(",") if a]
        
        # 1. Exact alias match -> Highest priority
        for a in aliases:
            if a == target_query or a == normalize_text(query):
                return p
                
        # 2. Check if whole target_query is in alias or name
        score = 0
        for a in aliases:
            if target_query in a:
                score += 15
            for qt in query_tokens:
                if qt in a.split():
                    score += 10
                elif qt in a:
                    score += 5

        # 3. Check name_hi and name_en
        for qt in query_tokens:
            if qt in p_en.split():
                score += 8
            elif qt in p_hi.split():
                score += 8
            elif qt in p_en:
                score += 4
            elif qt in p_hi:
                score += 4

        if score > best_score:
            best_score = score
            best_match = p

    if best_score >= 4:
        return best_match
    return None

def extract_amount(text):
    """Extract money amount in Rupees from text"""
    # Look for digits before or after rupaye / rs / ₹
    match = re.search(r'(?:₹|rs\.?|rupaye?|rupees)?\s*(\d+(?:\.\d+)?)\s*(?:₹|rs\.?|rupaye?|rupees)?', text, re.I)
    if match and match.group(1):
        return float(match.group(1))
    
    # Check word numbers
    for word, num in HINDI_NUMBER_WORDS.items():
        if word in text and num >= 10:
            return float(num)
    return 0.0

def parse_voice_command(transcript, products_list=[]):
    """
    Primary NLP intent classifier & entity extractor for DukaanVoice.
    Classifies intent into:
    - ADD_TO_CART: Adding one or more items to active sale
    - REMOVE_FROM_CART: Removing an item
    - CLEAR_CART: Resetting current bill
    - CHECKOUT: Finalizing bill (Cash, UPI, Khata)
    - CHECK_STOCK: Asking about current inventory
    - ADD_STOCK: Updating stock quantity
    - CHECK_PRICE: Inquiring item price
    - KHATA_CREDIT: Giving goods on udhaar / credit
    - KHATA_PAYMENT: Recording customer jama / payment
    - KHATA_BALANCE: Asking customer balance
    - DAILY_SALES: Today's revenue & bills count
    """
    t_clean = normalize_text(transcript)
    result = {
        "raw_transcript": transcript,
        "clean_transcript": t_clean,
        "intent": "UNKNOWN",
        "action": "",
        "entities": {},
        "message": ""
    }

    if not t_clean:
        result["message"] = "कोई आवाज़ या टेक्स्ट नहीं मिला / No speech detected."
        return result

    # 1. Clear cart
    if any(k in t_clean for k in ["clear bill", "bill clear", "naya bill", "reset bill", "new bill", "sab hatao", "clear cart", "क्लियर", "नया बिल", "हटाओ", "सब हटाओ"]):
        result["intent"] = "CLEAR_CART"
        result["message"] = "नया बिल तैयार किया जा रहा है / Starting a new bill."
        return result

    # 2. Checkout / Finalize Bill
    if any(k in t_clean for k in ["finalize", "checkout", "bill bana", "bill complete", "bill pakka karo", "bill print", "bill finish", "बिल बनाओ", "पक्का बिल", "बिल फाइनल"]):
        payment_mode = "Cash"
        if any(u in t_clean for u in ["upi", "online", "gpay", "phonepe", "paytm", "यूपीआई"]):
            payment_mode = "UPI"
        elif any(u in t_clean for u in ["udhaar", "khata", "baaki", "उधार", "खाता"]):
            payment_mode = "Khata"
        result["intent"] = "CHECKOUT"
        result["entities"] = {"payment_mode": payment_mode}
        result["message"] = f"बिल फाइनल किया जा रहा है ({payment_mode}) / Finalizing bill with {payment_mode}."
        return result

    # 3. Khata Payment (Jama)
    # e.g., "Ramesh ne 500 rupaye jama kiye", "Suresh se 200 mila", "Anita ka 300 deposit", "सुरेश ने 500 रुपये जमा किए"
    if any(k in t_clean for k in ["jama", "mila", "payment kiya", "paid", "diye", "deposit", "chukaya", "जमा", "मिला", "चुकाया", "भुगतान"]):
        amount = extract_amount(t_clean)
        name_match = re.search(r'(?:customer\s+)?([a-zA-Z\u0900-\u097F]+)\s+(?:ne|se|ka|ji\s+ne|bhai\s+ne|ने|से|का)', transcript, re.I)
        customer_name = name_match.group(1).title() if name_match else "Customer"
        result["intent"] = "KHATA_PAYMENT"
        result["entities"] = {
            "customer_name": customer_name,
            "amount": amount
        }
        result["message"] = f"{customer_name} के खाते में ₹{amount:g} जमा दर्ज हुआ / Received ₹{amount:g} from {customer_name}."
        return result

    # 4. Khata Credit (Udhaar)
    # e.g., "Ramesh ko 400 rupaye udhaar likho", "Suresh ke khate me 500 likho", "रमेश को 400 रुपये उधार लिखो"
    if any(k in t_clean for k in ["udhaar", "baki", "baaki", "khate me", "khata me", "credit", "likh lo", "likho", "उधार", "उधारी", "बाकी", "खाता", "खाते"]):
        amount = extract_amount(t_clean)
        name_match = re.search(r'([a-zA-Z\u0900-\u097F]+)\s+(?:ko|ke|ka|ji\s+ko|bhai\s+ko|को|के|का)', transcript, re.I)
        customer_name = name_match.group(1).title() if name_match else "Customer"
        result["intent"] = "KHATA_CREDIT"
        result["entities"] = {
            "customer_name": customer_name,
            "amount": amount
        }
        result["message"] = f"{customer_name} के नाम ₹{amount:g} उधारी खाता में दर्ज / Recorded ₹{amount:g} credit for {customer_name}."
        return result

    # 5. Khata Balance Inquiry
    if any(k in t_clean for k in ["khata dikhao", "kitna baaki", "kitna baki", "balance kitna", "check balance", "hisab dikhao", "ledger", "खाता दिखाओ", "हिसाब दिखाओ"]):
        name_match = re.search(r'([a-zA-Z\u0900-\u097F]+)\s+(?:ka|ki|ke|का|की|के)', transcript, re.I)
        customer_name = name_match.group(1).title() if name_match else ""
        result["intent"] = "KHATA_BALANCE"
        result["entities"] = {"customer_name": customer_name}
        result["message"] = f"{customer_name} का खाता चेक किया जा रहा है / Checking khata for {customer_name}."
        return result

    # 6. Check Stock
    # e.g., "Chini ka stock kitna hai?", "Atta kitna bacha hai?", "आटा का कितना स्टॉक बचा है"
    has_stock_word = any(k in t_clean for k in ["stock", "maal", "bacha", "bache", "स्टॉक", "स्टाक", "माल", "बचा", "बचे", "उपलब्ध"])
    has_query_word = any(k in t_clean for k in ["kitna", "kitne", "check", "hai kya", "kya hai", "batao", "dikhao", "कितना", "कितनी", "कितने", "चेक", "है क्या", "क्या है", "बताओ", "दिखाओ"])
    if has_stock_word and has_query_word:
        # Find product
        matched = match_product(t_clean, products_list)
        result["intent"] = "CHECK_STOCK"
        result["entities"] = {"product": matched}
        if matched:
            result["message"] = f"{matched['name_hi']} का स्टॉक {matched['stock_quantity']} {matched['unit']} उपलब्ध है / Stock: {matched['stock_quantity']} {matched['unit']} available."
        else:
            result["message"] = "सामान नहीं मिला / Product not found in catalog."
        return result

    # 7. Add Stock
    # e.g., "Doodh ka stock 10 packet badhao", "add 5 packets sugar to stock", "माल आया"
    if any(k in t_clean for k in ["stock badhao", "stock add", "add stock", "maal aaya", "stock me dalo", "स्टॉक बढ़ाओ", "माल आया"]):
        matched = match_product(t_clean, products_list)
        qty, unit = parse_number_and_unit(t_clean)
        qty = qty or 1.0
        result["intent"] = "ADD_STOCK"
        result["entities"] = {
            "product": matched,
            "quantity": qty,
            "unit": unit or (matched["unit"] if matched else "packet")
        }
        if matched:
            result["message"] = f"{matched['name_hi']} में {qty} {unit or matched['unit']} स्टॉक जोड़ा जा रहा है / Adding {qty} to stock."
        else:
            result["message"] = "सामान नहीं मिला / Product not identified."
        return result

    # 8. Check Price
    # e.g., "Toor dal ka rate kya hai?", "sugar price", "भाव क्या है", "दाम कितना है"
    if any(k in t_clean for k in ["rate", "bhaav", "bhav", "price", "kitne ka", "daam", "रेट", "भाव", "दाम", "कीमत", "कितने का"]):
        matched = match_product(t_clean, products_list)
        result["intent"] = "CHECK_PRICE"
        result["entities"] = {"product": matched}
        if matched:
            result["message"] = f"{matched['name_hi']} का भाव ₹{matched['price']:.2f} प्रति {matched['unit']} है / Price: ₹{matched['price']} per {matched['unit']}."
        else:
            result["message"] = "सामान का भाव नहीं मिला / Product rate not found."
        return result

    # 9. Daily Sales Inquiry
    # e.g., "Aaj kitni sale hui?", "Today total sales", "aaj ka dhandha kitna hua"
    if any(k in t_clean for k in ["aaj kitni sale", "today sales", "total sale", "aaj ka dhandha", "kitna sale hua", "sales summary"]):
        result["intent"] = "DAILY_SALES"
        result["message"] = "आज की बिक्री रिपोर्ट देखी जा रही है / Fetching today's sales summary."
        return result

    # 10. Remove from Cart
    # e.g., "Maggi hatao", "remove sugar", "chini cancel karo"
    if any(k in t_clean for k in ["hatao", "remove", "cancel karo", "delete karo", "kam karo", "mat dalo"]):
        matched = match_product(t_clean, products_list)
        result["intent"] = "REMOVE_FROM_CART"
        result["entities"] = {"product": matched}
        if matched:
            result["message"] = f"{matched['name_hi']} बिल से हटाया गया / Removed {matched['name_en']} from cart."
        else:
            result["message"] = "हटाने के लिए सामान नहीं मिला / Item to remove not matched."
        return result

    # 11. Add to Cart / Multi-Item Billing (Core DukaanVoice Workflow)
    # Handles:
    # "Do kilo chini aur ek packet maggi jodo"
    # "2 packets amul milk and 1 aashirvaad aata"
    # "Tata namak 1 packet, sugar 2 kg"
    items_found = []
    
    # Split by conjunctions like 'aur', 'and', 'tatha', ',', 'plus', 'saath me'
    segments = re.split(r'\s+(?:aur|and|tatha|plus|or)\s+|,\s*', transcript, flags=re.I)
    
    for seg in segments:
        seg_clean = normalize_text(seg)
        # Try to find quantity, unit, and matched product
        qty, unit = parse_number_and_unit(seg_clean)
        
        # Clean out common action words from segment before matching product
        clean_seg = re.sub(r'\b(jodo|add|dalo|lagao|chadao|karo|bill|chahiye|de do|dena|pack|packet|kilo|kg|gram|piece|litres?|litre|ek|do|teen|char|paanch|aadha|paav|derh|dhaai)\b', '', seg_clean)
        clean_seg = clean_seg.strip()
        
        matched = match_product(clean_seg or seg_clean, products_list)
        if matched:
            final_qty = qty if qty and qty > 0 else 1.0
            final_unit = unit or matched["unit"]
            items_found.append({
                "product_id": matched["id"],
                "name_en": matched["name_en"],
                "name_hi": matched["name_hi"],
                "price": matched["price"],
                "quantity": final_qty,
                "unit": final_unit,
                "total_price": round(final_qty * matched["price"], 2)
            })

    if items_found:
        result["intent"] = "ADD_TO_CART"
        result["entities"] = {"items": items_found}
        names = ", ".join([f"{item['quantity']} {item['unit']} {item['name_hi'].split()[0]}" for item in items_found])
        result["message"] = f"बिल में जोड़ा गया: {names} / Added to bill."
        return result

    # Single item fallback attempt
    matched = match_product(t_clean, products_list)
    if matched:
        qty, unit = parse_number_and_unit(t_clean)
        final_qty = qty if qty and qty > 0 else 1.0
        result["intent"] = "ADD_TO_CART"
        result["entities"] = {
            "items": [{
                "product_id": matched["id"],
                "name_en": matched["name_en"],
                "name_hi": matched["name_hi"],
                "price": matched["price"],
                "quantity": final_qty,
                "unit": unit or matched["unit"],
                "total_price": round(final_qty * matched["price"], 2)
            }]
        }
        result["message"] = f"{final_qty} {unit or matched['unit']} {matched['name_hi']} बिल में जोड़ा गया / Added to bill."
        return result

    # Default to unknown with conversational guidance
    result["intent"] = "UNKNOWN"
    result["message"] = f"कमांड समझ नहीं आया: '{transcript}'. आप बोल सकते हैं: '2 किलो चीनी जोड़ो', 'स्टॉक चेक करो', या 'रमेश का खाता'."
    return result
