import io
import os
from pathlib import Path

from fastapi import FastAPI, HTTPException, Header, Depends
from fastapi.responses import StreamingResponse, FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
import edge_tts

BASE_DIR = Path(__file__).resolve().parent

app = FastAPI(title="My Text to Speech API")

# Optional API key. If you set an environment variable API_KEY, it is required.
API_KEY = os.getenv("API_KEY")

VOICES = {
    "en-female": "en-IN-NeerjaNeural",
    "en-male": "en-IN-PrabhatNeural",
    "hi-female": "hi-IN-SwaraNeural",
    "hi-male": "hi-IN-MadhurNeural",
    "kn-female": "kn-IN-SapnaNeural",
    "kn-male": "kn-IN-GaganNeural",
    "ta-female": "ta-IN-PallaviNeural",
    "ta-male": "ta-IN-ValluvarNeural",
    "te-female": "te-IN-ShrutiNeural",
    "te-male": "te-IN-MohanNeural",
    "ml-female": "ml-IN-SobhanaNeural",
    "ml-male": "ml-IN-MidhunNeural",
}


def check_key(x_api_key: str | None = Header(default=None)):
    if API_KEY and x_api_key != API_KEY:
        raise HTTPException(status_code=401, detail="Invalid or missing API key")


class TTSRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=2000)
    voice: str = "en-female"
    rate: str = "+0%"


async def make_audio(text: str, voice: str, rate: str) -> io.BytesIO:
    voice_name = VOICES.get(voice, voice)
    buffer = io.BytesIO()
    try:
        communicate = edge_tts.Communicate(text, voice_name, rate=rate)
        async for chunk in communicate.stream():
            if chunk["type"] == "audio":
                buffer.write(chunk["data"])
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"TTS failed: {e}")
    if buffer.tell() == 0:
        raise HTTPException(
            status_code=400, detail="No audio produced. Check the text and voice."
        )
    buffer.seek(0)
    return buffer


@app.get("/voices")
def voices():
    return VOICES


@app.post("/speak", dependencies=[Depends(check_key)])
async def speak_post(req: TTSRequest):
    if not req.text.strip():
        raise HTTPException(status_code=400, detail="Please enter some text")
    audio = await make_audio(req.text, req.voice, req.rate)
    return StreamingResponse(audio, media_type="audio/mpeg")


@app.get("/speak", dependencies=[Depends(check_key)])
async def speak_get(text: str, voice: str = "en-female", rate: str = "+0%"):
    if not text.strip() or len(text) > 2000:
        raise HTTPException(status_code=400, detail="Text must be 1 to 2000 characters")
    audio = await make_audio(text, voice, rate)
    return StreamingResponse(audio, media_type="audio/mpeg")


# Serve the website files (index.html lives in the static folder)
app.mount("/static", StaticFiles(directory=BASE_DIR / "static"), name="static")


@app.get("/")
def home():
    return FileResponse(BASE_DIR / "static" / "index.html")