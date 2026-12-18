from django.contrib.auth.models import User
from rest_framework import permissions, status
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Difficulty
from .serializers import ScoreCreateSerializer
from .services import get_all_leaderboards, get_top_players_for_difficulty, record_score


class ScoreCreateView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request: Request) -> Response:
        serializer = ScoreCreateSerializer(data=request.data)
        if not serializer.is_valid():
            return Response({"errors": serializer.errors}, status=status.HTTP_400_BAD_REQUEST)

        assert isinstance(request.user, User)
        score, is_personal_best = record_score(
            user=request.user,
            difficulty=serializer.validated_data["difficulty"],
            duration_ms=serializer.validated_data["duration_ms"],
        )
        return Response(
            {
                "id": score.id,
                "difficulty": score.difficulty,
                "duration_ms": score.duration_ms,
                "created_at": score.created_at.isoformat(),
                "is_personal_best": is_personal_best,
            },
            status=status.HTTP_201_CREATED,
        )


class LeaderboardView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request: Request) -> Response:
        difficulty = request.query_params.get("difficulty")
        if difficulty is not None:
            valid_values = {choice.value for choice in Difficulty}
            if difficulty not in valid_values:
                return Response(
                    {
                        "detail": (
                            f"Invalid difficulty '{difficulty}'. "
                            "Must be one of: easy, medium, hard."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )
            return Response(
                {
                    "difficulty": difficulty,
                    "entries": get_top_players_for_difficulty(difficulty),
                },
                status=status.HTTP_200_OK,
            )

        return Response(get_all_leaderboards(), status=status.HTTP_200_OK)
