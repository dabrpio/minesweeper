# **Fullstack Developer** - zadanie rekrutacyjne

Zbuduj w przeglądarce grę Saper jako początek produktu rozwijanego latami. Kod pisze agent AI (np. Claude Code), a Ty nim kierujesz.

Oceniamy tę współpracę, nie samą grę:

- jak poprowadzisz pracę z agentem od wymagań do działającej aplikacji
- jak przygotujesz agentowi środowisko pracy
- jak ustalisz, co agent ma sprawdzać
- jak dopilnujesz, żeby zrobił dokładnie to, czego chciałeś, w oczekiwanej jakości

Nie poświęcaj na to więcej niż 3 godziny. Nie musisz zrobić wszystkiego: pokaż, co uznasz za najważniejsze.

## Co ma działać

- Gra wymaga konta: login i hasło
- Do wyboru trzy poziomy trudności (plansza i liczba min):
  - 5×5, 3 miny
  - 10×10, 16 min
  - 15×15, 45 min
- Zasady są standardowe dla sapera
- Ranking pokazuje pięciu najszybszych graczy, osobno dla każdej planszy

## Technologie

- Frontend: React, bez bibliotek komponentów UI
- Backend: Python i Django (konta, logowanie, wyniki)
- Baza danych: PostgreSQL

## Jak oddać zadanie

- Dostęp do repozytorium na GitHubie (publiczne lub możesz do prywatnego dodać jako Collaboratora: `kamilkosinski`)
- Instrukcję uruchomienia w README
- Ile czasu zajęło Ci zadanie (w README)
- Eksport wszystkich sesji z agentem AI (w Claude Code komenda `/export`), dodany do repozytorium
- Pliki robocze z pracy z agentem, jeśli powstały (dodane do repozytorium)
