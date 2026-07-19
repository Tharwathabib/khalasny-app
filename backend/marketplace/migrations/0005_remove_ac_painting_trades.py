from django.db import migrations, models


NEW_CHOICES = [
    ("plumbing", "Plumbing"),
    ("carpentry", "Carpentry"),
    ("cleaning", "Cleaning"),
    ("electrical", "Electrical"),
]


class Migration(migrations.Migration):

    dependencies = [
        ("marketplace", "0004_add_ac_painting_trades"),
    ]

    operations = [
        migrations.AlterField(
            model_name="taskerprofile",
            name="trade",
            field=models.CharField(choices=NEW_CHOICES, max_length=20),
        ),
        migrations.AlterField(
            model_name="booking",
            name="trade",
            field=models.CharField(choices=NEW_CHOICES, max_length=20),
        ),
    ]
