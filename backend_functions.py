import os
import yt_dlp
from openai import OpenAI
import time

# -------- CONFIGURATION --------
FFMPEG_PATH = r"C:\ffmpeg\ffmpeg-8.0-essentials_build\bin\ffmpeg.exe"
AUDIO_DIR = "downloads_audio"
os.makedirs(AUDIO_DIR, exist_ok=True)

# Get OpenAI API key from environment variable
OPENAI_API_KEY = os.getenv('OPENAI_API_KEY')
if not OPENAI_API_KEY:
    raise ValueError(
        "OpenAI API key not found! Please set the OPENAI_API_KEY environment variable.\n"
        "Windows: set OPENAI_API_KEY=your-api-key-here\n"
        "Mac/Linux: export OPENAI_API_KEY=your-api-key-here\n"
        "Or create a .env file with: OPENAI_API_KEY=your-api-key-here"
    )

# Initialize OpenAI client
client = OpenAI(api_key=OPENAI_API_KEY)

def print_progress_bar(iteration, total, prefix='Progress', suffix='Complete', length=50, fill='█'):
    """Print progress bar"""
    percent = f"{100 * (iteration / float(total)):.1f}"
    filled_length = int(length * iteration // total)
    bar = fill * filled_length + '-' * (length - filled_length)
    print(f'\r{prefix} |{bar}| {percent}% {suffix}', end='', flush=True)
    if iteration == total:
        print()

def download_tiktok_audio(url: str):
    """Download TikTok audio as MP3"""
    ydl_opts = {
        "format": "bestaudio/best",
        "outtmpl": os.path.join(AUDIO_DIR, "%(id)s.%(ext)s"),
        "ffmpeg_location": FFMPEG_PATH,
        "postprocessors": [
            {
                "key": "FFmpegExtractAudio",
                "preferredcodec": "mp3",
                "preferredquality": "192",
            }
        ],
        "quiet": True,
    }

    with yt_dlp.YoutubeDL(ydl_opts) as ydl:
        info = ydl.extract_info(url, download=True)
        mp3_path = os.path.join(AUDIO_DIR, f"{info['id']}.mp3")
    return mp3_path

def transcribe_audio(mp3_path: str):
    """Send MP3 to Whisper and return transcript"""
    with open(mp3_path, "rb") as audio_file:
        transcript = client.audio.transcriptions.create(
            model="whisper-1",
            file=audio_file
        )
    return transcript.text

def extract_value(transcript: str):
    """Explain the video with full context for someone who never watched it"""
    prompt = f"""explain this content to someone who saved it to watch later. 

    be direct and natural - no intro stuff, just jump straight into explaining what this is about.

    use simple, everyday language. write in all lowercase. make it flow naturally from one point to the next.

    focus on:
    • what this is actually about
    • the key points or story being shared
    • why it's interesting or important
    
    Transcript:
    {transcript}
    
    Explanation:"""
    
    try:
        response = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {"role": "system", "content": "You are explaining videos in a casual, direct way like telling a friend what you just watched. Use simple language, all lowercase, and skip any flowery intro language."},
                {"role": "user", "content": prompt}
            ],
            max_tokens=800,
            temperature=0.7
        )
        return response.choices[0].message.content.strip()
    except Exception as e:
        return f"Video explanation failed: {e}"

if __name__ == "__main__":
    url = input("Enter TikTok URL: ").strip()
    print("\nProcessing TikTok video...\n")
    
    # Single progress bar for the entire process
    total_steps = 3
    current_step = 0
    
    # Step 1: Download
    current_step += 1
    print_progress_bar(current_step, total_steps, prefix='Processing', suffix='Downloading audio...')
    mp3_path = download_tiktok_audio(url)
    
    # Step 2: Transcribe
    current_step += 1
    print_progress_bar(current_step, total_steps, prefix='Processing', suffix='Transcribing audio...')
    transcript = transcribe_audio(mp3_path)
    
    # Step 3: Extract value
    current_step += 1
    print_progress_bar(current_step, total_steps, prefix='Processing', suffix='Extracting value...')
    extracted_value = extract_value(transcript)
    
    print("\n" + "="*60)
    print("VIDEO EXPLANATION")
    print("="*60)
    print(extracted_value)
    print("="*60)