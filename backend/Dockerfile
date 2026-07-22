FROM python:3.11-slim

WORKDIR /app

# Install dependencies first to leverage Docker layer caching.
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy the full backend — includes src/, static/, app.py, and .env.
# static/ is populated by the React build pipeline before the image is built.
COPY . .

EXPOSE 8000

CMD ["python", "app.py"]
