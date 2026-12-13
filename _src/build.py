"""Собирает страницу «Claude Opus 5.5 vs GPT-6.3 Astra»: копирует игры из папок прогонов и пишет index.html и README.md.

Запуск:  python _src/build.py <папка ролика с 01-санки, 02-своя-gta, 03-битва-ботов, 04-зоопарк-вслепую>
Без аргумента папкой ролика считается родительская папка репозитория.
Цифры — как в ролике: время до результата по логам харнеса и прирост счётчиков подписок. Баллов на странице нет.
Ссылка на ролик пока заглушка VIDEO_ID: заменить, когда ролик выйдет.
"""
import html, shutil, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PROJ = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT.parent
REPO = "https://github.com/KostiKoNeuro/opus-5-5-vs-astra-6-3"
SITE = "https://kostikoneuro.github.io/opus-5-5-vs-astra-6-3/"
VIDEO = "https://youtu.be/VIDEO_ID"

# класс q — Opus (синий, как синие снеговики на арене), h — Astra
M = {"q": {"name": "Claude Opus 5.5", "maker": "Anthropic · Claude Code · Extra High"},
     "h": {"name": "GPT-6.3 Astra", "maker": "OpenAI · Codex · X High"}}
# тест: (секунды до результата, прирост недельного счётчика, подпись к нему)
DATA = {
    1: {"q": (37 * 60 + 47, "+1", "5 ч: +11"), "h": (32 * 60 + 11, "+1", None)},
    2: {"q": (48 * 60 + 30, "+1", "5 ч: +15"), "h": (46 * 60 + 2, "+1", None)},
    3: {"q": (97 * 60 + 48, "+1", "5 ч: +4"), "h": (24 * 60 + 18, "<1", None)},
    4: {"q": (47 * 60 + 16, "+1", "5 ч: +15"), "h": (33 * 60 + 54, "<1", "reset")},
}
TOTAL = {"q": (3 * 3600 + 51 * 60 + 21, "+4", "5 ч: +45"), "h": (2 * 3600 + 16 * 60 + 25, "≈2", None)}
WIN = {1: "h", 2: None, 3: "h", 4: None}  # None = ничья

COPY = {  # папка на странице: (папка прогона, что брать)
    "1-sled/opus": ("01-санки/runs/opus-5.5", ["index.html", "README.md"]),
    "1-sled/astra": ("01-санки/runs/astra-6.3", ["index.html", "assets", "README.md"]),
    "2-gta/opus": ("02-своя-gta/runs/opus-5.5", ["index.html", "js", "README.md"]),
    "2-gta/astra": ("02-своя-gta/runs/astra-6.3", ["index.html", "assets", "src", "README.md", "package.json", "package-lock.json"]),
    "3-bots/arena": ("03-битва-ботов/матч/arena", ["arena.html", "engine.js", "match.js", "RULES.md"]),
    "4-zoo/opus": ("04-зоопарк-вслепую/runs/opus-5.5", ["index.html", "assets", "README.md"]),
    "4-zoo/astra": ("04-зоопарк-вслепую/runs/astra-6.3", ["index.html", "assets", "README.md"]),
}
BOTS = {"opus.js": "A.js", "astra.js": "B.js"}  # боты из матча, как в кадре: A = Opus (синие), B = Astra (красные)
WRAP_NOTE = "// Обёртка только для показа двух ботов на одной странице (одинаковые имена переменных). Код бота ниже без изменений.\n"
PROMPTS = {"1-sled": "01-санки", "2-gta": "02-своя-gta", "3-bots": "03-битва-ботов", "4-zoo": "04-зоопарк-вслепую"}
ARENA = "3-bots/arena/arena.html?blue=bots/opus.js&red=bots/astra.js&blueLabel=Opus%205.5&redLabel=Astra%206.3"


