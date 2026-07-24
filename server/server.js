import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import multer from "multer";
import fs from "fs";
import { GoogleGenAI } from "@google/genai";
import supabase from "./supabase.js";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

const upload = multer({
  dest: "uploads/"
});

const client = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY
});

app.get("/", (req, res) => {
  res.send("Grade Reader AI Backend is running!");
});

app.post("/extract", upload.single("image"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        error: "No image uploaded"
      });
    }

    const imageBuffer = fs.readFileSync(req.file.path);
    const base64 = imageBuffer.toString("base64");

    const response = await client.models.generateContent({
      model: "gemini-3.1-flash-lite",
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `
Get all courses details semester and grades from this image.

Rules:
- Return ONLY valid JSON.
- Preserve + and - grades.
- Ignore GPA.
- Ignore student information.

Semester rules:
If course is ABOVE the Known Semester header: Next Semester.

If course is ABOVE the Known Semester header: Next Semester.
If course is UNDER the Known Semester header: Previous Semester.
if the known semester start with 1/ then the previous semester is 2/ of the previous year
if the known semester start with 2/ then the previous semester is 1/ of the same year
if the known semester start with 1/ then the next semester is 2/ of the same year
if the known semester start with 2/ then the next semester is 1/ of the next year
Next Semester:
 From 1/20xx -> becomes 2/20xx.
 From 2/20xx -> becomes 1/20xx+1.
Previous Semester:
 From 1/20xx -> becomes 2/(20xx-1).
 From 2/20xx -> becomes 1/20xx.



Example:
{ "courses": [{"course_code": "...","course_name": "...","grade": "...","credits": 3,"Semester": "1/2025"}]}
 Unknown --> 2/2025 CSX4201 ARTIFICIAL INTELLIGENCE CONCEPTS (3 Credits)
 Unknown --> 2/2025 GE2102 HUMAN HERITAGE AND GLOBALIZATION (3 Credits)
 Known 1/2025 BG14035 PROFESSIONAL ETHICS SEMINAR V (0 Credits
 Unknown -->2/2024 CSX3002 OBJECT-ORIENTED CONCEPTS AND PROGRAMMING (3 Credits)`
            },
            {
              inlineData: {
                mimeType: req.file.mimetype,
                data: base64
              }
            }
          ]
        }
      ]
    });

    const result = JSON.parse(response.text);

    const { data, error } = await supabase
      .from("grades")
      .insert(result.courses)
      .select();

    if (error) {
      throw new Error(error.message);
    }

    if (fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }

    res.json({
      courses: data
    });

  } catch (error) {
    console.error(error);

    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }

    res.status(500).json({
      error: error.message
    });
  }
});

app.get("/grades", async (req, res) => {
  const { data, error } = await supabase
    .from("grades")
    .select("*");

  if (error) {
    return res.status(500).json({
      error: error.message
    });
  }

  res.json(data);
});

app.listen(3001, () => {
  console.log("Server running on port 3001");
});