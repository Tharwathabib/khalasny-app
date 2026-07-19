# Khalasny — Operations Runbook

## Services at a glance

| Service | URL | Where |
|---|---|---|
| API | https://api.khalasny.com | AWS App Runner |
| Media CDN | https://media.khalasny.com | CloudFront + S3 |
| Database | RDS PostgreSQL 16 (private) | `khalasny-prod` |
| Container registry | ECR `khalasny/api` | AWS ECR |
| Secrets | AWS Secrets Manager | `khalasny/prod/*` |
| Alerts | SNS → ops@khalasny.com | CloudWatch alarms |

---

## Deploy procedure

### Normal deploy (automatic)
Push to `main` → GitHub Actions `backend-cd.yml` runs automatically:
1. Builds Docker image tagged with the commit SHA
2. Pushes to ECR
3. Triggers App Runner deployment
4. Waits for `RUNNING` status
5. Runs smoke test against `/api/health/`
6. Migrations run automatically on container startup (`DJANGO_RUN_MIGRATIONS=true`)

### Manual deploy (emergency)
```bash
# Set env
export AWS_REGION=me-south-1
export ECR_REPO=$(terraform -chdir=infra output -raw ecr_repository_url)
export SERVICE_ARN=<your-apprunner-service-arn>

# Build + push
cd infra/scripts && ./build-push.sh <git-sha-or-tag>

# Trigger deployment
aws apprunner start-deployment --service-arn "$SERVICE_ARN"

# Watch status
watch -n 10 'aws apprunner describe-service \
  --service-arn "$SERVICE_ARN" \
  --query "Service.Status" --output text'
```

---

## Rollback procedure

App Runner keeps the previous image. To roll back:

```bash
# 1. Find the previous image tag in ECR
aws ecr describe-images \
  --repository-name khalasny/api \
  --query 'sort_by(imageDetails, &imagePushedAt)[-2].imageTags[0]' \
  --output text

# 2. Update the App Runner service to use that tag via Terraform
cd infra/
terraform apply -var="ecr_image_tag=<previous-tag>"

# 3. Or trigger a re-deploy of the previous image manually:
aws apprunner update-service \
  --service-arn "$SERVICE_ARN" \
  --source-configuration '{"ImageRepository":{"ImageIdentifier":"<ECR_URL>:<prev-tag>","ImageRepositoryType":"ECR"}}'
```

Rollback typically completes in 2–3 minutes.

---

## Database backup & restore

### Automated backups
RDS is configured with:
- **Retention**: 7 days of automated daily snapshots
- **Backup window**: 02:00–03:00 UTC
- **Point-in-time recovery**: enabled (restore to any second within the retention window)

### Confirm backups exist
```bash
aws rds describe-db-snapshots \
  --db-instance-identifier khalasny-prod \
  --snapshot-type automated \
  --query 'DBSnapshots[*].[DBSnapshotIdentifier,SnapshotCreateTime,Status]' \
  --output table
```

### Restore to a new RDS instance (point-in-time)
```bash
# Restore to a specific time (ISO 8601 UTC)
aws rds restore-db-instance-to-point-in-time \
  --source-db-instance-identifier khalasny-prod \
  --target-db-instance-identifier khalasny-restored \
  --restore-time 2026-06-30T03:00:00Z \
  --db-instance-class db.t4g.micro \
  --no-publicly-accessible

# Wait for it to be available
aws rds wait db-instance-available \
  --db-instance-identifier khalasny-restored

# Get the new endpoint
aws rds describe-db-instances \
  --db-instance-identifier khalasny-restored \
  --query 'DBInstances[0].Endpoint.Address' \
  --output text
```

Then update `DB_HOST` in the App Runner service environment variables and redeploy.

### Restore from a named snapshot
```bash
aws rds restore-db-instance-from-db-snapshot \
  --db-instance-identifier khalasny-restored \
  --db-snapshot-identifier <snapshot-id> \
  --db-instance-class db.t4g.micro \
  --no-publicly-accessible
```

