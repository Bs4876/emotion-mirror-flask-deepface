import base64
import cv2
import numpy as np
from flask import Flask, request, jsonify
from flask_cors import CORS
from deepface import DeepFace

app = Flask(__name__)
CORS(app)

def decode_base64_image(image_b64):
    """מפענח תמונת Base64 המגיעה מהדפדפן למערך נומרי של OpenCV"""
    if ',' in image_b64:
        image_b64 = image_b64.split(',')[1]
    img_bytes = base64.b64decode(image_b64)
    np_arr = np.frombuffer(img_bytes, np.uint8)
    return cv2.imdecode(np_arr, cv2.IMREAD_COLOR)

@app.route('/analyze', methods=['POST'])
def analyze_emotion():
    try:
        data = request.get_json()
        if not data or 'image' not in data:
            return jsonify({"status": "error", "message": "Missing image data"}), 400

        img = decode_base64_image(data['image'])
        if img is None:
            return jsonify({"status": "error", "message": "Failed to decode image"}), 400

        # שיפור תאורה וניגודיות אוטומטי (מצוין לעבודה בחדרים חשוכים ומצלמות לפטופ פשוטות)
        lab = cv2.cvtColor(img, cv2.COLOR_BGR2LAB)
        l, a, b = cv2.split(lab)
        clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
        cl = clahe.apply(l)
        limg = cv2.merge((cl, a, b))
        img = cv2.cvtColor(limg, cv2.COLOR_LAB2BGR)

        # הרצת זיהוי הרגש ללא הגבלה קשוחה (מבטיח פעילות רציפה ושוטפת)
        predictions = DeepFace.analyze(img_path=img, actions=['emotion'], enforce_detection=False)
        raw_emotions = {k: float(v) for k, v in predictions[0]['emotion'].items()}

        return jsonify({
            "status": "success",
            "raw_emotions": raw_emotions
        }), 200

    except Exception as e:
        print("Backend Error Logged:", str(e))
        return jsonify({"status": "error", "message": str(e)}), 500

if __name__ == '__main__':
    # הרצת השרת בכתובת המקומית
    app.run(host='0.0.0.0', port=5000, debug=True)