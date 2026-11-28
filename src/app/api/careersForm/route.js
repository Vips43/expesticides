import { NextResponse } from "next/server";
import { v2 as cloudinary } from "cloudinary";
import { google } from "googleapis";

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME || "",
  api_key: process.env.CLOUDINARY_API_KEY || "",
  api_secret: process.env.CLOUDINARY_API_SECRET || "",
});

// Helper to upload file buffer to Cloudinary
async function uploadToCloudinary(buffer, originalName) {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: "express_pesticides_cvs",
        resource_type: "raw", // Required for .docx and .pdf files
        public_id: `${Date.now()}_${originalName.replace(/\s+/g, "_")}`,
      },
      (error, result) => {
        if (error) reject(error);
        else resolve(result);
      },
    );
    uploadStream.end(buffer);
  });
}

export async function POST(req) {
  try {
    const formData = await req.formData();

    const name = formData.get("name");
    const email = formData.get("email");
    const contactNo = formData.get("contactNo");
    const status = formData.get("status");
    const position = formData.get("position");
    const message = formData.get("message") || "";
    const file = formData.get("cv");

    if (!name || !email || !contactNo || !file) {
      return NextResponse.json(
        { error: "Missing required fields or CV file." },
        { status: 400 },
      );
    }

    // 1. Convert File to Buffer & Upload to Cloudinary
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const cloudinaryRes = await uploadToCloudinary(buffer, file.name);
    const cvUrl = cloudinaryRes.secure_url;

    // 2. Authenticate with Google Sheets API
    const auth = new google.auth.GoogleAuth({
      credentials: {
        client_email: process.env.GOOGLE_CLIENT_EMAIL,
        private_key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
      },
      scopes: ["https://www.googleapis.com/auth/spreadsheets"],
    });

    const sheets = google.sheets({ version: "v4", auth });

    const timestamp = new Date().toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      dateStyle: "short",
      timeStyle: "short",
    });

    await sheets.spreadsheets.values.append({
      spreadsheetId: process.env.GOOGLE_SHEET_ID,
      range: "Sheet1!A:H",
      valueInputOption: "USER_ENTERED",
      requestBody: {
        values: [
          [timestamp, name, email, contactNo, status, position, message, cvUrl],
        ],
      },
    });

    return NextResponse.json(
      { message: "Application submitted successfully!", cvUrl },
      { status: 200 },
    );
  } catch (error) {
    console.error("Application submission error:", error);
    return NextResponse.json(
      { error: "Failed to submit application.", error },
      { status: 500 },
    );
  }
}
