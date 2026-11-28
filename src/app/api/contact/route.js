import { NextResponse } from "next/server";
import nodemailer from "nodemailer";

export async function POST(req) {
  try {
    const { firstName, lastName, email, company, issue, website } =
      await req.json();

    if (website) return NextResponse.json({ success: true });
    // ✅ Setup transporter using .env variables
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 465,
      secure: true,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    const subject = "Service Enquiry";
    // ✅ Mail content
    const mailOptions = {
      from: `"${firstName} ${lastName}" <${process.env.EMAIL_USER}>`,
      to: process.env.EMAIL_USER, // send to your own inbox
      subject: subject
        ? `[Express Pesticides] ${subject}`
        : "New Contact Form Submission - Express Pesticides",
      html: `
        <div style="font-family: Arial, sans-serif; line-height: 1.6;">
          <h2>New Contact Form Message</h2>
          <p><strong>Name:</strong> ${firstName} ${lastName} </p>
          <p><strong>Email:</strong> ${email}</p>
          <p><strong>Subject:</strong> ${subject}</p>
          <p><strong>Company : </strong> ${company}</p>
          <p><strong>Message:</strong></p>
          <p>${issue}</p>
          
          <p>Mail from expresspesticides.com</p>
        </div>
      `,
    };

    // ✅ Send email
    await transporter.sendMail(mailOptions);

    return Response.json({
      success: true,
      message: "Email sent successfully!",
    });
  } catch (error) {
    console.error("Email send error:", error);
    return Response.json(
      { success: false, message: "Failed to send email", error: error.message },
      { status: 500 },
    );
  }
}
