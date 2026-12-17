# -*- coding: utf-8 -*-
"""컨텐츠 안내 › 보스레이드 — 보스별 정보 쪽 데이터(bosses.js) 생성기. 1124 마스터:
"각 보스레이드마다 정보페이지 구성 … 누르면 해당 몬스터의 외형, 컨셉샷, 보유스킬(패턴), 획득가능한 아이템"

글·수치를 손으로 적지 않는다 — 전부 게임 쪽 원본에서 뽑는다:
  보스 순서·이름·특징·레벨 = ../../updates/roadmap.js party_raid (OBT_PLAN_2026-11-01, 이미 공개된 글 17개 언어)
  서리늑대 패턴·규칙·아이템 이름 = 게임 언어팩 Player/Assets/Resources/Localization/l10n_*.json (fwb.boss.* 등)
  단계별 배율·브레스 = CombatSimulator.cs Fw* 상수 / 보상 = lambda_boss_raid.py FW_REWARD·BOSS_DROPS·FW_STAGES
  (권위 문서 = Player/Docs/BOSSRAID_REWARD_TABLE.md)
이 쪽에만 있는 칸 제목(외형·컨셉 아트 등) = 아래 LABELS(17개 언어).
실행: python _gen_bosses.py  (게임 수치·글이 바뀌면 다시 돌린다)
"""
import io, json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..', '..', '..'))          # D:\Unity\Player
L10N = os.path.join(ROOT, 'Player', 'Assets', 'Resources', 'Localization')
LANGS = ['ko', 'en', 'ja', 'zh-Hans', 'zh-Hant', 'de', 'fr', 'es', 'it', 'pt', 'pl', 'ru', 'tr', 'vi', 'id', 'th', 'ar']

# 보스 id(주소) — roadmap party_raid 줄 순서 그대로
IDS = ['frost-wolf', 'ruby-phoenix', 'network-system', 'world-serpent', 'world-tree-guardian', 'dimension-shard',
       'titan-trace', 'eclipse-servant', 'angel', 'thunder-sword-god', 'transcendent', 'savior-778',
       'dimension-manifest', 'eclipse-system', 'dimension-elevator']

