terraform {
  required_version = ">= 1.7"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.50"
    }
  }

  backend "s3" {
    # Populated via -backend-config or terraform init flags
    # bucket = "khalasny-tf-state"
    # key    = "prod/terraform.tfstate"
    # region = "eu-south-1"         # Cairo (or us-east-1 if Cairo not available)
    # encrypt = true
  }
}

provider "aws" {
  region = var.aws_region

  default_tags {
    tags = {
      Project     = "khalasny"
      Environment = var.environment
      ManagedBy   = "terraform"
    }
  }
}
