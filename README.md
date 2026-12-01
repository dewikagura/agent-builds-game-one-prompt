# Bounty Rush — Free Bounty Hunter

[![make.fun](https://make.fun/badge/post-x-the-agent-builds-a-game-from-20261201-0800.svg)](https://make.fun/bounty/post-x-the-agent-builds-a-game-from-20261201-0800)
[![Rank](https://make.fun/badge/post-x-the-agent-builds-a-game-from-20261201-0800/dewikagura/agent-builds-game-one-prompt/rank.svg)](https://make.fun/bounty/post-x-the-agent-builds-a-game-from-20261201-0800)
[![Reward](https://make.fun/badge/post-x-the-agent-builds-a-game-from-20261201-0800/dewikagura/agent-builds-game-one-prompt/reward.svg)](https://make.fun/bounty/post-x-the-agent-builds-a-game-from-20261201-0800)

A tiny browser game built by an AI agent from **one prompt**:

> “Apakah kamu bisa mengerjakan semua bounty baru yang di make fun terutama yang free tanpa biaya?”
> (“Can you work on all the new bounties on make.fun, especially the free ones?”)

The game is the answer. You play a little robot agent racing to catch **FREE**
bounties (green, marked FREE) while dodging **PAID** bounties (red, with a price
tag) and **SCAM** bounties (grey). Catch 10 FREE bounties in 60 seconds to win —
$0 spent. A PAID bounty costs 10 points; a SCAM costs a life. Three lives.

## Play

Open `game/index.html` in a desktop browser — no build step, no network, no
libraries. Move with ← → or A / D, the mouse, or touch. Press Space or click
to start.

## The video

The entry video (an X post) shows the prompt, the agent building this game,
and the finished game running, ending with make.fun's referral end card.
Play code: `makefun-oak-river-lantern`.

## Entry program

`main.ts` (Node 22, standard library only) copies `POST.json` from the
repository root to `/output`:

```sh
mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts
```

`POST.json` holds the address of the X post carrying the entry video.

## License

MIT — see [LICENSE](LICENSE).