LABELS = {
 'list':    {'ko':'보스 목록','en':'Bosses','ja':'ボス一覧','zh-Hans':'首领列表','zh-Hant':'首領列表','de':'Bosse','fr':'Boss','es':'Jefes','it':'Boss','pt':'Chefes','pl':'Bossowie','ru':'Боссы','tr':'Bosslar','vi':'Danh sách boss','id':'Daftar Bos','th':'รายชื่อบอส','ar':'الزعماء'},
 'look':    {'ko':'외형','en':'Appearance','ja':'外見','zh-Hans':'外形','zh-Hant':'外形','de':'Aussehen','fr':'Apparence','es':'Apariencia','it':'Aspetto','pt':'Aparência','pl':'Wygląd','ru':'Внешний вид','tr':'Görünüm','vi':'Ngoại hình','id':'Penampilan','th':'รูปลักษณ์','ar':'المظهر'},
 'concept': {'ko':'컨셉 아트','en':'Concept Art','ja':'コンセプトアート','zh-Hans':'概念图','zh-Hant':'概念圖','de':'Konzeptgrafik','fr':'Illustration conceptuelle','es':'Arte conceptual','it':'Concept art','pt':'Arte conceitual','pl':'Grafika koncepcyjna','ru':'Концепт-арт','tr':'Konsept Çizimi','vi':'Tranh ý tưởng','id':'Seni Konsep','th':'ภาพคอนเซปต์','ar':'الرسم التصوري'},
 'skills':  {'ko':'보유 스킬 (패턴)','en':'Skills (Patterns)','ja':'保有スキル（パターン）','zh-Hans':'持有技能（模式）','zh-Hant':'持有技能（模式）','de':'Fähigkeiten (Muster)','fr':'Compétences (schémas)','es':'Habilidades (patrones)','it':'Abilità (schemi)','pt':'Habilidades (padrões)','pl':'Umiejętności (wzorce)','ru':'Навыки (паттерны)','tr':'Beceriler (Düzenler)','vi':'Kỹ năng (mẫu đòn)','id':'Skill (Pola)','th':'สกิล (แพตเทิร์น)','ar':'المهارات (الأنماط)'},
 'items':   {'ko':'획득 가능 아이템','en':'Obtainable Items','ja':'入手可能アイテム','zh-Hans':'可获得道具','zh-Hant':'可獲得道具','de':'Erhältliche Gegenstände','fr':'Objets à obtenir','es':'Objetos obtenibles','it':'Oggetti ottenibili','pt':'Itens obteníveis','pl':'Przedmioty do zdobycia','ru':'Доступные предметы','tr':'Elde Edilebilir Eşyalar','vi':'Vật phẩm có thể nhận','id':'Item yang Bisa Didapat','th':'ไอเทมที่ได้รับ','ar':'العناصر المتاحة'},
 'open':    {'ko':'진행 중','en':'Open','ja':'開催中','zh-Hans':'开放中','zh-Hant':'開放中','de':'Geöffnet','fr':'Ouvert','es':'Abierto','it':'Aperto','pt':'Aberto','pl':'Otwarte','ru':'Открыто','tr':'Açık','vi':'Đang mở','id':'Dibuka','th':'เปิดอยู่','ar':'مفتوح'},
 'tba':     {'ko':'업데이트와 함께 공개됩니다.','en':'To be revealed with the update.','ja':'アップデートとともに公開されます。','zh-Hans':'将随更新一同公开。','zh-Hant':'將隨更新一同公開。','de':'Wird mit dem Update enthüllt.','fr':'Sera dévoilé avec la mise à jour.','es':'Se revelará con la actualización.','it':'Sarà svelato con l\'aggiornamento.','pt':'Será revelado com a atualização.','pl':'Zostanie ujawnione wraz z aktualizacją.','ru':'Будет раскрыто вместе с обновлением.','tr':'Güncellemeyle birlikte açıklanacak.','vi':'Sẽ được công bố cùng bản cập nhật.','id':'Akan diungkap bersama pembaruan.','th':'จะเปิดเผยพร้อมการอัปเดต','ar':'سيُكشف عنه مع التحديث.'},
 'raid':    {'ko':'보스레이드','en':'Boss Raid','ja':'ボスレイド','zh-Hans':'首领突袭','zh-Hant':'首領突襲','de':'Boss-Raid','fr':'Raid de boss','es':'Incursión de jefe','it':'Raid del boss','pt':'Raide de chefe','pl':'Rajd na bossa','ru':'Рейд на босса','tr':'Boss Baskını','vi':'Raid trùm','id':'Raid Bos','th':'บอสเรด','ar':'غارة الزعيم'},
}

def die(m): sys.exit('[_gen_bosses] ' + m)
def read(p):
    with io.open(p, encoding='utf-8-sig') as f: return f.read()

# ── 1) 순서·이름·특징·레벨: roadmap.js party_raid ──
rm = read(os.path.join(HERE, '..', '..', 'updates', 'roadmap.js'))
rm = json.loads(rm[rm.index('{'):rm.rindex('}') + 1])
pr = [x for x in rm['items'] if x['id'] == 'party_raid'][0]['text']
LINE = re.compile(r'^(.*?)(?:\s+—\s+(.*?))?(?:\s*\(([^()]*)\))?$')
bosses = [{'id': i, 'name': {}, 'trait': {}, 'lv': ''} for i in IDS]
for lang in LANGS:
    lines = [x for x in pr[lang].split('\n\n', 1)[1].split('\n') if x.strip()]
    if len(lines) != len(IDS): die('roadmap party_raid %s: %d줄 (기대 %d)' % (lang, len(lines), len(IDS)))
    for b, ln in zip(bosses, lines):
        m = LINE.match(ln.strip())
        b['name'][lang] = m.group(1).strip()
        if m.group(2): b['trait'][lang] = m.group(2).strip()
        if lang == 'ko' and m.group(3): b['lv'] = m.group(3).strip()
for b in bosses:                                   # 특징은 17개 언어 전부 있을 때만(일부 언어는 이름에 합쳐 번역됨 — 홍옥새)
    if len(b['trait']) != len(LANGS): b['trait'] = {}

# ── 2) 언어팩 ──
pack = {}
for lang in LANGS:
    d = json.loads(read(os.path.join(L10N, 'l10n_%s.json' % lang)))
    pack[lang] = dict(zip(d['keys'], d['values']))
