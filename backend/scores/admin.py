from django.contrib import admin

from .models import GameScore


@admin.register(GameScore)
class GameScoreAdmin(admin.ModelAdmin):
    list_display = ("id", "user", "difficulty", "duration_ms", "created_at")
    list_filter = ("difficulty",)
    ordering = ("difficulty", "duration_ms", "created_at")
