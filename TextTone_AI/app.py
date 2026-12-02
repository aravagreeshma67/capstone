import os
from flask import Flask, render_template, request, jsonify
from dotenv import load_dotenv
from google import genai

load_dotenv()

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 1 * 1024 * 1024

MODEL_NAME = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")

def ask_gemini(prompt: str) -> str:
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise RuntimeError("Gemini API key is missing. Add it to your .env file.")
    client = genai.Client(api_key=api_key)
    response = client.models.generate_content(
        model=MODEL_NAME,
        contents=prompt
    )
    result = getattr(response, "text", None)
    if not result:
        raise RuntimeError("The AI returned an empty response. Please try again.")
    return result.strip()

@app.get("/")
def home():
    return render_template("index.html")

@app.post("/api/transform")
def transform():
    data = request.get_json(silent=True) or {}
    original = (data.get("text") or "").strip()
    tone = (data.get("tone") or "Friendly").strip()
    intensity = (data.get("intensity") or "Balanced").strip()
    audience = (data.get("audience") or "General audience").strip()
    length = (data.get("length") or "Keep similar length").strip()
    action = (data.get("action") or "transform").strip()

    if not original:
        return jsonify(error="Please enter some text first."), 400
    if len(original) > 8000:
        return jsonify(error="Please keep your text under 8,000 characters."), 400

    if action == "multi":
        prompt = f"""
You are TextTone AI, an expert writing assistant.
Create exactly three distinct rewrites of the user's text:
1. A natural, balanced version.
2. A more expressive version.
3. A concise version.
Use this target tone: {tone}.
Audience: {audience}.
Tone intensity: {intensity}.
Length preference: {length}.
Preserve the original meaning and important facts. Do not invent details.
Return only valid JSON in this exact structure:
{{"versions":[{{"label":"Balanced","text":"..."}},{{"label":"Expressive","text":"..."}},{{"label":"Concise","text":"..."}}]}}
User text:
{original}
"""
        try:
            raw = ask_gemini(prompt)
            import json
            cleaned = raw.replace("```json", "").replace("```", "").strip()
            parsed = json.loads(cleaned)
            versions = parsed.get("versions", [])
            if len(versions) < 3:
                raise ValueError("Incomplete response")
            return jsonify(versions=versions[:3])
        except Exception:
            # Fallback to a readable single response if JSON formatting fails.
            try:
                fallback = ask_gemini(
                    f"Rewrite this text in a {tone} tone for {audience}. "
                    f"Intensity: {intensity}. Length: {length}. Preserve meaning. "
                    f"Give three clearly labelled versions: Balanced, Expressive, Concise.\n\n{original}"
                )
                return jsonify(versions=[{"label":"AI suggestions","text":fallback}])
            except Exception as e:
                return jsonify(error=str(e)), 500

    if action == "analyze":
        prompt = f"""
Analyze the emotional tone of the text below. Identify the main emotion, secondary emotions if any,
the overall communication style, and one gentle suggestion for improving clarity.
Do not diagnose the writer or make assumptions about their personality.
Return concise plain text with these headings: Main emotion, Communication style, Helpful suggestion.
Text:
{original}
"""
    elif action == "suggest":
        prompt = f"""
You are a thoughtful writing coach. Give 4 practical improvements for the text below.
Focus on clarity, grammar, word choice and flow. Do not rewrite the whole text.
Use short bullet points and be kind.
Text:
{original}
"""
    elif action == "explain":
        prompt = f"""
Explain in 3 short bullet points what changed when rewriting the original text into a {tone} tone
for {audience}, with {intensity.lower()} intensity and the length preference '{length}'.
If the original and rewritten text are provided, compare them.
Original:
{original}
Rewritten:
{(data.get("rewritten") or "").strip()}
"""
    else:
        prompt = f"""
You are TextTone AI, a careful writing assistant.
Rewrite the user's text in a {tone} tone.
Audience: {audience}.
Tone intensity: {intensity}.
Length preference: {length}.
Rules:
- Preserve the original meaning, facts, names, dates and intent.
- Do not add information or change the message's purpose.
- Make the wording sound natural, not robotic.
- Return only the rewritten text, with no introduction or quotation marks.
Text:
{original}
"""

    try:
        result = ask_gemini(prompt)
        return jsonify(result=result)
    except Exception as e:
        message = str(e)
        if "API key is missing" in message:
            return jsonify(error=message), 503
        return jsonify(error="Gemini could not complete that request. Check your API key, internet connection and free-tier limits, then try again.", detail=message), 502

@app.errorhandler(413)
def too_large(_error):
    return jsonify(error="The submitted text is too large. Please use a shorter text."), 413

if __name__ == "__main__":
    app.run(debug=True, port=5000)