def copy_games():
    for dst, (src, items) in COPY.items():
        d = ROOT / dst
        if d.exists():
            shutil.rmtree(d)  # только копии внутри этого пакета, оригиналы не трогаются
        d.mkdir(parents=True)
        for it in items:
            s = PROJ / src / it
            (shutil.copytree if s.is_dir() else shutil.copy2)(s, d / it)
    bots = ROOT / "3-bots/arena/bots"
    bots.mkdir(parents=True, exist_ok=True)
    for name, src in BOTS.items():
        code = (PROJ / "03-битва-ботов/матч/arena/bots" / src).read_text(encoding="utf-8")
        (bots / name).write_text(WRAP_NOTE + code, encoding="utf-8", newline="")
    (ROOT / "prompts").mkdir(exist_ok=True)
    for key, folder in PROMPTS.items():
        shutil.copy2(PROJ / folder / "prompt.en.md", ROOT / "prompts" / f"{key}.en.md")
        shutil.copy2(PROJ / folder / "prompt.md", ROOT / "prompts" / f"{key}.ru.md")


def sp_btn(small=False):
    label = "?" if small else rl("Показать результаты", "Show the results")
    return f'<button class="sp-btn{" sm" if small else ""}" type="button" data-reveal aria-label="Показать результаты / Show the results">{label}</button>'


SPOILER = """<style>
.sp{position:relative}.sp-btn{display:none}
html:not(.scores-on) .win{display:none}
html:not(.scores-on) .sp>:not(.sp-btn){visibility:hidden}
html:not(.scores-on) .sp-btn{display:flex;position:absolute;inset:0;align-items:center;justify-content:center;margin:0;padding:6px 10px;border:1px dashed #141414;border-radius:4px;background:repeating-linear-gradient(135deg,#FBF7EF 0 10px,#F4EDE1 10px 20px);color:#141414;font:800 15px/1.2 Manrope,sans-serif;cursor:pointer;text-align:center}
html:not(.scores-on) .sp-btn:hover{background:#141414;color:#F4EDE1}
html:not(.scores-on) div.sp{min-height:56px}
</style>
<script>(()=>{const r=document.documentElement,k='kk-results-opusastra';
try{if(sessionStorage.getItem(k)==='1')r.classList.add('scores-on')}catch{}
document.addEventListener('click',e=>{if(e.target.closest('[data-reveal]')){r.classList.add('scores-on');try{sessionStorage.setItem(k,'1')}catch{}}});})();</script>"""


def rl(ru, en):
    return f'<span class="l-ru">{ru}</span><span class="l-en">{en}</span>'


def mmss(s):
    return f"{s // 60}:{s % 60:02d}"


def hms(s):
    h, r = divmod(s, 3600)
    return rl(f"{h} ч {r // 60:02d} мин", f"{h}h {r // 60:02d}m")


def pp(v):
    ru = v.replace("<", "меньше ").replace("≈", "около ")
    en = v.replace("<", "under ").replace("≈", "about ")
    return rl(f"{ru} п. п.", f"{en} pp")


def sub_note(k, note):
    if note == "reset":
        return rl("счётчик Codex сам обнулился посреди теста", "the Codex counter reset itself mid-test")
    if note:
        return rl(f"окно {note.replace('5 ч: ', '5 ч: ')} п. п.", f"5-hour window: {note.split(': ')[1]} pp")
    return rl("у Codex только недельное окно", "Codex has a weekly window only")


def bar(v, mx):
    return f'<div class="mbar"><i style="width:{v / mx * 100:.1f}%"></i></div>'


def who(k):
    return f'<div class="who"><div>{M[k]["name"]}<small>{M[k]["maker"]}</small></div></div>'


def metrics(n, k):
    t, wk, note = DATA[n][k]
    o = DATA[n]["h" if k == "q" else "q"]
    return f'''<div class="metrics">
      <div class="metric"><small>{rl("Время до результата", "Time to result")}</small><b>{mmss(t)}</b>{bar(t, max(t, o[0]))}</div>
      <div class="metric"><small>{rl("Лимит за неделю", "Weekly limit used")}</small><b>{pp(wk)}</b><em>{sub_note(k, note)}</em></div>
    </div>'''


