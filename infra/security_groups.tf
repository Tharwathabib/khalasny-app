# App Runner VPC connector security group — outbound only to RDS + internet
resource "aws_security_group" "app_runner" {
  name        = "${var.app_name}-apprunner"
  description = "App Runner VPC connector egress"
  vpc_id      = aws_vpc.main.id

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
}

# RDS — accepts traffic only from App Runner SG
resource "aws_security_group" "rds" {
  name        = "${var.app_name}-rds"
  description = "PostgreSQL — App Runner only"
  vpc_id      = aws_vpc.main.id

  ingress {
    from_port       = 5432
    to_port         = 5432
    protocol        = "tcp"
    security_groups = [aws_security_group.app_runner.id]
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
}
