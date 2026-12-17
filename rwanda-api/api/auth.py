"""Supabase login: the browser sends its Supabase access token, Django asks
Supabase who it belongs to, then reads the role from the profiles table."""
import requests
from django.conf import settings
from rest_framework.authentication import BaseAuthentication, get_authorization_header
from rest_framework.exceptions import AuthenticationFailed

from .models import Profile


class SupabaseUser:
    is_authenticated = True

    def __init__(self, id, email, role):
        self.id, self.email, self.role = id, email, role


class SupabaseAuth(BaseAuthentication):
    def authenticate_header(self, request):
        return "Bearer"  # makes DRF answer 401 (not 403) when the token is missing

    def authenticate(self, request):
        parts = get_authorization_header(request).split()
        if not parts or parts[0].lower() != b"bearer":
            return None  # anonymous request; permissions decide what happens
        if len(parts) != 2:
            raise AuthenticationFailed("Malformed Authorization header.")
        try:
            r = requests.get(
                f"{settings.SUPABASE_URL}/auth/v1/user",
                headers={"Authorization": f"Bearer {parts[1].decode()}", "apikey": settings.SUPABASE_ANON_KEY},
                timeout=6,
            )
        except requests.RequestException:
            raise AuthenticationFailed("Could not reach the login service. Try again.")
        if r.status_code != 200:
            raise AuthenticationFailed("Invalid or expired token. Please log in again.")
        u = r.json()
        role = Profile.objects.filter(id=u["id"]).values_list("role", flat=True).first() or "tourist"
        return (SupabaseUser(u["id"], u.get("email"), role), None)
