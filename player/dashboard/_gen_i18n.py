# -*- coding: utf-8 -*-
"""
/player/dashboard/ 화면 문구 생성기 → dash_i18n.js (17개 언어).
  python _gen_i18n.py
게임에 이미 있는 낱말(골드·크리스탈·티어·보스 이름·출석 선물 등)은 게임 언어팩(Player/Assets/Resources/Localization/l10n_<언어>.json)에서
그대로 가져온다(GAME) — 게임과 웹의 낱말이 어긋나지 않게. 웹에만 있는 문장은 아래 HAND 에 17개 언어로 직접 적는다.
레벨·전투력·등급·길드·로그인 단추·오류 문구는 ../globe/me/me_i18n.js 의 것을 페이지가 같이 읽어 쓴다(여기서 만들지 않는다).
"""
import json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
PACK = os.path.join(HERE, "..", "..", "..", "Player", "Assets", "Resources", "Localization")
LANGS = ['ko', 'en', 'ja', 'zh-Hans', 'zh-Hant', 'de', 'fr', 'es', 'it', 'pt', 'pl', 'ru', 'tr', 'vi', 'id', 'th', 'ar']

# 화면 키 → 게임 언어팩 키
GAME = {
    "gold": "ui.gold", "crystal": "ui.crystal", "maseok": "ui.maseok", "dex": "ui.dex", "assets": "system_shop.020",
    "pvp": "pvp.title", "tier_bronze": "pvp.tier.bronze", "tier_silver": "pvp.tier.silver", "tier_gold": "pvp.tier.gold",
    "tier_platinum": "pvp.tier.platinum", "tier_diamond": "pvp.tier.diamond", "tier_master": "pvp.tier.master",
    "record": "pvp.record", "score": "pvp.rank.col_score",
    "bossRaid": "raid.tab.bossraid", "boss_frostwolf": "monster.name.MON_FROST_WOLF", "boss_rubyPhoenix": "monster.name.MON_RUBY_PHOENIX",
    "stage": "pv.pass.step", "noRecord": "infinite_gate.009",
    "attendance": "attendance.001", "claimed": "attendance.008", "unclaimed": "mailbox_view.005", "streak": "attendance.009", "today": "logingift.today",
    "mail": "scene.134",
    "gift_w7": "logingift.board_title", "gift_t5": "logingift.t5_title", "gift_t10": "logingift.t10_title", "day": "logingift.day",
    "membership": "system_shop.021", "hunterPass": "pv.pass.title", "constellation": "probability.constellation_tab",
    "owned": "batch0830c.008", "notOwned": "avatar.not_owned",
    "monsters": "scene.080", "skills": "probability.018", "kills": "stats.014", "exp": "result.approved.exp", "none": "guild.details.none",
}

