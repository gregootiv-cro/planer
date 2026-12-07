# Issue tracker: GitHub (REST)

Issues and specs for this repo live as GitHub issues in `gregootiv-cro/planer`.

In Claude Code cloud sessions GitHub GraphQL is unavailable, so `gh issue ...` subcommands fail. Use the REST API through `gh api` instead.

## Conventions

- **Create an issue**: `gh api repos/gregootiv-cro/planer/issues -f title='...' -F body=@body.md -f 'labels[]=ready-for-agent'`
- **Read an issue**: `gh api repos/gregootiv-cro/planer/issues/<n>` and comments via `gh api repos/gregootiv-cro/planer/issues/<n>/comments`.
- **List issues**: `gh api 'repos/gregootiv-cro/planer/issues?state=open&per_page=100' --jq '.[] | select(.pull_request|not) | {number,title,labels:[.labels[].name]}'`
- **Sub-issue**: `gh api --method POST repos/gregootiv-cro/planer/issues/<parent>/sub_issues -F sub_issue_id=<child-db-id>` (`<child-db-id>` = `gh api repos/gregootiv-cro/planer/issues/<n> --jq .id`). If that fails, put `Part of #<parent>` at the top of the child body.
- **Blocking**: `gh api --method POST repos/gregootiv-cro/planer/issues/<child>/dependencies/blocked_by -F issue_id=<blocker-db-id>`. Always also keep a `Blocked by: #<n>` line in the child body. A ticket is unblocked when every blocker is closed.
- **Count open blockers**: `gh api repos/gregootiv-cro/planer/issues/<n> --jq .issue_dependencies_summary.blocked_by`
- **Comment**: `gh api repos/gregootiv-cro/planer/issues/<n>/comments -f body='...'`
- **Labels**: `gh api repos/gregootiv-cro/planer/issues/<n>/labels -f 'labels[]=...'`; remove with `gh api --method DELETE repos/gregootiv-cro/planer/issues/<n>/labels/<name>`.
- **Close**: comment with the explanation first, then `gh api --method PATCH repos/gregootiv-cro/planer/issues/<n> -f state=closed`.

Write issues in Croatian, using the vocabulary from `GLOSSARY.md`.

## Pull requests as a triage surface

**PRs as a request surface: no.**

## When a skill says "publish to the issue tracker"

Create a GitHub issue as above.

## When a skill says "fetch the relevant ticket"

Read it as in **Read an issue** above.
