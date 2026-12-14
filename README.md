# Claude Opus 5.5 vs GPT-6.3 Astra: snow tube, GTA, bot battle, alien zoo

My main coding model against the new Astra. Both on a $100 plan (Claude Max in Claude Code, ChatGPT Pro in Codex), reasoning at the maximum (Extra High / X High). The same prompt per test for both, zero fixes.

**▶ Play in your browser:** https://kostikoneuro.github.io/opus-5-5-vs-astra-6-3/
**🎬 Video (Russian):** https://youtu.be/gSCokHR0CL4
**📊 Model ratings of the channel:** https://rating.kostya.app
**💬 Telegram:** https://t.me/kostik_neuro

> Русский: все игры открываются прямо в браузере по ссылке выше. Промпты в папке [`prompts/`](prompts/).

| # | Test | Claude Opus 5.5 | GPT-6.3 Astra |
|---|---|---|---|
| 1 | Snow tube downhill | [play](1-sled/opus/) | [play](1-sled/astra/) |
| 2 | Our own GTA | [play](2-gta/opus/) | [play](2-gta/astra/) |
| 3 | Snowball bot battle | [Avalanche Orchestra](3-bots/arena/bots/opus.js) · [watch](3-bots/arena/arena.html?blue=bots/opus.js&red=bots/astra.js&blueLabel=Opus%205.5&redLabel=Astra%206.3) | [Cold Snap](3-bots/arena/bots/astra.js) |
| 4 | Alien zoo | [play](4-zoo/opus/) | [play](4-zoo/astra/) |

<details><summary>Results (spoiler)</summary>

Opus 0 : 2 Astra, two draws. Snow tube and bot battle: GPT-6.3 Astra. GTA and zoo: draws.

</details>

## Time and plan limits

| Test | Claude Opus 5.5 | GPT-6.3 Astra |
|---|---|---|
| 1 Snow tube | 37:47 · week +1 pp · 5 h +11 pp | 32:11 · week +1 pp |
| 2 GTA | 48:30 · week +1 pp · 5 h +15 pp | 46:02 · week +1 pp |
| 3 Bot battle | 97:48 · week +1 pp · 5 h +4 pp | 24:18 · week under 1 pp |
| 4 Zoo | 47:16 · week +1 pp · 5 h +15 pp | 33:54 · week under 1 pp (counter reset mid-test) |
| **Total** | **3:51:21 · week +4 pp · 5 h +45 pp** | **2:16:25 · week about 2 pp** |

Time is from the prompt to the result, from the logs. Limits are percentage points added to the plan counters; the counters show whole percents, so "+1" means between 0 and 2. Both models ran at the same time on different accounts. Codex has only a weekly window, and it reset itself during the zoo test. In the bot battle Opus worked 14:38 itself; the rest of its 97:48 were practice matches on the computer.

## Fixes

None: every game is the model's first result. No code was edited by hand; for the browser battle both bot files are only wrapped in a function so they can run on one page.

Third-party assets and licences are listed in the README of each game folder. The Opus games load three.js and fonts from a CDN, so they need an internet connection; the Astra games work offline.

## License · Лицензия

© 2026 Ботанутый Костя. All rights reserved. Play and read the code freely; copying, re-uploading the games to other sites (Yandex Games, Poki, CrazyGames, itch.io…) or selling them needs written permission. Details and third-party licenses: [LICENSE](LICENSE). Original: https://rating.kostya.app

Играть и смотреть код можно; копировать, перезаливать игры на другие площадки и продавать — только с письменного разрешения. Подробно: [LICENSE](LICENSE).