### Manual snapshot before risky migrations
```bash
aws rds create-db-snapshot \
  --db-instance-identifier khalasny-prod \
  --db-snapshot-identifier "pre-migration-$(date +%Y%m%d%H%M)"
```

---

## Secrets management

All secrets live in AWS Secrets Manager under `khalasny/prod/*`.

```bash
# List all secrets
aws secretsmanager list-secrets \
  --filter Key=name,Values=khalasny/prod \
  --query 'SecretList[*].Name' --output table

# Update a secret
aws secretsmanager put-secret-value \
  --secret-id khalasny/prod/django-secret-key \
  --secret-string '{"value":"new-value-here"}'
```

After updating a secret, trigger a new App Runner deployment for the change to take effect.

---

## Debugging

### View App Runner logs
```bash
aws logs tail /khalasny/api --follow
```

### Check current deployment status
```bash
aws apprunner describe-service \
  --service-arn "$SERVICE_ARN" \
  --query 'Service.[Status,ServiceUrl,UpdatedAt]' \
  --output table
```

### List recent deployments
```bash
aws apprunner list-operations \
  --service-arn "$SERVICE_ARN" \
  --query 'OperationSummaryList[*].[Id,Type,Status,StartedAt]' \
  --output table
```

### Connect to the database (via a bastion / SSM — RDS is private)
RDS is not publicly accessible. To run one-off queries:
1. Use AWS Systems Manager Session Manager to open a shell in a bastion instance, OR
2. Temporarily expose a management Lambda with `psql` access, OR
3. Use `aws rds-data execute-statement` if Data API is enabled.

---

## CloudWatch alarms

| Alarm | Threshold | Action |
|---|---|---|
| `khalasny-api-5xx-rate` | > 5% for 5 min | Email ops@ |
| `khalasny-api-latency-p99` | > 3s for 5 min | Email ops@ |
| `khalasny-rds-connections` | > 80 connections | Email ops@ |
| `khalasny-rds-cpu` | > 80% for 10 min | Email ops@ |
| `khalasny-rds-free-storage` | < 2 GB | Email ops@ |
| `khalasny-monthly-budget` | > 80% of $150 | Email ops@ |

To acknowledge/silence an alarm:
```bash
aws cloudwatch set-alarm-state \
  --alarm-name khalasny-api-5xx-rate \
  --state-value OK \
  --state-reason "Investigating — silenced manually"
```

---

## CI/CD secrets required in GitHub

Set these in **GitHub → Settings → Secrets and variables → Actions**:

| Secret | Value |
|---|---|
| `AWS_DEPLOY_ROLE_ARN` | IAM role ARN with ECR push + App Runner deploy permissions |
| `AWS_REGION` | `me-south-1` |
| `APP_RUNNER_SERVICE_ARN` | From `terraform output` |
| `EXPO_TOKEN` | EAS personal access token (for mobile-cd.yml) |
| `SENTRY_DSN` | Sentry DSN for the React Native project |

---

## Release process (store submission)

### Pre-requisites (one-time manual setup)

| Item | Where | Notes |
|---|---|---|
| Apple Developer account | developer.apple.com | $99/year; must be enrolled as org if publishing under "Khalasny" brand |
| Google Play Developer account | play.google.com/apps/publish | $25 one-time |
| EAS project ID | `npx eas init` inside `mobile/` | Updates `app.json` `extra.eas.projectId` |
| Apple App Store Connect app created | App Store Connect | Bundle ID: `com.khalasny.app` |
| Google Play app created | Play Console | Package: `com.khalasny.app` |
| Apple App Store Connect API key | Settings → Keys | Download `.p8`; set `EXPO_APPLE_APP_SPECIFIC_PASSWORD` or use EAS credentials |
| Google Service Account key | Play Console → Setup → API access | Download JSON; set `EXPO_ANDROID_SERVICE_ACCOUNT` secret |

### Build & submit (EAS, automated)

Trigger via GitHub Actions **Actions → Mobile CD → Run workflow**:
- `platform`: `all` / `ios` / `android`
- `submit`: `true` to auto-submit after build

Or manually:
```bash
cd mobile/
eas build --platform all --profile production --non-interactive
eas submit --platform all --latest --non-interactive
```

