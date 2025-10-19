"use client";
import React, { useState } from "react";
import axios from "axios";

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);

  const validateFile = (f: File) => {
    if (!f.name.endsWith(".csv")) {
      setError("Sorry, invalid file format. Only CSV file is accepted.");
      return false;
    }
    if (f.size === 0) {
      setError("The CSV file is empty.");
      return false;
    }
    if (f.size > 10 * 1024 * 1024) {
      setError("File size must be under 10MB.");
      return false;
    }
    return true;
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (selected && validateFile(selected)) {
      setFile(selected);
      setError(null);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile && validateFile(droppedFile)) {
      setFile(droppedFile);
      setError(null);
    }
  };

  const handleUpload = async () => {
    if (!file) {
      setError("Please select a CSV file first.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await axios.post("http://localhost:8000/upload", formData, {
        responseType: "blob", // get the CSV as a blob
      });

      // Create object URL for download button
      const blob = new Blob([res.data], { type: "text/csv" });
      const url = window.URL.createObjectURL(blob);
      setDownloadUrl(url);

      setMessage("File successfully uploaded! Click the button below to download the result.");
      setError(null);
    } catch (err: any) {
      const msg = err.response?.data?.detail || "An error occurred.";
      setError(msg);
      setMessage(null);
      setDownloadUrl(null);
    }
  };

  const handleDownload = () => {
    if (!downloadUrl) return;
    const a = document.createElement("a");
    a.href = downloadUrl;
    a.download = "labeled.csv";
    document.body.appendChild(a);
    a.click();
    // Optional: revoke object URL after download
    window.URL.revokeObjectURL(downloadUrl);
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50">
      <div
        onDrop={handleDrop}
        onDragOver={(e) => e.preventDefault()}
        onClick={() => document.getElementById("fileInput")?.click()}
        className="border-4 border-dashed border-gray-400 rounded-2xl p-10 w-96 text-center bg-white shadow-md cursor-pointer text-black"
      >
        <p className="mb-4">Drag & drop your CSV file here<br />or click to browse</p>
        <input
          id="fileInput"
          type="file"
          accept=".csv"
          onChange={handleFileChange}
          className="hidden"
        />
        {file && <p className="mt-2 text-sm text-green-700">{file.name}</p>}
      </div>

      <button
        onClick={handleUpload}
        className="mt-6 bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700"
      >
        Upload
      </button>

      {message && (
        <div className="mt-4 bg-green-100 text-green-800 px-4 py-2 rounded-lg shadow-md text-center">
          {message}
        </div>
      )}

      {downloadUrl && (
        <button
          onClick={handleDownload}
          className="mt-4 bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700"
        >
          Download Result File
        </button>
      )}

      {error && (
        <div className="mt-4 bg-red-100 text-red-800 px-4 py-2 rounded-lg shadow-md">
          {error}
        </div>
      )}
    </div>
  );
}
