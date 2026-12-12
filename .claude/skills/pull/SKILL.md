---
name: pull
description: Pull the latest main into the current branch, show what changed, run tests and type check, then push the branch. Use when the user types /pull or says "git pull".
---

# /pull

1. Run `git status -sb`. If there are uncommitted changes, stop and ask the user what to do with them.
2. Note the current commit (`git rev-parse --short HEAD`), then run `git pull origin main`.
   If there is a merge conflict, stop and show the conflicting files. Do not force anything.
3. Show what came in: `git log --oneline <old>..HEAD` and `git diff --stat <old> HEAD | tail -1`.
   If nothing came in, say "Already up to date" and stop.
4. If `package.json` or `package-lock.json` changed, run `npm install`.
5. Run `npm test` and `npx tsc -b`. Report pass/fail counts.
6. Skim the diff for anything risky and warn the user in plain words. Examples: login or auth switched off, passwords or keys in code, prices changed, files deleted.
7. Push the current branch: `git push -u origin <current-branch>`.
8. Reply briefly in the user's language: the commits that came in (one line each, in plain words), the test result, and any warnings.
