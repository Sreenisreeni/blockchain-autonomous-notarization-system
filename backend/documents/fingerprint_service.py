"""
Content Fingerprint Service — NEW FILE
Extracts text fingerprint from documents for similarity matching.
Works for DOCX, PDF, Excel — no filename needed.
Add to: backend/documents/fingerprint_service.py
"""
import hashlib
import difflib


def extract_text_content(file_obj, file_type):
    """Extract full text from any document type."""
    file_obj.seek(0)
    text = ''

    try:
        # DOCX
        if 'wordprocessingml' in file_type or 'msword' in file_type:
            import docx, io
            file_obj.seek(0)
            doc = docx.Document(io.BytesIO(file_obj.read()))
            text = '\n'.join(p.text for p in doc.paragraphs if p.text.strip())

        # PDF
        elif file_type == 'application/pdf':
            import pdfplumber, io
            file_obj.seek(0)
            with pdfplumber.open(io.BytesIO(file_obj.read())) as pdf:
                text = '\n'.join(
                    page.extract_text() or '' for page in pdf.pages
                ).strip()

        # Excel
        elif 'spreadsheet' in file_type or 'excel' in file_type:
            import openpyxl, io
            file_obj.seek(0)
            wb = openpyxl.load_workbook(io.BytesIO(file_obj.read()), read_only=True)
            rows = []
            for ws in wb.worksheets:
                for row in ws.iter_rows(values_only=True):
                    row_text = ' '.join(str(c) for c in row if c is not None)
                    if row_text.strip():
                        rows.append(row_text)
            text = '\n'.join(rows)

    except Exception as e:
        print(f'[Fingerprint] Text extraction error: {e}')
        return None

    return text.strip() if text.strip() else None


def build_fingerprint(text):
    """
    Build a fingerprint dict from text content.
    Stores enough info to detect similarity later.
    """
    if not text:
        return None

    words  = text.split()
    chars  = len(text)
    wcount = len(words)

    return {
        'char_count':    chars,
        'word_count':    wcount,
        'first_200':     text[:200],
        'last_200':      text[-200:],
        'middle_200':    text[chars//2 - 100: chars//2 + 100] if chars > 200 else text,
        'content_hash':  hashlib.sha256(text.encode()).hexdigest(),
    }


def compute_similarity(fp1, fp2):
    """
    Compare two fingerprints and return similarity score 0-100.
    Uses multiple signals for accuracy.
    """
    if not fp1 or not fp2:
        return 0

    scores = []

    # 1. Content hash — exact text match
    if fp1.get('content_hash') == fp2.get('content_hash'):
        return 100  # identical text

    # 2. Word count similarity
    wc1 = fp1.get('word_count', 0)
    wc2 = fp2.get('word_count', 0)
    if wc1 > 0 and wc2 > 0:
        wc_ratio = min(wc1, wc2) / max(wc1, wc2)
        scores.append(wc_ratio * 100)

    # 3. First 200 chars similarity
    f1 = fp1.get('first_200', '')
    f2 = fp2.get('first_200', '')
    if f1 and f2:
        ratio = difflib.SequenceMatcher(None, f1, f2).ratio()
        scores.append(ratio * 100)

    # 4. Last 200 chars similarity
    l1 = fp1.get('last_200', '')
    l2 = fp2.get('last_200', '')
    if l1 and l2:
        ratio = difflib.SequenceMatcher(None, l1, l2).ratio()
        scores.append(ratio * 100)

    # 5. Middle 200 chars similarity
    m1 = fp1.get('middle_200', '')
    m2 = fp2.get('middle_200', '')
    if m1 and m2:
        ratio = difflib.SequenceMatcher(None, m1, m2).ratio()
        scores.append(ratio * 100)

    if not scores:
        return 0

    return round(sum(scores) / len(scores), 1)


def find_similar_document(uploaded_text, threshold=85):
    """
    Search all notarized documents for one similar to uploaded text.
    Returns (document, similarity_score) or (None, 0).
    """
    if not uploaded_text:
        return None, 0

    from documents.models import Document

    uploaded_fp = build_fingerprint(uploaded_text)
    if not uploaded_fp:
        return None, 0

    # Only search notarized documents with fingerprints
    docs = Document.objects.filter(
        status='notarized'
    ).exclude(content_fingerprint=None)

    best_doc   = None
    best_score = 0

    for doc in docs:
        stored_fp = doc.content_fingerprint
        if not stored_fp:
            continue

        score = compute_similarity(uploaded_fp, stored_fp)

        if score > best_score:
            best_score = score
            best_doc   = doc

    if best_score >= threshold:
        return best_doc, best_score

    return None, best_score
