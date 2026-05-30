"""
Perceptual Hash Service — NEW FILE
Detects visually similar images even after editing, renaming or format change.
Add to: backend/documents/phash_service.py
"""


def compute_phash(file_obj):
    """Compute perceptual hash of an image file."""
    try:
        from PIL import Image
        import imagehash
        import io

        file_obj.seek(0)
        img = Image.open(file_obj)
        file_obj.seek(0)

        # Convert to RGB if needed
        if img.mode not in ('RGB', 'L'):
            img = img.convert('RGB')

        ph = imagehash.phash(img)
        return str(ph)

    except ImportError:
        # imagehash not installed — use simpler method
        return _simple_image_hash(file_obj)
    except Exception as e:
        print(f'[pHash] Error: {e}')
        return None


def _simple_image_hash(file_obj):
    """Simple image hash fallback without imagehash library."""
    try:
        from PIL import Image
        import io, hashlib

        file_obj.seek(0)
        img = Image.open(file_obj)
        file_obj.seek(0)

        # Resize to 8x8 and convert to grayscale
        img = img.resize((8, 8), Image.LANCZOS).convert('L')
        pixels = list(img.getdata())
        avg    = sum(pixels) / len(pixels)
        bits   = ''.join('1' if p > avg else '0' for p in pixels)
        return format(int(bits, 2), '016x')

    except Exception as e:
        print(f'[SimpleHash] Error: {e}')
        return None


def phash_similarity(hash1, hash2):
    """
    Compare two perceptual hashes.
    Returns similarity 0-100.
    """
    if not hash1 or not hash2:
        return 0

    if hash1 == hash2:
        return 100

    try:
        import imagehash
        h1 = imagehash.hex_to_hash(hash1)
        h2 = imagehash.hex_to_hash(hash2)
        # Max distance for 64-bit hash is 64
        distance   = h1 - h2
        similarity = (1 - distance / 64) * 100
        return round(max(0, similarity), 1)

    except Exception:
        # Fallback — simple bit comparison
        try:
            b1 = bin(int(hash1, 16))[2:].zfill(64)
            b2 = bin(int(hash2, 16))[2:].zfill(64)
            matching = sum(c1 == c2 for c1, c2 in zip(b1, b2))
            return round(matching / len(b1) * 100, 1)
        except Exception:
            return 0


def find_similar_image(file_obj, threshold=85):
    """
    Search all notarized images for one visually similar to uploaded image.
    Returns (document, similarity_score) or (None, 0).
    """
    uploaded_phash = compute_phash(file_obj)
    if not uploaded_phash:
        return None, 0

    from documents.models import Document

    docs = Document.objects.filter(
        status='notarized',
        file_type__in=['image/jpeg', 'image/jpg', 'image/png',
                       'image/bmp', 'image/tiff']
    ).exclude(perceptual_hash=None)

    best_doc   = None
    best_score = 0

    for doc in docs:
        if not doc.perceptual_hash:
            continue
        score = phash_similarity(uploaded_phash, doc.perceptual_hash)
        if score > best_score:
            best_score = score
            best_doc   = doc

    if best_score >= threshold:
        return best_doc, best_score

    return None, best_score
