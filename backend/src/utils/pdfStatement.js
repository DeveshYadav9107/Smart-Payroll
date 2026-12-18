import PDFDocument from 'pdfkit';

const PDF_COLORS = {
  navy: '#0B2545',
  gold: '#C5A059',
  cream: '#FAF6EC',
  muted: '#475569',
};

function formatInrText(amount) {
  const num = Number(amount || 0);
  return `INR ${num.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatShortDate(value) {
  if (!value) return '-';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function drawHorizontalRule(doc, y, color = '#E5E9F2') {
  doc
    .save()
    .strokeColor(color)
    .lineWidth(1)
    .moveTo(40, y)
    .lineTo(555, y)
    .stroke()
    .restore();
}

function drawInstitutionalHeader(doc, school) {
  const { navy, gold } = PDF_COLORS;
  doc.rect(0, 0, 595.28, 92).fill(navy);
  doc.rect(0, 92, 595.28, 4).fill(gold);

  doc
    .fillColor('#FFFFFF')
    .font('Helvetica-Bold')
    .fontSize(18)
    .text((school?.schoolName || 'RMS WORLD SCHOOL').toUpperCase(), 40, 22);

  doc
    .fillColor('#E3C68A')
    .font('Helvetica-Bold')
    .fontSize(9.5)
    .text('RMS GROUP OF INSTITUTIONS  •  CBSE AFFILIATED (AFF. NO. 530672)', 40, 46);

  const contactLine = [
    school?.address,
    school?.city,
    school?.phone ? `Ph: ${school.phone}` : null,
    school?.email,
  ]
    .filter(Boolean)
    .join(' • ');

  doc
    .fillColor('#CBD5E1')
    .font('Helvetica')
    .fontSize(8.5)
    .text(
      contactLine || 'Rewari (Sec. 4) • Sulkha • Dharuhera | admissions@rmsworldschool.edu.in',
      40,
      62,
      { width: 515 }
    );

  return 112;
}

function drawStudentInfoCard(doc, student, y) {
  const { navy, cream } = PDF_COLORS;
  doc.roundedRect(40, y, 515, 52, 6).fillAndStroke(cream, '#E2C98E');
  const fullName = `${student.firstName || ''} ${student.lastName || ''}`.trim();
  doc
    .fillColor(navy)
    .font('Helvetica-Bold')
    .fontSize(10)
    .text(`Student Name: ${fullName}`, 52, y + 10);
  doc
    .font('Helvetica')
    .fontSize(9)
    .fillColor('#1E293B')
    .text(
      `Student ID: ${student.studentCode || '-'}   |   Roll Number: ${student.rollNumber || '-'}`,
      52,
      y + 27
    )
    .text(
      `Class & Section: ${student.className || '-'} - ${student.section || '-'}`,
      340,
      y + 10,
      { width: 200, align: 'right' }
    )
    .text(`Guardian: ${student.guardianName || '-'}`, 340, y + 27, {
      width: 200,
      align: 'right',
    });

  return y + 66;
}

function drawSummaryCards(doc, summaryCards, y) {
  const { muted } = PDF_COLORS;
  const cardW = 98;
  summaryCards.forEach((card, idx) => {
    const x = 40 + idx * (cardW + 6);
    doc.roundedRect(x, y, cardW, 42, 4).fillAndStroke(card.bg, '#E5E9F2');
    doc
      .fillColor(muted)
      .font('Helvetica-Bold')
      .fontSize(7)
      .text(card.label, x + 6, y + 7, { width: cardW - 12 });
    doc
      .fillColor(card.fg)
      .font('Helvetica-Bold')
      .fontSize(8.5)
      .text(card.value, x + 6, y + 21, { width: cardW - 12 });
  });

  return y + 58;
}

function drawStatementSignatoryFooter(doc, y) {
  const { navy, gold, muted } = PDF_COLORS;
  const footerY = Math.max(y + 24, 755);
  drawHorizontalRule(doc, footerY - 8, gold);
  doc
    .fillColor(muted)
    .font('Helvetica')
    .fontSize(8)
    .text(
      'This is a system-generated official Fee Statement from RMS World School ERP.',
      40,
      footerY
    );
  doc
    .fillColor(navy)
    .font('Helvetica-Bold')
    .fontSize(8.5)
    .text('Authorized Signatory — Accounts & Fee Cell', 330, footerY, {
      width: 225,
      align: 'right',
    });
}

function drawPaymentsTable(doc, payments, startY, { includeStatus = false } = {}) {
  const { navy, muted } = PDF_COLORS;
  let y = startY;
  if (y > 690) {
    doc.addPage();
    y = 45;
  }

  doc
    .fillColor(navy)
    .font('Helvetica-Bold')
    .fontSize(10.5)
    .text(
      includeStatus ? 'Payment Transactions Ledger' : 'Approved Payment Transactions',
      40,
      y
    );
  y += 14;

  doc.rect(40, y, 515, 20).fill('#123663');
  if (includeStatus) {
    doc
      .fillColor('#FFFFFF')
      .font('Helvetica-Bold')
      .fontSize(8)
      .text('Paid Date', 46, y + 6, { width: 70 })
      .text('Receipt #', 118, y + 6, { width: 95 })
      .text('Method', 216, y + 6, { width: 75 })
      .text('Transaction Ref', 294, y + 6, { width: 105 })
      .text('Status', 402, y + 6, { width: 65 })
      .text('Amount (INR)', 470, y + 6, { width: 79, align: 'right' });
  } else {
    doc
      .fillColor('#FFFFFF')
      .font('Helvetica-Bold')
      .fontSize(8)
      .text('Paid Date', 46, y + 6, { width: 80 })
      .text('Receipt #', 130, y + 6, { width: 110 })
      .text('Method', 245, y + 6, { width: 85 })
      .text('Transaction Ref', 335, y + 6, { width: 120 })
      .text('Amount (INR)', 460, y + 6, { width: 89, align: 'right' });
  }

  y += 22;

  if (payments.length === 0) {
    doc
      .fillColor(muted)
      .font('Helvetica')
      .fontSize(8.5)
      .text('No fee payment transactions recorded yet.', 46, y + 6);
    return y + 22;
  }

  for (const pay of payments) {
    if (y > 730) {
      doc.addPage();
      y = 45;
    }
    doc.fillColor('#0F172A').font('Helvetica').fontSize(8);

    if (includeStatus) {
      doc
        .text(formatShortDate(pay.paidAt), 46, y + 4, { width: 70 })
        .text(pay.receiptNumber || '-', 118, y + 4, { width: 95 })
        .text(pay.paymentMethod || '-', 216, y + 4, { width: 75 })
        .text(pay.transactionRef || '-', 294, y + 4, { width: 105 })
        .text(pay.status || '-', 402, y + 4, { width: 65 })
        .text(Number(pay.amount || 0).toLocaleString('en-IN'), 470, y + 4, {
          width: 79,
          align: 'right',
        });
    } else {
      doc
        .text(formatShortDate(pay.paidAt), 46, y + 4, { width: 80 })
        .text(pay.receiptNumber || '-', 130, y + 4, { width: 110 })
        .text(pay.paymentMethod || '-', 245, y + 4, { width: 85 })
        .text(pay.transactionRef || '-', 335, y + 4, { width: 120 })
        .text(Number(pay.amount || 0).toLocaleString('en-IN'), 460, y + 4, {
          width: 89,
          align: 'right',
        });
    }
    y += 18;
    drawHorizontalRule(doc, y, '#F1F5F9');
  }

  return y;
}

/**
 * Generates an official RMS World School consolidated Student Fee Statement PDF entirely in memory.
 */
export function buildFeeStatementPdfBuffer({
  school,
  student,
  statement,
  feeRecords = [],
  payments = [],
}) {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: 'A4',
        margin: 40,
        info: {
          Title: `Fee Statement - ${statement.statementNumber}`,
          Author: school?.schoolName || 'RMS World School',
        },
      });

      const chunks = [];
      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      const { navy, cream, muted } = PDF_COLORS;

      let y = drawInstitutionalHeader(doc, school);

      doc
        .fillColor(navy)
        .font('Helvetica-Bold')
        .fontSize(13)
        .text(statement.title || 'OFFICIAL STUDENT FEE STATEMENT', 40, y);

      doc
        .fillColor('#85662D')
        .font('Helvetica-Bold')
        .fontSize(10)
        .text(`Statement #: ${statement.statementNumber}`, 360, y, {
          width: 195,
          align: 'right',
        });

      y += 18;
      doc
        .fillColor(muted)
        .font('Helvetica')
        .fontSize(9)
        .text(`Academic Year: ${statement.academicYear || student.academicYear}`, 40, y);
      doc.text(`Issued On: ${formatShortDate(statement.issuedAt || new Date())}`, 360, y, {
        width: 195,
        align: 'right',
      });

      y += 16;
      y = drawStudentInfoCard(doc, student, y);

      y = drawSummaryCards(
        doc,
        [
          { label: 'ORIGINAL FEES', value: formatInrText(statement.totalFees), bg: '#F8FAFC', fg: navy },
          {
            label: 'SCHOLARSHIP',
            value: `- ${formatInrText(statement.totalScholarship)}`,
            bg: '#ECFDF5',
            fg: '#047857',
          },
          { label: 'NET PAYABLE', value: formatInrText(statement.netPayable), bg: cream, fg: navy },
          { label: 'TOTAL PAID', value: formatInrText(statement.totalPaid), bg: '#ECFDF5', fg: '#047857' },
          {
            label: 'BALANCE DUE',
            value: formatInrText(statement.balanceDue),
            bg: Number(statement.balanceDue) > 0 ? '#FFF1F2' : '#ECFDF5',
            fg: Number(statement.balanceDue) > 0 ? '#BE123C' : '#047857',
          },
        ],
        y
      );

      // Fee Breakdown Table
      doc
        .fillColor(navy)
        .font('Helvetica-Bold')
        .fontSize(10.5)
        .text('Fee Heads & Concession Breakdown', 40, y);
      y += 14;

      doc.rect(40, y, 515, 20).fill(navy);
      doc
        .fillColor('#FFFFFF')
        .font('Helvetica-Bold')
        .fontSize(8)
        .text('Fee Title', 46, y + 6, { width: 145 })
        .text('Category', 195, y + 6, { width: 65 })
        .text('Original', 260, y + 6, { width: 65, align: 'right' })
        .text('Concession', 328, y + 6, { width: 65, align: 'right' })
        .text('Net Payable', 396, y + 6, { width: 65, align: 'right' })
        .text('Paid / Status', 465, y + 6, { width: 84, align: 'right' });

      y += 22;

      if (feeRecords.length === 0) {
        doc
          .fillColor(muted)
          .font('Helvetica')
          .fontSize(8.5)
          .text('No itemized fee records found for this period.', 46, y + 6);
        y += 24;
      } else {
        for (const rec of feeRecords) {
          if (y > 720) {
            doc.addPage();
            y = 45;
          }
          const orig = Number(rec.originalAmount ?? rec.totalAmount ?? 0);
          const disc = Number(rec.scholarshipDiscount || 0);
          const net = Number(rec.totalAmount || 0);
          const paid = Number(rec.paidAmount || 0);

          doc
            .fillColor('#0F172A')
            .font('Helvetica-Bold')
            .fontSize(8)
            .text(rec.feeTitle || '-', 46, y + 4, { width: 145 });
          doc
            .font('Helvetica')
            .fillColor(muted)
            .text(rec.feeCategory || 'TUITION', 195, y + 4, { width: 65 })
            .text(orig.toLocaleString('en-IN'), 260, y + 4, { width: 65, align: 'right' })
            .text(disc > 0 ? `-${disc.toLocaleString('en-IN')}` : '0', 328, y + 4, {
              width: 65,
              align: 'right',
            })
            .text(net.toLocaleString('en-IN'), 396, y + 4, { width: 65, align: 'right' })
            .text(`${paid.toLocaleString('en-IN')} (${rec.status})`, 465, y + 4, {
              width: 84,
              align: 'right',
            });

          y += 20;
          drawHorizontalRule(doc, y, '#F1F5F9');
        }
      }

      y = drawPaymentsTable(doc, payments, y + 14, { includeStatus: false });

      if (statement.remarks) {
        y += 12;
        doc
          .fillColor(navy)
          .font('Helvetica-Bold')
          .fontSize(8.5)
          .text('Administration Remarks:', 40, y);
        doc
          .fillColor(muted)
          .font('Helvetica')
          .fontSize(8.5)
          .text(statement.remarks, 155, y, { width: 400 });
        y += 16;
      }

      drawStatementSignatoryFooter(doc, y);
      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

