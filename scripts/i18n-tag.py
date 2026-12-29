"""Tags Turkish strings in index.html and studio.html with data-i18n keys and writes the English dictionary to src/i18n-en.ts.
Re-runnable: existing data-i18n attributes are stripped first."""
import re, json

TEXT = [
  # nav / menu
  ("Sağlık", "Health"),
  ("Kesit", "Cross-section"), ("Koleksiyon", "Collection"), ("Galeri", "Gallery"),
  ("Kapaklar", "Covers"), ("İletişim", "Contact"),
  # hero
  ('<span lang="en">TURKISH DELIGHT</span> Serisi', '<span lang="en">TURKISH DELIGHT</span> Series'), ("Renkli Bünye Koleksiyonu", "Colour-Body Collection"),
  ("Rengini sırından değil, <em>kendi bünyesinden</em> alan porselen.", "Porcelain that takes its colour <em>from its own body</em>, not its glaze."),
  ("Koleksiyonu keşfet", "Explore the collection"),
  ("Beş renk.<br />Tek bir ilke.", "Five colours.<br />One principle."),
  ("Kaydır", "Scroll"),
  # eyebrows
  ("02 — Kesit", "02 — Cross-section"), ("04 — Koleksiyon", "04 — Collection"),
  ("05 — Galeri", "05 — Gallery"), ("07 — Malzeme", "07 — Material"),
  ("08 — Kapaklar", "08 — Covers"), ("09 — Hikâye", "09 — Story"), ("10 — İletişim", "10 — Contact"),
  # saglik
  ("Gıdayla temas eden yüzeyde boya yok", "No paint on the surface that touches food"),
  ("Sağlık önce gelir", "Health comes first"),
  ("Sofranıza renk geliyor, <em>boya gelmiyor.</em>", "Colour reaches your table. <em>Paint doesn’t.</em>"),
  ("Renkli tabaklarda renk çoğu zaman yüzeye basılan dijital baskıdan ya da renkli sırdan gelir ve doğrudan yemeğinize temas eder. Porcelity'de renk bünyenin içinde; gıdayla temas eden yüzeyde yalnızca şeffaf sır var.",
   "On coloured plates, the colour usually comes from a digital print or a coloured glaze on the surface, and it touches your food directly. At Porcelity the colour is inside the body; the surface that touches food has nothing but a clear glaze."),
  ("dijital baskı", "digital prints"), ("Gıdayla temas eden yüzeyde baskı katmanı yok.", "No printed layer on the surface that touches food."),
  ("renklendirici sır boyası", "colouring glaze paint"), ("Sırına boya katmadık; sır şeffaf.", "We added no paint to the glaze; the glaze is clear."),
  ("%100", "100%"), ("bünyede renk", "colour in the body"),
  ("Renk porselenin kendi hamurunda, baştan sona.", "The colour is in the porcelain clay itself, all the way through."),
  # manifesto
  ("Tabağınız rengini <em>nereden alıyor?</em>", "Where does your plate get <em>its colour?</em>"),
  ("Sofralarımızı süsleyen canlı renkler ve desenler çoğu zaman yüzeye uygulanan dijital baskı ya da boyalı sırla elde edilir. Porcelity'de renk, doğrudan porselenin kendi bünyesine kazandırılır.",
   "The vivid colours and patterns on our tables are usually achieved with digital prints or painted glazes applied to the surface. At Porcelity, colour is given directly to the body of the porcelain itself."),
  # kesit
  ("Gözünüz rengi görür. <em>Peki, içeriğini?</em>", "Your eye sees the colour. <em>But what’s inside?</em>"),
  ("Klasik yöntem", "Conventional method"),
  ("Beyaz bünye, üstünde renkli sır ya da dijital baskı. Renk yalnızca yüzeyde; gıdayla temas eden katmanda.",
   "A white body under a coloured glaze or digital print. The colour lives only on the surface, in the layer that touches your food."),
  ("Renk, porselenin kendi bünyesine kazandırılır. Üstte yalnızca şeffaf sır. Sadece yüzeyi değil, tamamı renkli.",
   "Colour is built into the porcelain body itself, under nothing but a clear glaze. Not just the surface: coloured all the way through."),
  ("Yüzey", "Surface"), ("Bünye", "Body"),
  # mix
  ("Karıştır", "Mix it"), ("03 — Karıştır", "03 — Mix it"),
  ("Rengi hamura <em>siz katın.</em>", "Add the colour <em>yourself.</em>"),
  ("Porcelity'de renk yüzeye sürülmez, hamurun içine karışır. Pigmenti beyaz porselen hamurunun üzerinde gezdirerek kendiniz karıştırın.",
   "At Porcelity, colour isn’t painted onto the surface; it is mixed into the clay. Stir the pigment into the white porcelain clay yourself."),
  ("Karışım", "Mix"), ("Benim yerime karıştır", "Mix it for me"), ("Yeniden karıştır ↺", "Mix again ↺"),
  ("<b>Renk artık bünyede.</b> Karıştırdığınız hamur, baştan sona aynı renkte bir tabağa dönüştü.",
   "<b>The colour is in the body now.</b> The clay you mixed has become a plate that is the same colour all the way through."),
  ("İmleç ya da parmakla karıştırın", "Stir with your cursor or finger"),
  # koleksiyon
  ("Lokumun beş tonundan ilham alan, renkli bünye porselen serisi. Kaydırın; her renk kendi odasında.",
   "A colour-body porcelain series inspired by five shades of Turkish delight. Keep scrolling: each colour has a room of its own."),
  ("Rengini sırından değil, kendi bünyesinden alan porselen.", "Porcelain that takes its colour from its own body, not its glaze."),
  ("Sadece yüzeyi değil, tamamı renkli.", "Not just the surface. Colour all the way through."),
  ("Gözünüz rengi görür. Peki, içeriğini?", "Your eye sees the colour. But what’s inside?"),
  ("Çünkü rengin nereden geldiği, en az nasıl göründüğü kadar önemlidir.", "Because where colour comes from matters as much as how it looks."),
  ("Tabağınıza renk kattık. Sırına boya katmadık.", "We added colour to your plate. Not paint to its glaze."),
  ("Ton", "Shade"), ("Kurutulmuş gül", "Dried rose"), ("Sabah göğü", "Morning sky"), ("Gece meyvesi", "Night fruit"),
  ("Olgun nar", "Ripe pomegranate"), ("Antep fıstığı", "Antep pistachio"), ("Şeffaf sır", "Clear glaze"),
  # galeri
  ("Sofraya <em>yakından</em> bakın.", "Take a <em>closer</em> look."), ("Sürükleyin · Tıklayıp büyütün", "Drag · Click to enlarge"),
  # studio
  ("Formu ve rengi seçin, tabağı çevirip her yönden inceleyin. Beğendiklerinizi sofranıza ya da numune kutunuza ekleyin.",
   "Choose a form and a colour, turn the plate and inspect it from every side. Add what you like to your table or your sample box."),
  ("Tabak", "Plate"), ("Sofram", "My table"), ("Numune", "Samples"),
  ("Temsili görünüm · Renk ve form örneğidir.", "Illustrative view · Shows colour and form."),
  ("Soframa ekle", "Add to my table"), ("Numune kutuma ekle", "Add to sample box"), ("Renkler", "Colours"),
  ("Renk eşleşmeleri", "Colour pairings"), ("Bir uyum seçin, renklerden birini tabağınızda deneyin.", "Pick a pairing and try one of its colours on your plate."),
  ("Sofranız henüz boş. Tabak sekmesinden tabak ekleyin.", "Your table is empty. Add plates from the Plate tab."),
  ("Bu sofra için teklif iste", "Request a quote for this table"), ("Sofrayı temizle", "Clear the table"),
  ("Altı renge kadar seçin, numune talebinizi bize iletin.", "Choose up to six colours and send us your sample request."),
  ("Numune iste", "Request samples"), ("Kutuyu boşalt", "Empty the box"),
  # menu panel
  ("Menü", "Menu"), ("Hikâye", "Story"),
  ("Boyasız yüzey", "Paint-free surface"), ("Renk nereden gelir?", "Where colour comes from"), ("Tabağın içi", "Inside the plate"),
  ("Ebru gibi", "Like ebru marbling"), ("Beş renk", "Five colours"), ("Yakından bakın", "Take a closer look"),
  ("Tabağınızı inceleyin", "Inspect your plate"), ("Seri kapakları", "Series covers"), ("Porsuğun sofrası", "The badger’s table"),
  ("Bize yazın", "Write to us"), ("← Ana sayfa", "← Home"), ("Ana sayfa ↗", "Home ↗"), ("Tabakları inceleyin", "Inspect the plates"), ("Sürükleyin, çevirin", "Drag to turn"),
  # plate sheet
  ("Tabağı incele", "Inspect the plate"),
  ('<span lang="en">TURKISH DELIGHT</span> · Porselen', '<span lang="en">TURKISH DELIGHT</span> · Porcelain'),
  ("Renkli porselen", "Colour-body porcelain"), ("Dijital baskı", "Digital print"), ("Yok", "None"),
  ("Formlar", "Forms"), ("Düz tabak · Derin tabak · Kase", "Dinner plate · Deep plate · Bowl"), ("Üretim", "Made in"),
  ('<span lang="en">Studio</span>’da dene', 'Try it in the <span lang="en">Studio</span>'), ("Diğer renkler", "Other colours"),
  # malzeme
  ("Hamur", "Clay body"),
  ("Renk, şekil almadan önce <em>hamurun içindedir.</em>", "Colour is in the clay <em>before it takes shape.</em>"),
  ("Bu yaklaşım sayesinde gıdayla temas eden yüzeyde dijital baskı ve renklendirici sır boyası kullanımına ihtiyaç duymuyoruz.",
   "This is why we need no digital prints or colouring glaze paints on the surface that touches food."),
  # kapaklar / hikaye
  ('<span lang="en">TURKISH DELIGHT</span> <em>/ Serisi</em>', '<span lang="en">TURKISH DELIGHT</span> <em>/ Series</em>'),
  ("Sofranıza geleni <em>önemsiyoruz.</em>", "We care about <em>what reaches your table.</em>"),
  ("Tabağınıza renk kattık. Sırına boya katmadık. Çünkü biz sizi, siz de sağlığınızı önemsiyoruz.",
   "We added colour to your plate, not paint to its glaze. Because we care about you, and you care about your health."),
  # iletisim / footer
  ("Bir sofra", "Let’s set"), ("<em>kuralım.</em>", "<em>a table.</em>"),
  ("E-posta", "Email"), ("Atölyeyi ziyaret et ↗", "Visit the studio ↗"), ("Seri", "Series"),
  ('<span lang="en">TURKISH DELIGHT</span> / Serisi', '<span lang="en">TURKISH DELIGHT</span> / Series'),
  ("Renkli bünye porselen", "Colour-body porcelain"), ("Yukarı ↑", "Top ↑"), ("Kapat ✕", "Close ✕"),
]

