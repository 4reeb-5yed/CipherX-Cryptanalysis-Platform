# main.py
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from models import CipherRequest, AnalysisResponse, ErrorResponse
from cryptanalysis_engine import CryptanalysisEngine

app = FastAPI(
    title="Classical Cryptanalysis Platform API",
    description="Automated analysis and cracking of classical encryption ciphers.",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def read_root():
    return {"status": "online", "system": "CipherX Engine"}

@app.post("/api/v1/analyze", response_model=AnalysisResponse, responses={400: {"model": ErrorResponse}})
def analyze_ciphertext(request: CipherRequest):
    if not request.ciphertext or len(request.ciphertext.strip()) == 0:
        raise HTTPException(status_code=400, detail="Ciphertext cannot be empty.")
        
    try:
        engine = CryptanalysisEngine()
        analysis_result = engine.analyze_full(request.ciphertext, request.cipher_type)
        return analysis_result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Internal engine error: {str(e)}")

@app.post("/api/v1/detect")
def detect_cipher(request: CipherRequest):
    if not request.ciphertext:
        raise HTTPException(status_code=400, detail="Ciphertext cannot be empty.")
    
    engine = CryptanalysisEngine()
    detected = engine.detect_cipher(request.ciphertext)
    ic = engine.index_of_coincidence(request.ciphertext)
    entropy = engine.calculate_entropy(request.ciphertext)
    
    return {
        "detected_cipher": detected,
        "index_of_coincidence": round(ic, 4),
        "entropy": round(entropy, 4)
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)