### iOS specific
- **TestFlight internal testing**: Submit first to TestFlight; invite reviewers internally
- **App Store review**: Set reviewer credentials in App Store Connect:
  - Phone: `01099999001` / Password: `<REVIEWER_ACCOUNT_PASSWORD>` (customer account)
  - Phone: `01099999002` / Password: `<REVIEWER_ACCOUNT_PASSWORD>` (tasker account)
  - Add note: "App uses Egyptian phone numbers (01x format). OTP verification is bypassed for these demo accounts."
- **Age rating**: 4+ (no objectionable content)
- **Encryption export compliance**: Answer **No** (no encryption beyond HTTPS/TLS provided by OS)
- **Privacy manifest** (`PrivacyInfo.xcprivacy`): No privacy-impacting APIs used directly; `expo-secure-store` accesses Keychain (already covered by Expo's manifest)

### Android specific
- **Data safety form**: Fill per the table in `docs/store-listing.md`
- **Content rating questionnaire**: IARC; answer Violence=None, Sex=None, Drugs=None → rated Everyone
- **Target audience**: 18+ (home services, contractual agreements)
- **Internal testing track first**: Upload AAB to internal track, validate on device, then promote to production

### Live payment cutover (Paymob)

Gated by receiving live API keys from Paymob:

```bash
# 1. Get live keys from Paymob dashboard (production environment)
# 2. Update Secrets Manager
aws secretsmanager put-secret-value \
  --secret-id khalasny/prod/paymob-api-key \
  --secret-string '{"value":"<LIVE_PAYMOB_API_KEY>"}'

aws secretsmanager put-secret-value \
  --secret-id khalasny/prod/paymob-hmac \
  --secret-string '{"value":"<LIVE_PAYMOB_HMAC>"}'

# 3. Update PAYMOB_INTEGRATION_ID in App Runner env vars via Terraform
# (add variable to apprunner.tf environment_variables block)

# 4. Register webhook URL in Paymob dashboard:
#    https://api.khalasny.com/api/payments/webhook/

# 5. Deploy
aws apprunner start-deployment --service-arn "$SERVICE_ARN"

# 6. Test with a ≥ 1 EGP live transaction before public launch
```

### Live SMS cutover

When switching from `ConsoleSMSBackend` to a live SMS provider (e.g. Vonage, Twilio, or local Egypt gateway):

1. Install the provider's SDK in `requirements/base.txt`
2. Write a new backend class in `backend/accounts/sms.py` implementing `BaseSMSBackend.send(phone, message)`
3. Update `SMS_BACKEND` in `prod.py` to point to the new class
4. Add the API key to Secrets Manager as `khalasny/prod/sms-api-key`
5. Add `SMS_API_KEY = env("SMS_API_KEY")` to `prod.py`
6. Deploy

### Seed reviewer accounts in production

Run once after the first production deploy:
```bash
# Via App Runner exec (requires ECS Exec equivalent — use a one-off task or SSH into bastion)
python manage.py seed_reviewer_accounts
```

Or using the Django management endpoint (via the bastion):
```bash
aws ssm start-session --target <instance-id>
# inside:
cd /app && python manage.py seed_reviewer_accounts
```

---

## Go-live checklist

- [ ] Terraform apply complete; `terraform output` shows all URLs
- [ ] DNS propagated: `nslookup api.khalasny.com` resolves
- [ ] Health check passes: `curl https://api.khalasny.com/api/health/`
- [ ] CloudFront serving media: `curl -I https://media.khalasny.com/`
- [ ] Sentry receiving events (trigger a test error)
- [ ] CloudWatch alarms in `OK` state
- [ ] Budget alert email address confirmed in SNS
- [ ] `seed_reviewer_accounts` run
- [ ] Live Paymob webhook registered and tested
- [ ] App Store listing submitted (iOS)
- [ ] Play Store listing submitted (Android)
- [ ] Privacy Policy live at `https://khalasny.com/privacy`
- [ ] Terms live at `https://khalasny.com/terms`
- [ ] Support email `support@khalasny.com` monitored