ATTRS = [
  ("aria-label", "Porcelity ana sayfa", "Porcelity home"), ("aria-label", "Ana menü", "Main menu"),
  ("aria-label", "Menüyü aç", "Open menu"), ("aria-label", "Menü", "Menu"), ("aria-label", "Renk seçimi", "Colour"), ("aria-label", "Kapat", "Close"),
  ("aria-label", "Porselen hamuru ve pigment: imleçle karıştırılır", "Porcelain clay and pigment: stir it with your cursor"),
  ("aria-label", "Tabak kesiti: klasik renkli sır ile Porcelity renkli bünye karşılaştırması", "Plate cross-section: conventional coloured glaze compared with Porcelity colour body"),
  ("alt", "Porcelity logolu gül rengi porselen tabak kesiti", "Rose porcelain plate section with the Porcelity wordmark"),
  ("alt", "Gül rengi iki düz tabak, üstteki ters çevrilmiş", "Two Gül (rose) dinner plates, the upper one turned over"), ("alt", "Mavi Rüya rengi iki düz tabak, üstteki ters çevrilmiş", "Two Mavi Rüya (blue) dinner plates, the upper one turned over"),
  ("alt", "Karadut rengi iki düz tabak, üstteki ters çevrilmiş", "Two Karadut (black mulberry) dinner plates, the upper one turned over"), ("alt", "Nar rengi iki düz tabak, üstteki ters çevrilmiş", "Two Nar (pomegranate) dinner plates, the upper one turned over"),
  ("alt", "Fıstık rengi iki düz tabak, üstteki ters çevrilmiş", "Two Fıstık (pistachio) dinner plates, the upper one turned over"), ("alt", "Porcelity kapak", "Porcelity cover"),
  ("alt", "Gül kapağı", "Gül cover"), ("alt", "Mavi Rüya kapağı", "Mavi Rüya cover"), ("alt", "Karadut kapağı", "Karadut cover"),
  ("alt", "Nar kapağı", "Nar cover"), ("alt", "Fıstık kapağı", "Fıstık cover"),
  ("alt", "Çizgili gömlekli porsuk, lokum ve kahve ile", "Badger in a striped shirt with Turkish delight and coffee"),
  ("data-cursor", "Keşfet", "Explore"), ("data-cursor", "Sürükle", "Drag"), ("data-cursor", "Yazın", "Write"),
]

