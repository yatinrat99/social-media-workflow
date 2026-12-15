const crypto = require("node:crypto");
const fs = require("node:fs/promises");
const path = require("node:path");

const uploadDirectory = path.join(__dirname, "../uploads");
const extensionsByMimeType = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "video/mp4": ".mp4",
  "application/pdf": ".pdf"
};

const usesVercelBlob = () =>
  Boolean(
    process.env.VERCEL ||
    process.env.VERCEL_ENV ||
    process.env.BLOB_STORE_ID ||
    process.env.BLOB_READ_WRITE_TOKEN
  );

const getFileType = mimeType =>
  mimeType.startsWith("image/")
    ? "image"
    : mimeType.startsWith("video/")
      ? "video"
      : "pdf";

const removeUploadedFiles = async files => {
  for (const file of files) {
    try {
      if (file.url.startsWith("/uploads/")) {
        await fs.unlink(path.join(uploadDirectory, path.basename(file.url)));
      } else {
        const { del } = require("@vercel/blob");
        await del(file.url);
      }
    } catch (error) {
      if (error.code !== "ENOENT") {
        console.error("Failed to remove uploaded file:", error.message);
      }
    }
  }
};

const storeUploadedFiles = async (files, folder) => {
  const storedFiles = [];

  try {
    for (const file of files) {
      const extension = extensionsByMimeType[file.mimetype];
      if (!extension || !Buffer.isBuffer(file.buffer)) {
        throw new Error("Unsupported or invalid upload");
      }

      const filename = `${crypto.randomUUID()}${extension}`;
      const type = getFileType(file.mimetype);

      if (usesVercelBlob()) {
        const { put } = require("@vercel/blob");
        const blob = await put(`${folder}/${filename}`, file.buffer, {
          access: "public",
          contentType: file.mimetype,
          addRandomSuffix: false
        });
        storedFiles.push({ url: blob.url, type });
      } else {
        await fs.mkdir(uploadDirectory, { recursive: true });
        await fs.writeFile(
          path.join(uploadDirectory, filename),
          file.buffer,
          { flag: "wx" }
        );
        storedFiles.push({ url: `/uploads/${filename}`, type });
      }
    }
  } catch (error) {
    await removeUploadedFiles(storedFiles);
    throw error;
  }

  return storedFiles;
};

module.exports = { removeUploadedFiles, storeUploadedFiles };
