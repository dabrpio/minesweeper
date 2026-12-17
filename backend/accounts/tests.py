import pytest
from django.contrib.auth.models import User
from rest_framework.test import APIClient


@pytest.mark.django_db
def test_req_auth_01_register_creates_user_with_hashed_password_and_session():
    client = APIClient()
    response = client.post(
        "/api/auth/register/",
        {"username": "alice_01", "password": "strongpassword123"},
        format="json",
    )

    assert response.status_code == 201
    assert response.cookies["sessionid"]["httponly"]
    data = response.json()
    assert data["username"] == "alice_01"
    assert "id" in data

    user = User.objects.get(username="alice_01")
    assert user.password != "strongpassword123"
    assert user.check_password("strongpassword123")

    # Registration automatically establishes a session
    me = client.get("/api/auth/me/")
    assert me.status_code == 200
    assert me.json() == {"id": user.id, "username": "alice_01"}


@pytest.mark.django_db
def test_req_auth_01_register_rejects_duplicate_and_invalid_inputs():
    User.objects.create_user(username="alice", password="strongpassword123")
    client = APIClient()

    dup = client.post(
        "/api/auth/register/",
        {"username": "alice", "password": "anotherpassword123"},
        format="json",
    )
    assert dup.status_code == 400
    assert "username" in dup.json()["errors"]

    short_pw = client.post(
        "/api/auth/register/",
        {"username": "bob_valid", "password": "short"},
        format="json",
    )
    assert short_pw.status_code == 400
    assert "password" in short_pw.json()["errors"]

    bad_user = client.post(
        "/api/auth/register/",
        {"username": "a!", "password": "strongpassword123"},
        format="json",
    )
    assert bad_user.status_code == 400
    assert "username" in bad_user.json()["errors"]


@pytest.mark.django_db
def test_req_auth_02_login_authenticates_and_returns_generic_401_on_invalid_credentials():
    User.objects.create_user(username="charlie", password="validpassword123")
    client = APIClient()

    wrong_pw = client.post(
        "/api/auth/login/",
        {"username": "charlie", "password": "wrongpassword"},
        format="json",
    )
    unknown_user = client.post(
        "/api/auth/login/",
        {"username": "does_not_exist", "password": "validpassword123"},
        format="json",
    )
    assert wrong_pw.status_code == 401
    assert unknown_user.status_code == 401
    assert wrong_pw.json() == unknown_user.json()

    ok = client.post(
        "/api/auth/login/",
        {"username": "charlie", "password": "validpassword123"},
        format="json",
    )
    assert ok.status_code == 200
    assert ok.json()["username"] == "charlie"


@pytest.mark.django_db
def test_req_auth_03_me_csrf_and_logout_lifecycle():
    User.objects.create_user(username="dana", password="validpassword123")
    client = APIClient()

    csrf_res = client.get("/api/auth/csrf/")
    assert csrf_res.status_code == 200
    assert "csrftoken" in csrf_res.cookies

    unauth_me = client.get("/api/auth/me/")
    assert unauth_me.status_code == 401

    client.post(
        "/api/auth/login/",
        {"username": "dana", "password": "validpassword123"},
        format="json",
    )
    auth_me = client.get("/api/auth/me/")
    assert auth_me.status_code == 200
    assert auth_me.json()["username"] == "dana"

    logout_res = client.post("/api/auth/logout/")
    assert logout_res.status_code == 200

    after_logout = client.get("/api/auth/me/")
    assert after_logout.status_code == 401


@pytest.mark.django_db
def test_req_auth_03_csrf_enforced_on_authenticated_mutations():
    User.objects.create_user(username="eve", password="validpassword123")
    client = APIClient(enforce_csrf_checks=True)

    csrf_res = client.get("/api/auth/csrf/")
    csrf_token = csrf_res.cookies["csrftoken"].value

    # Login with valid CSRF token
    login_res = client.post(
        "/api/auth/login/",
        {"username": "eve", "password": "validpassword123"},
        format="json",
        HTTP_X_CSRFTOKEN=csrf_token,
    )
    assert login_res.status_code == 200

    # Authenticated POST without CSRF header must be rejected with 403
    no_csrf = client.post("/api/auth/logout/")
    assert no_csrf.status_code == 403

    # Authenticated POST with valid CSRF header succeeds
    new_csrf = client.cookies["csrftoken"].value
    ok_logout = client.post("/api/auth/logout/", HTTP_X_CSRFTOKEN=new_csrf)
    assert ok_logout.status_code == 200
