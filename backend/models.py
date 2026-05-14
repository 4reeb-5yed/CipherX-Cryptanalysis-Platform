# models.py
from pydantic import BaseModel, Field
from typing import List, Dict, Optional, Union

class CipherRequest(BaseModel):
    ciphertext: str = Field(..., description="The encrypted text to analyze")
    cipher_type: Optional[str] = Field("auto", description="Specify cipher or use 'auto'")

class DecryptionCandidate(BaseModel):
    plaintext: str
    key: str
    confidence: float
    chi_squared: float
    method: str

class TextStatistics(BaseModel):
    entropy: float
    length: int
    letter_frequencies: Dict[str, int]
    index_of_coincidence: float

class AnalysisResponse(BaseModel):
    detected_cipher: str
    statistics: TextStatistics
    top_candidates: List[DecryptionCandidate]

class ErrorResponse(BaseModel):
    error: str
    details: str