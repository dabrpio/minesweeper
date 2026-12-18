from typing import TypedDict

from django.contrib.auth.models import User
from django.db.models import Min, OuterRef, Subquery

from .models import Difficulty, GameScore

LEADERBOARD_LIMIT = 5


class LeaderboardEntryDict(TypedDict):
    rank: int
    username: str
    duration_ms: int
    created_at: str


def record_score(user: User, difficulty: str, duration_ms: int) -> tuple[GameScore, bool]:
    """Persist a game score and return (score, is_personal_best)."""
    previous_best = GameScore.objects.filter(user=user, difficulty=difficulty).aggregate(
        best=Min("duration_ms")
    )["best"]
    is_personal_best = previous_best is None or duration_ms < previous_best
    score = GameScore.objects.create(
        user=user,
        difficulty=difficulty,
        duration_ms=duration_ms,
    )
    return score, is_personal_best


def get_top_players_for_difficulty(
    difficulty: str, limit: int = LEADERBOARD_LIMIT
) -> list[LeaderboardEntryDict]:
    """Return top N distinct players by personal best duration_ms ASC, tie-broken by created_at."""
    best_score_id_per_user = (
        GameScore.objects.filter(difficulty=difficulty, user_id=OuterRef("user_id"))
        .order_by("duration_ms", "created_at", "id")
        .values("id")[:1]
    )

    top_scores = (
        GameScore.objects.filter(
            difficulty=difficulty,
            id=Subquery(best_score_id_per_user),
        )
        .select_related("user")
        .order_by("duration_ms", "created_at", "id")[:limit]
    )

    return [
        {
            "rank": index,
            "username": score.user.username,
            "duration_ms": score.duration_ms,
            "created_at": score.created_at.isoformat(),
        }
        for index, score in enumerate(top_scores, start=1)
    ]


def get_all_leaderboards(limit: int = LEADERBOARD_LIMIT) -> dict[str, list[LeaderboardEntryDict]]:
    return {
        diff.value: get_top_players_for_difficulty(diff.value, limit=limit)
        for diff in Difficulty
    }
