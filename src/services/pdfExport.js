/**
 * ONBOARDS — Branded PDF & CSV Export Service (src/services/pdfExport.js)
 * Generates multi-page ONBOARDS-branded PDF reports (with logo, filters, repeating
 * table headers, and Page X of Y footers) and RFC-4180 CSV exports.
 */
const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');

const LOGO_PATH = path.resolve(__dirname, '../../public/assets/icons/onbord-logo.png');

function escapeCsvCell(val) {
  let s = val === null || val === undefined ? '' : String(val);
  if (/^[=+\-@\t\r]/.test(s)) {
    s = "'" + s;
  }
  if (/[",\r\n]/.test(s)) {
    return '"' + s.replace(/"/g, '""') + '"';
  }
  return s;
}

function buildCsvBuffer(columns, rows) {
  const header = columns.map((c) => escapeCsvCell(c.label)).join(',');
  const lines = rows.map((r) =>
    columns.map((c) => escapeCsvCell(typeof c.value === 'function' ? c.value(r) : r[c.key])).join(',')
  );
  return Buffer.from('\uFEFF' + [header, ...lines].join('\r\n'), 'utf8');
}

function buildPdfBuffer({ title, subtitle, filtersSummary, columns, rows, summaryPairs = [] }) {
  return new Promise((resolve, reject) => {
    const useLandscape = columns.length >= 6;
    const doc = new PDFDocument({
      size: 'A4',
      layout: useLandscape ? 'landscape' : 'portrait',
      margin: 36,
      bufferPages: true,
      info: {
        Title: `ONBOARDS — ${title}`,
        Author: 'ONBOARDS Admin Control Center',
        Creator: 'ONBOARDS Platform'
      }
    });

    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const pageWidth = doc.page.width;
    const pageHeight = doc.page.height;
    const margin = 36;
    const contentWidth = pageWidth - margin * 2;
    const footerReserve = 34;

    // Header band
    doc.rect(0, 0, pageWidth, 74).fill('#FAF3F0');
    doc.rect(0, 74, pageWidth, 3).fill('#669BBC');

    if (fs.existsSync(LOGO_PATH)) {
      try {
        doc.image(LOGO_PATH, margin, 14, { height: 44 });
      } catch {
        // Ignore logo decode error
      }
    }

    doc.fillColor('#003049').font('Helvetica-Bold').fontSize(9)
      .text('ONBOARDS • AHMEDABAD EDUCATION DISCOVERY', margin + 150, 16, { width: contentWidth - 150, align: 'right' });
    doc.fillColor('#111315').font('Helvetica-Bold').fontSize(16)
      .text(title, margin + 150, 29, { width: contentWidth - 150, align: 'right' });
    doc.fillColor('#475569').font('Helvetica').fontSize(8.5)
      .text(`Generated: ${new Date().toISOString().replace('T', ' ').slice(0, 19)} UTC`, margin + 150, 50, { width: contentWidth - 150, align: 'right' });

    let y = 90;

    if (subtitle || filtersSummary) {
      doc.fillColor('#475569').font('Helvetica').fontSize(9)
        .text([subtitle, filtersSummary ? `Filters: ${filtersSummary}` : '', `Total Records: ${rows.length}`].filter(Boolean).join('   |   '), margin, y, { width: contentWidth });
      y = doc.y + 10;
    }

    if (summaryPairs.length > 0) {
      const boxW = Math.min(160, (contentWidth - (summaryPairs.length - 1) * 8) / Math.min(summaryPairs.length, 4));
      let sx = margin;
      let sy = y;
      summaryPairs.forEach((pair, idx) => {
        if (idx > 0 && idx % 4 === 0) {
          sx = margin;
          sy += 46;
        }
        doc.roundedRect(sx, sy, boxW, 38, 6).fillAndStroke('#FAF3F0', '#E5989B');
        doc.fillColor('#64748B').font('Helvetica-Bold').fontSize(7.5).text(String(pair.label).toUpperCase(), sx + 8, sy + 7, { width: boxW - 16, ellipsis: true });
        doc.fillColor('#003049').font('Helvetica-Bold').fontSize(12).text(String(pair.value), sx + 8, sy + 19, { width: boxW - 16, ellipsis: true });
        sx += boxW + 8;
      });
      y = sy + 50;
    }

    // Compute proportional column widths
    const totalWeight = columns.reduce((acc, c) => acc + (c.weight || 1), 0);
    const colWidths = columns.map((c) => ((c.weight || 1) / totalWeight) * contentWidth);

    const drawTableHeader = (startY) => {
      doc.rect(margin, startY, contentWidth, 24).fill('#003049');
      let cx = margin;
      doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(8.5);
      columns.forEach((col, i) => {
        doc.text(col.label, cx + 6, startY + 7, {
          width: colWidths[i] - 12,
          height: 14,
          ellipsis: true
        });
        cx += colWidths[i];
      });
      return startY + 24;
    };

    if (rows.length === 0) {
      y = drawTableHeader(y);
      doc.roundedRect(margin, y + 6, contentWidth, 34, 6).fillAndStroke('#FAF3F0', '#E5E0D5');
      doc.fillColor('#475569').font('Helvetica').fontSize(9.5)
        .text('No records matched the selected export criteria.', margin + 12, y + 18, { width: contentWidth - 24 });
    } else {
      y = drawTableHeader(y);
      rows.forEach((row, rowIndex) => {
        const cellTexts = columns.map((col) => {
          const raw = typeof col.value === 'function' ? col.value(row) : row[col.key];
          return raw === null || raw === undefined || raw === '' ? '—' : String(raw);
        });

        doc.font('Helvetica').fontSize(8.2);
        let maxCellH = 18;
        cellTexts.forEach((txt, i) => {
          const h = doc.heightOfString(txt, { width: colWidths[i] - 12 });
          if (h + 10 > maxCellH) maxCellH = h + 10;
        });
        const rowH = Math.min(maxCellH, 72);

        if (y + rowH > pageHeight - margin - footerReserve) {
          doc.addPage();
          y = margin;
          y = drawTableHeader(y);
        }

        if (rowIndex % 2 === 1) {
          doc.rect(margin, y, contentWidth, rowH).fill('#FAF3F0');
        }
        doc.rect(margin, y, contentWidth, rowH).strokeColor('#EAE5DC').lineWidth(0.5).stroke();

        let cx = margin;
        doc.fillColor('#111315').font('Helvetica').fontSize(8.2);
        cellTexts.forEach((txt, i) => {
          doc.text(txt, cx + 6, y + 5, {
            width: colWidths[i] - 12,
            height: rowH - 8,
            ellipsis: true
          });
          cx += colWidths[i];
        });
        y += rowH;
      });
    }

    // Stamp Page X of Y footer across all buffered pages
    const range = doc.bufferedPageRange();
    for (let i = 0; i < range.count; i++) {
      doc.switchToPage(i);
      const fy = pageHeight - 24;
      doc.fillColor('#64748B').font('Helvetica').fontSize(8)
        .text('ONBOARDS — Confidential Admin Report', margin, fy, { width: contentWidth / 2, align: 'left' });
      doc.text(`Page ${i + 1} of ${range.count}`, margin + contentWidth / 2, fy, { width: contentWidth / 2, align: 'right' });
    }

    doc.end();
  });
}

module.exports = {
  buildCsvBuffer,
  buildPdfBuffer
};
