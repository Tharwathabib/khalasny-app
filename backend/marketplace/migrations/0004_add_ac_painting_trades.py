from django.db import migrations, models


NEW_CHOICES = [
    ("plumbing", "Plumbing"),
    ("carpentry", "Carpentry"),
    ("cleaning", "Cleaning"),
    ("electrical", "Electrical"),
    ("ac", "AC Repair"),
    ("painting", "Painting"),
]


class Migration(migrations.Migration):

    dependencies = [
        ("marketplace", "0003_booking_payment_status_booking_paymob_order_id"),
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
