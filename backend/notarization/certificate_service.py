"""
Certificate Generator — NEW FILE, zero changes to existing code.

Generates a downloadable PDF certificate after notarization.
Certificate includes: document hash, TX hash, IPFS CID, timestamp,
owner name, QR code that anyone can scan to verify.

Requirements (add to requirements.txt):
  reportlab==4.0.7
  qrcode==7.4.2

Usage:
  from notarization.certificate_service import generate_certificate
  pdf_bytes = generate_certificate(notarization_record)
"""

import io
import hashlib
from datetime import datetime


def generate_certificate(record):
    """
    Generate a PDF notarization certificate.

    Args:
        record: NotarizationRecord model instance

    Returns:
        bytes: PDF file as bytes, ready to send as HTTP response
    """
    try:
        from reportlab.lib.pagesizes import A4
        from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
        from reportlab.lib.units import cm
        from reportlab.lib.colors import HexColor, black, white
        from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable
        from reportlab.lib.enums import TA_CENTER, TA_LEFT
        import qrcode
        from reportlab.platypus import Image as RLImage

        buffer = io.BytesIO()
        doc = SimpleDocTemplate(
            buffer,
            pagesize=A4,
            rightMargin=2*cm,
            leftMargin=2*cm,
            topMargin=2*cm,
            bottomMargin=2*cm,
        )

        # Colors
        dark_bg    = HexColor('#0f172a')
        neon_blue  = HexColor('#00d4ff')
        neon_green = HexColor('#00ff88')
        light_gray = HexColor('#94a3b8')
        white_col  = HexColor('#ffffff')
        card_bg    = HexColor('#1e293b')

        styles = getSampleStyleSheet()

        title_style = ParagraphStyle(
            'Title', parent=styles['Title'],
            fontSize=22, textColor=neon_blue,
            spaceAfter=6, alignment=TA_CENTER,
            fontName='Helvetica-Bold',
        )
        subtitle_style = ParagraphStyle(
            'Subtitle', parent=styles['Normal'],
            fontSize=11, textColor=light_gray,
            spaceAfter=4, alignment=TA_CENTER,
        )
        label_style = ParagraphStyle(
            'Label', parent=styles['Normal'],
            fontSize=9, textColor=light_gray,
            fontName='Helvetica-Bold',
            spaceAfter=2,
        )
        value_style = ParagraphStyle(
            'Value', parent=styles['Normal'],
            fontSize=9, textColor=white_col,
            fontName='Helvetica',
            spaceAfter=8, wordWrap='CJK',
        )
        hash_style = ParagraphStyle(
            'Hash', parent=styles['Normal'],
            fontSize=8, textColor=neon_blue,
            fontName='Courier',
            spaceAfter=8, wordWrap='CJK',
        )
        success_style = ParagraphStyle(
            'Success', parent=styles['Normal'],
            fontSize=13, textColor=neon_green,
            fontName='Helvetica-Bold',
            spaceAfter=6, alignment=TA_CENTER,
        )

        elements = []

        # Header
        elements.append(Spacer(1, 0.5*cm))
        elements.append(Paragraph("⬡ BLOCKCHAIN NOTARIZATION CERTIFICATE", title_style))
        elements.append(Paragraph("Autonomous Document Certification System — National eID Verified", subtitle_style))
        elements.append(HRFlowable(width="100%", thickness=1, color=neon_blue, spaceAfter=12))

        # Success badge
        elements.append(Paragraph("✓ DOCUMENT SUCCESSFULLY NOTARIZED ON BLOCKCHAIN", success_style))
        elements.append(Spacer(1, 0.3*cm))

        # Document info table
        doc_data = [
            ['DOCUMENT DETAILS', ''],
            ['Document Name',    record.document.original_filename],
            ['Owner',            record.notarized_by.full_name],
            ['Owner Email',      record.notarized_by.email],
            ['eID Status',       '✓ Verified' if record.notarized_by.eid_verified else 'Pending'],
            ['Wallet Address',   record.notarized_by.wallet_address or 'N/A'],
            ['DID',              record.notarized_by.did or 'N/A'],
            ['Notarized At',     record.notarized_at.strftime('%d %B %Y, %I:%M %p IST') if record.notarized_at else 'N/A'],
        ]

        doc_table = Table(doc_data, colWidths=[5*cm, 11.5*cm])
        doc_table.setStyle(TableStyle([
            ('BACKGROUND',  (0,0), (-1,0),  card_bg),
            ('TEXTCOLOR',   (0,0), (-1,0),  neon_blue),
            ('FONTNAME',    (0,0), (-1,0),  'Helvetica-Bold'),
            ('FONTSIZE',    (0,0), (-1,0),  10),
            ('SPAN',        (0,0), (-1,0)),
            ('BACKGROUND',  (0,1), (-1,-1), dark_bg),
            ('TEXTCOLOR',   (0,1), (0,-1),  light_gray),
            ('TEXTCOLOR',   (1,1), (1,-1),  white_col),
            ('FONTNAME',    (0,1), (0,-1),  'Helvetica-Bold'),
            ('FONTSIZE',    (0,1), (-1,-1), 9),
            ('GRID',        (0,0), (-1,-1), 0.3, HexColor('#1e3a5f')),
            ('ROWBACKGROUNDS', (0,1), (-1,-1), [dark_bg, HexColor('#0d1b2e')]),
            ('PADDING',     (0,0), (-1,-1), 8),
            ('VALIGN',      (0,0), (-1,-1), 'TOP'),
        ]))
        elements.append(doc_table)
        elements.append(Spacer(1, 0.4*cm))

        # Blockchain details table
        blockchain_data = [
            ['BLOCKCHAIN PROOF', ''],
            ['Document Hash (SHA-256)', record.document.sha256_hash or 'N/A'],
            ['Transaction Hash',        record.tx_hash or 'N/A'],
            ['Block Number',            str(record.block_number) if record.block_number else 'N/A'],
            ['Block Hash',              record.block_hash or 'N/A'],
            ['Gas Used',                str(record.gas_used) if record.gas_used else 'N/A'],
            ['IPFS CID',                record.document.ipfs_cid or 'N/A'],
            ['IPFS URL',                record.document.ipfs_url or 'N/A'],
            ['Network',                 'Ethereum (Ganache Local / Simulated)'],
            ['Smart Contract',          'Notarization.sol — DocumentNotarization'],
        ]

        bc_table = Table(blockchain_data, colWidths=[5*cm, 11.5*cm])
        bc_table.setStyle(TableStyle([
            ('BACKGROUND',  (0,0), (-1,0),  card_bg),
            ('TEXTCOLOR',   (0,0), (-1,0),  neon_blue),
            ('FONTNAME',    (0,0), (-1,0),  'Helvetica-Bold'),
            ('FONTSIZE',    (0,0), (-1,0),  10),
            ('SPAN',        (0,0), (-1,0)),
            ('BACKGROUND',  (0,1), (-1,-1), dark_bg),
            ('TEXTCOLOR',   (0,1), (0,-1),  light_gray),
            ('TEXTCOLOR',   (1,1), (1,-1),  neon_blue),
            ('FONTNAME',    (0,1), (0,-1),  'Helvetica-Bold'),
            ('FONTNAME',    (1,1), (1,-1),  'Courier'),
            ('FONTSIZE',    (0,1), (-1,-1), 8),
            ('GRID',        (0,0), (-1,-1), 0.3, HexColor('#1e3a5f')),
            ('ROWBACKGROUNDS', (0,1), (-1,-1), [dark_bg, HexColor('#0d1b2e')]),
            ('PADDING',     (0,0), (-1,-1), 7),
            ('VALIGN',      (0,0), (-1,-1), 'TOP'),
            ('WORDWRAP',    (1,1), (1,-1),  True),
        ]))
        elements.append(bc_table)
        elements.append(Spacer(1, 0.4*cm))

        # QR Code — encodes verification info
        qr_data = (
            f"BANS CERTIFICATE\n"
            f"Doc: {record.document.original_filename}\n"
            f"Hash: {record.document.sha256_hash}\n"
            f"TX: {record.tx_hash}\n"
            f"Block: {record.block_number}\n"
            f"IPFS: {record.document.ipfs_cid}\n"
            f"By: {record.notarized_by.full_name}\n"
            f"At: {record.notarized_at}"
        )
        qr = qrcode.QRCode(version=1, box_size=4, border=2)
        qr.add_data(qr_data)
        qr.make(fit=True)
        qr_img = qr.make_image(fill_color='black', back_color='white')
        qr_buffer = io.BytesIO()
        qr_img.save(qr_buffer, format='PNG')
        qr_buffer.seek(0)

        # QR + instructions side by side
        qr_rl = RLImage(qr_buffer, width=3.5*cm, height=3.5*cm)
        qr_text = (
            "<b><font color='#00d4ff'>Scan to Verify</font></b><br/><br/>"
            "<font color='#94a3b8' size='8'>Scan this QR code with any "
            "QR scanner to see the complete notarization details. "
            "This certificate proves the document has not been tampered "
            "with since notarization.</font><br/><br/>"
            "<font color='#475569' size='7'>Certificate ID: "
            f"{str(record.id)[:8].upper()}...</font>"
        )
        qr_para = Paragraph(qr_text, ParagraphStyle(
            'QRText', fontSize=9, textColor=white_col, leading=14
        ))
        qr_table_data = [[qr_rl, qr_para]]
        qr_table = Table(qr_table_data, colWidths=[4*cm, 12.5*cm])
        qr_table.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,-1), card_bg),
            ('PADDING',    (0,0), (-1,-1), 12),
            ('VALIGN',     (0,0), (-1,-1), 'MIDDLE'),
            ('GRID',       (0,0), (-1,-1), 0.3, HexColor('#1e3a5f')),
        ]))
        elements.append(qr_table)
        elements.append(Spacer(1, 0.4*cm))

        # Footer
        elements.append(HRFlowable(width="100%", thickness=0.5, color=light_gray, spaceBefore=6, spaceAfter=6))
        footer_text = (
            "<font color='#475569' size='8'>"
            "This certificate was generated by the Blockchain Autonomous Notarization System (BANS). "
            "The document hash recorded on the Ethereum blockchain serves as immutable proof of the document's "
            "state at the time of notarization. Any modification to the original document will result in a "
            "different hash, making tampering immediately detectable. "
            "Generated on: " + datetime.now().strftime('%d %B %Y') + " — Final Year Project"
            "</font>"
        )
        elements.append(Paragraph(footer_text, ParagraphStyle(
            'Footer', fontSize=8, textColor=light_gray, alignment=TA_CENTER, leading=12
        )))

        doc.build(elements)
        buffer.seek(0)
        return buffer.getvalue()

    except ImportError as e:
        print(f"[Certificate] Missing library: {e}")
        print("Run: pip install reportlab qrcode Pillow")
        return None
    except Exception as e:
        print(f"[Certificate] Error generating certificate: {e}")
        return None
