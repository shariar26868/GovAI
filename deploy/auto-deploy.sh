#!/usr/bin/env bash
# GovAI pull-based auto-deploy, run on the VPS by govai-deploy.timer every 2 minutes.
#
# For each target in the config file (name, checkout directory, branch) it:
#   1. fetches the branch from GitHub (the repo is public, so no credentials are needed);
#   2. if the branch has a new commit, asks the GitHub API whether the CI workflow
#      (.github/workflows/ci.yml) passed for that exact commit — it waits while CI runs,
#      and never deploys a commit whose CI failed or never reported;
#   3. moves the checkout to the commit and runs `docker compose up -d --build`;
#   4. checks the API (/health/ready) and the frontend answer on the ports in the
#      checkout's .env, and rolls back to the previous commit if they don't.
#
# Nothing on GitHub needs secrets or SSH access to the server. Logs go to the journal:
#   journalctl -u govai-deploy -f
# Install: see "Auto-deploy" in README.md. The installed copy is /usr/local/bin/govai-auto-deploy;
# re-copy it after changing this file (it is not run from the checkout, which it rewrites).
set -euo pipefail

CONF=${GOVAI_DEPLOY_CONF:-/etc/govai-deploy.conf}
STATE_DIR=${GOVAI_DEPLOY_STATE:-/var/lib/govai-deploy}
REPO=${GOVAI_DEPLOY_REPO:-shariar26868/GovAI}
WORKFLOW=.github/workflows/ci.yml
CI_WAIT_LIMIT=${GOVAI_DEPLOY_CI_WAIT:-3600}   # seconds to wait for a CI result before giving up
HEALTH_TIMEOUT=${GOVAI_DEPLOY_HEALTH_TIMEOUT:-240}

NAME=-
log() { printf '[%s] %s\n' "$NAME" "$*"; }

mkdir -p "$STATE_DIR"
exec 9>"$STATE_DIR/.lock"
flock -n 9 || { log "another deploy is still running; skipping this tick"; exit 0; }

# Prints "<status> <conclusion>" of the latest push run of the CI workflow for a commit,
# or "none" when there is no such run (yet). Unauthenticated API: 60 requests/hour, and it
# is only called while a target has an undeployed commit.
ci_result() {
  curl -fsS --max-time 20 -H 'Accept: application/vnd.github+json' \
    "https://api.github.com/repos/$REPO/actions/runs?head_sha=$1&event=push&per_page=30" |
    python3 -c '
import json, sys
runs = [r for r in json.load(sys.stdin).get("workflow_runs", []) if r.get("path", "").split("@")[0] == sys.argv[1]]
if not runs:
    print("none")
else:
    run = max(runs, key=lambda r: r["created_at"])
    print(run["status"], run.get("conclusion") or "-")
' "$WORKFLOW"
}

env_value() { grep -E "^$1=" .env | tail -1 | cut -d= -f2- || true; }

healthy() {
  local core fe deadline
  core=$(env_value CORE_BACKEND_HOST_PORT); core=${core:-8000}
  fe=$(env_value FRONTEND_HOST_PORT); fe=${fe:-5173}
  deadline=$((SECONDS + HEALTH_TIMEOUT))
  while ((SECONDS < deadline)); do
    if curl -fsS --max-time 5 -o /dev/null "http://127.0.0.1:$core/health/ready" &&
       curl -fsS --max-time 5 -o /dev/null "http://127.0.0.1:$fe/"; then
      return 0
    fi
    sleep 5
  done
  return 1
}

deploy_target() {
  local dir=$1 branch=$2 current target seen_file skip_file first_seen result
  seen_file="$STATE_DIR/$NAME.pending"
  skip_file="$STATE_DIR/$NAME.skipped"
  cd "$dir"

  if ! git fetch --quiet origin "$branch"; then
    log "git fetch failed; will retry"
    return
  fi
  current=$(git rev-parse HEAD)
  target=$(git rev-parse "origin/$branch")
  if [[ $current == "$target" ]]; then
    rm -f "$seen_file"
    return
  fi
  if [[ -f $skip_file ]] && grep -qx "$target" "$skip_file"; then
    return # already given up on this commit; wait for a newer one
  fi
  if [[ -n $(git status --porcelain --untracked-files=no) ]]; then
    log "tracked files were edited by hand in $dir; not deploying ${target:0:7} over them"
    return
  fi

  # How long has this commit been waiting for CI?
  if [[ ! -f $seen_file ]] || [[ $(cut -d' ' -f1 "$seen_file") != "$target" ]]; then
    echo "$target $(date +%s)" >"$seen_file"
  fi
  first_seen=$(cut -d' ' -f2 "$seen_file")

  if ! result=$(ci_result "$target"); then
    log "could not reach the GitHub API; will retry"
    return
  fi
  case $result in
    "completed success") ;;
    completed\ *)
      log "CI ${result#completed } for ${target:0:7}; not deploying it"
      echo "$target" >>"$skip_file"
      return
      ;;
    *)
      if (($(date +%s) - first_seen > CI_WAIT_LIMIT)); then
        log "no CI result for ${target:0:7} after $((CI_WAIT_LIMIT / 60)) min ($result); not deploying it"
        echo "$target" >>"$skip_file"
      else
        log "waiting for CI on ${target:0:7} ($result)"
      fi
      return
      ;;
  esac

  log "deploying ${current:0:7} -> ${target:0:7} ($(git log -1 --format=%s "$target"))"
  git reset --hard --quiet "$target"
  if docker compose up -d --build --remove-orphans && healthy; then
    rm -f "$seen_file"
    echo "$target $(date -u +%FT%TZ)" >"$STATE_DIR/$NAME.deployed"
    log "deployed ${target:0:7}"
    return
  fi

  log "${target:0:7} failed to build or start; rolling back to ${current:0:7}"
  echo "$target" >>"$skip_file"
  git reset --hard --quiet "$current"
  if docker compose up -d --build --remove-orphans && healthy; then
    log "rolled back to ${current:0:7}"
  else
    log "ROLLBACK FAILED: ${current:0:7} is not healthy either; check docker compose ps in $dir"
  fi
}

# Config: one target per line — name, checkout directory, branch. # starts a comment.
while read -r NAME dir branch _; do
  [[ -z ${NAME:-} || $NAME == \#* ]] && continue
  if [[ ! -d $dir/.git || -z ${branch:-} ]]; then
    log "bad config line (need: name directory branch)"
    continue
  fi
  (deploy_target "$dir" "$branch") || log "deploy step failed (exit $?)"
done <"$CONF"