# 웹에만 있는 문장 — 17개 언어
HAND = {
    "title": {'ko': '내 계정', 'en': 'My Account', 'ja': 'マイアカウント', 'zh-Hans': '我的账号', 'zh-Hant': '我的帳號', 'de': 'Mein Konto', 'fr': 'Mon compte',
              'es': 'Mi cuenta', 'it': 'Il mio account', 'pt': 'Minha conta', 'pl': 'Moje konto', 'ru': 'Мой аккаунт', 'tr': 'Hesabım', 'vi': 'Tài khoản của tôi',
              'id': 'Akun Saya', 'th': 'บัญชีของฉัน', 'ar': 'حسابي'},
    "loginDesc": {
        'ko': '게임에서 쓰는 Google 계정으로 로그인하면 내 계정 정보를 볼 수 있습니다.',
        'en': 'Sign in with the Google account you use in the game to view your account.',
        'ja': 'ゲームで使っているGoogleアカウントでログインすると、自分のアカウント情報を確認できます。',
        'zh-Hans': '使用游戏中绑定的 Google 账号登录，即可查看自己的账号信息。',
        'zh-Hant': '使用遊戲中綁定的 Google 帳號登入，即可查看自己的帳號資訊。',
        'de': 'Melde dich mit dem Google-Konto an, das du im Spiel verwendest, um dein Konto einzusehen.',
        'fr': 'Connectez-vous avec le compte Google utilisé dans le jeu pour consulter votre compte.',
        'es': 'Inicia sesión con la cuenta de Google que usas en el juego para ver tu cuenta.',
        'it': 'Accedi con l’account Google che usi nel gioco per vedere il tuo account.',
        'pt': 'Entre com a conta Google que você usa no jogo para ver sua conta.',
        'pl': 'Zaloguj się kontem Google używanym w grze, aby zobaczyć swoje konto.',
        'ru': 'Войдите через аккаунт Google, который используете в игре, чтобы посмотреть данные своего аккаунта.',
        'tr': 'Hesap bilgilerini görmek için oyunda kullandığın Google hesabıyla giriş yap.',
        'vi': 'Đăng nhập bằng tài khoản Google bạn dùng trong game để xem thông tin tài khoản.',
        'id': 'Masuk dengan akun Google yang kamu pakai di game untuk melihat akunmu.',
        'th': 'เข้าสู่ระบบด้วยบัญชี Google ที่ใช้ในเกมเพื่อดูข้อมูลบัญชีของคุณ',
        'ar': 'سجّل الدخول بحساب Google الذي تستخدمه في اللعبة لعرض معلومات حسابك.'},
    "guestNote": {
        'ko': '게스트 계정은 게임 안에서 Google 계정을 연동한 뒤 이용할 수 있습니다. Apple 계정 로그인은 준비 중입니다.',
        'en': 'Guest accounts can be used here after linking a Google account inside the game. Sign-in with Apple is not available yet.',
        'ja': 'ゲストアカウントは、ゲーム内でGoogleアカウントを連携するとご利用いただけます。Appleアカウントでのログインは準備中です。',
        'zh-Hans': '游客账号需先在游戏内绑定 Google 账号后才能使用。Apple 账号登录正在准备中。',
        'zh-Hant': '訪客帳號需先在遊戲內綁定 Google 帳號後才能使用。Apple 帳號登入正在準備中。',
        'de': 'Gastkonten können hier genutzt werden, nachdem im Spiel ein Google-Konto verknüpft wurde. Die Anmeldung mit Apple ist noch nicht verfügbar.',
        'fr': 'Les comptes invités sont utilisables ici après avoir lié un compte Google dans le jeu. La connexion avec Apple n’est pas encore disponible.',
        'es': 'Las cuentas de invitado se pueden usar aquí tras vincular una cuenta de Google dentro del juego. El inicio de sesión con Apple aún no está disponible.',
        'it': 'Gli account ospite si possono usare qui dopo aver collegato un account Google nel gioco. L’accesso con Apple non è ancora disponibile.',
        'pt': 'Contas de convidado podem ser usadas aqui depois de vincular uma conta Google dentro do jogo. O login com Apple ainda não está disponível.',
        'pl': 'Z konta gościa można tu korzystać po połączeniu go z kontem Google w grze. Logowanie przez Apple nie jest jeszcze dostępne.',
        'ru': 'Гостевой аккаунт можно использовать здесь после привязки аккаунта Google в игре. Вход через Apple пока недоступен.',
        'tr': 'Misafir hesaplar, oyun içinde bir Google hesabı bağlandıktan sonra burada kullanılabilir. Apple ile giriş henüz kullanılamıyor.',
        'vi': 'Tài khoản khách có thể dùng tại đây sau khi liên kết tài khoản Google trong game. Đăng nhập bằng Apple chưa được hỗ trợ.',
        'id': 'Akun tamu bisa dipakai di sini setelah menautkan akun Google di dalam game. Masuk dengan Apple belum tersedia.',
        'th': 'บัญชีผู้เยี่ยมชมจะใช้งานที่นี่ได้หลังจากเชื่อมบัญชี Google ภายในเกมแล้ว การเข้าสู่ระบบด้วย Apple ยังไม่เปิดให้บริการ',
        'ar': 'يمكن استخدام حسابات الضيف هنا بعد ربط حساب Google داخل اللعبة. تسجيل الدخول عبر Apple غير متاح بعد.'},
    "errBusy": {
        'ko': '요청이 많습니다. 잠시 후 다시 시도해 주세요.', 'en': 'Too many requests. Please try again shortly.', 'ja': 'リクエストが集中しています。しばらくしてからもう一度お試しください。',
        'zh-Hans': '请求过多，请稍后再试。', 'zh-Hant': '請求過多，請稍後再試。', 'de': 'Zu viele Anfragen. Bitte versuche es gleich noch einmal.',
        'fr': 'Trop de requêtes. Veuillez réessayer dans un instant.', 'es': 'Demasiadas solicitudes. Inténtalo de nuevo en unos instantes.',
        'it': 'Troppe richieste. Riprova tra poco.', 'pt': 'Muitas solicitações. Tente novamente em instantes.', 'pl': 'Zbyt wiele żądań. Spróbuj ponownie za chwilę.',
        'ru': 'Слишком много запросов. Повторите попытку чуть позже.', 'tr': 'Çok fazla istek var. Lütfen biraz sonra tekrar dene.',
        'vi': 'Có quá nhiều yêu cầu. Vui lòng thử lại sau giây lát.', 'id': 'Terlalu banyak permintaan. Coba lagi sebentar lagi.',
        'th': 'มีคำขอมากเกินไป โปรดลองอีกครั้งในอีกสักครู่', 'ar': 'طلبات كثيرة جدًا. يُرجى المحاولة مرة أخرى بعد قليل.'},
    "paid": {'ko': '유료', 'en': 'Paid', 'ja': '有償', 'zh-Hans': '付费', 'zh-Hant': '付費', 'de': 'Gekauft', 'fr': 'Payants', 'es': 'De pago', 'it': 'A pagamento',
             'pt': 'Pagos', 'pl': 'Płatne', 'ru': 'Платные', 'tr': 'Ücretli', 'vi': 'Trả phí', 'id': 'Berbayar', 'th': 'แบบชำระเงิน', 'ar': 'مدفوع'},
    "free": {'ko': '무료', 'en': 'Free', 'ja': '無償', 'zh-Hans': '免费', 'zh-Hant': '免費', 'de': 'Gratis', 'fr': 'Gratuits', 'es': 'Gratis', 'it': 'Gratuiti',
             'pt': 'Grátis', 'pl': 'Darmowe', 'ru': 'Бесплатные', 'tr': 'Ücretsiz', 'vi': 'Miễn phí', 'id': 'Gratis', 'th': 'แบบฟรี', 'ar': 'مجاني'},
    "purchases": {'ko': '최근 결제', 'en': 'Recent purchases', 'ja': '最近の購入', 'zh-Hans': '最近的购买', 'zh-Hant': '最近的購買', 'de': 'Letzte Käufe',
                  'fr': 'Achats récents', 'es': 'Compras recientes', 'it': 'Acquisti recenti', 'pt': 'Compras recentes', 'pl': 'Ostatnie zakupy',
                  'ru': 'Недавние покупки', 'tr': 'Son satın alımlar', 'vi': 'Giao dịch gần đây', 'id': 'Pembelian terbaru', 'th': 'การซื้อล่าสุด', 'ar': 'المشتريات الأخيرة'},
    "purchasesNone": {'ko': '결제 내역이 없습니다.', 'en': 'No purchases yet.', 'ja': '購入履歴はありません。', 'zh-Hans': '暂无购买记录。', 'zh-Hant': '尚無購買紀錄。',
                      'de': 'Noch keine Käufe.', 'fr': 'Aucun achat pour le moment.', 'es': 'Aún no hay compras.', 'it': 'Nessun acquisto.', 'pt': 'Nenhuma compra ainda.',
                      'pl': 'Brak zakupów.', 'ru': 'Покупок пока нет.', 'tr': 'Henüz satın alım yok.', 'vi': 'Chưa có giao dịch nào.', 'id': 'Belum ada pembelian.',
                      'th': 'ยังไม่มีประวัติการซื้อ', 'ar': 'لا توجد مشتريات بعد.'},
    "lastRaid": {'ko': '최근 전투 보상', 'en': 'Latest battle rewards', 'ja': '直近の戦闘報酬', 'zh-Hans': '最近的战斗奖励', 'zh-Hant': '最近的戰鬥獎勵',
                 'de': 'Letzte Kampfbelohnung', 'fr': 'Dernières récompenses de combat', 'es': 'Últimas recompensas de combate', 'it': 'Ultime ricompense di battaglia',
                 'pt': 'Últimas recompensas de batalha', 'pl': 'Ostatnie nagrody za walkę', 'ru': 'Последняя награда за бой', 'tr': 'Son savaş ödülleri',
                 'vi': 'Phần thưởng trận gần nhất', 'id': 'Hadiah pertempuran terakhir', 'th': 'รางวัลการต่อสู้ล่าสุด', 'ar': 'آخر مكافآت المعركة'},
    "items": {'ko': '아이템', 'en': 'Items', 'ja': 'アイテム', 'zh-Hans': '道具', 'zh-Hant': '道具', 'de': 'Gegenstände', 'fr': 'Objets', 'es': 'Objetos', 'it': 'Oggetti',
              'pt': 'Itens', 'pl': 'Przedmioty', 'ru': 'Предметы', 'tr': 'Eşyalar', 'vi': 'Vật phẩm', 'id': 'Item', 'th': 'ไอเทม', 'ar': 'العناصر'},
    "peak": {'ko': '최고 점수', 'en': 'Peak points', 'ja': '最高ポイント', 'zh-Hans': '最高分', 'zh-Hant': '最高分', 'de': 'Höchstpunktzahl', 'fr': 'Record de points',
             'es': 'Puntuación máxima', 'it': 'Punteggio massimo', 'pt': 'Pontuação máxima', 'pl': 'Najwyższy wynik', 'ru': 'Лучший результат', 'tr': 'En yüksek puan',
             'vi': 'Điểm cao nhất', 'id': 'Poin tertinggi', 'th': 'คะแนนสูงสุด', 'ar': 'أعلى نقاط'},
    "joined": {'ko': '가입일', 'en': 'Joined', 'ja': '登録日', 'zh-Hans': '注册日期', 'zh-Hant': '註冊日期', 'de': 'Beigetreten', 'fr': 'Inscription', 'es': 'Registro',
               'it': 'Iscrizione', 'pt': 'Cadastro', 'pl': 'Dołączono', 'ru': 'Регистрация', 'tr': 'Kayıt tarihi', 'vi': 'Ngày tham gia', 'id': 'Bergabung',
               'th': 'วันที่สมัคร', 'ar': 'تاريخ الانضمام'},
    "demoNote": {
        'ko': '테스트 서버에 연결된 데모 화면입니다.', 'en': 'This is a demo page connected to the test server.', 'ja': 'テストサーバーに接続されたデモ画面です。',
        'zh-Hans': '这是连接到测试服务器的演示页面。', 'zh-Hant': '這是連接到測試伺服器的示範頁面。', 'de': 'Dies ist eine Demoseite, die mit dem Testserver verbunden ist.',
        'fr': 'Ceci est une page de démonstration connectée au serveur de test.', 'es': 'Esta es una página de demostración conectada al servidor de pruebas.',
        'it': 'Questa è una pagina dimostrativa collegata al server di prova.', 'pt': 'Esta é uma página de demonstração conectada ao servidor de testes.',
        'pl': 'To strona demonstracyjna połączona z serwerem testowym.', 'ru': 'Это демонстрационная страница, подключённая к тестовому серверу.',
        'tr': 'Bu, test sunucusuna bağlı bir demo sayfasıdır.', 'vi': 'Đây là trang thử nghiệm kết nối với máy chủ thử nghiệm.',
        'id': 'Ini adalah halaman demo yang terhubung ke server uji.', 'th': 'นี่คือหน้าสาธิตที่เชื่อมต่อกับเซิร์ฟเวอร์ทดสอบ', 'ar': 'هذه صفحة تجريبية متصلة بخادم الاختبار.'},
}