def side(n, k, shot, note, keys, buttons):
    href = buttons[0][0]
    btns = "".join(f'<a class="btn{" ghost" if i else ""}" data-local href="{u}">{t} ↗</a>' for i, (u, t) in enumerate(buttons))
    if WIN[n] == k:
        win = f'<b class="win"> · {rl("победа в тесте", "won this test")}</b>'
    elif WIN[n] is None:
        win = f'<b class="win"> · {rl("ничья", "a draw")}</b>'
    else:
        win = ""
    return f'''
    <div class="side {k}">
      {who(k)}
      <a class="shot" data-local href="{href}"><img src="media/{shot}.jpg" alt=""></a>
      {metrics(n, k)}
      <p class="note">{note}{win}</p>
      <p class="keys">{keys}</p>
      <div class="cta">{btns}</div>
    </div>'''


def prompt_block(key):
    ru = html.escape((ROOT / "prompts" / f"{key}.ru.md").read_text(encoding="utf-8").strip())
    en = html.escape((ROOT / "prompts" / f"{key}.en.md").read_text(encoding="utf-8").strip())
    return f'''<details class="prompt mini"><summary><span>{rl("Промпт теста", "The prompt")} · {rl("одинаковый для обеих", "same for both")}</span></summary>
    <p class="pnote">{rl("Модели получали английский текст, здесь его русская версия.", "Verbatim, exactly as both models got it.")}</p>
    <div class="ptext">{rl(ru, en)}</div></details>'''


def test(n, key, icon, meta, title, text, sides, extra=""):
    return f'''<article class="test" id="{key}">
  <div class="test-head">
    <div class="num">0{n}<img src="media/icons/{icon}.png" alt=""></div>
    <div><div class="meta">{meta}</div><h3>{title}</h3><p>{text}</p></div>
  </div>
  <div class="duel">{sides}
  </div>
  {extra}
  {prompt_block(key)}
</article>'''


