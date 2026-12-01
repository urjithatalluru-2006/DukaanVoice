import os
import io
import json
import base64
from dotenv import load_dotenv

load_dotenv()

LANG_NAMES = {
    "hi-IN": "Hindi / Hinglish",
    "en-IN": "Indian English",
    "ta-IN": "Tamil",
    "te-IN": "Telugu",
    "mr-IN": "Marathi",
}

class GeminiClient:
    def __init__(self, api_key=None):
        self.api_key = api_key or os.getenv("GEMINI_API_KEY", "").strip()
        self._init_client()

    def _init_client(self):
        self.client = None
        if self.api_key:
            try:
                from google import genai
                self.client = genai.Client(api_key=self.api_key)
            except Exception as e:
                print(f"Error initializing Google GenAI Client: {e}")

    def set_api_key(self, key):
        self.api_key = key.strip() if key else ""
        self._init_client()

    def is_configured(self):
        return bool(self.api_key and self.client)

    def process_voice_audio_with_gemini(self, audio_bytes, mime_type="audio/webm", products_catalog=[], language_code="hi-IN"):
        """
        Multimodal Audio Understanding with Google Gemini:
        Sends recorded voice audio bytes directly to Gemini to transcribe, understand intent,
        extract Kirana entities, and generate conversational Indian retail response.
        """
        lang_label = LANG_NAMES.get(language_code, "Hindi / Hinglish")
        if self.is_configured():
            try:
                from google.genai import types

                # Catalog summary to assist matching
                catalog_hints = [
                    f"id:{p['id']}, en:{p['name_en']}, hi:{p['name_hi']}, price:{p['price']}, unit:{p['unit']}"
                    for p in products_catalog[:30]
                ]
                catalog_str = "\n".join(catalog_hints)

                system_prompt = f"""You are DukaanVoice AI, an expert Indian Kirana store assistant.
Listen carefully to the audio file recorded by a shopkeeper (preferred language: {lang_label}, code: {language_code}, or mixed Indian English).
1. Transcribe the exact words spoken.
2. Identify the intent:
   - ADD_TO_CART: adding items to bill/cart
   - REMOVE_FROM_CART: removing item from bill
   - CLEAR_CART: clear bill / start new bill
   - CHECKOUT: finalize bill (Cash, UPI, Khata)
   - CHECK_STOCK: asking stock of item
   - ADD_STOCK: increasing stock of item
   - CHECK_PRICE: asking price/rate of item
   - KHATA_CREDIT: giving goods on credit/udhaar (e.g. Ramesh ko 400 udhaar)
   - KHATA_PAYMENT: customer payment/jama (e.g. Suresh ne 500 jama kiye)
   - KHATA_BALANCE: balance inquiry
   - DAILY_SALES: total sales inquiry
   - UNKNOWN: not understood
3. Extract entities matching our catalog where applicable:
Catalog:
{catalog_str}

Output strictly valid JSON with no markdown wrapping:
{{
  "transcript": "<transcription>",
  "intent": "<INTENT>",
  "entities": {{
    "items": [{{"product_id": <id>, "name_en": "...", "name_hi": "...", "quantity": <num>, "unit": "...", "price": <price>, "total_price": <price*qty>}}],
    "product": {{"id": <id>, "name_en": "...", "name_hi": "..."}},
    "customer_name": "<name if khata>",
    "amount": <amount if khata>,
    "quantity": <num>,
    "unit": "<unit>",
    "payment_mode": "Cash|UPI|Khata"
  }},
  "spoken_response": "<Conversational response in {lang_label} to speak back to the shopkeeper>"
}}
"""
                # Normalize mime type for Gemini
                clean_mime = mime_type.split(";")[0].strip()
                if clean_mime not in ["audio/webm", "audio/wav", "audio/mp3", "audio/ogg", "audio/aac", "audio/flac"]:
                    clean_mime = "audio/webm"

                audio_part = types.Part.from_bytes(data=audio_bytes, mime_type=clean_mime)
                
                # Use gemini-2.5-flash or gemini-2.0-flash
                model_name = "gemini-2.5-flash"
                try:
                    response = self.client.models.generate_content(
                        model=model_name,
                        contents=[audio_part, system_prompt],
                        config=types.GenerateContentConfig(
                            response_mime_type="application/json",
                            temperature=0.2
                        )
                    )
                except Exception:
                    # Fallback to gemini-2.0-flash
                    response = self.client.models.generate_content(
                        model="gemini-2.0-flash",
                        contents=[audio_part, system_prompt],
                        config=types.GenerateContentConfig(
                            response_mime_type="application/json",
                            temperature=0.2
                        )
                    )

                if response and response.text:
                    cleaned_json = response.text.strip()
                    if cleaned_json.startswith("```json"):
                        cleaned_json = cleaned_json[7:]
                    if cleaned_json.endswith("```"):
                        cleaned_json = cleaned_json[:-3]
                    parsed = json.loads(cleaned_json.strip())
                    return {
                        "success": True,
                        "source": "gemini_multimodal_audio",
                        "transcript": parsed.get("transcript", ""),
                        "intent": parsed.get("intent", "UNKNOWN"),
                        "entities": parsed.get("entities", {}),
                        "message": parsed.get("spoken_response", "")
                    }
            except Exception as e:
                print(f"Gemini audio processing error: {e}")

        # Fallback to SpeechRecognition (Google STT) if Gemini key not set or offline
        try:
            import speech_recognition as sr
            r = sr.Recognizer()
            with io.BytesIO(audio_bytes) as audio_file:
                with sr.AudioFile(audio_file) as source:
                    audio_data = r.record(source)
                    try:
                        transcript = r.recognize_google(audio_data, language=language_code or "hi-IN")
                    except Exception:
                        transcript = r.recognize_google(audio_data, language="en-IN")

                    return {
                        "success": True,
                        "source": "google_speech_recognition",
                        "transcript": transcript,
                        "intent": None # Will be parsed by nlp_parser
                    }
        except Exception as e:
            print(f"Fallback audio transcription error: {e}")

        return {
            "success": False,
            "source": "none",
            "transcript": "",
            "message": "आवाज़ समझ नहीं आई, कृपया पुनः बोलें / Could not process audio."
        }

    def process_text_with_gemini(self, text, products_catalog=[], language_code="hi-IN"):
        """
        Understand Kirana voice command text with Google Gemini
        """
        lang_label = LANG_NAMES.get(language_code, "Hindi / Hinglish")
        if self.is_configured() and text:
            try:
                from google.genai import types

                catalog_hints = [
                    f"id:{p['id']}, en:{p['name_en']}, hi:{p['name_hi']}, price:{p['price']}, unit:{p['unit']}"
                    for p in products_catalog[:30]
                ]
                catalog_str = "\n".join(catalog_hints)

                prompt = f"""You are DukaanVoice AI, an expert Indian Kirana POS assistant.
Parse this user command (preferred language: {lang_label}, code: {language_code}): "{text}"
Match against Catalog:
{catalog_str}

Output JSON strictly:
{{
  "transcript": "{text}",
  "intent": "ADD_TO_CART|REMOVE_FROM_CART|CLEAR_CART|CHECKOUT|CHECK_STOCK|ADD_STOCK|CHECK_PRICE|KHATA_CREDIT|KHATA_PAYMENT|KHATA_BALANCE|DAILY_SALES|UNKNOWN",
  "entities": {{
    "items": [{{"product_id": <id>, "name_en": "...", "name_hi": "...", "quantity": <num>, "unit": "...", "price": <price>, "total_price": <price*qty>}}],
    "product": {{"id": <id>, "name_en": "...", "name_hi": "..."}},
    "customer_name": "<name if khata>",
    "amount": <amount if khata>,
    "quantity": <num>,
    "unit": "<unit>",
    "payment_mode": "Cash|UPI|Khata"
  }},
  "spoken_response": "<Conversational response in {lang_label} to speak back>"
}}
"""
                response = self.client.models.generate_content(
                    model="gemini-2.5-flash",
                    contents=prompt,
                    config=types.GenerateContentConfig(
                        response_mime_type="application/json",
                        temperature=0.1
                    )
                )

                if response and response.text:
                    cleaned_json = response.text.strip()
                    if cleaned_json.startswith("```json"):
                        cleaned_json = cleaned_json[7:]
                    if cleaned_json.endswith("```"):
                        cleaned_json = cleaned_json[:-3]
                    parsed = json.loads(cleaned_json.strip())
                    return {
                        "success": True,
                        "source": "gemini_text",
                        "transcript": text,
                        "intent": parsed.get("intent", "UNKNOWN"),
                        "entities": parsed.get("entities", {}),
                        "message": parsed.get("spoken_response", "")
                    }
            except Exception as e:
                print(f"Gemini text processing error: {e}")

        return None

    def text_to_speech(self, text, language_code="hi-IN"):
        """
        Generate spoken audio for conversational response.
        If Gemini Audio is enabled or fallback to gTTS.
        """
        if not text:
            return None

        # Fallback to gTTS if network available
        try:
            from gtts import gTTS
            lang_map = {
                "hi-IN": "hi",
                "en-IN": "en",
                "ta-IN": "ta",
                "te-IN": "te",
                "mr-IN": "mr",
            }
            lang = lang_map.get(language_code, (language_code or "hi-IN").split("-")[0])
            tts = gTTS(text=text, lang=lang, slow=False)
            fp = io.BytesIO()
            tts.write_to_fp(fp)
            fp.seek(0)
            b64 = base64.b64encode(fp.read()).decode("utf-8")
            return f"data:audio/mp3;base64,{b64}"
        except Exception:
            return None
