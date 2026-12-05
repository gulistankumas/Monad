// Demo publisher content. Slugs MUST match the on-chain catalog
// (article-1 … article-6 → articleId 0 … 5). Placeholder topic; swap freely.

export type Article = {
  id: number;
  slug: string;
  title: string;
  author: string;
  excerpt: string;
  body: string[];
};

export const ARTICLES: Article[] = [
  {
    id: 0,
    slug: "article-1",
    title: "Web'i AI Botları Geziyor: Peki Faturayı Kim Ödüyor?",
    author: "Yazar 1",
    excerpt: "Trafiğin giderek artan bölümü artık insan değil. İçeriği üretenler ise bu yeni okuyucudan tek kuruş kazanmıyor.",
    body: [
      "Bir haber sitesinin sunucu loglarına bakarsanız, ziyaretçilerin kayda değer bir kısmının insan olmadığını görürsünüz. GPTBot, ClaudeBot, CCBot ve onlarca benzeri, her gün milyonlarca sayfayı tarıyor.",
      "Bu botlar içeriği okuyor, özetliyor ve modellerini eğitmek için kullanıyor. Üreticiye dönen değer ise çoğu zaman sıfır. Reklam gösterimi yok, abonelik yok, atıf çoğu zaman yok.",
      "Yayıncıların elindeki tek araç robots.txt: tamamen engelle ya da bedavaya razı ol. İkisi de kazandırmıyor. Üçüncü bir yol gerekiyor: okumak isteyen bot, okuduğu kadar ödesin.",
    ],
  },
  {
    id: 1,
    slug: "article-2",
    title: "robots.txt Öldü mü? Bağlayıcı Olmayan Bir Ricanın Hikâyesi",
    author: "Yazar 2",
    excerpt: "1994'ten beri web'in kapısında asılı duran 'lütfen girmeyin' tabelası, yapay zekâ çağında neden yetersiz kaldı?",
    body: [
      "robots.txt hiçbir zaman bir sözleşme olmadı. Teknik olarak bir rica: 'şu sayfalara girme lütfen'. Uyup uymamak tamamen botun insafına kalmış durumda.",
      "Üstelik ikili bir dünya kuruyor: ya tamamen yasak ya tamamen serbest. Fiyat yok, koşul yok, lisans türü yok. Oysa yayıncının istediği çoğu zaman 'girme' değil; 'gir, ama karşılığını öde'.",
      "Kataloğu zincire koyduğunuzda bu değişiyor: fiyatlar ve şartlar herkese açık, kimse 'bilmiyordum' diyemiyor, ödeme yapan botun elinde ise silinemez bir lisans kaydı kalıyor.",
    ],
  },
  {
    id: 2,
    slug: "article-3",
    title: "Mikro Ödemeler Neden Hep 'Gelecek Yıl' Kaldı?",
    author: "Yazar 1",
    excerpt: "Sayfa başına bir kuruş almak fikri 90'lardan beri var. Onu hep imkânsız kılan şey içerik değil, altyapıydı.",
    body: [
      "Kredi kartıyla 10 kuruş tahsil edemezsiniz; komisyon tutarın kendisinden büyük olur. Bu yüzden web, reklam ve abonelik ikilisine mahkûm kaldı.",
      "Blokzincirler teoride bunu çözüyordu, pratikte ise bir ödemenin kesinleşmesi dakikalar sürüyor ve ücretler kuruşları aşıyordu. Bir web isteğinin içine sığmayan ödeme, mikro ödeme değildir.",
      "Denklem yeni değişti: yarım saniyede kesinleşen, maliyeti ihmal edilebilir işlemlerle ödeme artık HTTP isteğinin içinde yaşayabiliyor. 402 Payment Required kodunun 30 yıl sonra gerçek bir işi var.",
    ],
  },
  {
    id: 3,
    slug: "article-4",
    title: "Eğitim Verisi Davaları: Kanıt Sorunu",
    author: "Yazar 2",
    excerpt: "Telif davalarının en zor kısmı hukuki değil, teknik: kim, neyi, ne zaman, hangi izinle aldı?",
    body: [
      "Bir model şirketine 'içeriğimi izinsiz kullandın' dediğinizde, ispat yükü sizde. Şirket 'hangi sürümü, ne zaman?' diye sorduğunda elinizde genellikle hiçbir şey yok.",
      "Tersi de doğru: lisans almış bir şirket bile bunu kanıtlamakta zorlanıyor, çünkü lisans kayıtları taraflardan birinin veritabanında duruyor ve güncelleme tarihleri tartışmaya açık.",
      "Zaman damgalı, içerik sürümüne (hash) bağlı, iki tarafın da değiştiremediği bir lisans sicili bu tartışmayı kapatıyor: makbuz neyse gerçek o.",
    ],
  },
  {
    id: 4,
    slug: "article-5",
    title: "Agent Ekonomisi: API Anahtarı Olmayan Müşteriler",
    author: "Yazar 1",
    excerpt: "Yarının en kalabalık müşteri kitlesi hesap açamaz, kart giremez, sözleşme imzalayamaz. Ama ödeme yapabilir.",
    body: [
      "Bir AI agent'ın sizin sitenizden veri alması için bugün ne gerekiyor? Hesap, e-posta onayı, API anahtarı, kredi kartı... Hiçbiri bir yazılımın doğal yapabileceği şeyler değil.",
      "Agent'ın doğal yapabildiği tek şey: bir isteği imzalamak ve ödemek. İstek başına ödeme, makineler için abonelikten daha doğal bir model.",
      "Bu yüzden 402 temelli akışlar hızla standartlaşıyor. Eksik parça ödeme değil; ödemenin arkasında kalıcı bir hak kaydının, yani lisansın olması.",
    ],
  },
  {
    id: 5,
    slug: "article-6",
    title: "Bir Kez Öde, Hep Oku: Lisans Neden Makbuzdan Fazlasıdır",
    author: "Yazar 2",
    excerpt: "Ödeme bir an, lisans bir haktır. İkisini ayırmak, bot-yayıncı ilişkisini kökten değiştiriyor.",
    body: [
      "Klasik ödeme duvarlarında her görüntüleme ayrı tahsilattır; oturum düşerse baştan ödersiniz. Makineler arası ticarette bu anlamsız: bot aynı içeriğe yüzlerce kez dönebilir.",
      "Lisans modelinde bot bir kez öder ve o içerik sürümü üzerinde kalıcı bir hak kazanır. Kapıdaki kontrol 'param var mı' değil, 'hakkım var mı' sorusudur ve cevap zincirden okunur.",
      "Bunun güzel bir yan etkisi var: erişim kontrolü tamamen durumsuz hale gelir. Sunucunuz hiçbir ödeme kaydı tutmaz; tek doğruluk kaynağı zincirdir.",
    ],
  },
];

export const bySlug = (slug: string) => ARTICLES.find((a) => a.slug === slug);
