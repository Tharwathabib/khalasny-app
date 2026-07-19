# App Runner VPC connector — lets the service reach RDS in private subnets
resource "aws_apprunner_vpc_connector" "main" {
  vpc_connector_name = "${var.app_name}-connector"
  subnets            = aws_subnet.private[*].id
  security_groups    = [aws_security_group.app_runner.id]
}

locals {
  db_secret_arn  = aws_db_instance.main.master_user_secret[0].secret_arn
  app_secret_arn = { for k, v in aws_secretsmanager_secret.app : k => v.arn }
}

resource "aws_apprunner_service" "api" {
  service_name = "${var.app_name}-api"

  source_configuration {
    authentication_configuration {
      access_role_arn = aws_iam_role.app_runner_access.arn
    }

    image_repository {
      image_identifier      = "${aws_ecr_repository.api.repository_url}:${var.ecr_image_tag}"
      image_repository_type = "ECR"

      image_configuration {
        port = "8000"

        runtime_environment_secrets = {
          DJANGO_SECRET_KEY = local.app_secret_arn["django-secret-key"]
          PAYMOB_API_KEY    = local.app_secret_arn["paymob-api-key"]
          PAYMOB_HMAC       = local.app_secret_arn["paymob-hmac"]
          SMS_API_KEY       = local.app_secret_arn["sms-api-key"]
          SENTRY_DSN        = local.app_secret_arn["sentry-dsn"]
          DB_PASSWORD_JSON  = local.db_secret_arn
        }

        runtime_environment_variables = {
          DJANGO_SETTINGS_MODULE = "config.settings.prod"
          ALLOWED_HOSTS          = var.api_subdomain
          DB_HOST                = aws_db_instance.main.address
          DB_PORT                = "5432"
          DB_NAME                = var.db_name
          DB_USER                = var.db_username
          AWS_STORAGE_BUCKET     = aws_s3_bucket.media.bucket
          AWS_S3_REGION          = var.aws_region
          MEDIA_CDN_URL          = "https://media.${var.domain_name}"
          COMMISSION_PERCENT        = "10"
          DJANGO_RUN_MIGRATIONS     = "true"
        }
      }
    }
  }

  instance_configuration {
    cpu               = "${var.app_cpu} vCPU"
    memory            = "${var.app_memory} GB"
    instance_role_arn = aws_iam_role.app_runner_instance.arn
  }

  network_configuration {
    egress_configuration {
      egress_type       = "VPC"
      vpc_connector_arn = aws_apprunner_vpc_connector.main.arn
    }
  }

  health_check_configuration {
    protocol            = "HTTP"
    path                = "/api/health/"
    interval            = 10
    timeout             = 5
    healthy_threshold   = 1
    unhealthy_threshold = 3
  }

  auto_scaling_configuration_arn = aws_apprunner_auto_scaling_configuration_version.api.arn
}

resource "aws_apprunner_auto_scaling_configuration_version" "api" {
  auto_scaling_configuration_name = "${var.app_name}-api"
  min_size                         = 1
  max_size                         = 5
  max_concurrency                  = 100
}

resource "aws_apprunner_custom_domain_association" "api" {
  domain_name = var.api_subdomain
  service_arn = aws_apprunner_service.api.arn
}