def L(key):
    o = {}
    for lang in LANGS:
        v = pack[lang].get(key)
        if not v: die('언어팩 %s 에 %s 없음' % (lang, key))
        o[lang] = v
    return o

# ── 3) 서리늑대 수치: 엔진·서버 소스 ──
cs = read(os.path.join(ROOT, 'Player', 'Assets', 'Scripts', 'Combat', 'CombatSimulator.cs'))
def arr(name):
    m = re.search(r'\b%s\s*=\s*\{([^}]*)\}' % name, cs)
    if not m: die('CombatSimulator.%s 못 찾음' % name)
    return [float(x.strip().rstrip('f')) for x in m.group(1).split(',')]
sv = read(os.path.join(ROOT, 'Serverless', 'lambda_boss_raid.py'))
stages = eval(re.search(r'^FW_STAGES\s*=\s*(\{[^}]*\})', sv, re.M).group(1))
reward = eval(re.search(r'^FW_REWARD\s*=\s*(\{[^}]*\})', sv, re.M).group(1))
daily = int(re.search(r'^FW_CRY_DAILY\s*=\s*(\d+)', sv, re.M).group(1))
drops = eval(re.search(r'"MON_FROST_WOLF":\s*(\[.*?\]),\n', sv, re.S).group(1))
hp, atk, br, fz = arr('FwRaidHpMul'), arr('FwRaidAtkMul'), arr('FwBreathPct'), arr('FwBreathFreezes')
num = lambda x: int(x) if float(x) == int(x) else x

fw = bosses[0]
fw.update({
    'open': True,
    'face': '../../frostwolf.png',                       # 지구본 오슬로 얼굴(1028)
    'look': 'img/frost-wolf_look.png',
    'concept': 'img/frost-wolf_concept.jpg',
    'where': L('bossraid.fw.cell_loc'),
    'rule': L('fwb.rule'),
    'stageLabel': {k: v.split('\n')[0] for k, v in L('fwb.stage').items()},
    'stats': L('fwb.boss.stats'),
    'rewardLine': L('fwb.reward'),
    'stages': [{'lv': stages[s], 'hp': num(hp[s - 1]), 'atk': num(atk[s - 1]), 'breath': num(br[s - 1]), 'freeze': num(fz[s - 1]),
                'exp': reward[s][0], 'gold': reward[s][1], 'crystal': reward[s][2]} for s in sorted(stages)],
    'daily': daily,
    # 패턴: 게임 '보스 정보' 창과 같은 줄·같은 등장 단계(FrostWolfCampBoardView.FillBossInfo)
    'patterns': [{'icon': 'img/pat_%s.png' % k, 'from': f, 'text': L('fwb.boss.p_' + k)} for k, f in
                 [('basic', 1), ('breath', 1), ('claw', 2), ('icebreak', 3), ('spike', 4), ('hunger', 5), ('enrage', 1)]],
    'drops': [{'icon': '../../items/%s.png' % d['id'], 'name': L('item.name.' + d['id']), 'pct': ('%g' % (d['prob'] * 100))} for d in drops],
})
ph = bosses[1]
ph.update({'face': 'img/ruby-phoenix_face.png', 'concept': 'img/ruby-phoenix_concept.jpg'})   # 얼굴 = 게임 보스레이드 탭 홍옥새 칸 그림
# 1215 홍옥새 = 1.0.2.27(12-14 게시)로 개방 — '준비중' 을 떼고 게임 캠프 게시판이 보여 주는 것만 싣는다:
#  단계 레벨(PHX_STAGES) · 단계별 승리 보상(PHX_REWARD — 게임과 같은 fwb.reward 줄) · 드랍(BOSS_DROPS MON_RUBY_PHOENIX).
#  배율·패턴은 게임 안에도 보스 정보 창이 없어(FrostWolfCampBoardView — 홍옥새는 숨김) 싣지 않는다.
pstages = eval(re.search(r'^PHX_STAGES\s*=\s*(\{[^}]*\})', sv, re.M).group(1))
preward = eval(re.search(r'^PHX_REWARD\s*=\s*(\{[^}]*\})', sv, re.M).group(1))
pdrops = eval(re.search(r'"MON_RUBY_PHOENIX":\s*(\[.*?\]),\n', sv, re.S).group(1))
def picon(i):                                       # 도감 아이콘(../../items)에 없는 재료는 이 폴더 img/ 것
    return ('../../items/%s.png' if os.path.exists(os.path.join(HERE, '..', '..', 'items', i + '.png')) else 'img/%s.png') % i
