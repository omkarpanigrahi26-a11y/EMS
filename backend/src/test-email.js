require('dotenv').config();
const transporter = require('./config/mail');

const testEmail = async () => {
  console.log('--- Email Connectivity Test ---');
  console.log(`Using User: ${process.env.MAIL_USER}`);
  console.log(`Using Host: ${process.env.MAIL_HOST}`);

  try {
    // 1. Verify connection
    await transporter.verify();
    console.log('✅ SMTP Connection verified successfully.');

    // 2. Send test mail
    const targetEmail = process.argv[2] || process.env.MAIL_USER;
    console.log(`Sending test email to: ${targetEmail}...`);

    const info = await transporter.sendMail({
      from: process.env.MAIL_FROM || process.env.MAIL_USER,
      to: targetEmail,
      subject: 'EMS Notification Test',
      text: 'This is a test email from your Exam Management System. If you are reading this, your Nodemailer configuration is correct!',
      html: `
        <div style="font-family: Arial, sans-serif; padding: 20px; border: 1px solid #ddd; border-radius: 8px;">
          <h2 style="color: #4F46E5;">EMS Notification System</h2>
          <p>This is a <b>test email</b> from your Exam Management System.</p>
          <p>Congratulations! Your Gmail SMTP configuration is working correctly.</p>
          <hr />
          <p style="font-size: 12px; color: #666;">Sent at: ${new Date().toLocaleString()}</p>
        </div>
      `
    });

    console.log('✅ Test email sent successfully!');
    console.log('Message ID:', info.messageId);
    console.log('Please check your inbox (and Spam folder) for the test email.');
  } catch (error) {
    console.error('❌ Email test failed!');
    console.error('Error details:', error.message);
    if (error.message.includes('Invalid credentials')) {
      console.log('\nTip: Check if your App Password is correct and 2-Step Verification is enabled.');
    }
  }
};

testEmail();
