// Dependency-free PDF 1.4 generator for FruitGo reports and plan guides

function sanitizePdfText(text: string): string {
  return text
    .replace(/₹/g, 'Rs.')
    .replace(/→/g, '->')
    .replace(/·/g, '|')
    .replace(/—|–/g, '-')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

export function buildPdfBlob(title: string, lines: string[]): Blob {
  const pageHeight = 842; // A4 pt
  const pageWidth = 595;
  const marginX = 42;
  const startY = 795;
  const lineHeight = 16;
  const maxLinesPerPage = 44;

  const allLines = [title, '='.repeat(Math.min(70, title.length + 6)), '', ...lines];
  const pages: string[][] = [];
  for (let i = 0; i < allLines.length; i += maxLinesPerPage) {
    pages.push(allLines.slice(i, i + maxLinesPerPage));
  }
  if (pages.length === 0) pages.push([title]);

  const objects: string[] = [];
  // 1: Catalog, 2: Pages, 3: Font Helvetica, 4: Font Helvetica-Bold
  const pageObjStart = 5;
  const pageKids: string[] = [];

  for (let p = 0; p < pages.length; p++) {
    const pageObjId = pageObjStart + p * 2;
    const contentObjId = pageObjId + 1;
    pageKids.push(`${pageObjId} 0 R`);

    const streamLines: string[] = ['BT'];
    pages[p].forEach((rawLine, idx) => {
      const y = startY - idx * lineHeight;
      const isHeader = p === 0 && idx === 0;
      const font = isHeader ? '/F2' : '/F1';
      const fontSize = isHeader ? 14 : 10;
      streamLines.push(`${font} ${fontSize} Tf`);
      streamLines.push(`1 0 0 1 ${marginX} ${y} Tm`);
      streamLines.push(`(${sanitizePdfText(rawLine)}) Tj`);
    });
    streamLines.push('ET');
    const streamData = streamLines.join('\n');

    objects[pageObjId] =
      `${pageObjId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentObjId} 0 R >>\nendobj\n`;
    objects[contentObjId] =
      `${contentObjId} 0 obj\n<< /Length ${streamData.length} >>\nstream\n${streamData}\nendstream\nendobj\n`;
  }

  objects[1] = `1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n`;
  objects[2] = `2 0 obj\n<< /Type /Pages /Kids [${pageKids.join(' ')}] /Count ${pages.length} >>\nendobj\n`;
  objects[3] = `3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n`;
  objects[4] = `4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n`;

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [];
  for (let id = 1; id < objects.length; id++) {
    offsets[id] = pdf.length;
    pdf += objects[id];
  }

  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length}\n`;
  pdf += '0000000000 65535 f \n';
  for (let id = 1; id < objects.length; id++) {
    pdf += `${String(offsets[id]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  return new Blob([pdf], { type: 'application/pdf' });
}
