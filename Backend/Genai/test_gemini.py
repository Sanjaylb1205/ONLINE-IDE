import os
from dotenv import load_dotenv
from google import genai
from google.genai import types

load_dotenv()
try:
    print("API KEY:", os.getenv("GOOGLE_API_KEY")[:10] + "...")
    client = genai.Client()
    response = client.models.generate_content(
        model=os.getenv("GEMINI_MODEL", "gemini-flash-latest"),
        config=types.GenerateContentConfig(
            response_mime_type="application/json",
            system_instruction="You must return JSON."
        ),
        contents="Say hi in JSON format like {\"message\": \"hi\"}",
    )
    print("Gemini response:", response.text)
except Exception as e:
    import traceback
    traceback.print_exc()
