from datetime import date

from rest_framework import serializers

from .models import Booking, Guide


class GuideSerializer(serializers.ModelSerializer):
    class Meta:
        model = Guide
        fields = ["id", "name", "languages", "daily_rate", "photo_url", "location", "bio", "user_id"]
        read_only_fields = ["id", "user_id"]

    def validate_daily_rate(self, v):
        if v <= 0:
            raise serializers.ValidationError("Daily rate must be above 0.")
        return v

    def validate_languages(self, v):
        if not v:
            raise serializers.ValidationError("Add at least one language.")
        return v


class BookingInput(serializers.Serializer):
    guide_id = serializers.IntegerField(min_value=1)
    tour_date = serializers.DateField()

    def validate_tour_date(self, v):
        if v < date.today():
            raise serializers.ValidationError("Tour date can't be in the past.")
        return v


class BookingSerializer(serializers.ModelSerializer):
    guide_name = serializers.CharField(source="guide.name", read_only=True)

    class Meta:
        model = Booking
        fields = ["id", "guide", "guide_name", "tourist_id", "tour_date"]