/**
 * Generates an official RMS World School PDF statement for ONE specific FeeRecord and its transactions.
 */
export function buildSingleFeeStatementPdfBuffer({
  school,
  student,
  feeRecord,
  payments = [],
}) {
  return new Promise((resolve, reject) => {
    try {
      const refCode = `FEE-${String(feeRecord.id || '').slice(-8).toUpperCase()}`;
      const doc = new PDFDocument({
        size: 'A4',
        margin: 40,
        info: {
          Title: `Fee Statement - ${feeRecord.feeTitle || refCode}`,
          Author: school?.schoolName || 'RMS World School',
        },
      });

      const chunks = [];
      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      const { navy, cream, muted } = PDF_COLORS;

      let y = drawInstitutionalHeader(doc, school);

      doc
        .fillColor(navy)
        .font('Helvetica-Bold')
        .fontSize(13)
        .text('INDIVIDUAL FEE STATEMENT', 40, y);

      doc
        .fillColor('#85662D')
        .font('Helvetica-Bold')
        .fontSize(10)
        .text(`Ref #: ${refCode}`, 360, y, {
          width: 195,
          align: 'right',
        });

      y += 18;
      doc
        .fillColor(muted)
        .font('Helvetica')
        .fontSize(9)
        .text(
          `${feeRecord.feeTitle}  •  ${feeRecord.feeCategory || 'TUITION'} (${feeRecord.academicYear || student.academicYear})`,
          40,
          y
        );
      doc.text(
        `Due: ${formatShortDate(feeRecord.dueDate)}  |  Status: ${feeRecord.status}`,
        335,
        y,
        {
          width: 220,
          align: 'right',
        }
      );

      y += 16;
      y = drawStudentInfoCard(doc, student, y);

      const orig = Number(feeRecord.originalAmount ?? feeRecord.totalAmount ?? 0);
      const disc = Number(feeRecord.scholarshipDiscount || 0);
      const net = Number(feeRecord.totalAmount || 0);
      const paid = Number(feeRecord.paidAmount || 0);
      const balance = Math.max(0, net - paid);

      y = drawSummaryCards(
        doc,
        [
          { label: 'ORIGINAL FEE', value: formatInrText(orig), bg: '#F8FAFC', fg: navy },
          { label: 'CONCESSION', value: `- ${formatInrText(disc)}`, bg: '#ECFDF5', fg: '#047857' },
          { label: 'NET PAYABLE', value: formatInrText(net), bg: cream, fg: navy },
          { label: 'PAID SO FAR', value: formatInrText(paid), bg: '#ECFDF5', fg: '#047857' },
          {
            label: 'BALANCE DUE',
            value: formatInrText(balance),
            bg: balance > 0 ? '#FFF1F2' : '#ECFDF5',
            fg: balance > 0 ? '#BE123C' : '#047857',
          },
        ],
        y
      );

      if (feeRecord.scholarshipLabel) {
        doc
          .roundedRect(40, y, 515, 24, 4)
          .fillAndStroke('#ECFDF5', '#A7F3D0');
        doc
          .fillColor('#047857')
          .font('Helvetica-Bold')
          .fontSize(8.5)
          .text(
            `Applied Scholarship / Concession: ${feeRecord.scholarshipLabel}`,
            50,
            y + 8,
            { width: 495 }
          );
        y += 34;
      }

      y = drawPaymentsTable(doc, payments, y + 4, { includeStatus: true });
      drawStatementSignatoryFooter(doc, y);
      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}
