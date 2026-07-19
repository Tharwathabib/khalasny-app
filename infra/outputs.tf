output "api_url" {
  description = "App Runner service URL (before custom domain propagates)"
  value       = "https://${aws_apprunner_service.api.service_url}"
}

output "api_custom_url" {
  description = "Production API endpoint"
  value       = "https://${var.api_subdomain}"
}

output "media_cdn_url" {
  description = "CloudFront CDN URL for media assets"
  value       = "https://media.${var.domain_name}"
}

output "ecr_repository_url" {
  description = "ECR repo to push Docker images to"
  value       = aws_ecr_repository.api.repository_url
}

output "rds_endpoint" {
  description = "RDS host (private — only reachable from App Runner)"
  value       = aws_db_instance.main.address
  sensitive   = true
}

output "s3_media_bucket" {
  value = aws_s3_bucket.media.bucket
}

output "cloudfront_distribution_id" {
  description = "Use this to invalidate the CloudFront cache"
  value       = aws_cloudfront_distribution.media.id
}
