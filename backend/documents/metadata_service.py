"""
Metadata Extractor Service — Fixed version.
Handles CoreProperties attributes safely.
"""

import os
from datetime import datetime


def extract_metadata(file_obj, filename, file_type):
    metadata = {
        'filename':   filename,
        'file_type':  file_type,
        'categories': [],
    }

    file_obj.seek(0)
    content = file_obj.read()
    file_obj.seek(0)

    file_size = len(content)
    ext = os.path.splitext(filename)[1].lower()

    basic = {
        'category': 'File Information',
        'icon':     '📁',
        'fields': [
            {'label': 'Filename',   'value': filename},
            {'label': 'File Type',  'value': file_type},
            {'label': 'Extension',  'value': ext or 'unknown'},
            {'label': 'File Size',  'value': _format_size(file_size)},
        ]
    }
    metadata['categories'].append(basic)

    if file_type in [
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/msword',
    ] or ext in ['.docx', '.doc']:
        docx_meta = _extract_docx_metadata(file_obj, content)
        if docx_meta:
            metadata['categories'].append(docx_meta)

    elif file_type == 'application/pdf' or ext == '.pdf':
        pdf_meta = _extract_pdf_metadata(file_obj, content)
        if pdf_meta:
            metadata['categories'].append(pdf_meta)

    elif file_type in ['image/jpeg', 'image/jpg', 'image/png', 'image/bmp', 'image/tiff']:
        img_meta = _extract_image_metadata(file_obj)
        if img_meta:
            metadata['categories'].extend(img_meta)

    elif file_type in [
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/vnd.ms-excel',
    ] or ext in ['.xlsx', '.xls']:
        excel_meta = _extract_excel_metadata(file_obj, content)
        if excel_meta:
            metadata['categories'].append(excel_meta)

    return metadata


def _format_size(size):
    if size < 1024:       return f"{size} B"
    if size < 1024**2:    return f"{size/1024:.1f} KB"
    if size < 1024**3:    return f"{size/1024**2:.2f} MB"
    return f"{size/1024**3:.2f} GB"


def _format_date(dt):
    if not dt:
        return None
    try:
        if isinstance(dt, str):
            return dt
        return dt.strftime('%d %B %Y, %I:%M %p')
    except Exception:
        return str(dt)


def _safe_get(obj, attr):
    """Safely get attribute from object — returns None if not found."""
    try:
        val = getattr(obj, attr, None)
        if val is None:
            return None
        s = str(val).strip()
        return s if s and s != 'None' else None
    except Exception:
        return None


