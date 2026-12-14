FROM python:3.12-slim

WORKDIR /app

COPY pyproject.toml ./
COPY afa ./afa
RUN pip install --no-cache-dir .

EXPOSE 8000 8001

# Overridden per-service in docker-compose (replica vs engine API).
CMD ["uvicorn", "afa.api.app:app", "--host", "0.0.0.0", "--port", "8000"]
