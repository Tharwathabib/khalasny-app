locals {
  secret_names = [
    "django-secret-key",
    "paymob-api-key",
    "paymob-hmac",
    "sms-api-key",
    "sentry-dsn",
  ]
}

# Placeholder secrets — values set manually or via CI after first apply
resource "aws_secretsmanager_secret" "app" {
  for_each                = toset(local.secret_names)
  name                    = "${var.app_name}/${var.environment}/${each.key}"
  recovery_window_in_days = 7
}

resource "aws_secretsmanager_secret_version" "app_placeholder" {
  for_each  = aws_secretsmanager_secret.app
  secret_id = each.value.id
  secret_string = jsonencode({ value = "REPLACE_ME" })

  lifecycle {
    # Never overwrite a secret that has been set by a human/CI
    ignore_changes = [secret_string]
  }
}

# IAM role for App Runner to read secrets
resource "aws_iam_role" "app_runner_instance" {
  name = "${var.app_name}-apprunner-instance"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Principal = { Service = "tasks.apprunner.amazonaws.com" }
      Action    = "sts:AssumeRole"
    }]
  })
}

resource "aws_iam_role_policy" "secrets_read" {
  name = "read-secrets"
  role = aws_iam_role.app_runner_instance.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = ["secretsmanager:GetSecretValue", "secretsmanager:DescribeSecret"]
        Resource = concat(
          [for s in aws_secretsmanager_secret.app : s.arn],
          # RDS managed master password secret
          [aws_db_instance.main.master_user_secret[0].secret_arn]
        )
      },
      {
        Effect   = "Allow"
        Action   = ["s3:PutObject", "s3:GetObject", "s3:DeleteObject"]
        Resource = "${aws_s3_bucket.media.arn}/*"
      }
    ]
  })
}

resource "aws_iam_role" "app_runner_access" {
  name = "${var.app_name}-apprunner-access"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Principal = { Service = "build.apprunner.amazonaws.com" }
      Action    = "sts:AssumeRole"
    }]
  })
}

resource "aws_iam_role_policy_attachment" "ecr_read" {
  role       = aws_iam_role.app_runner_access.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSAppRunnerServicePolicyForECRAccess"
}
