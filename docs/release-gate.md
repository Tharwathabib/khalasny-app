# Khalasny — Release Gate

Everything in this file requires a human action before go-live.
Work through this list top-to-bottom, in order.

---

## 1. Accounts you must create (once)

| # | Action | URL | Notes |
|---|---|---|---|
| 1 | Apple Developer Program enrolment | developer.apple.com | $99/year; approve as Organisation if publishing under a company name |
| 2 | Google Play Developer account | play.google.com/console | $25 one-time |
| 3 | EAS account | expo.dev | Free; run `npx eas login` then `npx eas init` inside `mobile/` to get the project ID |

After step 3, replace `"YOUR_EAS_PROJECT_ID"` in `mobile/app.json` with the real project ID.

---

## 2. AWS bootstrap (once, before first Terraform apply)

```bash
# 1. Create S3 bucket for Terraform state (name must be globally unique)
aws s3api create-bucket \
  --bucket khalasny-terraform-state \
  --region me-south-1 \
  --create-bucket-configuration LocationConstraint=me-south-1

aws s3api put-bucket-versioning \
  --bucket khalasny-terraform-state \
  --versioning-configuration Status=Enabled

# 2. Create GitHub OIDC provider in IAM (one-time per AWS account)
aws iam create-open-id-connect-provider \
  --url https://token.actions.githubusercontent.com \
  --client-id-list sts.amazonaws.com \
  --thumbprint-list 6938fd4d98bab03faadb97b34396831e3780aea1

# 3. Apply infra
cd infra/
terraform init
terraform apply
```

---

## 3. GitHub Secrets (set these after Terraform apply)

Go to **GitHub repo → Settings → Secrets and variables → Actions → New repository secret**:

| Secret | Value | Where to get it |
|---|---|---|
| `AWS_DEPLOY_ROLE_ARN` | IAM role ARN | `terraform output` or IAM console |
| `AWS_REGION` | `me-south-1` | Fixed |
| `APP_RUNNER_SERVICE_ARN` | App Runner service ARN | `terraform output` |
| `EXPO_TOKEN` | EAS personal access token | expo.dev → Account → Access tokens |
| `SENTRY_DSN` | Sentry DSN | sentry.io → Project → Settings → DSN |

---

## 4. EAS submit config (fill in real values)

Open `mobile/eas.json` and replace the placeholders:

```json
"ios": {
  "appleId": "your@email.com",           ← Apple ID email
  "ascAppId": "1234567890",              ← App Store Connect App ID (numeric)
  "appleTeamId": "ABCDE12345"            ← Team ID from developer.apple.com
}
```

For Android, place the Google Play service account JSON at `secrets/google-play-key.json`
(this path is gitignored — never commit it).

---

## 5. App Store Connect — create the app (iOS)

1. Go to **App Store Connect → My Apps → +**
2. Bundle ID: `com.khalasny.app`
3. Name: `Khalasny — Home Services`
4. SKU: `khalasny-app-2026`
5. Paste listing copy from `docs/store-listing.md`
6. Fill Privacy Nutrition Labels (same doc)
7. Set age rating: **4+**
8. Answer **No** to encryption export compliance
9. Add reviewer credentials:
   - Username: `01099999001` / Password: `<REVIEWER_ACCOUNT_PASSWORD>`
   - Note: "Egyptian phone format 01x. OTP verification is pre-bypassed for these accounts."

---

## 6. Google Play Console — create the app (Android)

1. **Create app** → App name: `خلصني — خدمات منزلية`
2. Paste listing copy from `docs/store-listing.md`
3. Fill **Data safety** form (same doc, Android section)
4. Complete content rating questionnaire → Everyone
5. Add reviewer credentials in **App content → App access**:
   - Phone: `01099999001` / Password: `<REVIEWER_ACCOUNT_PASSWORD>` (customer)
   - Phone: `01099999002` / Password: `<REVIEWER_ACCOUNT_PASSWORD>` (tasker)

---

## 7. Paymob live keys (gated by Paymob approval)

Until you receive live keys from Paymob, payments will not work in production. When you have them:

```bash
aws secretsmanager put-secret-value \
  --secret-id khalasny/prod/paymob-api-key \
  --secret-string '{"value":"LIVE_KEY"}'

aws secretsmanager put-secret-value \
  --secret-id khalasny/prod/paymob-hmac \
  --secret-string '{"value":"LIVE_HMAC"}'
```

Then register `https://api.khalasny.com/api/payments/webhook/` in the Paymob dashboard
as the production webhook URL.

---

## 8. Domain setup

Point your DNS nameservers at the Route 53 hosted zone NS records:
```bash
terraform -chdir=infra output route53_nameservers
```

Copy the four NS records into your domain registrar's nameserver settings.
DNS propagation takes up to 48 hours; ACM cert validation is automatic once DNS resolves.

---

## 9. First production deploy

```bash
# Push to main; GitHub Actions backend-cd.yml runs automatically
git push origin main

# Monitor deployment
aws apprunner describe-service \
  --service-arn "$SERVICE_ARN" \
  --query "Service.Status" --output text

# Verify
curl https://api.khalasny.com/api/health/
```

---

## 10. Seed reviewer accounts

```bash
# Run via App Runner exec or bastion
python manage.py seed_reviewer_accounts
```

---

## 11. Final go-live checklist

Copy from `docs/runbook.md` → **Go-live checklist** section and tick each box.

---

## What is already done (no action needed)

- Terraform for all AWS infrastructure (VPC, RDS, ECR, App Runner, S3, CloudFront, Route53, ACM, Secrets Manager, CloudWatch)
- GitHub Actions CI/CD (backend CI, backend CD, mobile CI, mobile CD)
- Docker image + entrypoint (auto-migrations on deploy)
- EAS build profiles (development / preview / production)
- Legal screens (Privacy Policy + Terms of Use, bilingual)
- Sentry integration (backend + mobile)
- django-storages S3 media
- Runbook (`docs/runbook.md`)
- Store listing copy (`docs/store-listing.md`)
- Reviewer seed accounts command