def tests():
    play, open_ = rl("Играть", "Play"), rl("Смотреть бой", "Watch the battle")
    m = lambda t: rl(f"Тест 0{t[0]} / 04 · {t[1]}", f"Test 0{t[0]} / 04 · {t[2]}")
    net = rl(" · нужен интернет", " · needs internet")
    t1 = side(1, "q", "1-opus",
              rl("Бесконечная гора и скорость, которая чувствуется. Трамплины прямо перед ёлками, по склону бродит йети, за падение судьи ставят оценку, а без рекорда играет грустный тромбон.",
                 "An endless mountain with real speed. Ramps right in front of the fir trees, a yeti on the slope, judges score every crash, and a sad trombone if you miss your record."),
              rl("<kbd>←</kbd><kbd>→</kbd> руль · <kbd>↑</kbd> быстрее · <kbd>↓</kbd> тормоз · <kbd>Space</kbd> старт и заново · <kbd>M</kbd> звук",
                 "<kbd>←</kbd><kbd>→</kbd> steer · <kbd>↑</kbd> faster · <kbd>↓</kbd> brake · <kbd>Space</kbd> start, again · <kbd>M</kbd> sound") + net,
              [("1-sled/opus/", play)])
    t1 += side(1, "h", "1-astra",
               rl("Настоящая 3D-модель героя, фуникулёры над трассой, птички вместо звёздочек при падении. Очень эффектно, только герой большой, а проезды между ёлками узкие.",
                  "A real 3D hero, cable cars over the slope, birds instead of stars after a crash. Very flashy, but the hero is big and the gaps between the trees are narrow."),
               rl("<kbd>←</kbd><kbd>→</kbd> руль · <kbd>Space</kbd> старт и прыжок · <kbd>R</kbd> заново · <kbd>P</kbd> пауза · <kbd>M</kbd> звук",
                  "<kbd>←</kbd><kbd>→</kbd> steer · <kbd>Space</kbd> start, jump · <kbd>R</kbd> restart · <kbd>P</kbd> pause · <kbd>M</kbd> sound"),
               [("1-sled/astra/", play)])
    t2 = side(2, "q", "2-opus",
              rl("Город Port Sable: дрифт, нитро, угнанная машина с бомбой и погоня за лимузином. Визуал слабоват, зато физика и миссия работают, и хочется кататься дальше.",
                 "Port Sable: drifts, nitro, a stolen car with a bomb in it and a limo chase. The look is plain, but the physics and the mission work, and you want to keep driving."),
              rl("<kbd>WASD</kbd> · мышь камера · <kbd>ЛКМ</kbd> стрелять · <kbd>F</kbd> угнать / выйти · <kbd>Shift</kbd> нитро · <kbd>Space</kbd> ручник · <kbd>R</kbd> радио",
                 "<kbd>WASD</kbd> · mouse camera · <kbd>LMB</kbd> shoot · <kbd>F</kbd> steal / exit · <kbd>Shift</kbd> nitro · <kbd>Space</kbd> handbrake · <kbd>R</kbd> radio") + net,
              [("2-gta/opus/", play)])
    t2 += side(2, "h", "2-astra",
               rl("Hotwire Bay: очень красивый город и герой, казуальное, но классное управление машиной. Только миссия пролетает за секунды, стрелять нельзя, а прохожие проходят насквозь.",
                  "Hotwire Bay: a gorgeous city and hero, casual but fun driving. The mission is over in seconds though, there is no shooting, and you walk through people."),
               rl("<kbd>WASD</kbd> · тянуть мышью камера · <kbd>E</kbd> угнать / выйти · <kbd>Shift</kbd> нитро · <kbd>Space</kbd> ручник · <kbd>M</kbd> карта",
                  "<kbd>WASD</kbd> · drag to look · <kbd>E</kbd> steal / exit · <kbd>Shift</kbd> nitro · <kbd>Space</kbd> handbrake · <kbd>M</kbd> map"),
               [("2-gta/astra/", play)])
    keys3 = rl("<kbd>Space</kbd> старт · <kbd>1</kbd><kbd>2</kbd><kbd>4</kbd> скорость · <kbd>R</kbd> заново · <kbd>N</kbd> следующий раунд",
               "<kbd>Space</kbd> start · <kbd>1</kbd><kbd>2</kbd><kbd>4</kbd> speed · <kbd>R</kbd> restart · <kbd>N</kbd> next round")
    t3 = side(3, "q", "3-opus", rl("Бот Avalanche Orchestra, синие снеговики: просчитывает каждый снежок в воздухе и ждёт, когда 2–3 снеговика смогут бросить залпом.",
                                   "Avalanche Orchestra, the blue snowmen: simulates every ball in the air and waits until 2–3 snowmen can throw a volley."), keys3, [(ARENA, open_)])
    t3 += side(3, "h", "3-astra", rl("Бот Cold Snap, красные снеговики: давит между перезарядками и всей толпой гонит одного синего.",
                                     "Cold Snap, the red snowmen: pushes in between reloads and the whole team hunts one blue snowman."), keys3, [(ARENA, open_)])
    t4 = side(4, "q", "4-opus",
              rl("Ксенопарк: очередь пришельцев на входе, жаба с гравитационной отрыжкой, медузы едят вспышку, а пушистики двигаются, только когда отвернёшься. Графика местами беда, зато сколько деталей.",
                 "Xenopark: an alien queue at the gate, a toad whose burp lifts you into the air, jellies that eat your camera flash, fluffballs that move only when you look away. Rough graphics, so many details."),
              rl("<kbd>C</kbd> гулять самому · <kbd>WASD</kbd> и мышь · <kbd>F</kbd> фото со вспышкой · <kbd>M</kbd> звук",
                 "<kbd>C</kbd> free walk · <kbd>WASD</kbd> and mouse · <kbd>F</kbd> flash photo · <kbd>M</kbd> sound") + net,
              [("4-zoo/opus/", play)])
    t4 += side(4, "h", "4-astra",
               rl("Orbit Zoo: 6 вольеров, у каждого зверя своя еда, справочник и молния для вольтпода. Визуально в разы красивее, но покормил всех, и зоопарк закончился.",
                  "Orbit Zoo: 6 habitats, every animal has its own food, a field guide and lightning for the Voltpod. Far prettier, but once you have fed everyone, that is the whole zoo."),
               rl("<kbd>C</kbd> гулять самому · <kbd>WASD</kbd> и мышь · <kbd>F</kbd> покормить · <kbd>G</kbd> справочник",
                  "<kbd>C</kbd> free walk · <kbd>WASD</kbd> and mouse · <kbd>F</kbd> feed · <kbd>G</kbd> field guide"),
               [("4-zoo/astra/", play)])
    h2h = f'<p class="small sp"><span>{rl("В кадре Cold Snap выиграл 3:0. Ещё 20 матчей без камеры: Cold Snap выиграл все 20, по раундам 60:0.", "On camera Cold Snap won 3:0. 20 more matches off camera: Cold Snap won all 20, 60:0 in rounds.")}</span>{sp_btn(True)}</p>'
    return "\n".join([
        test(1, "1-sled", "stopwatch", m((1, "браузерная игра", "browser game")), rl("Санки с горы", "Snow tube downhill"),
             rl("Спуск на ватрушке: ёлки, снеговики, лыжники, трамплины и смешные падения.", "A snow tube ride: trees, snowmen, skiers, jumps and funny crashes."), t1),
        test(2, "2-gta", "monitors", m((2, "открытый мир", "open world")), rl("Своя GTA", "Our own GTA"),
             rl("Город, угон машины, погоня, полиция и миссия с одного промпта.", "A city, carjacking, a chase, police and a mission from one prompt."), t2),
        test(3, "3-bots", "terminal", m((3, "код против кода", "code vs code")), rl("Битва ботов: снежки", "Bot battle: snowballs"),
             rl("Каждая модель написала ИИ для трёх снеговиков, дальше боты дерутся друг с другом. Бой играется прямо в браузере.",
                "Each model wrote the AI for three snowmen, then the bots fight each other. The match runs in your browser."), t3, h2h),
        test(4, "4-zoo", "poll", m((4, "3D-сцена", "3D scene")), rl("Зоопарк инопланетян", "The alien zoo"),
             rl("Обычные звери и инопланетяне, которых модель придумала сама.", "Earth animals and aliens the model invented."), t4),
    ])


