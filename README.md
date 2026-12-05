# Status 402

**x402 bir ödeme protokolü. Status 402 bir lisans protokolü.**

AI botları web içeriğini bedavaya tarıyor; yayıncıların elindeki tek araç ise bağlayıcılığı olmayan bir rica: `robots.txt`. Status 402, botların içeriğe erişmek için Monad üzerinde sayfa başı mikro ödeme yaptığı, her ödemenin zincirde **kalıcı ve değiştirilemez bir lisans kaydına** dönüştüğü bir sistem. İnsanlar siteyi bedava okur; botlar lisanslar.

> Monad Blitz Antalya (5 Aralık 2026) kapsamında, etkinlik süresi içinde sıfırdan geliştirildi.

## Canlı

| | |
|---|---|
| **Demo site** | https://monad-eta.vercel.app |
| **Canlı panel** | https://monad-eta.vercel.app/panel |
| **Salon demo** | https://monad-eta.vercel.app/salon — QR okut, 60 saniyeliğine AI botu ol |
| **Kontrat** | [`0x0e1ead8D000dc8Ba7179596A6005cb49908EE794`](https://testnet.monadvision.com/address/0x0e1ead8D000dc8Ba7179596A6005cb49908EE794) — Monad Testnet (chain 10143) |
| **Doğrulama** | [MonadVision](https://testnet.monadvision.com/address/0x0e1ead8D000dc8Ba7179596A6005cb49908EE794) ✓ · [Monadscan](https://testnet.monadscan.com/address/0x0e1ead8D000dc8Ba7179596A6005cb49908EE794) ✓ (devnads Agents API ile) |

## Nasıl çalışıyor

```
  BOT                         SİTE (gişe)                   MONAD
   │  1. katalogu oku ────────────────────────────────────▶ catalogOf(0)
   │     (fiyatlar+şartlar, siteye gitmeden)                 "zincirde robots.txt"
   │  2. GET /api/content/x ──▶ UA = AI bot? ──▶ 402 + teklif
   │  3. pay(articleId, tür) ─────────────────────────────▶ %70 yazar / %30 site
   │     eth_sendRawTransactionSync → makbuz ~0.5-0.7 sn     + kalıcı lisans kaydı
   │  4. GET + X-Bot-Address ─▶ hasLicense? ──────────────▶ zincirden okunur
   │  ◀─ 200 + içerik
```

- **İki lisans türü:** `READ` (okuma/özet, 0.0001 MON) ve `TRAIN` (model eğitimi, 10×). TRAIN, READ'i kapsar.
- **Bir kez öde, hep oku:** lisans tek görüntüleme değil, kalıcı bir hak. Bot aynı içeriğe dönünce ödeme istenmez.
- **İçerik sürümüne bağlı kanıt:** lisans kaydına, ödeme anındaki `contentHash` yazılır — "bu bot, içeriğin tam bu sürümünü bu tarihte lisansladı".
- **Tamamen stateless gişe:** sunucu hiçbir ödeme kaydı tutmaz; tek doğruluk kaynağı zincirdeki `hasLicense`.
- **Neden Monad:** ödemenin bir HTTP isteğinin içine sığması gerekiyor. `eth_sendRawTransactionSync` makbuzu senkron döndürüyor (ölçümümüz: ~700 ms); 0.3 sn blok, 0.6 sn finality.

## Neden sadece "ödeme" değil

Zincirin buradaki asıl işi para taşımak değil, **tarafsız lisans sicili** olmak:

1. **Katalog zincirde** (`registerSite/registerArticle`): fiyat ve şartlar herkese açık; yayıncı sonradan "fiyat farklıydı" diyemez, bot "bilmiyordum" diyemez.
2. **Lisans zincirde** (`pay` → `licenses[bot][articleId]`): AI şirketi denetimde/davada neyi hangi hakla aldığını kanıtlayabilir; yayıncı gelirini kanıtlayabilir.
3. **Paylaşım zincirde:** her ödeme otomatik %70 yazar / %30 site olarak bölünür, aracı yok.

## Depo yapısı

```
contracts/   Foundry — Status402.sol + testler + deploy script
web/         Next.js — demo yayıncı sitesi, 402 gişesi (middleware + API), canlı panel
bot/         viem    — katalog okuyan, ödeyen, içerik çeken AI crawler istemcisi
```

## Çalıştırma

```bash
# 1. Ortam
cp .env.example .env   # RPC, cüzdan anahtarları, kontrat adresi

# 2. Kontrat (zaten deploy edildi; yeniden deploy için)
cd contracts && forge test && forge script script/Deploy.s.sol --rpc-url $MONAD_RPC_URL --broadcast

# 3. Site
cd web && npm install && npm run build && npm start   # http://localhost:3000

# 4. Bot
cd bot && npm install && node crawl.mjs [--train] [--pages N] [--base URL]
```

Panel: `http://localhost:3000/panel` — ödemeler, %70/30 dağılım ve bot başına lisans portföyü, doğrudan zincirden.

Gişeyi elle görmek için:

```bash
curl -s http://localhost:3000/api/content/article-1                       # insan → 200
curl -s -A GPTBot http://localhost:3000/api/content/article-1             # bot  → 402 + teklif
```

## Bilinen sınırlamalar (dürüst sunum)

- **Bot tespiti User-Agent ile.** Kendini tarayıcı gibi gösteren bot gişeyi atlar; bot tespiti ayrı bir problem alanı, kapsam dışı.
- **`X-Bot-Address` imzasız.** Üretimde adres sahipliği imzalı bir challenge ile kanıtlanmalı (EIP-191); demoda atlandı.
- **Panel tarayıcısı public RPC limitlerine tabi.** 50 bloklu parçalar + geri sarma ile çözüldü; soğuk başlangıçta geçmişi birkaç saniyede tamamlar.
- **Lisans metni hukuki değil teknik.** Zincirdeki kayıt güçlü delildir; şart metninin hukuki geçerliliği ayrı iş.

## Teşekkür

- [devnads Agents API](https://devnads.com/agents) — faucet + çift explorer doğrulaması
- Monad Testnet public RPC
