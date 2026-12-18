from rest_framework import serializers

from .models import MAX_DURATION_MS, Difficulty


class ScoreCreateSerializer(serializers.Serializer):
    difficulty = serializers.ChoiceField(choices=Difficulty.choices)
    duration_ms = serializers.IntegerField(min_value=1, max_value=MAX_DURATION_MS)
