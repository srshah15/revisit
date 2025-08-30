from flask import Flask, request, jsonify
from flask_cors import CORS
import os
import json
import threading
import time

# Import from local backend_functions.py
from backend_functions import download_tiktok_audio, transcribe_audio, extract_value

app = Flask(__name__)
CORS(app)  # Enable CORS for Chrome extension

# Store processing status
processing_status = {}
processing_queue = {}

@app.route('/health', methods=['GET'])
def health_check():
    return jsonify({"status": "healthy", "message": "TikTok Summarizer Backend Running"})

@app.route('/process_video', methods=['POST'])
def process_video():
    data = request.get_json()
    url = data.get('url')
    
    if not url:
        return jsonify({"error": "No URL provided"}), 400
    
    # Generate a unique ID for this request
    request_id = f"req_{int(time.time() * 1000)}"
    
    # Start processing in background thread
    thread = threading.Thread(target=process_video_background, args=(url, request_id))
    thread.daemon = True
    thread.start()
    
    return jsonify({
        "request_id": request_id,
        "status": "processing",
        "message": "Video processing started"
    })

@app.route('/status/<request_id>', methods=['GET'])
def get_status(request_id):
    if request_id not in processing_status:
        return jsonify({"error": "Request ID not found"}), 404
    
    return jsonify(processing_status[request_id])

def process_video_background(url, request_id):
    """Process video in background thread"""
    try:
        # Update status
        processing_status[request_id] = {
            "status": "downloading",
            "message": "Downloading TikTok audio...",
            "progress": 0
        }
        
        # Step 1: Download audio
        mp3_path = download_tiktok_audio(url)
        processing_status[request_id]["progress"] = 33
        processing_status[request_id]["message"] = "Audio downloaded. Transcribing..."
        
        # Step 2: Transcribe
        transcript = transcribe_audio(mp3_path)
        processing_status[request_id]["progress"] = 66
        processing_status[request_id]["message"] = "Transcription complete. Generating summary..."
        
        # Step 3: Extract value/summary
        summary = extract_value(transcript)
        processing_status[request_id]["progress"] = 100
        processing_status[request_id]["status"] = "completed"
        processing_status[request_id]["message"] = "Processing complete"
        processing_status[request_id]["summary"] = summary
        processing_status[request_id]["transcript"] = transcript
        
        # Clean up audio file
        try:
            os.remove(mp3_path)
        except:
            pass
            
    except Exception as e:
        processing_status[request_id] = {
            "status": "error",
            "message": f"Error: {str(e)}",
            "progress": 0
        }

@app.route('/batch_process', methods=['POST'])
def batch_process():
    """Process multiple videos at once"""
    data = request.get_json()
    urls = data.get('urls', [])
    
    if not urls:
        return jsonify({"error": "No URLs provided"}), 400
    
    batch_id = f"batch_{int(time.time() * 1000)}"
    results = []
    
    for i, url in enumerate(urls):
        request_id = f"{batch_id}_{i}"
        thread = threading.Thread(target=process_video_background, args=(url, request_id))
        thread.daemon = True
        thread.start()
        results.append({"url": url, "request_id": request_id})
    
    return jsonify({
        "batch_id": batch_id,
        "total_videos": len(urls),
        "results": results
    })

if __name__ == '__main__':
    print("Starting TikTok Video Summarizer Backend...")
    print("Server will be available at: http://localhost:5000")
    print("Health check: http://localhost:5000/health")
    app.run(host='0.0.0.0', port=5000, debug=False)
