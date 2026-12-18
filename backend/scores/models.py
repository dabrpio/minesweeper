from django.conf import settings
from django.db import models

MAX_DURATION_MS = 86_400_000


class Difficulty(models.TextChoices):
    EASY = "easy", "Easy (5x5)"
    MEDIUM = "medium", "Medium (10x10)"
    HARD = "hard", "Hard (15x15)"


class GameScore(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="game_scores",
    )
    difficulty = models.CharField(max_length=10, choices=Difficulty.choices)
    duration_ms = models.PositiveIntegerField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "game_scores"
        indexes = [
            models.Index(
                fields=["difficulty", "user", "duration_ms", "created_at"],
                name="idx_score_diff_user_dur",
            ),
            models.Index(
                fields=["difficulty", "duration_ms", "created_at"],
                name="idx_score_diff_dur_created",
            ),
        ]
        constraints = [
            models.CheckConstraint(
                condition=models.Q(duration_ms__gte=1) & models.Q(duration_ms__lte=MAX_DURATION_MS),
                name="chk_game_score_duration_ms_range",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.user.username} [{self.difficulty}] {self.duration_ms}ms"
