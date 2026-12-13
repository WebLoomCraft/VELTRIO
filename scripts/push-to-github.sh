#!/bin/bash
# VELTRIO — push this checkout to your own GitHub repository.
# Usage:
#   ./scripts/push-to-github.sh git@github.com:YOUR_USERNAME/video-hub.git
#   ./scripts/push-to-github.sh https://github.com/YOUR_USERNAME/video-hub.git
set -e
REMOTE_URL="$1"
if [ -z "$REMOTE_URL" ]; then
  echo "Usage: ./scripts/push-to-github.sh <github-repo-url>"
  echo "Example: ./scripts/push-to-github.sh https://github.com/YOUR_USERNAME/video-hub.git"
  exit 1
fi
if ! git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  echo "Not inside a git repo."
  exit 1
fi
if git remote get-url origin >/dev/null 2>&1; then
  git remote set-url origin "$REMOTE_URL"
else
  git remote add origin "$REMOTE_URL"
fi

# Push the branch you are actually on. Renaming the current branch to `main`
# would silently rewrite a feature branch, so the branch name is explicit and
# an empty repository is seeded with the current work instead.
BRANCH="$(git rev-parse --abbrev-ref HEAD)"
if [ "$BRANCH" = "HEAD" ]; then
  echo "Refusing to push from a detached HEAD. Check out a branch first."
  exit 1
fi
echo "Pushing branch '$BRANCH' to $REMOTE_URL ..."
git push -u origin "$BRANCH"
echo "Done! '$BRANCH' is on GitHub."