def _extract_docx_metadata(file_obj, content):
    try:
        import docx
        import io
        file_obj.seek(0)
        doc = docx.Document(io.BytesIO(content))
        props = doc.core_properties

        fields = []

        def add(label, value):
            if value:
                fields.append({'label': label, 'value': str(value)})

        # Use _safe_get for every property — prevents AttributeError
        add('Title',            _safe_get(props, 'title'))
        add('Author',           _safe_get(props, 'author'))
        add('Last Modified By', _safe_get(props, 'last_modified_by'))
        add('Created',          _format_date(_safe_get(props, 'created')))
        add('Last Modified',    _format_date(_safe_get(props, 'modified')))
        add('Subject',          _safe_get(props, 'subject'))
        add('Keywords',         _safe_get(props, 'keywords'))
        add('Category',         _safe_get(props, 'category'))
        add('Revision',         _safe_get(props, 'revision'))
        add('Version',          _safe_get(props, 'version'))
        add('Language',         _safe_get(props, 'language'))
        add('Identifier',       _safe_get(props, 'identifier'))

        # Word count and paragraph count
        try:
            word_count  = sum(len(p.text.split()) for p in doc.paragraphs if p.text.strip())
            para_count  = len([p for p in doc.paragraphs if p.text.strip()])
            table_count = len(doc.tables)
            if word_count:  fields.append({'label': 'Word Count',  'value': f"{word_count:,}"})
            if para_count:  fields.append({'label': 'Paragraphs',  'value': str(para_count)})
            if table_count: fields.append({'label': 'Tables',      'value': str(table_count)})
        except Exception:
            pass

        # Check if modified by OneDrive / Word / cloud service
        last_mod = _safe_get(props, 'last_modified_by') or ''
        author   = _safe_get(props, 'author') or ''
        suspects = []
        cloud_keywords = ['onedrive', 'sharepoint', 'microsoft', 'office', 'teams']
        for kw in cloud_keywords:
            if kw in last_mod.lower():
                suspects.append(f"Last modifier contains cloud service: {last_mod}")
                break

        # Check if author and last_modified_by are different people
        if author and last_mod and author.lower() != last_mod.lower():
            fields.append({
                'label': '⚠ Modified By Different Person',
                'value': f"Created by '{author}' but last modified by '{last_mod}'",
                'highlight': True
            })

        if suspects:
            fields.append({
                'label':     '⚠ Cloud Service Detected',
                'value':     suspects[0],
                'highlight': True
            })

        # Check revision count — high revision means heavily edited
        revision = _safe_get(props, 'revision')
        if revision:
            try:
                rev_num = int(revision)
                if rev_num > 5:
                    fields.append({
                        'label':     '⚠ High Revision Count',
                        'value':     f"Document edited {rev_num} times — significantly modified",
                        'highlight': True
                    })
            except Exception:
                pass

        if not fields:
            fields.append({'label': 'Note', 'value': 'No metadata found in this document'})

        return {'category': 'Document Metadata (DOCX)', 'icon': '📝', 'fields': fields}

    except ImportError:
        return {
            'category': 'Document Metadata (DOCX)',
            'icon':     '📝',
            'fields':   [{'label': 'Note', 'value': 'Install python-docx: pip install python-docx'}]
        }
    except Exception as e:
        return {
            'category': 'Document Metadata (DOCX)',
            'icon':     '📝',
            'fields':   [{'label': 'Error', 'value': f"Could not read metadata: {str(e)}"}]
        }


def _extract_pdf_metadata(file_obj, content):
    try:
        import pdfplumber
        import io

        fields = []
        with pdfplumber.open(io.BytesIO(content)) as pdf:
            info = pdf.metadata or {}
            for key, value in info.items():
                if value:
                    label = key.replace('/', '').replace('_', ' ').title()
                    fields.append({'label': label, 'value': str(value)[:200]})
            fields.append({'label': 'Total Pages', 'value': str(len(pdf.pages))})
            if pdf.pages:
                page = pdf.pages[0]
                fields.append({'label': 'Page Size',
                    'value': f"{page.width:.0f} x {page.height:.0f} pts"})

        if not fields:
            fields.append({'label': 'Note', 'value': 'No metadata found in this PDF'})

        return {'category': 'Document Metadata (PDF)', 'icon': '📄', 'fields': fields}

    except ImportError:
        return {'category': 'Document Metadata (PDF)', 'icon': '📄',
            'fields': [{'label': 'Note', 'value': 'Install pdfplumber: pip install pdfplumber'}]}
    except Exception as e:
        return {'category': 'Document Metadata (PDF)', 'icon': '📄',
            'fields': [{'label': 'Error', 'value': str(e)}]}


