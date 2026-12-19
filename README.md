# madhavgupta340.github.io

My personal site: projects, writing, and a small pixel-art version of me in the corner.

Live at **https://madhavgupta340.github.io**

It's a plain [Jekyll](https://jekyllrb.com) site with a calm, black-and-white layout and retro pixel touches: Doto (a dot-matrix font) for headings, JetBrains Mono for text, Silkscreen for tiny labels, a ▶ menu cursor and a pixel mouse pointer. GitHub Pages builds it automatically on every push to `main`, so there is no build step to run yourself. Everything you'd normally want to change is a Markdown or YAML file.

## Updating content

| What | Where |
|---|---|
| Name, intro details, email, GitHub | `_config.yml` (the `author:` block) |
| Home page: intro, "Off the clock" and "Say hi" sections | `index.html` |
| About page | `about.md` |
| Contact page | `contact.md` |
| Header links | `_data/navigation.yml` |
| GIFs page | `_data/gifs.yml` (GIPHY ID, caption and alt text per GIF) |
| Guestbook moderation word list | `.github/guestbook-blocklist.txt` |
| Achievements (titles, hints, secret ones) | `_data/achievements.yml` |
| Projects | `_projects/*.md` (one file per project) |
| Blog posts | `_posts/` (drafts in `_drafts/`) |
| Photos (page hidden for now) | `_data/photos.yml` + `assets/photos/` |

### Add a project

1. Create `_projects/my-project.md`. Copy `_projects/papertrade.md` as a starting point.
2. Fill in the front matter:
   ```yaml
   title: My Project
   order: 3                # position in lists (lower = earlier)
   featured: true          # also show it on the home page
   cover: /assets/projects/my-project/screenshot.jpg   # thumbnail on the project cards
   tagline: One sentence shown under the title on its own page.
   summary: Two sentences for the project list.
   context: Personal project, 2026
   tech: [Python, JavaScript]
   repo: https://github.com/madhavgupta340/my-project
   live: https://example.com   # optional
   media:                      # optional screenshots / videos
     - src: /assets/projects/my-project/screenshot.jpg
       width: 1600
       height: 1000
       alt: What the screenshot shows, for people using screen readers
       caption: Optional caption.
     - type: video
       src: /assets/projects/my-project/demo.mp4
       poster: /assets/projects/my-project/screenshot.jpg
       alt: Short description of the video
   ```
3. Write the plain-language explanation below the `---` in normal Markdown.
4. Put images in `assets/projects/my-project/`. Around 1600px wide JPGs keep pages fast.

The project gets its own page at `/projects/my-project/` automatically.

### Write a post

1. Create `_posts/YYYY-MM-DD-short-title.md`, for example `_posts/2026-11-15-first-week-of-lectures.md`.
2. Start it with:
   ```yaml
   ---
   title: First week of lectures
   description: Optional one-liner shown in the list and under the title.
   ---
   ```
3. Write the post in Markdown and push. There's an example in `_drafts/example-post.md`. Drafts are never published.

Images for posts go in `assets/posts/` and are added with `![description](/assets/posts/file.jpg)`.

### Turn on the photography page

1. Add photos to `assets/photos/` and list them in `_data/photos.yml` (format explained at the top of that file).
2. In `photography/index.html`, change `published: false` to `published: true`.
3. Add it to `_data/navigation.yml`:
   ```yaml
   - title: Photography
     url: /photography/
   ```

### Highlights, tools and link previews

- **Highlights on the home page** are counted from `_projects/`: a project counts as a hackathon if its `context` mentions "hack", the award box shows the project whose `context` mentions a "place", and "with live demos" counts projects that have `live:`. Add a project and the numbers update. ("since October" is typed in `index.html`.)
- **Tools I've shipped with** on `/projects/` lists every entry in the projects' `tech:` lists, most used first. Clicking one filters the projects (`assets/js/skills.js`).
- **Link previews** (the card shown when a link is shared on LinkedIn, Slack, WhatsApp…) use `assets/og/site.jpg`, or `assets/og/<project-slug>.jpg` on project pages. They're 1200×630 images; a new project needs its own image there (or set `og_image:` in its front matter), otherwise its link shows a broken preview.

## Running it locally

You only need this to preview changes before pushing.

The macOS system Ruby is too old, so install a current one first:

```bash
brew install ruby
```

Then, from this folder:

```bash
bundle install
bundle exec jekyll serve
```

Open http://localhost:4000. Pages rebuild when you save (restart the server after editing `_config.yml`). Add `--drafts` to preview posts in `_drafts/`.

## The pixel companion

It lives in `assets/js/buddy.js` and is drawn in code on a 32×28 canvas, so there are no image files.

