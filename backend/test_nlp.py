import sys
import os
sys.path.insert(0, os.path.dirname(__file__))

from database import get_db_connection
from nlp_parser import parse_voice_command

conn = get_db_connection()
cursor = conn.cursor()
cursor.execute("SELECT * FROM products")
products = [dict(r) for r in cursor.fetchall()]
conn.close()

test_queries = [
    "2 kilo chini aur ek packet maggi bill me jodo",
    "Ramesh ko 400 rupaye udhaar likho",
    "Suresh ne 500 rupaye jama kiye",
    "Atta ka kitna stock bacha hai",
    "Toor dal ka rate kya hai",
    "Bill clear karo"
]

for q in test_queries:
    res = parse_voice_command(q, products)
    print(f"Query: {q} => Intent: {res['intent']}")
    if res.get('entities'):
        print("  Entities:", res['entities'])
    print("  Message:", res['message'])
    print("-" * 50)
