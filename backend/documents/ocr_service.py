"""
OCR Service — NEW FILE, does not touch any existing code.

Solves: "Same Aadhaar different photo quality = different hash" problem.
Fix:    Extract TEXT content from image → hash the text, not the image bytes.
        Same card → same text → same hash, regardless of photo quality.

How to use (optional — existing upload still works as before):
  from documents.ocr_service import get_content_hash
  content_hash = get_content_hash(file_obj, file_type)
"""

import hashlib
import re


def extract_text_from_image(file_obj):
    """
    Extract text from image using Tesseract OCR.
    Returns raw extracted text string.
    """
    try:
        import pytesseract
        from PIL import Image
        import io

        file_obj.seek(0)
        image = Image.open(file_obj)

        # Preprocess: convert to grayscale for better OCR accuracy
        image = image.convert('L')

        # Extract text
        raw_text = pytesseract.image_to_string(image, lang='eng')
        file_obj.seek(0)
        return raw_text

    except ImportError:
        print("[OCR] pytesseract not installed — pip install pytesseract Pillow")
        return None
    except Exception as e:
        print(f"[OCR] Error extracting text: {e}")
        return None


def extract_text_from_pdf(file_obj):
    """
    Extract text from PDF file.
    Works for digital PDFs (like official Aadhaar PDF from DigiLocker).
    """
    try:
        import pdfplumber
        import io

        file_obj.seek(0)
        content = file_obj.read()
        file_obj.seek(0)

        with pdfplumber.open(io.BytesIO(content)) as pdf:
            text = ""
            for page in pdf.pages:
                page_text = page.extract_text()
                if page_text:
                    text += page_text + "\n"
        return text

    except ImportError:
        print("[OCR] pdfplumber not installed — pip install pdfplumber")
        return None
    except Exception as e:
        print(f"[OCR] PDF text extraction error: {e}")
        return None


def clean_text(raw_text):
    """
    Normalize text so minor differences (spaces, newlines, case)
    don't affect the hash.
    Example: "Arjun  Kumar\n" and "arjun kumar" → same after cleaning
    """
    if not raw_text:
        return ""

    # Lowercase everything
    text = raw_text.lower()

    # Remove extra whitespace and newlines
    text = re.sub(r'\s+', ' ', text)

    # Remove special characters except alphanumeric and basic punctuation
    text = re.sub(r'[^\w\s@./:-]', '', text)

    # Strip leading/trailing whitespace
    text = text.strip()

    return text


def extract_aadhaar_fields(text):
    """
    Extract key fields from Aadhaar card text.
    Hash only the important fields (name, DOB, Aadhaar number)
    so photo background, watermarks etc. don't affect the hash.
    """
    fields = {}

    # Extract Aadhaar number (12 digits, may be spaced as XXXX XXXX XXXX)
    aadhaar_pattern = r'\b\d{4}\s?\d{4}\s?\d{4}\b'
    aadhaar_match = re.search(aadhaar_pattern, text)
    if aadhaar_match:
        # Remove spaces to normalize
        fields['aadhaar_number'] = re.sub(r'\s', '', aadhaar_match.group())

    # Extract Date of Birth (DD/MM/YYYY or DD-MM-YYYY or Year of Birth: YYYY)
    dob_pattern = r'\b(\d{2}[/\-]\d{2}[/\-]\d{4}|\d{4})\b'
    dob_match = re.search(r'(?:dob|date of birth|birth)[:\s]+(' + dob_pattern + r')', text, re.IGNORECASE)
    if dob_match:
        fields['dob'] = dob_match.group(1)

    # Extract name (line after "name" keyword or before DOB)
    name_match = re.search(r'(?:name)[:\s]+([a-zA-Z\s]{3,50})', text, re.IGNORECASE)
    if name_match:
        fields['name'] = name_match.group(1).strip()

    return fields


def get_content_hash(file_obj, file_type):
    """
    MAIN FUNCTION — call this to get a content-based hash.

    For images (Aadhaar photo): extracts text via OCR → hashes normalized text
    For PDFs (digital Aadhaar): extracts text → hashes normalized text
    For other files: falls back to standard SHA-256 of file bytes

    Returns:
        dict with:
          - content_hash: the stable hash (same doc = same hash regardless of photo quality)
          - method: 'ocr' | 'pdf_text' | 'sha256_fallback'
          - extracted_text: the raw text found (for debugging)
          - fields: key fields extracted (aadhaar number, name, dob)
    """
    result = {
        'content_hash': None,
        'method': None,
        'extracted_text': None,
        'fields': {},
    }

    image_types = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/bmp']
    pdf_types   = ['application/pdf']

    if file_type in image_types:
        # OCR path — extract text from photo
        raw_text = extract_text_from_image(file_obj)

        if raw_text and len(raw_text.strip()) > 10:
            cleaned  = clean_text(raw_text)
            fields   = extract_aadhaar_fields(cleaned)

            # If we found key fields, hash only those (most stable)
            if fields.get('aadhaar_number'):
                hash_input = (
                    fields.get('aadhaar_number', '') +
                    fields.get('name', '') +
                    fields.get('dob', '')
                )
                content_hash = hashlib.sha256(hash_input.encode()).hexdigest()
                result.update({
                    'content_hash':   content_hash,
                    'method':         'ocr_fields',
                    'extracted_text': raw_text,
                    'fields':         fields,
                })
            else:
                # Hash full cleaned text if no specific fields found
                content_hash = hashlib.sha256(cleaned.encode()).hexdigest()
                result.update({
                    'content_hash':   content_hash,
                    'method':         'ocr_fulltext',
                    'extracted_text': raw_text,
                    'fields':         fields,
                })
            return result

    elif file_type in pdf_types:
        # PDF text extraction path
        raw_text = extract_text_from_pdf(file_obj)

        if raw_text and len(raw_text.strip()) > 10:
            cleaned      = clean_text(raw_text)
            fields       = extract_aadhaar_fields(cleaned)
            content_hash = hashlib.sha256(cleaned.encode()).hexdigest()
            result.update({
                'content_hash':   content_hash,
                'method':         'pdf_text',
                'extracted_text': raw_text,
                'fields':         fields,
            })
            return result

    # Fallback — standard SHA-256 of file bytes (existing behaviour)
    file_obj.seek(0)
    sha256 = hashlib.sha256()
    for chunk in iter(lambda: file_obj.read(8192), b''):
        sha256.update(chunk)
    file_obj.seek(0)

    result.update({
        'content_hash': sha256.hexdigest(),
        'method':       'sha256_fallback',
        'fields':       {},
    })
    return result
