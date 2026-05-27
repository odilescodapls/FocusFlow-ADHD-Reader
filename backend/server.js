import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import multer from "multer";
import { processIncomingPDF } from "./services/pdfProcessor.js";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    // 25MB is a reasonable starting point for typical PDFs.
    fileSize: 25 * 1024 * 1024,
  },
});

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

app.post("/api/upload-pdf", upload.single("file"), async (req, res) => {
  try {
    if (!req.file?.buffer) {
      return res.status(400).json({
        ok: false,
        error: "No file uploaded. Use multipart/form-data with field name 'file'.",
      });
    }

    // Basic content-type guard; some clients omit it, so we don't hard-fail solely on this.
    if (req.file.mimetype && req.file.mimetype !== "application/pdf") {
      return res.status(400).json({
        ok: false,
        error: `Unsupported file type: ${req.file.mimetype}. Please upload a PDF.`,
      });
    }

    const html = await processIncomingPDF(req.file.buffer);
    return res.json({ ok: true, html });
  } catch (err) {
    console.error("Failed to process PDF:", err);
    return res.status(500).json({
      ok: false,
      error: "Failed to parse and process PDF.",
    });
  }
});

const port = process.env.PORT || 3001;
app.listen(port, () => {
  console.log(`Backend listening on http://localhost:${port}`);
});

