import requests
import json
import jwt
import os
from dotenv import load_dotenv

load_dotenv()
secret = os.getenv("JWT_SECRET")
token = jwt.encode({"user": "test"}, secret, algorithm="HS512")

url = "http://localhost:5001/improve-prompt"
data = {"topic": "print even numbers", "language": "cpp"}

try:
    res = requests.post(url, json=data, headers={"Authorization": f"Bearer {token}"})
    print("STATUS:", res.status_code)
    print("TEXT:", res.text)
except Exception as e:
    print("ERROR:", e)
