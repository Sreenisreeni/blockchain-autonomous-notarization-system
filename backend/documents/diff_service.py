"""
Text Diff Service — NEW FILE, zero changes to existing code.

Extracts text from DOCX/PDF and compares with stored original.
Shows exactly what lines were added, deleted or changed.

Add to: backend/documents/diff_service.py
"""

import difflib


def extract_text(file_obj, file_type):
    """Extract plain text from DOCX or PDF file."""
    file_obj.seek(0)

    # DOCX
    if 'wordprocessingml' in file_type or 'msword' in file_type:
        try:
            import docx, io
            file_obj.seek(0)
            doc = docx.Document(io.BytesIO(file_obj.read()))
            return '\n'.join(p.text for p in doc.paragraphs if p.text.strip())
        except Exception as e:
            return None

    # PDF
    elif file_type == 'application/pdf':
        try:
            import pdfplumber, io
            file_obj.seek(0)
            content = file_obj.read()
            with pdfplumber.open(io.BytesIO(content)) as pdf:
                return '\n'.join(
                    page.extract_text() or ''
                    for page in pdf.pages
                ).strip()
        except Exception as e:
            return None

    return None


def compute_diff(original_text, tampered_text):
    """
    Compare original text vs tampered text line by line.
    Returns list of diff lines with type: added / deleted / changed / same
    """
    if not original_text or not tampered_text:
        return []

    orig_lines  = original_text.splitlines()
    tamp_lines  = tampered_text.splitlines()

    differ  = difflib.unified_diff(
        orig_lines, tamp_lines,
        lineterm='', n=0
    )

    results = []
    line_num = 0

    for line in differ:
        if line.startswith('---') or line.startswith('+++'):
            continue
        if line.startswith('@@'):
            # Extract line number from @@ -X +Y @@
            try:
                parts = line.split(' ')
                line_num = int(parts[1].replace('-','').split(',')[0])
            except Exception:
                pass
            continue

        if line.startswith('-'):
            results.append({
                'type':    'deleted',
                'line':    line_num,
                'content': line[1:].strip(),
                'icon':    '➖',
                'color':   'red',
                'label':   'DELETED FROM ORIGINAL',
            })
            line_num += 1
        elif line.startswith('+'):
            results.append({
                'type':    'added',
                'line':    line_num,
                'content': line[1:].strip(),
                'icon':    '➕',
                'color':   'green',
                'label':   'ADDED IN TAMPERED VERSION',
            })
            line_num += 1

    # Pair up deleted+added on same line as "changed"
    final = []
    i = 0
    while i < len(results):
        curr = results[i]
        if (curr['type'] == 'deleted'
                and i + 1 < len(results)
                and results[i+1]['type'] == 'added'):
            next_r = results[i+1]
            final.append({
                'type':         'changed',
                'line':         curr['line'],
                'original':     curr['content'],
                'tampered':     next_r['content'],
                'icon':         '✏',
                'color':        'yellow',
                'label':        'CHANGED',
            })
            i += 2
        else:
            final.append(curr)
            i += 1

    return final


def get_diff_summary(diff_results):
    """Return summary counts of changes."""
    return {
        'total':   len(diff_results),
        'changed': sum(1 for d in diff_results if d['type'] == 'changed'),
        'added':   sum(1 for d in diff_results if d['type'] == 'added'),
        'deleted': sum(1 for d in diff_results if d['type'] == 'deleted'),
    }
