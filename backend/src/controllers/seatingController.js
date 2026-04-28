const seqAlloc = require('../services/sequenceAllocationService');
const seatingService = require('../services/seatingService');

const generate = async (req, res, next) => {
  try {
    const { examId } = req.params;
    // Use the unified engine to ensure CSV sequence and slot-awareness
    const result = await seqAlloc.runSequenceAllocation(examId, req.user.id);
    res.json({ success: true, result });
  } catch (error) {
    next(error);
  }
};

const getPlan = async (req, res, next) => {
  try {
    const { examId } = req.params;
    const data = await seatingService.getDetailedSeatingPlan(examId);
    res.json({ success: true, ...data });
  } catch (error) {
    next(error);
  }
};

const exportPDF = async (req, res, next) => {
  try {
    const { examId } = req.params;
    const data = await seatingService.getDetailedSeatingPlan(examId);
    
    const PDFDocument = require('pdfkit');
    const doc = new PDFDocument({ size: 'A4', margin: 40 });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=seating_${examId}.pdf`);

    doc.pipe(res);

    // Header
    doc.fontSize(16).text('MIT ADT UNIVERSITY, PUNE', { align: 'center' });
    doc.fontSize(12).text('EXAM MANAGEMENT SYSTEM — SEATING ARRANGEMENT', { align: 'center' }).moveDown(0.5);
    doc.rect(40, doc.y, 515, 1).fill('#e2e8f0').moveDown(1);

    // Exam Info
    doc.fontSize(11).fillColor('#475569');
    doc.text(`Subject: ${data.exam.subject} (${data.exam.code})`);
    doc.text(`Date: ${new Date(data.exam.date).toDateString()} | Time: ${data.exam.time}`).moveDown(1.5);

    // Rooms
    data.rooms.forEach((room, idx) => {
      if (idx > 0 && doc.y > 600) doc.addPage();

      doc.fontSize(13).fillColor('#1e293b').text(`ROOM: ${room.room} (${room.block})`, { underline: true }).moveDown(0.5);

      // Table Header
      const startX = 40;
      let startY = doc.y;
      
      doc.fontSize(9).fillColor('#64748b');
      doc.text('Seat No', startX, startY);
      doc.text('Roll Number', startX + 100, startY);
      doc.text('Student Name', startX + 220, startY);
      doc.moveDown(0.5);
      doc.moveTo(startX, doc.y).lineTo(555, doc.y).stroke('#f1f5f9');

      // Table Rows
      room.students.forEach(s => {
        if (doc.y > 750) {
          doc.addPage();
          startY = 40;
          doc.text('Seat No', startX, startY);
          doc.text('Roll Number', startX + 100, startY);
          doc.text('Student Name', startX + 220, startY);
          doc.moveDown(0.5);
        }
        
        doc.fontSize(9).fillColor('#334155');
        doc.text(s.seat, startX, doc.y);
        doc.text(s.roll, startX + 100, doc.y - 10); // Offset adjustments for PDFKit
        doc.text(s.name, startX + 220, doc.y - 10);
        doc.moveDown(0.2);
      });

      doc.moveDown(2);
    });

    doc.end();
  } catch (error) {
    next(error);
  }
};

const exportExcel = async (req, res) => res.status(501).json({ success: false, message: 'Excel export not implemented for Sequelize yet' });

module.exports = { generate, getPlan, exportExcel, exportPDF };