ph.update({
    'open': True,
    'stageLabel': fw['stageLabel'],
    'rewardLine': L('fwb.reward'),
    'stages': [{'lv': pstages[s], 'exp': preward[s][0], 'gold': preward[s][1], 'crystal': preward[s][2]} for s in sorted(pstages)],
    'daily': daily,
    'drops': [{'icon': picon(d['id']), 'name': L('item.name.' + d['id']), 'pct': ('%g' % (d['prob'] * 100))} for d in pdrops],
})

# ── 4) 1217 마스터: 홍옥새 패턴(단계 버튼) · 보상 아이템 능력치 ──
#  패턴 수치 = 전투 엔진 CombatSimulator.Phoenix1208.cs 상수(서버 파티 엔진과 같은 소스) · 문구 = _phx_text.py(17개 언어) + 언어팩 패턴 이름
#  장비 능력치 = ItemSO(장비 도감 생성기 tools/gen_globe_item_page.py 와 같은 읽기·같은 +5 배율) · 깃털 교환 = Serverless/tx_ops/phx.py PHX_EXCHANGE
sys.path.insert(0, HERE); sys.path.insert(0, os.path.join(ROOT, 'tools'))
import _phx_text as PT
import gen_globe_item_page as GI
px = read(os.path.join(ROOT, 'Player', 'Assets', 'Scripts', 'Combat', 'CombatSimulator.Phoenix1208.cs'))
def pnum(name):
    m = re.search(r'\b%s\s*=\s*([-\d.]+)f?\b' % name, px)
    if not m: die('CombatSimulator.Phoenix1208.%s 못 찾음' % name)
    v = float(m.group(1)); return int(v) if v == int(v) else v
def parr(name):
    m = re.search(r'\b%s\s*=\s*\{([^}]*)\}' % name, px)
    if not m: die('CombatSimulator.Phoenix1208.%s 못 찾음' % name)
    return [num(float(x.strip().rstrip('f'))) for x in m.group(1).split(',')]
enr = re.search(r'PhxWing\(boss,\s*allies,\s*([\d.]+)f\s*\+\s*([\d.]+)f\s*\*\s*\+\+boss\.phxEnrageHits', px)
if not enr: die('홍옥새 격노 피해식 못 찾음')
e0, e1 = float(enr.group(1)), float(enr.group(2))
rev = re.search(r'phxRevivesLeft\s*=\s*s\s*>=\s*5\s*\?\s*(\d+)\s*:\s*s\s*>=\s*4\s*\?\s*(\d+)', px)
if not rev: die('홍옥새 부활 횟수 못 찾음')
if not re.search(r'phxStage\s*>=\s*2\s*&&.*PhxClawApply', cs): die('잿불 발톱 2단계 조건 못 찾음(CombatSimulator.cs)')
if not re.search(r's\s*>=\s*3\s*&&\s*n\s*%\s*PhxMarkEvery', px): die('낙화 표식 3단계 조건 못 찾음')
K = {'strikeEvery': pnum('PhxStrikeEvery'), 'strikeCoeff': num(pnum('PhxStrikeCoeff') * 100), 'wingEvery': pnum('PhxWingEvery'), 'wingRev': pnum('PhxWingEveryAfterRevive'),
     'step': pnum('PhxWingStepPct'), 'max': pnum('PhxWingMaxPct'), 'emberMax': pnum('PhxEmberMax'), 'emberDot': pnum('PhxEmberDotPct'), 'healCut': pnum('PhxEmberHealCutPct'),
     'pulseAdd': pnum('PhxPulsePartyAdd'), 'scorchEvery': pnum('PhxScorchEvery'), 'scorchMax': pnum('PhxScorchMax'), 'scorchPct': pnum('PhxScorchPct'),
     'markEvery': pnum('PhxMarkEvery'), 'markPct': pnum('PhxMarkPct'), 'splash': pnum('PhxMarkSplashPct'), 'coreHp': pnum('PhxCoreHpPct'), 'coreTurns': pnum('PhxCoreTurns'),
     'revHp': pnum('PhxReviveHpPct'), 'revBlast': pnum('PhxReviveBlastPct'), 'revEmber': pnum('PhxReviveEmber'), 'airEvery': pnum('PhxAirEvery'), 'airTurns': pnum('PhxAirTurns'),
     'rainN': pnum('PhxRainTargets'), 'rainPct': pnum('PhxRainPct'), 'rainEmber': pnum('PhxRainEmber'), 'enrageActs': pnum('PhxEnrageActs'), 'enrageRound': pnum('PhxEnrageRound'),
     'e1': num(e0 + e1), 'e2': num(e0 + 2 * e1), 'e3': num(e0 + 3 * e1)}
