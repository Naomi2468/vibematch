"""Editorial labels, not Spotify audio features. Append only to preserve IDs."""
GROUPS = [
("night nostalgic driving", (.50,.68,.52,.80,.64), """
Blinding Lights|The Weeknd|Synthpop
Nightcall|Kavinsky|Synthwave
A Real Hero|College|Synthwave
夜空中最亮的星|逃跑计划|Mandopop
Running Up That Hill (A Deal With God)|Kate Bush|Art Pop
Midnight|Coldplay|Ambient Pop"""),
("rain lonely sad", (.25,.27,.48,.71,.43), """
雨下一整晚|周杰伦|Mandopop
下雨天|南拳妈妈|Mandopop
No Surprises|Radiohead|Alternative
The Scientist|Coldplay|Piano Rock
Scott Street|Phoebe Bridgers|Indie Folk
Rainy Days|V|R&B"""),
("romantic warmth calm", (.73,.36,.93,.54,.38), """
小幸运|田馥甄|Mandopop
特别的人|方大同|R&B
Lover|Taylor Swift|Pop
La Vie En Rose|Édith Piaf|Chanson
Can't Help Falling in Love|Elvis Presley|Ballad
Nothing|Bruno Major|Soul"""),
("focused calm peaceful", (.56,.37,.38,.19,.31), """
Avril 14th|Aphex Twin|Ambient
Una Mattina|Ludovico Einaudi|Piano
Day One|Hans Zimmer|Soundtrack
Near Light|Ólafur Arnalds|Neo-Classical
Aruarian Dance|Nujabes|Instrumental Hip Hop
Kiara|Bonobo|Downtempo"""),
("running energetic", (.72,.94,.43,.27,.87), """
Stronger|Kanye West|Hip Hop
Titanium|David Guetta|EDM
Can't Hold Us|Macklemore & Ryan Lewis|Hip Hop
Believer|Imagine Dragons|Rock
The Nights|Avicii|Progressive House
倔强|五月天|Mandorock"""),
("dance joy party", (.87,.89,.60,.31,.76), """
Levitating|Dua Lipa|Disco Pop
One More Time|Daft Punk|House
Dynamite|BTS|K-Pop
怪美的|蔡依林|Mandopop
Break My Soul|Beyoncé|House
Super Shy|NewJeans|K-Pop"""),
("nostalgic bittersweet", (.44,.39,.69,.94,.47), """
晴天|周杰伦|Mandopop
后来|刘若英|Mandopop
那些年|胡夏|Soundtrack
1979|The Smashing Pumpkins|Alternative
Dreams|Fleetwood Mac|Soft Rock
Somewhere Only We Know|Keane|Piano Rock"""),
("sad bittersweet lonely", (.17,.25,.39,.62,.60), """
Someone Like You|Adele|Soul
说散就散|袁娅维|Mandopop
All I Want|Kodaline|Indie Rock
when the party's over|Billie Eilish|Alternative
好久不见|陈奕迅|Mandopop
Fourth of July|Sufjan Stevens|Indie Folk"""),
("hopeful healing", (.82,.55,.81,.39,.45), """
Here Comes The Sun|The Beatles|Pop Rock
稻香|周杰伦|Mandopop
Better Together|Jack Johnson|Acoustic
Rainbow|Kacey Musgraves|Country
Unwritten|Natasha Bedingfield|Pop
平凡之路|朴树|Folk Rock"""),
("happy joy sunny", (.94,.76,.79,.39,.55), """
Walking on Sunshine|Katrina & The Waves|Pop Rock
Lovely Day|Bill Withers|Soul
Sunday Best|Surfaces|Pop
小酒窝|林俊杰|Mandopop
Happy|Pharrell Williams|Funk
Good as Hell|Lizzo|Pop"""),
("angry anxious", (.16,.91,.19,.28,.94), """
Killing In The Name|Rage Against The Machine|Rap Metal
Misery Business|Paramore|Pop Punk
Given Up|Linkin Park|Alternative Metal
Bulls on Parade|Rage Against The Machine|Rap Metal
Break Stuff|Limp Bizkit|Nu Metal
Basket Case|Green Day|Punk Rock"""),
("tired peaceful calm sleep", (.44,.13,.52,.36,.18), """
Weightless|Marconi Union|Ambient
River Flows in You|Yiruma|Piano
One Summer’s Day|Joe Hisaishi|Soundtrack
Flight from the City|Jóhann Jóhannsson|Neo-Classical
海底|一支榴莲|Mandopop
Saman|Ólafur Arnalds|Piano"""),
("bored calm", (.51,.38,.60,.37,.30), """
Coffee|beabadoobee|Bedroom Pop
Loving Is Easy|Rex Orange County|Indie Pop
Show Me How|Men I Trust|Dream Pop
旅行的意义|陈绮贞|Mandopop
Friday Morning|Khruangbin|Instrumental
Chamber of Reflection|Mac DeMarco|Psychedelic Pop"""),
("night romantic bittersweet", (.48,.44,.76,.72,.49), """
慢慢喜欢你|莫文蔚|Mandopop
夜曲|周杰伦|Mandopop
Every Summertime|NIKI|R&B
After Dark|Mr.Kitty|Synthwave
Sweet|Cigarettes After Sex|Dream Pop
City of Stars|Ryan Gosling|Soundtrack"""),
]

def expand(tracks):
    dims = ("valence", "energy", "warmth", "nostalgia", "intensity")
    for tags, vector, rows in GROUPS:
        for row in rows.strip().splitlines():
            title, artist, genre = row.split("|")
            tracks.append(dict(id=len(tracks)+1, title=title, artist=artist, genre=genre,
                               tags=tags.split(), **dict(zip(dims, vector))))
