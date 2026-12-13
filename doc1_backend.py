import os
from flask import Flask, request, jsonify
import requests

app = Flask(__name__)

@app.after_request
def add_cors(resp):
    resp.headers['Access-Control-Allow-Origin'] = '*'
    resp.headers['Access-Control-Allow-Headers'] = 'Content-Type'
    resp.headers['Access-Control-Allow-Methods'] = 'POST, OPTIONS'
    return resp

PROVIDERS = [
    ("openrouter", "https://openrouter.ai/api/v1/chat/completions", "openrouter/free", os.environ.get("OPENROUTER_API_KEY")),
]

@app.route("/chat", methods=["POST"])
def chat():
    data = request.get_json()
    message = data.get("message", "")
    history = data.get("history", [])
    messages = [{"role": "system", "content": "You are Doc1, a medical triage assistant. Be concise, safe, recommend seeing a clinician for serious symptoms."}] + history + [{"role": "user", "content": message}]
    last = ""
    for name, url, model, key in PROVIDERS:
        if not key:
            continue
        try:
            r = requests.post(url, headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"}, json={"model": model, "messages": messages, "temperature": 0.4}, timeout=30)
            if r.status_code in (429, 402):
                last = f"{name} rate limited"; continue
            if not r.ok:
                last = f"{name} {r.status_code}"; continue
            reply = r.json()["choices"][0]["message"]["content"]
            return jsonify({"reply": reply, "provider": name})
        except Exception as e:
            last = str(e)
    return jsonify({"error": "All providers exhausted", "detail": last}), 502

if __name__ == "__main__":
    app.run(port=5001)
