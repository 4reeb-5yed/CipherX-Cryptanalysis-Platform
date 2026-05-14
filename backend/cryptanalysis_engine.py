# cryptanalysis_engine.py
import math
import string
import re
from collections import Counter
from typing import List, Dict, Tuple

# Expected English letter frequencies
ENGLISH_FREQS = {
    'A': 0.08167, 'B': 0.01492, 'C': 0.02782, 'D': 0.04253, 'E': 0.12702,
    'F': 0.02228, 'G': 0.02015, 'H': 0.06094, 'I': 0.06966, 'J': 0.00015,
    'K': 0.00772, 'L': 0.04025, 'M': 0.02406, 'N': 0.06749, 'O': 0.07507,
    'P': 0.01929, 'Q': 0.00095, 'R': 0.05987, 'S': 0.06327, 'T': 0.09056,
    'U': 0.02758, 'V': 0.00978, 'W': 0.02360, 'X': 0.00150, 'Y': 0.01974,
    'Z': 0.00074
}

COMMON_BIGRAMS = ['TH', 'HE', 'IN', 'ER', 'AN', 'RE', 'ND', 'ON', 'EN', 'AT']
COMMON_TRIGRAMS = ['THE', 'AND', 'THA', 'ENT', 'ING', 'ION', 'TIO', 'FOR', 'NDE', 'HAS']

