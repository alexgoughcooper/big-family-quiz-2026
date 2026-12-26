# The Big Family Quiz of 2026

A Christmas quiz about 2026 that everyone plays on their own phone. 8 rounds and 60 questions, about 40 minutes, plus snowball fights.

The questions are written for Americans.

**Spoiler warning:** `questions.json` and `question-sources.md` have all the answers in them. If you're playing too, don't open them.

## Set it up

There are two ways to run it. The quiz is the same either way. If you get stuck or don't want to set anything up, you can [use my link](#stuck-use-my-link) instead.

| | On your laptop | Online |
|---|---|---|
| **Best for** | Everyone in the same house | People joining from anywhere |
| **Account needed** | None | A hosting account (I used Cloudflare, which is free) |
| **While you play** | The laptop stays open | Nothing needs to stay on |

### First, for both

1. Install [Node](https://nodejs.org) (version 22 or newer). Download the installer and click through it.
2. On this page, press the green **Code** button, then **Download ZIP**, and unzip it.
3. Open Terminal (on a Mac, press Cmd and Space, type "Terminal" and press Return).
4. Type `cd ` with a space after it, drag the unzipped folder into the window and press Return.

### Option 1: on your laptop

1. In Terminal, run `node server.js`.
2. It shows a link for everyone's phones, a host link and a link for the big screen. Your host passcode is in `host-passcode.txt`, in the same folder.
3. Everyone's phone needs to be on the same Wi-Fi as the laptop. Keep the laptop open and Terminal running while you play.

If phones can't open the link, check they're on the same Wi-Fi (not a guest network), and press Allow if the laptop asks about incoming connections.

Don't share this version over the internet with a tool like ngrok. The quiz treats anyone who comes in that way as the host, so they could all control the game. Use option 2 instead.

### Option 2: put it online

I used [Cloudflare](https://dash.cloudflare.com/sign-up), so it's set up for that and it's the only one I've tested. Make your own free account first, then:

1. In Terminal, run `npm run golive`.
2. It opens your browser so you can log in to Cloudflare. If it asks to install something, or to pick a workers.dev name, say yes and choose any name.
3. It shows your quiz link, ending in `workers.dev`, and your host passcode.

It runs on your own account, with your own link. Don't use a shared work account: two people putting it on the same one would overwrite each other. If you have to share, change `"name"` in `wrangler.jsonc` first.

To take it down afterwards, run `npm run takedown`.

You can use another host if you prefer, but you'd need to adapt it. `server.js` is the plain Node version to start from.

### Stuck? Use my link

You can play on mine, with nothing to install:

1. On your phone, open https://family-quiz.realsimplelabs.workers.dev/new and press **Start a new game**.
2. Press **Play and host on this phone**, then add your name and photo.
3. Send everyone your link, or show them the QR code.

You get your own private game, so it doesn't matter if another family is playing at the same time. You don't need a passcode to start. It runs on my Cloudflare account, and your names and photos are deleted a day after you last use it.

Want to set up your own but need a hand? Open the folder in Claude Code and paste this: "Read the README and help me set up this quiz, one step at a time. Don't tell me any questions or answers, because I'm playing too."

## On the day

1. **You're the host.** On your phone, open your link with `/host` on the end, type the passcode, then add your name and photo.
2. **Everyone else** opens the main link, or scans the QR code, presses Start and adds their name and photo.
3. When everyone's in the waiting room, press Start. You move the quiz along from your phone while you play.

**Want a big screen?** On a laptop, log in at `/host`, then open `/tv`. It shows the QR code, the questions and the leaderboard. It's optional, as phones show everything.

**Good to know**

- **Snowballs:** tap someone to throw one. Tap yourself to dance. This is for six players or fewer; bigger groups get small faces instead. It takes up to 30 players.
- **Scoring:** 1 point for a right answer, plus 1 for the fastest. The last two questions of each round are worth double (2 points, plus the same 1 for the fastest). In the guessing round the closest gets 2 and the second closest 1, plus 1 for getting it exactly right.
- **Typed answers:** small spelling mistakes count. The host can tap an answer to change how it was marked.
- **If the host's phone dies:** log in at `/host` on another one.
- **After the game:** it clears itself 15 minutes after the winner is crowned, or a minute after everyone has left, so take a screenshot of the scores.
- **More than one family?** If you put it online, anyone can start a separate game on your link by adding `/new` to the end.
- **Testing first?** The host's menu has "Remove everyone else", to clear out the practice players.
- **Photos:** optional. Online, names and photos are deleted a day after the quiz was last used. On a laptop they stay in a hidden folder until the next quiz.

## Use your own questions

Edit `questions.json`, then run `npm run deploy` (or restart it on your laptop). You can ask Claude to write a round about your family.

- **Multiple choice (`choice`):** the first option is the right one. The quiz shuffles them.
- **Typed answers (`emoji`):** `hint` is the line under the emojis. For words instead of emojis, use `q` and leave out `emoji`.
- **True or false (`tf`):** can have its own `labels`, like Higher and Lower, where `"a": true` means the first one.
- **Closest guess (`guess`):** the answer is a number.
- **Vote (`vote`):** asks people to pick someone in the room. It's skipped with fewer than three players.

## Practice version

`npm test` runs a copy on your Mac with sample questions and made-up players, at http://localhost:2027. You can jump to any screen, and the host passcode is 1234. It's a safe way to look around without seeing the real questions.

## What's in here

| File | What it does |
|---|---|
| `game.js` | The rules, scoring and rounds |
| `worker.js` | Runs it online, on Cloudflare |
| `server.js` | Runs it on your laptop |
| `public/` | The phone screens, the big screen and the Christmas bits (`fun.js`) |
| `questions.json` | The questions **and answers** |
| `questions.sample.json`, `bots.js` | The practice questions and made-up players |
