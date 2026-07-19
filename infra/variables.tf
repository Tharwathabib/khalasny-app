variable "aws_region" {
  description = "AWS region to deploy into (eu-south-1 = Cairo, or me-south-1 = Bahrain as fallback)"
  type        = string
  default     = "me-south-1"
}

variable "environment" {
  description = "Deployment environment"
  type        = string
  default     = "prod"
}

variable "app_name" {
  type    = string
  default = "khalasny"
}

variable "domain_name" {
  description = "Root domain (must be in Route 53)"
  type        = string
  default     = "khalasny.com"
}

variable "api_subdomain" {
  type    = string
  default = "api.khalasny.com"
}

variable "db_name" {
  type    = string
  default = "khalasny"
}

variable "db_username" {
  type    = string
  default = "khalasny"
}

variable "db_instance_class" {
  type    = string
  default = "db.t4g.micro"
}

variable "ecr_image_tag" {
  description = "Docker image tag to deploy (set by CI)"
  type        = string
  default     = "latest"
}

variable "app_cpu" {
  description = "App Runner CPU (0.25|0.5|1|2|4 vCPU)"
  type        = string
  default     = "0.5"
}

variable "app_memory" {
  description = "App Runner memory in GB (0.5|1|2|3|4|6|8|10|12)"
  type        = string
  default     = "1"
}