def names():
    return {1: rl("Санки", "Snow tube"), 2: rl("Своя GTA", "GTA"), 3: rl("Битва ботов", "Bot battle"), 4: rl("Зоопарк", "Zoo")}


def winner(n):
    return M[WIN[n]]["name"] if WIN[n] else rl("ничья", "draw")


def table():
    nm = names()
    rows = ""
    for n in (1, 2, 3, 4):
        cells = "".join(f'<td class="sep">{mmss(DATA[n][k][0])}</td><td>{pp(DATA[n][k][1])}</td>' for k in "qh")
        rows += f'<tr><th scope="row"><span class="n">0{n}</span>{nm[n]}</th>{cells}<td class="sep sp"><span>{winner(n)}</span>{sp_btn(True)}</td></tr>'
    foot = "".join(f'<td class="sep">{hms(TOTAL[k][0])}</td><td>{pp(TOTAL[k][1])}</td>' for k in "qh")
    sub = f'<th scope="col" class="sep">{rl("Время", "Time")}</th><th scope="col">{rl("Неделя", "Week")}</th>'
    mob = ""
    for k in "qh":
        r = "".join(f'<tr><th scope="row"><span class="n">0{n}</span>{nm[n]}</th><td>{mmss(DATA[n][k][0])}</td><td>{pp(DATA[n][k][1])}</td></tr>' for n in (1, 2, 3, 4))
        mob += f'''<table><thead><tr><th colspan="3" class="g {k}">{M[k]["name"]}</th></tr></thead><tbody>{r}</tbody>
      <tfoot><tr><th scope="row">{rl("Итого", "Total")}</th><td>{hms(TOTAL[k][0])}</td><td>{pp(TOTAL[k][1])}</td></tr></tfoot></table>'''
    return f'''<div class="mtables">{mob}</div><div class="table-wrap wide"><table>
    <thead><tr><th></th><th colspan="2" class="g q sep">{M["q"]["name"]}</th><th colspan="2" class="g h sep">{M["h"]["name"]}</th><th></th></tr>
    <tr><th scope="col">{rl("Тест", "Test")}</th>{sub}{sub}<th scope="col" class="sep">{rl("Победитель", "Winner")}</th></tr></thead>
    <tbody>{rows}</tbody>
    <tfoot><tr><th scope="row">{rl("Итого", "Total")}</th>{foot}<td class="sep sp"><span>0 : 2</span>{sp_btn(True)}</td></tr></tfoot>
  </table></div>'''


