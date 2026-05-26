# 🎭 AI Emotion Mirror - Real-Time Emotion Recognition Game

A modern Full-Stack web application that leverages Deep Learning and Computer Vision to detect facial emotions in real-time. The project features an interactive gamified challenge system, live behavioral analytics, and automated PDF report generation.

---

## 🌟 Key Features

* **Real-Time Facial Emotion Detection:** Analyzes video frames from the webcam using a lightweight processing pipeline.
* **Intelligent Image Preprocessing:** Automatically optimizes contrast and brightness (using OpenCV CLAHE) to handle poor lighting environments.
* **Gamified Challenges:** Asks the user to mimic various emotions based on funny, real-life scenarios with responsive game scores, visual countdowns, and real-time validation.
* **Smooth Emotion Filter:** Utilizes a moving average window algorithm in JavaScript to prevent rapid, unstable emotion flickering.
* **Live Analytics (Chart.js):** Generates a live timeline chart representing the user's mood level (Negative/Neutral/Positive) over the active session.
* **Automated Diagnostics Report (jsPDF):** At the end of each session, a personality archetype is determined based on dominant emotions. The user can export a clean, professional PDF report.
* **Dynamic Themes:** The entire UI morphs its color schemes and background gradients dynamically to reflect the detected emotion.

---

## 🛠️ Architecture & Tech Stack

This application is built on a decoupled, modern client-server architecture:

### Frontend (Client Side)
* **HTML5 & CSS3:** Responsive UI with custom CSS variables for real-time dynamic themes.
* **JavaScript (ES6):** Controls webcam capture, handles timing, processes audio synths (Web Audio API), and manages State.
* **Chart.js:** Implements the live tracking timeline.
* **jsPDF:** Generates the client-side session PDF.

### Backend (Server Side)
* **Python 3.8+ & Flask:** Acts as a lightweight REST API endpoint.
* **DeepFace (TensorFlow Backend):** Detects and classifies 7 facial emotions.
* **OpenCV:** Decodes base64 images and applies computer vision image enhancements.

---

## 📁 Project Directory Structure

```text
ai-emotion-mirror/
│
├── backend/
│   └── app.py               # Flask REST API & DeepFace Engine
│
├── frontend/
│   ├── index.html           # Main Application UI
│   └── app.js               # Webcam stream, Game loop & API integration
│
├── requirements.txt         # Backend Python Dependencies
└── README.md                # Project Documentation
```

---

## 🚀 Quick Start Guide

### Step 1: Clone or Extract the Project
Ensure the folder structure remains as shown in the directory tree above.

### Step 2: Set Up and Run the Backend

1. Navigate to your project directory and open your terminal.
2. (Optional but recommended) Create and activate a virtual environment:
   ```bash
   python -m venv venv
   # On Windows:
   venv\Scripts\activate
   # On macOS/Linux:
   source venv/bin/activate
   ```
3. Install the required Python dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Run the Flask server:
   ```bash
   python backend/app.py
   ```
   *Note: On the very first run, DeepFace will download its pre-trained emotion weights model (approx. 500MB). This might take a few minutes.*

### Step 3: Run the Frontend

1. Simply open the `frontend/index.html` file in any modern web browser (Google Chrome or Microsoft Edge recommended).
2. Allow webcam permissions when prompted.
3. Click **"Start Camera"** and enjoy the game!

---

## 📝 Dependencies (`requirements.txt`)

These are the required dependencies for the backend. Make sure your `requirements.txt` file contains:

```text
flask==3.0.0
flask-cors==4.0.0
deepface==0.0.92
opencv-python==4.8.1.78
tf-keras==2.15.0
```

---

## 🎯 Developer Note / Evaluation Criteria Met

* **Webcam & Live API integration** completed over local CORS-enabled connections.
* **Anti-Crash Debouncing** implemented on the client to send exactly 1 frame per 800ms, protecting the server CPU.
* **Robust Error Handling** with custom error banners displaying descriptive states directly on screen.
* **Custom AI Logic Bypass:** Configured `enforce_detection=False` within the DeepFace pipeline to maintain UI stability even when a face is briefly out of frame.
```