from django.urls import path
from .views import Me, BookedDates, BookingDetail, BookingList, BookingsPerGuide, GuideDetail, GuideList

urlpatterns = [
    path("me/", Me.as_view()),
    path("guides/", GuideList.as_view()),
    path("guides/<int:pk>/", GuideDetail.as_view()),
    path("guides/<int:pk>/booked-dates/", BookedDates.as_view()),
    path("bookings/", BookingList.as_view()),
    path("bookings/<int:pk>/", BookingDetail.as_view()),
    path("analytics/bookings-per-guide/", BookingsPerGuide.as_view()),
]