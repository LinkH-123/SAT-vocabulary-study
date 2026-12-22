# Wordfold

A bilingual SAT flashcard app for individual and group study. The two 2025 vocabulary lists contribute 1,700 unique words and phrases, including all 800 core entries. Cards include simplified Chinese, definitions, original examples, and audio via the browser speech service. The five review intervals follow [How to Remember Anything](https://youtube.com/shorts/mGJqp3D5COw). Wordfold is an independent study project.

## Choose your first test

| Goal | Launch | Where progress lives |
|---|---|---|
| Try it now | Double-click `docs/index.html` | This browser, where local file storage is allowed |
| Test separate accounts | Run `Start-Wordfold.cmd` on Windows or `node server.mjs` | SQLite in the server's data directory |
| Share a demo | Publish `docs` using GitHub Pages | Each visitor's browser |
| Share accounts across devices | Deploy the Node project to a host with persistent storage | SQLite on your host |

## Upload to GitHub

1. Extract Wordfold-GitHub.zip first. Open the extracted folder. Look for `README.md`, `package.json`, `server.mjs`, `web` and `docs` together.
2. Create an empty repository on GitHub. You can keep the source private while testing. On the repository page, choose **uploading an existing file** or **Add file → Upload files**.
3. Drag the extracted contents, including the subfolders, into GitHub. Keep the folder structure intact. Do not upload the ZIP itself. Commit the files to `main`.
4. Verify that the repository shows `docs/index.html` one folder down from the root. Never upload your local `.runtime` folder or any database files. If you use Git locally, the included `.gitignore` excludes these files.

For command-line upload to an empty repository, open a terminal in the extracted directory, substitute your actual repository address and run

```sh
git init
git add .
git commit -m "Add Wordfold SAT study app"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git
git push -u origin main
```

## GitHub Pages demo

In the repository, open **Settings → Pages**. Select **Deploy from a branch**, then **main** and **/docs**, and save. Open the URL GitHub displays when deployment completes. Only publish the demo if you are comfortable making its study content public. GitHub Free normally requires a public repository for Pages.

GitHub Pages serves static files. The prebuilt demo contains the entire vocabulary catalog and study engine. It runs without a server, and sign-in is available in the Node version. The GitHub site can be public even when the repository is private. See [GitHub's Pages settings](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

After editing the files in `web/`, run `npm run build` to regenerate `docs/index.html` and commit it with your source edits. The prebuilt page already works as supplied.

## Run on Windows, macOS or Linux

1. Install Node.js 22.13 or later with node:sqlite support. The project has no external runtime packages.
2. In this directory, run `node server.mjs`. On Windows you can also double-click `Start-Wordfold.cmd`.
3. Open [Wordfold](http://127.0.0.1:4177/). Keep the server running while studying. Use Ctrl+C in the terminal to stop it.
4. Select the profile icon, then Create account. Use a unique username and a password of at least 12 characters. Creating an account transfers the current guest session. Each person should use a separate account and sign out on shared machines. There is no email or automatic password recovery.

## Study

- Start in Study settings. Choose any combination of hints, a target, and how to answer. The preview shows how many cards have the required data. Give your setup a name to save it. Use the mode selector to switch to a preset.
- Spelling practice requires every letter, with outer spaces and case ignored. English definitions and Chinese meanings match recorded alternatives. Use Accept my wording only for an equivalent answer. Audio uses the browser's speech service. If playback is blocked, tap the speaker.
- Library supports bilingual search, bookmarks, and custom decks. The SAT 800 set is contained in SAT 1700. Use Extension 900 to study only the additional words. Each word shares a single record across all your decks.
- Each card starts in Box 1. Again drops it one box, Hard holds it, Good advances it one box, Easy advances it two. Intervals are 1, 2, 4, 9 and 14 days, based on the resulting box. Box 5 denotes mastery. Automatically scored cards start with Good or Again. Rerating replaces the original grade. Matching records correct or missed automatically. Use Study queue to practice due cards, new cards, mistakes or saved words. Free practice can run as often as you like. Practicing early updates the schedule.
- The daily goal counts distinct words attempted. Accuracy counts attempts. Progress tracks totals and the most recent 7 or 30 days. Dates follow the learner's browser clock. Use one active tab per account to avoid conflicting saves.

## Deploy for friends

Use a Node host with a persistent volume and HTTPS. Run one instance. Set the start command to `node server.mjs`. There is no install step. Configure the host with the following environment variables.

| Variable | Example | Meaning |
|---|---|---|
| HOST | 0.0.0.0 | Bind inside the private container network |
| PORT | 4177 | Use the port supplied by the host when present |
| PUBLIC_ORIGIN | https://study.example.org | Actual HTTPS origin, without a trailing slash |
| HTTPS | 1 | Require secure session cookies |
| DATA_DIR | /data/wordfold | Directory on a persistent volume |

Route HTTPS through the hosting provider or a TLS reverse proxy. Only the proxy should reach the internal HTTP port. Do not expose a laptop directly to the Internet. For a friends-only deployment, limit access through the host's identity or invite controls before sharing the URL. Registration is open to anyone who can reach this instance. After deployment, create two accounts, study a word in one, sign out and confirm the other has independent progress. Back up the database using SQLite backup tooling or copy the entire data directory while the server is stopped. Exclude it from source control.

## Testing and development

Run `npm test` or `node --test` at the repository root. The test suite checks the catalog, the review scheduler, the self-contained JavaScript bundle with a minimal in-memory document, and account operations against a temporary SQLite database. It does not require external services.

For a manual check, open Study settings, choose Spelling practice and apply it. Submit a misspelling. Verify the correction, open the retry queue, type the correct spelling, and rate it Good. Switch to Progress and check that the word counts once toward the daily target. Sign out, create another account and confirm the two histories are independent.

- web/engine.js contains question eligibility, scoring and scheduling.
- web/app.js contains the view layer and synchronization.
- web/art.js and web/app.css control the responsive UI and card artwork.
- web/vocab.json is the searchable catalog. Keep numeric IDs stable, use a single pair of tildes around the term in each example, and keep new collections associated with existing headwords.
- server.mjs owns account data, session cookies, SQLite and optimistic revisions. Never serve the project directory as a public static root.
- Add future modules through their own routes and user-scoped records. SAT math, timed tests, social and AI features remain future work.

