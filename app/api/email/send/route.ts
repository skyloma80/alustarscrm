import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';

export async function POST(request: Request) {
  try {
    const { smtp, email } = await request.json();

    // Validate SMTP settings
    if (!smtp || !smtp.host || !smtp.port || !smtp.user || !smtp.pass || !smtp.from) {
      return NextResponse.json(
        { error: 'SMTP settings are incomplete' },
        { status: 400 }
      );
    }

    // Validate email data
    if (!email || !email.to || !email.subject || !email.html) {
      return NextResponse.json(
        { error: 'Email data is incomplete' },
        { status: 400 }
      );
    }

    // Create transporter
    const transporter = nodemailer.createTransport({
      host: smtp.host,
      port: smtp.port,
      secure: smtp.secure, // true for 465, false for other ports
      auth: {
        user: smtp.user,
        pass: smtp.pass,
      },
    });

    // Send mail
    const info = await transporter.sendMail({
      from: `"${smtp.fromName || 'AluStartsCRM'}" <${smtp.from}>`,
      to: email.to,
      subject: email.subject,
      html: email.html,
      attachments: email.attachments?.map((attachment: any) => ({
        filename: attachment.filename,
        path: attachment.path,
      })),
    });

    return NextResponse.json({
      success: true,
      messageId: info.messageId,
    });
  } catch (error: any) {
    console.error('Error sending email:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to send email' },
      { status: 500 }
    );
  }
}
