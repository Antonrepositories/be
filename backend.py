from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
import pandas as pd
import tempfile
import os

import uvicorn

app = FastAPI(title="CSV Review Uploader")

# Allow frontend requests
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Or ["http://localhost:3000"]
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.post("/upload")
async def upload_csv(file: UploadFile = File(...)):
    # Validate file extension
    if not file.filename.endswith(".csv"):
        raise HTTPException(
            status_code=400,
            detail="Sorry, invalid file format. Only CSV file is accepted.",
        )

    # Temporary save
    temp_dir = tempfile.mkdtemp()
    file_path = os.path.join(temp_dir, file.filename)

    content = await file.read()
    if len(content) == 0:
        raise HTTPException(status_code=400, detail="The CSV file is empty.")
    if len(content) > 10 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File size must be under 10MB.")

    with open(file_path, "wb") as f:
        f.write(content)

    # Try to read CSV
    try:
        df = pd.read_csv(file_path)
    except Exception:
        raise HTTPException(status_code=400, detail="The file is corrupted.")

    # Check required column
    if "review_text" not in df.columns:
        raise HTTPException(
            status_code=400,
            detail="The uploaded CSV is missing the required column: review_text. Please include it and upload again.",
        )

    # Run simple mock model (replace with your own)
    df["label"] = df["review_text"].apply(predict_label)

    # Save labeled file
    labeled_path = os.path.join(temp_dir, "labeled.csv")
    df.to_csv(labeled_path, index=False)

    return FileResponse(
        labeled_path, filename="labeled.csv", media_type="text/csv"
    )


def predict_label(text: str):
    """Mock model - replace this with your ML model"""
    if isinstance(text, str) and "good" in text.lower():
        return "positive"
    elif isinstance(text, str) and "bad" in text.lower():
        return "negative"
    return "neutral"


if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)