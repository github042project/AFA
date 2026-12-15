FROM python:3.12-slim

WORKDIR /app

COPY pyproject.toml ./
COPY afa ./afa
RUN pip install --no-cache-dir .

EXPOSE 8000 8001

# Default: run replica + engine together in one container (for single-service
# hosts like Render). docker-compose overrides `command` to split them.
CMD ["python", "-m", "afa.serve"]
