"""
Track Changes Extractor — NEW FILE, zero changes to existing code.

Extracts all revision history from a DOCX file:
- Every person who made changes
- What they added or deleted
- When they made each change

Works only when Track Changes was enabled in Microsoft Word.
Add to: backend/documents/track_changes_service.py
"""

import zipfile
import io
from xml.etree import ElementTree as ET


def extract_track_changes(file_obj, content):
    """
    Extract all tracked changes from a DOCX file.
    DOCX files are ZIP archives containing XML files.
    We parse the XML directly to find all revision markers.

    Returns:
        dict with:
          - has_track_changes: bool
          - total_changes: int
          - editors: list of unique editors
          - changes: list of all individual changes
          - summary: grouped summary by editor
    """
    result = {
        'has_track_changes': False,
        'total_changes':     0,
        'editors':           [],
        'changes':           [],
        'summary':           [],
        'error':             None,
    }

    try:
        # DOCX is a ZIP file — open it and read the document XML
        zip_buffer = io.BytesIO(content)

        with zipfile.ZipFile(zip_buffer, 'r') as docx_zip:
            # Main document content is in word/document.xml
            if 'word/document.xml' not in docx_zip.namelist():
                result['error'] = 'Not a valid DOCX file'
                return result

            xml_content = docx_zip.read('word/document.xml')

        # Parse the XML
        root = ET.fromstring(xml_content)

        # XML namespaces used in DOCX
        namespaces = {
            'w':  'http://schemas.openxmlformats.org/wordprocessingml/2006/main',
            'w14':'http://schemas.microsoft.com/office/word/2010/wordml',
        }

        changes   = []
        editors   = set()

        # ── Find all INSERTIONS (w:ins tags) ──────────────────────────
        for ins in root.iter('{http://schemas.openxmlformats.org/wordprocessingml/2006/main}ins'):
            author = ins.get('{http://schemas.openxmlformats.org/wordprocessingml/2006/main}author', 'Unknown')
            date   = ins.get('{http://schemas.openxmlformats.org/wordprocessingml/2006/main}date', '')
            rev_id = ins.get('{http://schemas.openxmlformats.org/wordprocessingml/2006/main}id', '')

            # Extract the text that was inserted
            text = _extract_text_from_element(ins)

            if text.strip():
                editors.add(author)
                changes.append({
                    'type':    'INSERT',
                    'author':  author,
                    'date':    _format_track_date(date),
                    'date_raw': date,
                    'text':    text.strip()[:200],
                    'rev_id':  rev_id,
                    'icon':    '➕',
                    'color':   'green',
                })

        # ── Find all DELETIONS (w:del tags) ───────────────────────────
        for del_elem in root.iter('{http://schemas.openxmlformats.org/wordprocessingml/2006/main}del'):
            author = del_elem.get('{http://schemas.openxmlformats.org/wordprocessingml/2006/main}author', 'Unknown')
            date   = del_elem.get('{http://schemas.openxmlformats.org/wordprocessingml/2006/main}date', '')
            rev_id = del_elem.get('{http://schemas.openxmlformats.org/wordprocessingml/2006/main}id', '')

            # Extract deleted text from w:delText elements
            text = _extract_del_text_from_element(del_elem)

            if text.strip():
                editors.add(author)
                changes.append({
                    'type':    'DELETE',
                    'author':  author,
                    'date':    _format_track_date(date),
                    'date_raw': date,
                    'text':    text.strip()[:200],
                    'rev_id':  rev_id,
                    'icon':    '➖',
                    'color':   'red',
                })

        # ── Find FORMAT CHANGES (w:rPrChange, w:pPrChange) ────────────
        for fmt in root.iter('{http://schemas.openxmlformats.org/wordprocessingml/2006/main}rPrChange'):
            author = fmt.get('{http://schemas.openxmlformats.org/wordprocessingml/2006/main}author', 'Unknown')
            date   = fmt.get('{http://schemas.openxmlformats.org/wordprocessingml/2006/main}date', '')
            if author and author != 'Unknown':
                editors.add(author)
                changes.append({
                    'type':    'FORMAT',
                    'author':  author,
                    'date':    _format_track_date(date),
                    'date_raw': date,
                    'text':    'Formatting change (bold, italic, font, size, etc.)',
                    'rev_id':  '',
                    'icon':    '✏',
                    'color':   'blue',
                })

        # ── Find COMMENT authors ───────────────────────────────────────
        try:
            zip_buffer.seek(0)
            with zipfile.ZipFile(io.BytesIO(content), 'r') as docx_zip:
                if 'word/comments.xml' in docx_zip.namelist():
                    comments_xml = docx_zip.read('word/comments.xml')
                    comments_root = ET.fromstring(comments_xml)
                    for comment in comments_root.iter('{http://schemas.openxmlformats.org/wordprocessingml/2006/main}comment'):
                        author = comment.get('{http://schemas.openxmlformats.org/wordprocessingml/2006/main}author', 'Unknown')
                        date   = comment.get('{http://schemas.openxmlformats.org/wordprocessingml/2006/main}date', '')
                        text   = _extract_text_from_element(comment)
                        if author:
                            editors.add(author)
                            changes.append({
                                'type':    'COMMENT',
                                'author':  author,
                                'date':    _format_track_date(date),
                                'date_raw': date,
                                'text':    text.strip()[:200] if text.strip() else 'Comment added',
                                'rev_id':  '',
                                'icon':    '💬',
                                'color':   'yellow',
                            })
        except Exception:
            pass

        # ── Sort changes by date ───────────────────────────────────────
        changes.sort(key=lambda x: x.get('date_raw', ''), reverse=False)

        # ── Build per-editor summary ───────────────────────────────────
        summary = {}
        for change in changes:
            author = change['author']
            if author not in summary:
                summary[author] = {
                    'author':   author,
                    'inserts':  0,
                    'deletes':  0,
                    'formats':  0,
                    'comments': 0,
                    'total':    0,
                    'dates':    [],
                }
            summary[author]['total'] += 1
            summary[author]['dates'].append(change.get('date_raw', ''))
            if change['type'] == 'INSERT':  summary[author]['inserts']  += 1
            if change['type'] == 'DELETE':  summary[author]['deletes']  += 1
            if change['type'] == 'FORMAT':  summary[author]['formats']  += 1
            if change['type'] == 'COMMENT': summary[author]['comments'] += 1

        # Add first and last edit date per editor
        summary_list = []
        for author, data in summary.items():
            dates = sorted([d for d in data['dates'] if d])
            data['first_edit'] = _format_track_date(dates[0])  if dates else 'Unknown'
            data['last_edit']  = _format_track_date(dates[-1]) if dates else 'Unknown'
            data.pop('dates')
            summary_list.append(data)

        # Sort summary by total changes descending
        summary_list.sort(key=lambda x: x['total'], reverse=True)

        result.update({
            'has_track_changes': len(changes) > 0,
            'total_changes':     len(changes),
            'editors':           sorted(list(editors)),
            'changes':           changes,
            'summary':           summary_list,
        })

        return result

    except zipfile.BadZipFile:
        result['error'] = 'File is not a valid DOCX (bad ZIP structure)'
        return result
    except Exception as e:
        result['error'] = f"Could not parse track changes: {str(e)}"
        return result


def _extract_text_from_element(element):
    """Extract all text content from an XML element."""
    texts = []
    w_ns  = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
    for t in element.iter(f'{{{w_ns}}}t'):
        if t.text:
            texts.append(t.text)
    return ''.join(texts)


def _extract_del_text_from_element(element):
    """Extract deleted text from w:delText elements."""
    texts = []
    w_ns  = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
    for t in element.iter(f'{{{w_ns}}}delText'):
        if t.text:
            texts.append(t.text)
    return ''.join(texts)


def _format_track_date(date_str):
    """Format ISO date string to readable format."""
    if not date_str:
        return 'Unknown date'
    try:
        from datetime import datetime
        # Remove timezone info for parsing
        clean = date_str.replace('Z', '').split('+')[0]
        dt = datetime.fromisoformat(clean)
        return dt.strftime('%d %b %Y, %I:%M %p')
    except Exception:
        return date_str[:16] if date_str else 'Unknown date'
