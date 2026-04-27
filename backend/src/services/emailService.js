const transporter = require('../config/mail');

const FROM = `"EMS — MIT ADT University" <${process.env.MAIL_USER}>`;

/**
 * Send duty-assigned notification email to faculty.
 */
const sendDutyAssignedEmail = async (faculty, exam) => {
  const subject = `[EMS] Duty Assigned — ${exam.subjects?.name || 'Exam'} on ${exam.date}`;
  const html = `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;border:1px solid #e5e7eb;border-radius:8px;overflow:hidden;">
      <div style="background:#2563EB;padding:20px;color:#fff;">
        <h2 style="margin:0;">MIT ADT University — EMS</h2>
        <p style="margin:4px 0 0;">Exam Management System — Duty Notification</p>
      </div>
      <div style="padding:24px;">
        <p>Dear <strong>${faculty.name}</strong>,</p>
        <p>You have been assigned as an <strong>Invigilator</strong> for the following exam:</p>
        <table style="width:100%;border-collapse:collapse;margin:16px 0;">
          <tr style="background:#f3f4f6;">
            <td style="padding:10px;font-weight:bold;border:1px solid #e5e7eb;">Subject</td>
            <td style="padding:10px;border:1px solid #e5e7eb;">${exam.subjects?.name || 'N/A'} (${exam.subjects?.code || ''})</td>
          </tr>
          <tr>
            <td style="padding:10px;font-weight:bold;border:1px solid #e5e7eb;">Date</td>
            <td style="padding:10px;border:1px solid #e5e7eb;">${new Date(exam.date).toDateString()}</td>
          </tr>
          <tr style="background:#f3f4f6;">
            <td style="padding:10px;font-weight:bold;border:1px solid #e5e7eb;">Time</td>
            <td style="padding:10px;border:1px solid #e5e7eb;">${exam.start_time} – ${exam.end_time}</td>
          </tr>
          <tr>
            <td style="padding:10px;font-weight:bold;border:1px solid #e5e7eb;">Role</td>
            <td style="padding:10px;border:1px solid #e5e7eb;">Invigilator</td>
          </tr>
        </table>
        <p>Please confirm your availability by logging into the EMS portal.</p>
        <p style="color:#6b7280;font-size:13px;">This is an automated message. Do not reply.</p>
      </div>
    </div>
  `;

  await transporter.sendMail({ from: FROM, to: faculty.email, subject, html });
};

/**
 * Send reminder email 24h before exam.
 */
const sendReminderEmail = async (faculty, exam) => {
  const subject = `[EMS] Reminder — Invigilation Tomorrow: ${exam.subjects?.name || 'Exam'}`;
  const html = `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;">
      <p>Dear <strong>${faculty.name}</strong>,</p>
      <p>This is a reminder that you have an invigilation duty <strong>tomorrow</strong>.</p>
      <ul>
        <li><strong>Subject:</strong> ${exam.subjects?.name || 'N/A'}</li>
        <li><strong>Date:</strong> ${new Date(exam.date).toDateString()}</li>
        <li><strong>Time:</strong> ${exam.start_time} – ${exam.end_time}</li>
      </ul>
      <p>Please arrive 15 minutes early.</p>
    </div>
  `;
  await transporter.sendMail({ from: FROM, to: faculty.email, subject, html });
};

/**
 * Send a custom notification email.
 */
const sendCustomEmail = async (to, subject, html) => {
  await transporter.sendMail({ from: FROM, to, subject, html });
};

module.exports = { sendDutyAssignedEmail, sendReminderEmail, sendCustomEmail };
