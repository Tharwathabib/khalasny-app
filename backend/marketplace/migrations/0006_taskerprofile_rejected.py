from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("marketplace", "0005_remove_ac_painting_trades"),
    ]

    operations = [
        migrations.AddField(
            model_name="taskerprofile",
            name="rejected",
            field=models.BooleanField(default=False),
        ),
        migrations.AddField(
            model_name="taskerprofile",
            name="rejection_note",
            field=models.TextField(blank=True),
        ),
    ]
