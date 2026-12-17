"""Run with: python manage.py test
These tests mock the database, so they need no Supabase connection."""
import uuid
from datetime import date, timedelta
from unittest.mock import patch

from django.db import IntegrityError
from django.http import Http404
from rest_framework.test import APISimpleTestCase

from .auth import SupabaseUser
from .models import Booking, Guide


def user(role):
    return SupabaseUser(str(uuid.uuid4()), f"{role}@example.com", role)


class BookingApiTests(APISimpleTestCase):
    def setUp(self):
        self.guide = Guide(id=1, name="Aline", languages=["English"], daily_rate=40)
        self.day = (date.today() + timedelta(days=5)).isoformat()
        self.body = {"guide_id": 1, "tour_date": self.day}

    def post(self, role, body=None):
        self.client.force_authenticate(user(role))
        return self.client.post("/api/bookings/", self.body if body is None else body, format="json")

    @patch("api.views.Booking.objects.create")
    @patch("api.views.get_object_or_404")
    def test_success(self, get_guide, create):
        get_guide.return_value = self.guide
        create.return_value = Booking(id=7, guide=self.guide, tourist_id=uuid.uuid4(), tour_date=date.fromisoformat(self.day))
        r = self.post("tourist")
        self.assertEqual(r.status_code, 201)
        self.assertEqual(r.data["guide_name"], "Aline")

    def test_bad_input_missing_date(self):
        self.assertEqual(self.post("tourist", {"guide_id": 1}).status_code, 400)

    def test_bad_input_past_date(self):
        past = (date.today() - timedelta(days=1)).isoformat()
        self.assertEqual(self.post("tourist", {"guide_id": 1, "tour_date": past}).status_code, 400)

    def test_wrong_role_guide_cannot_book(self):
        self.assertEqual(self.post("guide").status_code, 403)

    def test_no_token_is_401(self):
        r = self.client.post("/api/bookings/", self.body, format="json")
        self.assertEqual(r.status_code, 401)

    @patch("api.views.Booking.objects.create", side_effect=IntegrityError("duplicate key"))
    @patch("api.views.get_object_or_404")
    def test_double_booking_returns_409(self, get_guide, _create):
        get_guide.return_value = self.guide
        r = self.post("tourist")
        self.assertEqual(r.status_code, 409)
        self.assertIn("already booked", r.data["detail"])

    @patch("api.views.get_object_or_404", side_effect=Http404)
    def test_missing_guide_returns_404(self, _get):
        self.assertEqual(self.post("tourist").status_code, 404)
