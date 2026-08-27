# base.py
from pathlib import Path
import os

BASE_DIR = Path(__file__).resolve().parents[2]

TEMPLATE_DIR = Path(os.getenv("TEMPLATES_DIR", BASE_DIR.parent / "templates"))
SECURITY_LETTER_TEMPLATE = TEMPLATE_DIR / "security_letter" / "security_letter.tex.jinja"

# Uploads folder
UPLOAD_DIR = Path(os.getenv("UPLOAD_DIR", BASE_DIR / "uploads"))
PHOTOS_DIR = Path(os.getenv("PHOTOS_DIR", UPLOAD_DIR / "photo"))
CNIC_DIR = Path(os.getenv("CNIC_DIR", UPLOAD_DIR / "cnic"))
UNIVERSITY_ID_CARD_DIR = Path(os.getenv("UNIVERSITY_ID_CARD_DIR", UPLOAD_DIR / "university_id_card"))
CV_DIR = Path(os.getenv("CV_DIR", UPLOAD_DIR / "cv"))
SIGNATURE_DIR = Path(os.getenv("SIGNATURE_DIR", UPLOAD_DIR / "signatures"))

GENERATED_DIR = Path(os.getenv("GENERATED_DIR", BASE_DIR / "documents"))

QR_CODE_DIR = GENERATED_DIR / "qr_codes"
OFFER_LETTER_DIR = GENERATED_DIR / "offer_letters"
INTERNSHIP_CERTIFICATE_DIR = GENERATED_DIR / "internship_certificates"
ID_CARD_DIR = GENERATED_DIR / "id_cards"
SECURITY_LETTER_DIR = GENERATED_DIR / "security_letters"