"""Models map onto tables that already exist in Supabase (managed = False),
so Django never creates or alters them."""
from django.contrib.postgres.fields import ArrayField
from django.db import models


class Profile(models.Model):
    id = models.UUIDField(primary_key=True)
    role = models.CharField(max_length=20)

    class Meta:
        managed = False
        db_table = "profiles"


class Guide(models.Model):
    id = models.BigAutoField(primary_key=True)
    name = models.CharField(max_length=255)
    languages = ArrayField(models.TextField())
    daily_rate = models.DecimalField(max_digits=10, decimal_places=2)
    photo_url = models.TextField(null=True, blank=True)
    location = models.TextField(null=True, blank=True)
    bio = models.TextField(null=True, blank=True)
    user_id = models.UUIDField(null=True, blank=True)

    class Meta:
        managed = False
        db_table = "guides"

    def __str__(self):
        return self.name


class Booking(models.Model):
    id = models.BigAutoField(primary_key=True)
    guide = models.ForeignKey(Guide, on_delete=models.CASCADE, db_column="guide_id", related_name="bookings")
    tourist_id = models.UUIDField()
    tour_date = models.DateField()

    class Meta:
        managed = False
        db_table = "bookings"