def hero():
    tots = "".join(f'''
    <div class="tot" style="--mc:var(--{k})">
      <div class="who">{M[k]["name"]}</div>
      <div class="nums"><div><small>{rl("время", "time")}</small>{hms(TOTAL[k][0])}{bar(TOTAL[k][0], TOTAL["q"][0])}</div><div><small>{rl("лимит за неделю", "weekly limit")}</small>{pp(TOTAL[k][1])}</div></div>
    </div>''' for k in "qh")
    verdict = rl("Санки и битва ботов у Astra, в GTA и зоопарке ничья.", "Snow tube and bot battle go to Astra, GTA and the zoo are draws.")
    return f'''<section class="hero">
  <div class="hero-main">
    <div class="kicker"><span class="n">00</span><i></i>{rl("Дуэль моделей · декабрь 2026", "Model duel · December 2026")}</div>
    <h1 class="duel-h1"><span class="mq">Opus 5.5</span><em>vs</em><span class="mh">Astra 6.3</span></h1>
    <p class="lead">{rl("Моя основная нейросеть против новой Astra. Обе по подписке за $100: Claude Max в Claude Code и ChatGPT Pro в Codex, размышления на максимум. Один промпт на тест для обеих, правок 0. Всё можно открыть и потыкать прямо здесь.",
                         "My main model against the new Astra. Both on a $100 plan: Claude Max in Claude Code and ChatGPT Pro in Codex, reasoning at the maximum. One prompt per test for both, zero fixes. Try every result right here.")}</p>
    <p class="mverdict sp"><span><b style="white-space:nowrap">0:2</b> {verdict} <a href="#numbers">{rl("Замеры", "Numbers")} ↓</a></span>{sp_btn()}</p>
  </div>
  <aside class="duelcard">
    <div class="cap">{rl("Итог четырёх тестов", "Four tests in total")}</div>{tots}
    <div class="verdict sp"><b style="white-space:nowrap">0:2</b><span>{verdict}</span>{sp_btn()}</div>
  </aside>
</section>'''