if pnum('PhxAirStage') != 5: die('재앙의 비상 단계가 5가 아님 — _phx_text 의 단계 표기를 고칠 것')
phmul, pamul, pwing, pwe, ppul, ppe = parr('PhxHpMul'), parr('PhxAtkMul'), parr('PhxWingPct'), parr('PhxWingEmber'), parr('PhxPulsePct'), parr('PhxPulseEmber')
def pname(src, lang):
    if src == 'ember': return PT.EMBER[lang]
    kind, key = src.split(':', 1)
    if kind == 'l10n': return L(key)[lang]
    if kind == 'colon': return re.split(r'\s*[:：]', L(key)[lang], 1)[0].strip()
    if kind == 'pair': a, b = key.split(','); return L(a)[lang] + ' → ' + L(b)[lang]
    die('패턴 이름 출처 모름: ' + src)
def pfill(t, lang):
    t = t.replace('[ember]', PT.EMBER[lang])
    t = re.sub(r'\[(\w+)\]', lambda m: str(K[m.group(1)]) if m.group(1) in K else die('상수 없음: ' + m.group(1)), t)
    return t
pats = []
for key, frm, src, args, tx in PT.PATTERNS:
    if set(tx) != set(LANGS): die('홍옥새 패턴 %s 문구 언어 %d개' % (key, len(tx)))
    text = {}
    for lang in LANGS:
        cond, eff = tx[lang]
        text[lang] = pname(src, lang) + ('(%s)' % pfill(cond, lang) if cond else '') + ': ' + pfill(eff, lang)
    pats.append({'from': frm, 'text': text, 'args': args})
ph['patterns'] = pats
ph['stats'] = L('fwb.boss.stats')                  # 보스 공통(상태이상 저항 50% · 지속 -60% · 인원별 체력) = ApplyPhxRaid 와 같은 값
if not re.search(r'statusResistPct\s*=\s*50f;\s*boss\.statusDurReducePct\s*=\s*60f', px): die('홍옥새 보스 공통 저항값이 서리늑대 문구(50% · -60%)와 다름')
for i, st in enumerate(ph['stages']):
    s_ = i + 1
    st.update({'hp': phmul[i], 'atk': pamul[i], 'wing': pwing[i], 'wingEmber': pwe[i], 'pulse': ppul[i], 'pulseEmber': ppe[i],
               'revives': int(rev.group(1)) if s_ >= 5 else int(rev.group(2)) if s_ >= 4 else 0})

# 보상 아이템 능력치(서리늑대·홍옥새 공통)
so = GI.read_itemso()
tiers = json.loads(read(os.path.join(ROOT, 'Player', 'Assets', 'Resources', 'item_tiers.json'))); tier_of = dict(zip(tiers['ids'], tiers['tiers']))
M5 = 1 + GI.RULES['enh_cum_pct'][-1] / 100
EPIC = {'EQ_WEAPON_601', 'ACC_NECK_601'}            # gen_globe_item_page.tier_label 과 같은 규칙(홍옥새 장비 = E1)
used_stats = set()
def gear(i):
    it = so.get(i)
    if not it: return None
    st = {k: v for k, v in it['stats'].items() if v and k not in ('enhanceFlatOnly', 'power')}
    slot = it['dir'] if it['dir'] != 'AUXILIARY' else next(k for k in ('NECK', 'CLOAK', 'RING', 'EAR', 'ARTIFACT') if '_%s_' % k in i)
    mains = [[k, num(v), num(round(v * M5, 1))] for k, v in st.items() if k in GI.FLAT]
    subs = [[k, num(v)] for k, v in st.items() if k not in GI.FLAT]
    used_stats.update(st)
    return {'slot': L(GI.SLOT_KEY[slot]), 'tier': 'E1' if i in EPIC else 'T%d' % tier_of[i], 'mains': mains, 'subs': subs}
