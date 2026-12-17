from datetime import timedelta

import pytest
from django.contrib.auth.models import User
from django.utils import timezone
from rest_framework.test import APIClient


@pytest.mark.django_db
def test_req_auth_04_unauthenticated_cannot_submit_scores_or_view_leaderboard():
    client = APIClient()

    post_res = client.post(
        "/api/scores/", {"difficulty": "easy", "duration_ms": 5000}, format="json"
    )
    get_res = client.get("/api/leaderboard/")

    assert post_res.status_code in {401, 403}
    assert get_res.status_code in {401, 403}


@pytest.mark.django_db
def test_req_rank_01_score_submission_validation_and_personal_best():
    user = User.objects.create_user(username="player1", password="strongpassword123")
    client = APIClient()
    client.force_authenticate(user=user)

    # First score on easy is personal best
    first = client.post("/api/scores/", {"difficulty": "easy", "duration_ms": 8000}, format="json")
    assert first.status_code == 201
    assert first.json()["is_personal_best"] is True
    assert first.json()["duration_ms"] == 8000

    # Slower score is NOT personal best
    slower = client.post("/api/scores/", {"difficulty": "easy", "duration_ms": 9500}, format="json")
    assert slower.status_code == 201
    assert slower.json()["is_personal_best"] is False

    # Faster score IS personal best
    faster = client.post("/api/scores/", {"difficulty": "easy", "duration_ms": 6200}, format="json")
    assert faster.status_code == 201
    assert faster.json()["is_personal_best"] is True

    # Invalid difficulty & out-of-range duration rejected with 400
    bad_diff = client.post(
        "/api/scores/", {"difficulty": "extreme", "duration_ms": 5000}, format="json"
    )
    assert bad_diff.status_code == 400

    zero_ms = client.post("/api/scores/", {"difficulty": "easy", "duration_ms": 0}, format="json")
    assert zero_ms.status_code == 400

    huge_ms = client.post(
        "/api/scores/", {"difficulty": "easy", "duration_ms": 86_400_001}, format="json"
    )
    assert huge_ms.status_code == 400


@pytest.mark.django_db
def test_req_rank_02_leaderboard_top_5_distinct_players_per_difficulty_with_tie_breaking():
    from scores.models import GameScore

    users = [
        User.objects.create_user(username=f"player{i}", password="strongpassword123")
        for i in range(1, 8)
    ]
    base_time = timezone.now() - timedelta(hours=1)

    # player1 posts two fast easy scores -> must appear ONLY ONCE with fastest (3000ms)
    s1_slow = GameScore.objects.create(user=users[0], difficulty="easy", duration_ms=4500)
    s1_fast = GameScore.objects.create(user=users[0], difficulty="easy", duration_ms=3000)

    # player2 and player3 tie at 4000ms -> player2 achieved it earlier, so player2 ranks ahead
    s2 = GameScore.objects.create(user=users[1], difficulty="easy", duration_ms=4000)
    s3 = GameScore.objects.create(user=users[2], difficulty="easy", duration_ms=4000)
    GameScore.objects.filter(pk=s2.pk).update(created_at=base_time)
    GameScore.objects.filter(pk=s3.pk).update(created_at=base_time + timedelta(seconds=10))
    GameScore.objects.filter(pk=s1_slow.pk).update(created_at=base_time)
    GameScore.objects.filter(pk=s1_fast.pk).update(created_at=base_time + timedelta(seconds=5))

    # 4 more players on easy (total 7 distinct players -> leaderboard must cap at 5)
    GameScore.objects.create(user=users[3], difficulty="easy", duration_ms=5000)
    GameScore.objects.create(user=users[4], difficulty="easy", duration_ms=6000)
    GameScore.objects.create(user=users[5], difficulty="easy", duration_ms=7000)
    GameScore.objects.create(user=users[6], difficulty="easy", duration_ms=8000)

    # Separate board: medium score must NOT bleed into easy
    GameScore.objects.create(user=users[6], difficulty="medium", duration_ms=12000)

    client = APIClient()
    client.force_authenticate(user=users[0])

    # Unfiltered returns all 3 difficulties
    all_res = client.get("/api/leaderboard/")
    assert all_res.status_code == 200
    body = all_res.json()
    assert set(body.keys()) == {"easy", "medium", "hard"}

    easy = body["easy"]
    assert len(easy) == 5
    assert [(e["rank"], e["username"], e["duration_ms"]) for e in easy] == [
        (1, "player1", 3000),
        (2, "player2", 4000),
        (3, "player3", 4000),
        (4, "player4", 5000),
        (5, "player5", 6000),
    ]
    assert len(body["medium"]) == 1
    assert body["medium"][0]["username"] == "player7"
    assert body["hard"] == []

    # Filtered by difficulty query param
    filtered = client.get("/api/leaderboard/?difficulty=easy")
    assert filtered.status_code == 200
    assert filtered.json()["difficulty"] == "easy"
    assert len(filtered.json()["entries"]) == 5

    # Invalid difficulty query param returns 400
    invalid = client.get("/api/leaderboard/?difficulty=impossible")
    assert invalid.status_code == 400
