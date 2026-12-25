# The Big Family Quiz of 2026

A Christmas quiz about 2026 that everyone plays on their own phone. 8 rounds and 60 questions, about 40 minutes, plus snowball fights.

**Spoiler warning:** `questions.json` and `question-sources.md` have all the answers in them. If you're playing too, don't open them.

## Play it

There are two ways. Online is best: it works on any phone, anywhere.

### Online

You need [Node](https://nodejs.org) (version 22 or newer) and your own free [Cloudflare](https://dash.cloudflare.com/sign-up) account.

1. On this page, press **Code**, then **Download ZIP**, and unzip it.
2. Open Terminal, type `cd ` (with a space after it), drag the unzipped folder in and press Return.
3. Run `npm run golive`. It opens your browser so you can log in to Cloudflare. If it asks you to pick a workers.dev name, choose anything.
4. It shows your quiz link, ending in `workers.dev`, and your host passcode.

Use your own Cloudflare account, not a shared work one. Two people putting it on the same account would overwrite each other. If you have to share an account, change `"name"` in `wrangler.jsonc` first.

To take it down afterwards, run `npm run takedown`.

### On your laptop, with everyone on the same Wi-Fi

You need [Node](https://nodejs.org). Download and unzip as above, then in Terminal run `node server.js` from the folder. It shows the link for everyone's phones. On a Mac you can also double-click `Start quiz.command`; if the Mac blocks it, use `node server.js`. Keep the laptop open while you play.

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
