#!/usr/bin/env bash
# Build the Django Docker image and push it to ECR.
# Usage: ./build-push.sh [IMAGE_TAG]
# Requires: aws cli, docker, jq
set -euo pipefail

IMAGE_TAG="${1:-$(git -C "$(dirname "$0")/../.." rev-parse --short HEAD)}"
AWS_REGION="${AWS_REGION:-me-south-1}"
AWS_ACCOUNT_ID="$(aws sts get-caller-identity --query Account --output text)"
ECR_REPO="${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com/khalasny/api"

echo "▶ Logging in to ECR…"
aws ecr get-login-password --region "$AWS_REGION" \
  | docker login --username AWS --password-stdin "${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com"

echo "▶ Building image: ${ECR_REPO}:${IMAGE_TAG}"
docker build \
  --platform linux/amd64 \
  --tag "${ECR_REPO}:${IMAGE_TAG}" \
  --tag "${ECR_REPO}:latest" \
  "$(dirname "$0")/../../backend"

echo "▶ Pushing…"
docker push "${ECR_REPO}:${IMAGE_TAG}"
docker push "${ECR_REPO}:latest"

echo "✓ Pushed ${ECR_REPO}:${IMAGE_TAG}"
echo "  Update App Runner by setting ecr_image_tag=${IMAGE_TAG} in Terraform or trigger a redeployment:"
echo "  aws apprunner start-deployment --service-arn <ARN>"