PAGES = ['index.html', 'studio.html']
docs = {p: re.sub(r' data-i18n(?:-[a-z-]+)?="[^"]*"', '', open(p, encoding='utf-8').read()) for p in PAGES}

en = {}
for i, (tr, eng) in enumerate(TEXT):
    key = f"t{i}"
    body = r'\s+'.join(re.escape(w) for w in tr.split(' '))
    pat = re.compile(r'(<(\w+)\b[^<>]*?)>(\s*' + body + r'\s*)</\2>')
    total = 0
    for p in PAGES:
        docs[p], n = pat.subn(lambda m: f'{m.group(1)} data-i18n="{key}">{m.group(3)}</{m.group(2)}>', docs[p])
        total += n
    if total == 0:
        raise SystemExit(f"no match: {tr!r}")
    en[key] = eng

for i, (attr, tr, eng) in enumerate(ATTRS):
    key = f"a{i}"
    name = attr.replace('data-', '')
    needle = f'{attr}="{tr}"'
    if not any(needle in d for d in docs.values()):
        raise SystemExit(f"no attr match: {needle}")
    for p in PAGES:
        docs[p] = docs[p].replace(needle, f'{needle} data-i18n-{name}="{key}"')
    en[key] = eng

for p in PAGES:
    open(p, 'w', encoding='utf-8').write(docs[p])
with open('src/i18n-en.ts', 'w', encoding='utf-8') as f:
    f.write('// Generated by scripts/i18n-tag.py — edit translations there, then re-run it.\n')
    f.write('export const EN: Record<string, string> = ' + json.dumps(en, ensure_ascii=False, indent=2) + ';\n')
print(len(TEXT), 'texts,', len(ATTRS), 'attrs tagged')
