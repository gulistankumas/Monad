// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

/// @title Status 402 — on-chain content licensing for AI crawlers
/// @notice x402 is a payment protocol; Status 402 is a LICENSE protocol.
///         Publishers register their catalog (prices, terms, content hashes)
///         on-chain — a binding, machine-readable robots.txt. Bots pay per
///         article; each payment instantly splits 70/30 between author and
///         site, and mints a durable license record bound to the exact
///         content version (hash). Gates verify access statelessly by
///         reading `hasLicense` from chain.
contract Status402 {
    // ---------------------------------------------------------------- types

    /// READ = okuma/özet, TRAIN = model eğitimi (READ'i kapsar).
    enum LicenseType {
        None,
        Read,
        Train
    }

    struct Site {
        address owner; // yönetim yetkisi
        address payout; // site payının gittiği adres
        string name;
        bytes32 termsHash; // lisans şartları metninin keccak256'sı
    }

    struct Article {
        uint256 siteId;
        address author; // %70 pay bu adrese
        string slug; // web'deki yol, ör. "article-1"
        uint256 priceRead; // wei (MON); TRAIN = 10x
        bytes32 contentHash; // içeriğin güncel sürümünün keccak256'sı
    }

    struct License {
        LicenseType licenseType;
        bytes32 contentHash; // ödeme anındaki içerik sürümü
        uint256 amountPaid;
        uint64 timestamp;
    }

    // ---------------------------------------------------------------- state

    Site[] private _sites;
    Article[] private _articles;
    mapping(uint256 siteId => uint256[] articleIds) private _siteArticles;
    mapping(address bot => mapping(uint256 articleId => License)) private _licenses;

    uint256 public constant TRAIN_MULTIPLIER = 10;
    uint256 public constant AUTHOR_SHARE_BPS = 7000; // %70

    // --------------------------------------------------------------- events

    event SiteRegistered(uint256 indexed siteId, address indexed owner, address payout, string name, bytes32 termsHash);
    event ArticleRegistered(
        uint256 indexed siteId, uint256 indexed articleId, address indexed author, string slug, uint256 priceRead, bytes32 contentHash
    );
    event ArticleUpdated(uint256 indexed articleId, uint256 priceRead, bytes32 contentHash);
    event Paid(
        address indexed bot,
        uint256 indexed articleId,
        LicenseType licenseType,
        bytes32 contentHash,
        uint256 amount,
        address indexed author,
        uint256 authorShare,
        uint256 siteShare,
        uint64 timestamp
    );

    // --------------------------------------------------------------- errors

    error NotSiteOwner();
    error UnknownSite();
    error UnknownArticle();
    error BadLicenseType();
    error WrongPayment(uint256 expected, uint256 sent);
    error TransferFailed();

    // ------------------------------------------------------------ catalog
    // "Zincirde robots.txt": yayıncı kataloğu herkese açık ve bağlayıcı.

    function registerSite(address payout, string calldata name, bytes32 termsHash) external returns (uint256 siteId) {
        siteId = _sites.length;
        _sites.push(Site({owner: msg.sender, payout: payout, name: name, termsHash: termsHash}));
        emit SiteRegistered(siteId, msg.sender, payout, name, termsHash);
    }

    function registerArticle(
        uint256 siteId,
        address author,
        string calldata slug,
        uint256 priceRead,
        bytes32 contentHash
    ) external returns (uint256 articleId) {
        if (siteId >= _sites.length) revert UnknownSite();
        if (_sites[siteId].owner != msg.sender) revert NotSiteOwner();
        articleId = _articles.length;
        _articles.push(
            Article({siteId: siteId, author: author, slug: slug, priceRead: priceRead, contentHash: contentHash})
        );
        _siteArticles[siteId].push(articleId);
        emit ArticleRegistered(siteId, articleId, author, slug, priceRead, contentHash);
    }

    /// @notice İçerik güncellenince yeni sürümün hash'i ve fiyatı zincire yazılır.
    function updateArticle(uint256 articleId, uint256 priceRead, bytes32 contentHash) external {
        if (articleId >= _articles.length) revert UnknownArticle();
        Article storage art = _articles[articleId];
        if (_sites[art.siteId].owner != msg.sender) revert NotSiteOwner();
        art.priceRead = priceRead;
        art.contentHash = contentHash;
        emit ArticleUpdated(articleId, priceRead, contentHash);
    }

    // ------------------------------------------------------------- payment

    /// @notice Sayfa başı mikro ödeme. Tutar anında %70 yazara, %30 siteye
    ///         geçer; bot kalıcı bir lisans kaydı kazanır.
    function pay(uint256 articleId, LicenseType licenseType) external payable {
        if (articleId >= _articles.length) revert UnknownArticle();
        if (licenseType != LicenseType.Read && licenseType != LicenseType.Train) revert BadLicenseType();

        Article storage art = _articles[articleId];
        uint256 price = priceOf(articleId, licenseType);
        if (msg.value != price) revert WrongPayment(price, msg.value);

        // Varolan lisansın üstüne daha düşük tür yazılmaz (Train > Read).
        License storage existing = _licenses[msg.sender][articleId];
        LicenseType newType =
            existing.licenseType == LicenseType.Train ? LicenseType.Train : licenseType;
        _licenses[msg.sender][articleId] = License({
            licenseType: newType,
            contentHash: art.contentHash,
            amountPaid: existing.amountPaid + msg.value,
            timestamp: uint64(block.timestamp)
        });

        uint256 authorShare = (msg.value * AUTHOR_SHARE_BPS) / 10_000;
        uint256 siteShare = msg.value - authorShare;

        emit Paid(
            msg.sender,
            articleId,
            licenseType,
            art.contentHash,
            msg.value,
            art.author,
            authorShare,
            siteShare,
            uint64(block.timestamp)
        );

        (bool okAuthor,) = art.author.call{value: authorShare}("");
        if (!okAuthor) revert TransferFailed();
        (bool okSite,) = _sites[art.siteId].payout.call{value: siteShare}("");
        if (!okSite) revert TransferFailed();
    }

    // --------------------------------------------------------------- views

    function priceOf(uint256 articleId, LicenseType licenseType) public view returns (uint256) {
        if (articleId >= _articles.length) revert UnknownArticle();
        if (licenseType == LicenseType.Read) return _articles[articleId].priceRead;
        if (licenseType == LicenseType.Train) return _articles[articleId].priceRead * TRAIN_MULTIPLIER;
        revert BadLicenseType();
    }

    /// @notice Gişenin tek doğrulama kaynağı. TRAIN lisansı READ'i kapsar.
    function hasLicense(address bot, uint256 articleId, LicenseType licenseType) external view returns (bool) {
        return uint8(_licenses[bot][articleId].licenseType) >= uint8(licenseType);
    }

    function getLicense(address bot, uint256 articleId) external view returns (License memory) {
        return _licenses[bot][articleId];
    }

    function getSite(uint256 siteId) external view returns (Site memory) {
        if (siteId >= _sites.length) revert UnknownSite();
        return _sites[siteId];
    }

    function getArticle(uint256 articleId) external view returns (Article memory) {
        if (articleId >= _articles.length) revert UnknownArticle();
        return _articles[articleId];
    }

    function siteCount() external view returns (uint256) {
        return _sites.length;
    }

    function articleCount() external view returns (uint256) {
        return _articles.length;
    }

    /// @notice Botun "robots.txt" sorgusu: sitenin tüm kataloğu tek çağrıda.
    function catalogOf(uint256 siteId) external view returns (uint256[] memory ids, Article[] memory arts) {
        if (siteId >= _sites.length) revert UnknownSite();
        ids = _siteArticles[siteId];
        arts = new Article[](ids.length);
        for (uint256 i = 0; i < ids.length; i++) {
            arts[i] = _articles[ids[i]];
        }
    }
}
