import os
from dotenv import load_dotenv
from google import genai

load_dotenv()
try:
    client = genai.Client()
    models = client.models.list()
    for m in models:
        print(m.name)
except Exception as e:
    import traceback
    traceback.print_exc()