for b_ in (fw, ph):
    for d in b_['drops']:
        iid = re.search(r'([A-Z0-9_]+)\.png$', d['icon']).group(1)
        g_ = gear(iid)
        if g_: d['gear'] = g_
idx = {r[1]: r for r in __import__('csv').reader(io.open(os.path.join(ROOT, 'Player', 'Docs', 'Index', '01_release_skills.csv'), encoding='utf-8-sig'))}
phx_src = read(os.path.join(ROOT, 'Serverless', 'tx_ops', 'phx.py'))
exch = eval(re.search(r'^PHX_EXCHANGE\s*=\s*(\{.*?\n\})', phx_src, re.M | re.S).group(1))
core = eval(re.search(r'^PHX_CORE_DROP\s*=\s*(\{.*\})', sv, re.M).group(1))
for d in ph['drops']:
    if d['icon'].endswith('CS_RUBY_PHOENIX_FEATHER.png'):
        rows = []
        for sid, (fe, co) in exch.items():
            if sid not in idx: die('깃털 교환 스킬 %s 가 출시 인덱스에 없음' % sid)
            rows.append({'grade': idx[sid][3], 'skill': L('skill.%s.name' % sid), 'feather': fe, 'core': co})
        d['exch'] = {'title': L('dexui.src.exchange'), 'rows': rows, 'feather': L('item.name.CS_RUBY_PHOENIX_FEATHER'), 'core': L('item.name.CS_RUBY_PHOENIX_CORE')}
if not os.path.exists(os.path.join(HERE, 'img', core['id'] + '.png')):   # 핵 조각 아이콘 = 게임 아이템 아이콘(PackAssets/ItemIcons)을 96px 로
    from PIL import Image
    Image.open(os.path.join(ROOT, 'Player', 'Assets', 'PackAssets', 'ItemIcons', core['id'] + '.png')).convert('RGBA').resize((96, 96), Image.LANCZOS).save(os.path.join(HERE, 'img', core['id'] + '.png'))
ph['drops'].append({'icon': picon(core['id']), 'name': L('item.name.' + core['id']),
                    'stagePct': [[s_, '%g' % (p_ * 100)] for s_, p_ in sorted(core['prob'].items())]})
stat_lbl = {k: {lang: GI.strip_label(pack[lang].get(GI.STAT_KEY[k]) or pack['en'][GI.STAT_KEY[k]]) for lang in LANGS} for k in sorted(used_stats) if k in GI.STAT_KEY}
if set(stat_lbl) != used_stats: die('능력치 이름 없음: %s' % (used_stats - set(stat_lbl)))

# 1218 마스터 "창염룡도 월드레이드에 준비중으로 얼굴 띄워놔라": 월드레이드 칸(준비중) — 이름 = 게임 언어팩 wr2.title·wr2.boss_name(17개 언어).
#  그림 = 1210 모델 화면(Feedback/worldraid2_model_1210/after_model/01_model_front.png)을 잘라 img/ 에 둔 것(얼굴 192px · 카드 680×380).
world_raid = [{'id': 'spearflame-dragon', 'name': L('wr2.boss_name'), 'open': False,
               'face': 'img/spearflame-dragon_face.png', 'art': 'img/spearflame-dragon.jpg'}]
for w_ in world_raid:
    for k_ in ('face', 'art'):
        if not os.path.exists(os.path.join(HERE, w_[k_])): die('월드레이드 그림 없음: ' + w_[k_])
out = {'langs': LANGS, 'labels': dict(LABELS, soon=L('bossraid.fw.soon'), stat=stat_lbl, pct=sorted(GI.PCT), worldRaid=L('wr2.title')),
       'bosses': bosses, 'worldRaid': world_raid}
with io.open(os.path.join(HERE, 'bosses.js'), 'w', encoding='utf-8', newline='\n') as f:
    f.write('/* 생성 파일 — _gen_bosses.py 로 만든다. 손으로 고치지 않는다. */\nwindow.BOSS_RAID = ')
    f.write(json.dumps(out, ensure_ascii=False, separators=(',', ':')))
    f.write(';\n')
print('bosses.js: 보스 %d종, 언어 %d개' % (len(bosses), len(LANGS)))
