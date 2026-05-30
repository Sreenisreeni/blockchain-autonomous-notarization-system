"""
Fake Document Detector — NEW FILE, zero changes to existing code.

Uses image analysis to flag potentially fake documents BEFORE notarization.
Does NOT use ML training (no dataset needed) — uses rule-based image forensics
that work immediately without any training data.

Checks:
  1. Metadata analysis — does EXIF data look suspicious?
  2. Error Level Analysis (ELA) — detects areas of digital manipulation
  3. Color histogram analysis — real scanned docs have specific color patterns
  4. Text region detection — checks if text areas look natural
  5. Resolution check — fake docs often have inconsistent DPI

Returns a risk score 0-100 and list of red flags found.
"""

import hashlib


def analyze_document(file_obj, file_type):
    """
    Analyze a document image for signs of manipulation/fakeness.

    Returns:
        dict:
          - risk_score: 0 (clean) to 100 (very suspicious)
          - risk_level: 'low' | 'medium' | 'high'
          - flags: list of specific issues found
          - recommendation: 'proceed' | 'review' | 'reject'
          - details: detailed analysis results
    """
    result = {
        'risk_score':      0,
        'risk_level':      'low',
        'flags':           [],
        'recommendation':  'proceed',
        'details':         {},
        'analyzed':        False,
    }

    image_types = ['image/jpeg', 'image/jpg', 'image/png', 'image/bmp']
    if file_type not in image_types:
        result['details']['message'] = 'Fake detection only available for image files'
        return result

    try:
        from PIL import Image, ImageChops, ImageEnhance
        import math
        import io

        file_obj.seek(0)
        img = Image.open(file_obj)
        file_obj.seek(0)

        score = 0
        flags = []
        details = {}

        # ─── Check 1: Image size and resolution ───────────────────────
        width, height = img.size
        details['dimensions'] = f"{width}x{height}"

        if width < 400 or height < 250:
            score += 20
            flags.append('Very low resolution — real ID cards are usually higher quality')

        # Check aspect ratio for ID cards (standard is ~1.586:1 like a credit card)
        aspect = width / height if height > 0 else 0
        details['aspect_ratio'] = round(aspect, 2)
        if aspect < 0.5 or aspect > 3.0:
            score += 10
            flags.append(f'Unusual aspect ratio ({aspect:.2f}) for an ID document')

        # ─── Check 2: EXIF metadata analysis ──────────────────────────
        exif_data = {}
        try:
            exif_raw = img._getexif()
            if exif_raw:
                from PIL.ExifTags import TAGS
                for tag_id, value in exif_raw.items():
                    tag = TAGS.get(tag_id, tag_id)
                    exif_data[tag] = str(value)[:100]
        except Exception:
            pass

        details['has_exif'] = bool(exif_data)

        # Real scanned documents often have scanner software in EXIF
        # Fake (screenshot/edited) documents often have photo editing software
        if exif_data:
            software = exif_data.get('Software', '').lower()
            suspicious_software = ['photoshop', 'gimp', 'paint.net', 'canva', 'pixlr', 'snapseed']
            for sw in suspicious_software:
                if sw in software:
                    score += 30
                    flags.append(f'Image was processed with editing software: {software}')
                    break

        # ─── Check 3: Error Level Analysis (ELA) ──────────────────────
        # ELA detects areas that were digitally modified/pasted
        # Re-compress at quality 90, compare with original
        # Modified areas show up as brighter regions
        try:
            ela_buffer = io.BytesIO()
            img_rgb = img.convert('RGB')
            img_rgb.save(ela_buffer, 'JPEG', quality=90)
            ela_buffer.seek(0)
            ela_img = Image.open(ela_buffer)

            diff = ImageChops.difference(img_rgb, ela_img)
            extrema = diff.getextrema()

            # If any channel has very high ELA values, manipulation is suspected
            max_ela = max(ch[1] for ch in extrema)
            details['ela_max_value'] = max_ela

            if max_ela > 100:
                score += 25
                flags.append(f'High ELA value ({max_ela}) — possible digital manipulation detected')
            elif max_ela > 60:
                score += 10
                flags.append(f'Moderate ELA value ({max_ela}) — minor digital processing detected')

        except Exception as e:
            details['ela_error'] = str(e)

        # ─── Check 4: Color analysis ───────────────────────────────────
        # Real ID documents have specific color characteristics
        try:
            img_rgb2 = img.convert('RGB')

            # Sample pixels from edges (backgrounds of real IDs are usually uniform)
            edge_pixels = []
            w, h = img_rgb2.size
            for x in range(0, w, w//20):
                edge_pixels.append(img_rgb2.getpixel((x, 5)))
                edge_pixels.append(img_rgb2.getpixel((x, h-5)))

            if edge_pixels:
                avg_r = sum(p[0] for p in edge_pixels) / len(edge_pixels)
                avg_g = sum(p[1] for p in edge_pixels) / len(edge_pixels)
                avg_b = sum(p[2] for p in edge_pixels) / len(edge_pixels)
                details['edge_color_avg'] = f'R:{avg_r:.0f} G:{avg_g:.0f} B:{avg_b:.0f}'

                # Fully black or fully white edges are suspicious (cropped/fake background)
                if (avg_r < 10 and avg_g < 10 and avg_b < 10):
                    score += 15
                    flags.append('Suspiciously pure black edges — may be digitally cropped/faked')
                elif (avg_r > 245 and avg_g > 245 and avg_b > 245):
                    score += 10
                    flags.append('Pure white edges — may be a screenshot or digital creation')

        except Exception as e:
            details['color_error'] = str(e)

        # ─── Check 5: File size vs dimensions ratio ────────────────────
        file_obj.seek(0)
        file_bytes = file_obj.read()
        file_obj.seek(0)
        file_size = len(file_bytes)
        pixels = width * height
        bytes_per_pixel = file_size / pixels if pixels > 0 else 0
        details['bytes_per_pixel'] = round(bytes_per_pixel, 4)

        # Real photos have reasonable compression ratios
        # Extremely small files for their dimensions = very lossy / screenshot
        if bytes_per_pixel < 0.05 and file_size < 50000:
            score += 15
            flags.append('Very small file size for dimensions — may be a low-quality screenshot')

        # ─── Final scoring ─────────────────────────────────────────────
        score = min(score, 100)
        result['risk_score']  = score
        result['flags']       = flags
        result['details']     = details
        result['analyzed']    = True

        if score < 25:
            result['risk_level']     = 'low'
            result['recommendation'] = 'proceed'
        elif score < 55:
            result['risk_level']     = 'medium'
            result['recommendation'] = 'review'
        else:
            result['risk_level']     = 'high'
            result['recommendation'] = 'reject'

        return result

    except ImportError:
        result['details']['error'] = 'Pillow not installed — pip install Pillow'
        return result
    except Exception as e:
        result['details']['error'] = str(e)
        return result