def page():
    title_ru, title_en = "Claude Opus 5.5 vs GPT-6.3 Astra: четыре теста", "Claude Opus 5.5 vs GPT-6.3 Astra: four tests"
    desc = "Дуэль Claude Opus 5.5 и GPT-6.3 Astra: санки с горы, своя GTA, битва ботов и зоопарк инопланетян. Все игры открываются в браузере."
    foot = rl("Время — от промпта до результата, по логам. Лимит — сколько процентных пунктов прибавилось на счётчиках подписок. Счётчики показывают целые проценты, поэтому «+1» значит от 0 до 2. Модели работали одновременно на разных аккаунтах. У Codex недельный счётчик сам обнулился посреди зоопарка, поэтому его итог — прикидка. У Opus в битве ботов 97:48, из них сама модель работала 14:38, остальное — тренировочные матчи на компьютере. Правок не было ни у одной модели.",
              "Time is from the prompt to the result, from the logs. Limit is how many percentage points the plan counters grew. The counters show whole percents, so “+1” means between 0 and 2. Both models ran at the same time on different accounts. The Codex weekly counter reset itself in the middle of the zoo test, so its total is an estimate. Opus spent 97:48 on the bot battle, of which the model itself worked 14:38; the rest was practice matches on the computer. Neither model got any fixes.")
    links = f'<a href="https://www.youtube.com/@kosti_neuro">YouTube</a> · <a href="https://t.me/kostik_neuro">Telegram</a> · <a href="https://rating.kostya.app">rating.kostya.app</a> · <a href="{REPO}">GitHub</a>'
    return f'''<!doctype html>
<html lang="ru" class="ru" data-title-ru="{title_ru}" data-title-en="{title_en}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title_ru}</title>
<meta name="description" content="{desc}">
<meta property="og:title" content="{title_ru}">
<meta property="og:description" content="{desc}">
<meta property="og:image" content="{SITE}media/1-astra.jpg">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#F4EDE1">
<link rel="icon" href="media/icons/hamster.png">
<script src="assets/lang.js"></script>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Unbounded:wght@800&family=Manrope:wght@500;700;800&display=swap">
<link rel="stylesheet" href="assets/site.css">
{SPOILER}
</head>
<body><main>
<header class="top">
  <a class="brand" href="https://www.youtube.com/@kosti_neuro" target="_blank" rel="noopener">
    <img src="media/icons/hamster.png" alt="">
    <span><b>Ботанутый Костя</b><small>{rl("тесты нейросетей · YouTube", "AI model tests · YouTube")}</small></span>
  </a>
  <nav class="chips">
    <div class="lang" role="group" aria-label="Язык / Language"><button type="button" data-set-lang="ru" aria-pressed="true">RU</button><button type="button" data-set-lang="en" aria-pressed="false">EN</button></div>
    <a class="chip" href="{VIDEO}" target="_blank" rel="noopener">&#9654; {rl("Ролик", "Video")}</a>
    <a class="chip" href="https://t.me/kostik_neuro" target="_blank" rel="noopener"><img src="media/icons/plane.png" alt="">Telegram</a>
    <a class="chip" href="{REPO}" target="_blank" rel="noopener"><img src="media/icons/folder.png" alt="">GitHub</a>
  </nav>
</header>
{hero()}

<section class="section" id="tests">
  <div class="kicker"><span class="n">01-04</span><i></i>{rl("Потыкай сам · лучше с компьютера", "Try it yourself · best on a computer")}</div>
  <h2>{rl("Четыре теста, <em>в браузере</em>", "Four tests, <em>in your browser</em>")}</h2>
  <div class="rows">
{tests()}
  </div>
</section>

<section class="section" id="numbers">
  <div class="kicker"><span class="n">05</span><i></i>{rl("Замеры", "Numbers")}</div>
  <h2>{rl("Время и <em>лимиты</em>", "Time and <em>limits</em>")}</h2>
  {table()}
  <p class="small">{foot}</p>
  <p class="small">{rl('Все модели канала в одной таблице: <a href="https://rating.kostya.app">rating.kostya.app</a>', 'All models of the channel in one table: <a href="https://rating.kostya.app">rating.kostya.app</a>')}</p>
</section>
<section class="tg"><img src="media/icons/plane.png" alt="">
<div><b>@kostik_neuro</b><p>{rl("Новые тесты нейросетей и обсуждения — в Telegram-канале.", "New AI model tests and discussions in my Telegram channel.")}</p></div>
<a class="btn or" href="https://t.me/kostik_neuro" target="_blank" rel="noopener">{rl("Подписаться", "Subscribe")} ↗</a></section>
<footer><span>© Ботанутый Костя · Claude Opus 5.5 vs GPT-6.3 Astra · 12.2026</span><span>{links}</span></footer>
</main>
</body></html>
'''


README = f"""# Claude Opus 5.5 vs GPT-6.3 Astra: snow tube, GTA, bot battle, alien zoo

My main coding model against the new Astra. Both on a $100 plan (Claude Max in Claude Code, ChatGPT Pro in Codex), reasoning at the maximum (Extra High / X High). The same prompt per test for both, zero fixes.

**▶ Play in your browser:** {SITE}
**🎬 Video (Russian):** {VIDEO}
**📊 Model ratings of the channel:** https://rating.kostya.app
**💬 Telegram:** https://t.me/kostik_neuro

> Русский: все игры открываются прямо в браузере по ссылке выше. Промпты в папке [`prompts/`](prompts/).

| # | Test | Claude Opus 5.5 | GPT-6.3 Astra |
|---|---|---|---|
| 1 | Snow tube downhill | [play](1-sled/opus/) | [play](1-sled/astra/) |
| 2 | Our own GTA | [play](2-gta/opus/) | [play](2-gta/astra/) |
| 3 | Snowball bot battle | [Avalanche Orchestra](3-bots/arena/bots/opus.js) · [watch]({ARENA}) | [Cold Snap](3-bots/arena/bots/astra.js) |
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
"""


if __name__ == "__main__":
    copy_games()
    (ROOT / "index.html").write_text(page(), encoding="utf-8", newline="\n")
    (ROOT / "README.md").write_text(README, encoding="utf-8", newline="\n")
    (ROOT / ".nojekyll").write_text("", encoding="utf-8")
    print("пакет собран:", ROOT.name)
