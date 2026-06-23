# =============================================================================
# ECS deployment — standard Python slim image
# =============================================================================
FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
CMD ["uvicorn", "server:app", "--host", "0.0.0.0", "--port", "8000"]

# =============================================================================
# LEGACY: Lambda deployment (kept for reference)
# =============================================================================
# FROM public.ecr.aws/lambda/python:3.12 AS builder
# COPY requirements.txt /tmp/requirements.txt
# RUN pip install --upgrade pip && pip install --no-cache-dir -r /tmp/requirements.txt -t /packages
#
# FROM public.ecr.aws/lambda/python:3.12
# COPY --from=builder /packages ${LAMBDA_TASK_ROOT}/
# COPY . ${LAMBDA_TASK_ROOT}/
# CMD ["server.handler"]