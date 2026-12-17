from django.db import IntegrityError
from django.db.models import Count
from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions as P
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView, exception_handler

from .models import Booking, Guide
from .pagination import StdPage
from .serializers import BookingInput, BookingSerializer, GuideSerializer


def error_handler(exc, context):
    """Every error comes back as {"detail": "..."} (400 keeps per-field messages)."""
    resp = exception_handler(exc, context)
    if resp is not None and resp.status_code == 404 and "detail" in resp.data:
        resp.data = {"detail": "We couldn't find that record."}
    return resp


def role_required(*roles):
    class Perm(P.BasePermission):
        message = f"This action needs the role: {', '.join(roles)}."

        def has_permission(self, request, view):
            u = request.user
            return bool(u and getattr(u, "is_authenticated", False) and u.role in roles)
    return Perm


class Me(APIView):
    """Who is logged in and what role Django found for them (used by the frontend)."""
    permission_classes = [P.IsAuthenticated]

    def get(self, request):
        u = request.user
        return Response({"id": u.id, "email": u.email, "role": u.role})


class GuideList(generics.ListCreateAPIView):
    """GET /guides/?language=English&q=ali&max_price=60&page=2   |   POST (guide role)"""
    serializer_class = GuideSerializer

    def get_permissions(self):
        return [role_required("guide")()] if self.request.method == "POST" else [P.AllowAny()]

    def get_queryset(self):
        p = self.request.query_params
        qs = Guide.objects.order_by("id")
        if p.get("language"):
            qs = qs.filter(languages__contains=[p["language"]])
        if p.get("q"):
            qs = qs.filter(name__icontains=p["q"])
        if p.get("max_price"):
            try:
                qs = qs.filter(daily_rate__lte=float(p["max_price"]))
            except ValueError:
                raise ValidationError({"max_price": "Must be a number."})
        return qs

    def perform_create(self, serializer):
        serializer.save(user_id=self.request.user.id)


class GuideDetail(generics.RetrieveUpdateDestroyAPIView):
    """GET (anyone) | PATCH, DELETE (the guide who owns the listing)"""
    queryset = Guide.objects.all()
    serializer_class = GuideSerializer
    http_method_names = ["get", "patch", "delete", "head", "options"]

    def get_permissions(self):
        return [P.AllowAny()] if self.request.method == "GET" else [role_required("guide")()]

    def check_object_permissions(self, request, obj):
        super().check_object_permissions(request, obj)
        if request.method not in ("GET", "HEAD", "OPTIONS") and str(obj.user_id) != str(request.user.id):
            self.permission_denied(request, message="You can only change your own listing.")


class BookedDates(APIView):
    """GET /guides/<id>/booked-dates/ -> ["2026-12-24", ...] used by the calendar."""
    permission_classes = [P.AllowAny]

    def get(self, request, pk):
        g = get_object_or_404(Guide, pk=pk)
        return Response(sorted(d.isoformat() for d in g.bookings.values_list("tour_date", flat=True)))


class BookingList(APIView):
    """GET own bookings (tourist: made by me, guide: made with me) | POST (tourist)"""

    def get_permissions(self):
        return [role_required("tourist")()] if self.request.method == "POST" else [P.IsAuthenticated()]

    def get(self, request):
        u = request.user
        qs = Booking.objects.select_related("guide").order_by("tour_date")
        qs = qs.filter(guide__user_id=u.id) if u.role == "guide" else qs.filter(tourist_id=u.id)
        pg = StdPage()
        page = pg.paginate_queryset(qs, request)
        return pg.get_paginated_response(BookingSerializer(page, many=True).data)

    def post(self, request):
        s = BookingInput(data=request.data)
        s.is_valid(raise_exception=True)                                   # 400
        guide = get_object_or_404(Guide, pk=s.validated_data["guide_id"])  # 404
        try:
            b = Booking.objects.create(guide=guide, tourist_id=request.user.id,
                                       tour_date=s.validated_data["tour_date"])
        except IntegrityError:
            # unique(guide_id, tour_date) in Postgres: safe even if two people click at once
            return Response({"detail": "This guide is already booked on that date. Please pick another day."}, status=409)
        return Response(BookingSerializer(b).data, status=201)


class BookingDetail(APIView):
    permission_classes = [role_required("tourist")]

    def delete(self, request, pk):
        get_object_or_404(Booking, pk=pk, tourist_id=request.user.id).delete()
        return Response(status=204)


class BookingsPerGuide(APIView):
    permission_classes = [P.IsAuthenticated]

    def get(self, request):
        rows = Guide.objects.annotate(total=Count("bookings")).order_by("-total", "name").values("id", "name", "total")
        return Response(list(rows))