# Khalasny — AWS Infrastructure (Terraform)

## Architecture decision: App Runner over ECS Fargate

App Runner was chosen for the initial deployment because:
- **Zero cluster management** — no ECS cluster, task definitions, or ALB to configure
- **Built-in auto-scaling** — scales from 1 to N instances on request concurrency
- **Lower ops burden** for an early-stage team; one engineer can own the infra
- **Clean migration path** to ECS Fargate when traffic demands more control (VPC networking, sidecar containers, custom scheduling)

ECS Fargate becomes the better choice once you need: multiple services communicating internally, custom health-check grace periods, or spot-instance cost optimisation.

---

## What gets provisioned

| Resource | Purpose |
|---|---|
| VPC + subnets | 2 public + 2 private subnets across 2 AZs |
| NAT Gateway | Private subnet egress (single AZ, upgrade for HA) |
| RDS PostgreSQL 16 | Private, encrypted, automated 7-day backups |
| ECR | Container image registry |
| App Runner | Django/Gunicorn container, auto-scaling 1–5 |
| S3 | Private media bucket (tasker docs, photos) |
| CloudFront | CDN for media at `media.khalasny.com` |
| ACM | Wildcard TLS cert for `*.khalasny.com` |
| Route 53 | `api.khalasny.com` + `media.khalasny.com` |
| Secrets Manager | Django key, Paymob, SMS, DB password |

---

## Prerequisites

1. [Terraform >= 1.7](https://developer.hashicorp.com/terraform/install)
2. [AWS CLI](https://aws.amazon.com/cli/) configured (`aws configure`)
3. A Route 53 hosted zone for `khalasny.com`
4. Docker (for building + pushing images)

---

## First-time setup

### 1. Create the Terraform state bucket (once)
```bash
aws s3 mb s3://khalasny-tf-state --region me-south-1
aws s3api put-bucket-versioning \
  --bucket khalasny-tf-state \
  --versioning-configuration Status=Enabled
```

### 2. Initialise Terraform
```bash
cd infra/
terraform init \
  -backend-config="bucket=khalasny-tf-state" \
  -backend-config="key=prod/terraform.tfstate" \
  -backend-config="region=me-south-1" \
  -backend-config="encrypt=true"
```

### 3. Plan
```bash
terraform plan -out=tfplan
```

### 4. Apply
```bash
terraform apply tfplan
```

### 5. Set real secret values
After the first apply, populate the placeholder secrets in AWS Secrets Manager:
```bash
# Django secret key
aws secretsmanager put-secret-value \
  --secret-id khalasny/prod/django-secret-key \
  --secret-string '{"value":"<your-secret-key>"}'

# Paymob
aws secretsmanager put-secret-value \
  --secret-id khalasny/prod/paymob-api-key \
  --secret-string '{"value":"<key>"}'

aws secretsmanager put-secret-value \
  --secret-id khalasny/prod/paymob-hmac \
  --secret-string '{"value":"<hmac>"}'

# SMS provider
aws secretsmanager put-secret-value \
  --secret-id khalasny/prod/sms-api-key \
  --secret-string '{"value":"<key>"}'
```

### 6. Build and push the Docker image
```bash
cd infra/scripts/
./build-push.sh        # uses current git SHA as tag
```

### 7. Run migrations (one-off)
App Runner doesn't run migrations automatically. Trigger them via the AWS Console
(App Runner → your service → Run command) or add a migration task to the CI/CD pipeline:
```bash
aws apprunner start-deployment --service-arn <SERVICE_ARN>
# Then in the container:
python manage.py migrate --settings=config.settings.prod
```

---

## Destroy

```bash
terraform destroy
```

> **Note:** RDS has `deletion_protection = true`. Disable it first:
> ```bash
> aws rds modify-db-instance \
>   --db-instance-identifier khalasny-prod \
>   --no-deletion-protection \
>   --apply-immediately
> ```

---

## Monthly cost estimate (me-south-1, light traffic)

| Resource | Spec | Est. $/month |
|---|---|---|
| App Runner | 0.5 vCPU / 1 GB, ~1M requests | ~$25 |
| RDS PostgreSQL | db.t4g.micro, 20 GB gp3 | ~$15 |
| NAT Gateway | ~10 GB data | ~$5 |
| S3 | 5 GB storage + requests | ~$1 |
| CloudFront | 50 GB transfer | ~$5 |
| Secrets Manager | 4 secrets | ~$2 |
| Route 53 | 1 hosted zone | ~$1 |
| **Total** | | **~$54/month** |

Costs grow linearly with traffic. App Runner scales to zero between requests (no idle compute cost beyond the minimum 1 instance).
