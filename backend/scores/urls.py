from django.urls import path

from .views import LeaderboardView, ScoreCreateView

urlpatterns = [
    path("scores/", ScoreCreateView.as_view(), name="score-create"),
    path("leaderboard/", LeaderboardView.as_view(), name="leaderboard"),
]