def main():
    packs = {}
    for lang in LANGS:
        j = json.load(open(os.path.join(PACK, f"l10n_{lang}.json"), encoding="utf-8"))
        packs[lang] = dict(zip(j["keys"], j["values"]))
    T, bad = {}, []
    for k, gk in GAME.items():
        T[k] = {}
        for lang in LANGS:
            v = (packs[lang].get(gk) or "").replace("\n", " ").strip()
            if not v:
                bad.append(f"{k}({gk}) {lang} 없음")
            T[k][lang] = v
    for k, row in HAND.items():
        miss = [l for l in LANGS if not row.get(l)]
        if miss:
            bad.append(f"{k} 빠진 언어 {miss}")
        T[k] = {l: row.get(l, "") for l in LANGS}
    if bad:
        print("실패:", *bad, sep="\n  "); sys.exit(1)
    out = ("/* /player/dashboard/ 화면 문구 17개 언어 — _gen_i18n.py 가 만든 파일(직접 고치지 않는다).\n"
           "   게임 낱말 = 게임 언어팩 그대로, 웹 전용 문장 = 생성기 HAND. {0}·{1} = 게임 언어팩 자리표시자. */\n"
           "window.DASH_I18N = " + json.dumps(T, ensure_ascii=False, indent=0).replace("\n", "") .replace('}, "', '},\n"') + ";\n")
    open(os.path.join(HERE, "dash_i18n.js"), "w", encoding="utf-8", newline="\n").write(out)
    print(f"dash_i18n.js: {len(T)}키 × {len(LANGS)}개 언어")


if __name__ == "__main__":
    main()
