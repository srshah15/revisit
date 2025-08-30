
# TikTok Video Summarizer Chrome Extension

A Chrome extension that extracts TikTok video links and generates AI-powered summaries using audio transcription and GPT-4 analysis.

## Features

- **Smart Link Extraction**: Automatically finds TikTok video links on any TikTok page
- **AI-Powered Summaries**: Downloads audio, transcribes it, and generates meaningful explanations
- **Beautiful UI**: Modern, responsive interface with real-time progress updates
- **Batch Processing**: Process multiple videos at once
- **Export Options**: Copy summaries or download as text files
- **New Tab View**: View all summaries in a beautifully formatted new tab
- **Self-Contained**: All backend functionality included in the extension folder

## Setup Instructions

### 1. Install Dependencies

```bash
cd proj/scrapa/scraper
pip install --user -r requirements.txt
```

### 2. Set Up OpenAI API Key

**IMPORTANT**: Never commit your API key to git! Use one of these secure methods:

#### Option A: Environment Variable (Recommended)
```bash
# Windows
set OPENAI_API_KEY=sk-your-actual-api-key-here

# Mac/Linux
export OPENAI_API_KEY=sk-your-actual-api-key-here
```

#### Option B: .env File
1. Copy `env_example.txt` to `.env`
2. Edit `.env` and add your actual API key:
   ```
   OPENAI_API_KEY=sk-your-actual-api-key-here
   ```
3. Install python-dotenv: `pip install python-dotenv`

#### Get Your API Key
1. Go to [OpenAI API Keys](https://platform.openai.com/api-keys)
2. Create a new secret key
3. Copy the key (starts with "sk-...")

### 3. Start the Backend Server

```bash
python backend_server.py
```

The server will start on `http://localhost:5000`

### 4. Load the Chrome Extension

1. Open Chrome and go to `chrome://extensions/`
2. Enable "Developer mode" (toggle in top right)
3. Click "Load unpacked"
4. Select the `scraper` folder
5. The extension should now appear in your extensions list

## Usage

1. **Navigate to a TikTok page** with videos (saved page, profile, etc.)
2. **Click the extension icon** in your Chrome toolbar
3. **Click "Summarize Videos"** to start processing
4. **Wait for processing** - the extension will show real-time progress
5. **View summaries** by clicking "View Summaries" to open in a new tab
6. **Export results** using Copy or Download buttons

## How It Works

1. **Link Extraction**: Content script finds all TikTok video links on the current page
2. **Audio Download**: Backend downloads the audio from each video using yt-dlp
3. **Transcription**: Audio is sent to OpenAI Whisper for speech-to-text conversion
4. **AI Analysis**: GPT-4 generates a natural, contextual explanation of the video content
5. **Results Display**: Summaries are displayed in the extension and can be viewed in a new tab

## File Structure

- `manifest.json` - Extension configuration
- `popup.html` - Extension popup interface
- `popup.js` - Main extension logic and backend integration
- `content.js` - Content script for extracting TikTok links
- `backend_server.py` - Flask server that processes videos
- `backend_functions.py` - Core backend functionality (audio download, transcription, AI analysis)
- `requirements.txt` - Python dependencies and setup instructions
- `env_example.txt` - Example environment file format
- `.gitignore` - Git ignore rules for security

## Backend API Endpoints

- `GET /health` - Health check
- `POST /process_video` - Process a single video
- `GET /status/<request_id>` - Check processing status
- `POST /batch_process` - Process multiple videos

## Security & Privacy

- **API Key Protection**: Never hardcode your OpenAI API key
- **Environment Variables**: Use .env files or system environment variables
- **Git Safety**: .gitignore prevents accidental commits of sensitive files
- **Local Processing**: All processing happens on your local machine
- **No Data Storage**: Audio files are deleted after processing

## Troubleshooting

### Extension not working?
- Make sure the backend server is running on port 5000
- Check that you're on a TikTok page
- Verify your OpenAI API key is set correctly

### Backend connection issues?
- Ensure the server is running: `python backend_server.py`
- Check that port 5000 is not blocked by firewall
- Verify all dependencies are installed

### API Key errors?
- Check that OPENAI_API_KEY environment variable is set
- Verify your API key is valid and has sufficient credits
- Ensure you're not hitting rate limits

### Processing errors?
- Check your internet connection
- Ensure the TikTok video is accessible
- Verify your OpenAI API quota

## Requirements

- Python 3.7+
- Chrome browser
- OpenAI API key
- FFmpeg (for audio processing)
- Internet connection for video processing