class CryptanalysisEngine:
    
    @staticmethod
    def clean_text(text: str) -> str:
        return re.sub(r'[^A-Z]', '', text.upper())

    @staticmethod
    def calculate_chi_squared(text: str) -> float:
        cleaned = CryptanalysisEngine.clean_text(text)
        if not cleaned:
            return float('inf')
        
        length = len(cleaned)
        counts = Counter(cleaned)
        chi_squared = 0.0
        
        for char, expected_prob in ENGLISH_FREQS.items():
            observed_count = counts.get(char, 0)
            expected_count = length * expected_prob
            if expected_count > 0:
                chi_squared += ((observed_count - expected_count) ** 2) / expected_count
                
        return chi_squared

    @staticmethod
    def calculate_entropy(text: str) -> float:
        cleaned = CryptanalysisEngine.clean_text(text)
        if not cleaned:
            return 0.0
            
        length = len(cleaned)
        counts = Counter(cleaned)
        entropy = 0.0
        
        for count in counts.values():
            prob = count / length
            entropy -= prob * math.log2(prob)
            
        return entropy

    @staticmethod
    def index_of_coincidence(text: str) -> float:
        cleaned = CryptanalysisEngine.clean_text(text)
        n = len(cleaned)
        if n <= 1:
            return 0.0
            
        counts = Counter(cleaned)
        numerator = sum(f * (f - 1) for f in counts.values())
        denominator = n * (n - 1)
        return numerator / denominator

    @staticmethod
    def detect_cipher(text: str) -> str:
        cleaned = CryptanalysisEngine.clean_text(text)
        if not cleaned:
            return "unknown"
            
        ic = CryptanalysisEngine.index_of_coincidence(cleaned)
        
        if ic > 0.060:
            return "Caesar or Monoalphabetic Substitution"
        elif 0.035 <= ic <= 0.060:
            return "Vigenère"
        else:
            return "High Entropy / Modern / Unknown"

    @staticmethod
    def brute_force_caesar(ciphertext: str) -> List[Dict]:
        results = []
        for shift in range(26):
            decrypted = []
            for char in ciphertext:
                if char.isalpha():
                    base = ord('A') if char.isupper() else ord('a')
                    decrypted.append(chr((ord(char) - base - shift) % 26 + base))
                else:
                    decrypted.append(char)
                    
            candidate = "".join(decrypted)
            score = CryptanalysisEngine.calculate_chi_squared(candidate)
            
            # Confidence heuristic based on chi-squared (English ~ 10-20 for short texts)
            confidence = max(0.0, 100.0 - (score * 1.5))
            if score < 50:
                confidence = min(100.0, confidence + 20)
                
            results.append({
                "plaintext": candidate,
                "key": f"Shift {shift}",
                "confidence": round(confidence, 2),
                "chi_squared": round(score, 4),
                "method": "Caesar Brute-Force"
            })
            
        results.sort(key=lambda x: x["chi_squared"])
        return results

    @staticmethod
    def solve_rot13(ciphertext: str) -> List[Dict]:
        decrypted = []
        for char in ciphertext:
            if char.isalpha():
                base = ord('A') if char.isupper() else ord('a')
                decrypted.append(chr((ord(char) - base - 13) % 26 + base))
            else:
                decrypted.append(char)
                
        candidate = "".join(decrypted)
        score = CryptanalysisEngine.calculate_chi_squared(candidate)
        confidence = max(0.0, 100.0 - (score * 1.5))
        
        return [{
            "plaintext": candidate,
            "key": "ROT13 (Shift 13)",
            "confidence": round(confidence, 2),
            "chi_squared": round(score, 4),
            "method": "ROT13 Direct Decryption"
        }]

    @staticmethod
    def solve_vigenere(ciphertext: str, max_key_length: int = 15) -> List[Dict]:
        cleaned = CryptanalysisEngine.clean_text(ciphertext)
        if not cleaned:
            return []

        # Find probable key length using IC
        key_length_ics = []
        for kl in range(1, max_key_length + 1):
            avg_ic = 0.0
            for i in range(kl):
                column = cleaned[i::kl]
                avg_ic += CryptanalysisEngine.index_of_coincidence(column)
            avg_ic /= kl
            key_length_ics.append((kl, avg_ic))
            
        key_length_ics.sort(key=lambda x: x[1], reverse=True)
        probable_lengths = [x[0] for x in key_length_ics[:3]]
        
        results = []
        for kl in probable_lengths:
            key = []
            for i in range(kl):
                column = cleaned[i::kl]
                # Frequency analysis on this column (essentially Caesar)
                best_shift = 0
                best_chi = float('inf')
                for shift in range(26):
                    shifted_col = "".join([chr((ord(c) - ord('A') - shift) % 26 + ord('A')) for c in column])
                    chi = CryptanalysisEngine.calculate_chi_squared(shifted_col)
                    if chi < best_chi:
                        best_chi = chi
                        best_shift = shift
                key.append(chr(best_shift + ord('A')))
            
            final_key = "".join(key)
            
            # Decrypt with found key
            decrypted = []
            key_idx = 0
            for char in ciphertext:
                if char.isalpha():
                    base = ord('A') if char.isupper() else ord('a')
                    shift = ord(final_key[key_idx % kl].upper()) - ord('A')
                    decrypted.append(chr((ord(char) - base - shift) % 26 + base))
                    key_idx += 1
                else:
                    decrypted.append(char)
                    
            candidate = "".join(decrypted)
            score = CryptanalysisEngine.calculate_chi_squared(candidate)
            confidence = max(0.0, 100.0 - (score * 1.5))
            
            results.append({
                "plaintext": candidate,
                "key": final_key,
                "confidence": round(confidence, 2),
                "chi_squared": round(score, 4),
                "method": f"Vigenère IC Analysis (Length {kl})"
            })
            
        results.sort(key=lambda x: x["chi_squared"])
        return results

    @staticmethod
    def solve_monoalphabetic(ciphertext: str) -> List[Dict]:
        # Basic frequency substitution mapped to English frequencies
        cleaned = CryptanalysisEngine.clean_text(ciphertext)
        if not cleaned:
            return []
            
        counts = Counter(cleaned)
        sorted_chars = [pair[0] for pair in counts.most_common()]
        sorted_english = sorted(ENGLISH_FREQS.items(), key=lambda x: x[1], reverse=True)
        english_chars = [pair[0] for pair in sorted_english]
        
        mapping = {}
        for i, char in enumerate(sorted_chars):
            if i < len(english_chars):
                mapping[char] = english_chars[i]
                
        decrypted = []
        for char in ciphertext:
            if char.isalpha():
                is_upper = char.isupper()
                mapped_char = mapping.get(char.upper(), char.upper())
                decrypted.append(mapped_char if is_upper else mapped_char.lower())
            else:
                decrypted.append(char)
                
        candidate = "".join(decrypted)
        score = CryptanalysisEngine.calculate_chi_squared(candidate)
        confidence = max(0.0, 50.0 - (score * 0.5)) # Lower confidence for direct mapping
        
        key_str = "".join([f"{k}:{v} " for k, v in mapping.items()])
        
        return [{
            "plaintext": candidate,
            "key": key_str.strip(),
            "confidence": round(confidence, 2),
            "chi_squared": round(score, 4),
            "method": "Monoalphabetic Frequency Mapping"
        }]

    @staticmethod
    def analyze_full(ciphertext: str, cipher_type: str = "auto") -> Dict:
        engine = CryptanalysisEngine()
        
        stats = {
            "entropy": round(engine.calculate_entropy(ciphertext), 4),
            "length": len(ciphertext),
            "letter_frequencies": dict(Counter(engine.clean_text(ciphertext))),
            "index_of_coincidence": round(engine.index_of_coincidence(ciphertext), 4)
        }
        
        detected = engine.detect_cipher(ciphertext) if cipher_type == "auto" else cipher_type
        
        candidates = []
        if detected in ["Caesar", "auto", "Caesar or Monoalphabetic Substitution"]:
            candidates.extend(engine.brute_force_caesar(ciphertext))
            
        if detected in ["ROT13", "auto"]:
            candidates.extend(engine.solve_rot13(ciphertext))
            
        if detected in ["Vigenère", "auto"] or stats["index_of_coincidence"] < 0.060:
            candidates.extend(engine.solve_vigenere(ciphertext))
            
        if detected in ["Monoalphabetic", "auto", "Caesar or Monoalphabetic Substitution"]:
            # Append monoalphabetic last as it produces rougher initial results without hill climbing
            candidates.extend(engine.solve_monoalphabetic(ciphertext))
            
        # Sort all aggregated candidates globally by chi_squared score
        candidates.sort(key=lambda x: x["chi_squared"])
        
        return {
            "detected_cipher": detected,
            "statistics": stats,
            "top_candidates": candidates[:5]
        }