- Click it to see a new activity: tennis, piano, lifting, yawning and napping, GIF texting, Newton's apple, juggling, and waving.
- **Pause/Play** sits under it. The choice is remembered, and it starts paused for anyone whose system asks for reduced motion.
- It stops animating when the tab is hidden or it's scrolled out of view.
- On wide screens it sits in the empty right margin, drawn at 4× size. On smaller screens it moves into the footer so it never covers anything.

Preview a single activity from the browser console with `buddy.play("gif")` or `buddy.show("tennis", 4)`. To add one, write a new entry in `ACTS` and add its name to `PLAYLIST`.

## Credits

Project screenshots of ChainBridge and its demo video come from the [ChainBridge repository](https://github.com/madhavgupta340/ChainBridge). PaperTrade screenshots were taken from a local copy running in demo mode with simulated prices.

## Toys and easter eggs

- **Throwable tennis ball** (`assets/js/ball.js`): on wide screens with a mouse, a pixel ball sits next to the companion. Drag and throw it; it falls and bounces with real gravity, and if it reaches him he swings and hits it back. Focus it and press Enter to toss it to him.
- **404 tennis game** (`404.html` + `assets/js/rally.js`): a side-view rally against pixel Madhav. Tennis rules: clear the net, land in, one bounce allowed. First to 5.
- **Cheat code** (`assets/js/cheat.js`): ↑ ↑ ↓ ↓ ← → ← → B A, or 7 quick taps on the companion, switches the site to green terminal mode. It stays on while you click around the site, and a refresh or a new tab resets it. You can also leave it with the **> exit** button in the bottom-left corner, hit Esc, or enter the code again. Styles are under `html.crt` in `style.css`.
- **Command line** (`assets/js/terminal.js`): on phones, tap "terminal" in the footer; tappable shortcuts replace Tab and the arrow keys. Press `/` (or the "terminal" button in the footer) to open a little terminal. Try `help`, `ls`, `cd gifs`, `open needle`, `neofetch`, `gif 2`, `tennis`, `crt` or `achievements`. Esc or `exit` closes it. Pages, projects and GIFs come from `_includes/site-data.html`, so new projects show up automatically.
- **Physics toy** (`about.md` + `assets/js/pendulum.js`): a double pendulum, simulated with RK4 from the equations of motion. Drag a weight and let go; "Add a twin" starts a second one 0.001° away to show chaos.
- **Reply in GIF** (`contact.md` + `assets/js/gif-reply.js`): visitors pick one of the GIFs (or paste a GIPHY link), add a note, and it opens their own mail app with the message ready. The site itself sends and stores nothing.
- **Achievements** (`assets/js/achievements.js`, `/achievements/`): 14 badges for finding the toys above, with a pop-up when one unlocks and a counter in the footer. Progress is saved only in the visitor's browser. Edit the list in `_data/achievements.yml`; scripts unlock them with `window.achievements.unlock("id")`.
- **Pixel me reacts** (`assets/js/buddy.js`): while hanging out he looks toward your mouse, he waves when you open Contact or the guestbook, and cheers when you unlock an achievement.
- **Project boot screen** (`assets/js/boot.js`): the first time someone opens a project page, a ~1.5 s retro "LOADING NEEDLE.EXE" screen plays (any key or tap skips it; never shown with reduced motion). Seen projects are remembered in the browser.
- **Warp zone** (`warp-zone/index.html` + `assets/js/warp.js`): a secret page with a Newton's-orchard apple-catching game. Reached by clicking the orange cursor after "Hey, I'm Madhav." on the home page, or `warp` / `ls -a` in the command line. Not in the menu and marked noindex.
- **Sound** (`assets/js/sound.js`): optional 8-bit sound effects made in the browser (no audio files). Off by default; the "♪ sound" button in the footer or `sound on` in the command line turns them on.

## Guestbook

`/guestbook/` uses [giscus](https://giscus.app): messages are comments on one GitHub Discussion called "Guestbook" in this repository (category Announcements), and visitors sign in with GitHub to post. You get a notification for every message, and you can delete any of them on GitHub.

**Moderation.** `.github/workflows/guestbook-moderation.yml` runs on every new or edited comment and deletes it if it contains slurs or abuse. It uses the [obscenity](https://www.npmjs.com/package/obscenity) word list (handles tricks like `sh1t` or `f u c k`), a built-in list of slurs and abusive phrases in `.github/scripts/moderate.mjs`, and your own words in `.github/guestbook-blocklist.txt`. A deleted message is visible for the few seconds the check takes. Word filters can't catch every insult, so for someone who keeps at it, block them on GitHub (Settings → Moderation → Blocked users).

Test the filter locally: `cd .github/scripts && npm install --no-save obscenity@0.4.6 && node moderate.mjs --dry-run "some message"`.