def _extract_image_metadata(file_obj):
    try:
        from PIL import Image
        from PIL.ExifTags import TAGS, GPSTAGS
        import io

        file_obj.seek(0)
        img = Image.open(file_obj)
        file_obj.seek(0)

        categories = []

        basic_fields = [
            {'label': 'Dimensions', 'value': f"{img.width} x {img.height} pixels"},
            {'label': 'Mode',       'value': img.mode},
            {'label': 'Format',     'value': img.format or 'Unknown'},
        ]
        if hasattr(img, 'info') and img.info.get('dpi'):
            basic_fields.append({'label': 'DPI', 'value': str(img.info['dpi'])})

        categories.append({'category': 'Image Properties', 'icon': '🖼', 'fields': basic_fields})

        exif_fields = []
        gps_fields  = []

        try:
            exif_raw = img._getexif()
            if exif_raw:
                important_tags = [
                    'Make', 'Model', 'Software', 'DateTime', 'DateTimeOriginal',
                    'DateTimeDigitized', 'ExifImageWidth', 'ExifImageHeight',
                    'Flash', 'FocalLength', 'ISOSpeedRatings', 'ExposureTime',
                    'FNumber', 'WhiteBalance', 'LensModel', 'Artist',
                    'Copyright', 'ImageDescription', 'Orientation',
                ]
                for tag_id, value in exif_raw.items():
                    tag = TAGS.get(tag_id, str(tag_id))
                    if tag == 'GPSInfo':
                        try:
                            gps_data = {}
                            for gps_tag_id, gps_value in value.items():
                                gps_tag = GPSTAGS.get(gps_tag_id, str(gps_tag_id))
                                gps_data[gps_tag] = gps_value
                            lat = gps_data.get('GPSLatitude')
                            lon = gps_data.get('GPSLongitude')
                            if lat and lon:
                                lat_deg = float(lat[0]) + float(lat[1])/60 + float(lat[2])/3600
                                lon_deg = float(lon[0]) + float(lon[1])/60 + float(lon[2])/3600
                                if gps_data.get('GPSLatitudeRef')  == 'S': lat_deg = -lat_deg
                                if gps_data.get('GPSLongitudeRef') == 'W': lon_deg = -lon_deg
                                gps_fields.append({'label': 'GPS Coordinates',
                                    'value': f"{lat_deg:.6f}, {lon_deg:.6f}", 'highlight': True})
                                gps_fields.append({'label': 'Google Maps Link',
                                    'value': f"https://maps.google.com/?q={lat_deg},{lon_deg}"})
                            if gps_data.get('GPSAltitude'):
                                gps_fields.append({'label': 'Altitude',
                                    'value': f"{float(gps_data['GPSAltitude']):.1f} m"})
                        except Exception:
                            pass
                    elif tag in important_tags:
                        try:
                            exif_fields.append({'label': tag, 'value': str(value)[:100]})
                        except Exception:
                            pass

                software_field = next((f for f in exif_fields if f['label'] == 'Software'), None)
                if software_field:
                    sw = software_field['value'].lower()
                    if any(x in sw for x in ['photoshop', 'gimp', 'paint', 'canva', 'pixlr']):
                        exif_fields.append({'label': '⚠ Edited With',
                            'value': software_field['value'], 'highlight': True})
        except Exception:
            pass

        if exif_fields:
            categories.append({'category': 'Camera & EXIF Data', 'icon': '📷',
                'fields': exif_fields})
        else:
            categories.append({'category': 'Camera & EXIF Data', 'icon': '📷',
                'fields': [{'label': 'Note',
                    'value': 'No EXIF data — may be a screenshot or metadata was stripped'}]})

        if gps_fields:
            categories.append({'category': '📍 GPS Location (Privacy Alert!)',
                'icon': '📍', 'fields': gps_fields})

        return categories

    except ImportError:
        return [{'category': 'Image Metadata', 'icon': '🖼',
            'fields': [{'label': 'Note', 'value': 'Install Pillow: pip install Pillow'}]}]
    except Exception as e:
        return [{'category': 'Image Metadata', 'icon': '🖼',
            'fields': [{'label': 'Error', 'value': str(e)}]}]


def _extract_excel_metadata(file_obj, content):
    try:
        import openpyxl
        import io
        wb = openpyxl.load_workbook(io.BytesIO(content), read_only=True)
        props  = wb.properties
        fields = []

        def add(label, attr):
            val = _safe_get(props, attr)
            if val:
                fields.append({'label': label, 'value': val})

        add('Title',            'title')
        add('Author',           'creator')
        add('Last Modified By', 'lastModifiedBy')
        add('Created',          'created')
        add('Last Modified',    'modified')
        add('Subject',          'subject')
        add('Keywords',         'keywords')

        try:
            fields.append({'label': 'Sheet Count', 'value': str(len(wb.sheetnames))})
            fields.append({'label': 'Sheet Names', 'value': ', '.join(wb.sheetnames)})
        except Exception:
            pass

        return {'category': 'Spreadsheet Metadata (Excel)', 'icon': '📊',
            'fields': fields or [{'label': 'Note', 'value': 'No metadata found'}]}

    except ImportError:
        return {'category': 'Spreadsheet Metadata', 'icon': '📊',
            'fields': [{'label': 'Note', 'value': 'Install openpyxl: pip install openpyxl'}]}
    except Exception as e:
        return {'category': 'Spreadsheet Metadata', 'icon': '📊',
            'fields': [{'label': 'Error', 'value': str(e)}]}
