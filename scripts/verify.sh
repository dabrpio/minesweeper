#!/usr/bin/env bash
set -euo pipefail

MODE="${1:---all}"
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

RUN_STATIC=false
RUN_TEST=false

case "$MODE" in
  --all)
    RUN_STATIC=true
    RUN_TEST=true
    ;;
  --fast)
    RUN_STATIC=true
    RUN_TEST=true
    ;;
  --static)
    RUN_STATIC=true
    ;;
  --test)
    RUN_TEST=true
    ;;
  *)
    echo "Usage: $0 [--all|--fast|--static|--test]" >&2
    exit 2
    ;;
esac

FAILURES=0

log_section() {
  echo ""
  echo "=== $1 ==="
}

record_failure() {
  echo "[FAIL] $1" >&2
  FAILURES=$((FAILURES + 1))
}

# 1. Forbidden React UI Library Audit
audit_forbidden_ui_libs() {
  log_section "Policy Audit: Forbidden UI Component Libraries"
  if [[ ! -f "frontend/package.json" ]]; then
    echo "[SKIP] frontend/package.json not present yet."
    return 0
  fi

  python3 - <<'PY' || record_failure "Forbidden UI component library detected in frontend/package.json"
import json, re, sys
from pathlib import Path

FORBIDDEN = [
    r"@mui/", r"@material-ui/", r"^antd$", r"@ant-design/", r"@chakra-ui/",
    r"@mantine/", r"^react-bootstrap$", r"^semantic-ui-react$", r"^primereact$",
    r"@nextui-org/", r"@heroui/", r"@radix-ui/", r"@headlessui/", r"shadcn",
    r"^daisyui$", r"^flowbite-react$", r"@blueprintjs/", r"^grommet$", r"^evergreen-ui$",
]

pkg = json.loads(Path("frontend/package.json").read_text(encoding="utf-8"))
deps = {}
deps.update(pkg.get("dependencies") or {})
deps.update(pkg.get("devDependencies") or {})

violations = []
for name in deps:
    for pat in FORBIDDEN:
        if re.search(pat, name, re.IGNORECASE):
            violations.append(name)
            break

if violations:
    print(f"Forbidden UI libraries found: {', '.join(violations)}", file=sys.stderr)
    sys.exit(1)

print("[PASS] Zero forbidden UI component libraries in frontend/package.json.")
PY
}

# 2. Backend Checks
run_backend_static() {
  log_section "Backend Static Checks (Ruff, mypy & Django)"
  if [[ ! -d "backend" ]]; then
    echo "[SKIP] backend/ directory not present yet."
    return 0
  fi

  local py_bin="python3"
  local ruff_bin="ruff"
  local mypy_bin="mypy"
  if [[ -x "backend/.venv/bin/python" ]]; then
    py_bin="$ROOT_DIR/backend/.venv/bin/python"
  fi
  if [[ -x "backend/.venv/bin/ruff" ]]; then
    ruff_bin="$ROOT_DIR/backend/.venv/bin/ruff"
  fi
  if [[ -x "backend/.venv/bin/mypy" ]]; then
    mypy_bin="$ROOT_DIR/backend/.venv/bin/mypy"
  fi

  if command -v "$ruff_bin" >/dev/null 2>&1 || [[ -x "$ruff_bin" ]]; then
    "$ruff_bin" check backend || record_failure "Backend ruff check failed"
  else
    echo "[SKIP] ruff not installed in backend/.venv or PATH."
  fi

  if command -v "$mypy_bin" >/dev/null 2>&1 || [[ -x "$mypy_bin" ]]; then
    (cd backend && "$mypy_bin" config accounts scores) || record_failure "Backend mypy check failed"
  else
    echo "[SKIP] mypy not installed in backend/.venv or PATH."
  fi

  if [[ -f "backend/manage.py" ]]; then
    if "$py_bin" -c "import django" >/dev/null 2>&1; then
      (cd backend && "$py_bin" manage.py check) || record_failure "Django system check failed"
    else
      echo "[SKIP] Django not installed in backend/.venv or PATH."
    fi
  fi
}

run_backend_tests() {
  log_section "Backend Tests (pytest)"
  if [[ ! -d "backend" ]]; then
    echo "[SKIP] backend/ directory not present yet."
    return 0
  fi

  local pytest_bin="pytest"
  if [[ -x "backend/.venv/bin/pytest" ]]; then
    pytest_bin="$ROOT_DIR/backend/.venv/bin/pytest"
  fi

  if command -v "$pytest_bin" >/dev/null 2>&1 || [[ -x "$pytest_bin" ]]; then
    (cd backend && "$pytest_bin" -q) || record_failure "Backend pytest suite failed"
  else
    echo "[SKIP] pytest not installed in backend/.venv or PATH."
  fi
}

# 3. Frontend Checks
run_frontend_static() {
  log_section "Frontend Static Checks (TypeScript & ESLint)"
  if [[ ! -f "frontend/package.json" ]]; then
    echo "[SKIP] frontend/package.json not present yet."
    return 0
  fi

  if [[ ! -d "frontend/node_modules" ]]; then
    echo "[SKIP] frontend/node_modules not installed yet."
    return 0
  fi

  if [[ -f "frontend/tsconfig.json" ]]; then
    (cd frontend && npx tsc --noEmit) || record_failure "Frontend TypeScript check failed"
  fi

  if grep -q '"lint"' frontend/package.json; then
    (cd frontend && npm run lint) || record_failure "Frontend ESLint check failed"
  fi
}

run_frontend_tests() {
  log_section "Frontend Tests (Vitest)"
  if [[ ! -f "frontend/package.json" ]]; then
    echo "[SKIP] frontend/package.json not present yet."
    return 0
  fi

  if [[ ! -d "frontend/node_modules" ]]; then
    echo "[SKIP] frontend/node_modules not installed yet."
    return 0
  fi

  if grep -q '"test"' frontend/package.json; then
    (cd frontend && npm test -- --run) || record_failure "Frontend Vitest suite failed"
  fi
}

if [[ "$RUN_STATIC" == "true" ]]; then
  audit_forbidden_ui_libs
  run_backend_static
  run_frontend_static
fi

if [[ "$RUN_TEST" == "true" ]]; then
  run_backend_tests
  run_frontend_tests
fi

echo ""
if [[ "$FAILURES" -gt 0 ]]; then
  echo "Verification finished with $FAILURES failure(s)." >&2
  exit 1
fi

echo "Verification PASSED ($MODE)."
