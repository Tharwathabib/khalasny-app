from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("accounts", "0002_otp"),
    ]

    operations = [
        migrations.AddField(
            model_name="user",
            name="is_dev",
            field=models.BooleanField(default=False),
        ),
    ]
