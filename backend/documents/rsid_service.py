"""
RSID Analysis Service — NEW FILE, zero changes to existing code.

Reads internal XML of DOCX files to find unique editing sessions.
Each time someone saves a Word document, a unique RSID is generated
and tagged to every paragraph edited in that session.

Add to: backend/documents/rsid_service.py
"""

import zipfile
import io
import re
from collections import defaultdict
from xml.etree import ElementTree as ET


def analyze_rsid(file_obj, content):
    """
    Analyze RSID tags inside DOCX XML to find editing sessions.

    Returns:
        dict with session count, paragraph details, suspicious patterns
    """
    result = {
        'total_sessions':    0,
        'sessions':          [],
        'total_paragraphs':  0,
        'suspicious':        False,
        'suspicious_reasons':[],
        'error':             None,
    }

    try:
        with zipfile.ZipFile(io.BytesIO(content), 'r') as z:
            if 'word/document.xml' not in z.namelist():
                result['error'] = 'Not a valid DOCX file'
                return result
            xml = z.read('word/document.xml')

        root = ET.fromstring(xml)
        W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'

        # Collect all RSIDs from paragraphs
        rsid_paragraphs = defaultdict(list)
        para_index = 0

        for para in root.iter(f'{{{W}}}p'):
            para_index += 1
            # Get paragraph RSID (rsidR = revision save ID of creation)
            rsid = para.get(f'{{{W}}}rsidR') or para.get(f'{{{W}}}rsidRPr') or 'unknown'

            # Extract text of paragraph
            text = ''.join(
                t.text for t in para.iter(f'{{{W}}}t')
                if t.text
            ).strip()

            if text:
                rsid_paragraphs[rsid].append({
                    'paragraph': para_index,
                    'text':      text[:150],
                })

        # Build session list
        sessions = []
        for i, (rsid, paragraphs) in enumerate(rsid_paragraphs.items(), 1):
            sessions.append({
                'session_number': i,
                'rsid':           rsid,
                'paragraphs_edited': len(paragraphs),
                'paragraphs':     paragraphs,
                'label': 'Original Creation' if i == 1 else f'Edit Session {i}',
            })

        total_sessions = len(sessions)

        # Detect suspicious patterns
        suspicious_reasons = []

        if total_sessions > 3:
            suspicious_reasons.append(
                f'Document edited in {total_sessions} separate sessions — heavily modified'
            )

        # Check if later sessions modified fewer paragraphs
        # (suspicious — targeted edits often change just 1-2 specific values)
        for s in sessions[1:]:
            if s['paragraphs_edited'] == 1:
                text = s['paragraphs'][0]['text'] if s['paragraphs'] else ''
                # Check if it contains numbers — could be salary/date change
                if any(char.isdigit() for char in text):
                    suspicious_reasons.append(
                        f"Session {s['session_number']}: Single targeted edit "
                        f"to a paragraph containing numbers — possible value manipulation"
                    )

        result.update({
            'total_sessions':    total_sessions,
            'sessions':          sessions,
            'total_paragraphs':  para_index,
            'suspicious':        len(suspicious_reasons) > 0,
            'suspicious_reasons': suspicious_reasons,
        })

        return result

    except zipfile.BadZipFile:
        result['error'] = 'File is not a valid DOCX'
        return result
    except Exception as e:
        result['error'] = f'RSID analysis failed: {str(e)}'
        return result
