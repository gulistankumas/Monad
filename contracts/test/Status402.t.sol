// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {Status402} from "../src/Status402.sol";

contract Status402Test is Test {
    Status402 s;

    address publisher = makeAddr("publisher");
    address sitePayout = makeAddr("sitePayout");
    address author = makeAddr("author");
    address bot = makeAddr("bot");

    uint256 siteId;
    uint256 articleId;
    uint256 constant PRICE_READ = 0.001 ether;
    bytes32 constant HASH_V1 = keccak256("content-v1");

    function setUp() public {
        s = new Status402();
        vm.prank(publisher);
        siteId = s.registerSite(sitePayout, "Demo Site", keccak256("terms-v1"));
        vm.prank(publisher);
        articleId = s.registerArticle(siteId, author, "article-1", PRICE_READ, HASH_V1);
        vm.deal(bot, 1 ether);
    }

    function test_payRead_splits70_30() public {
        vm.prank(bot);
        s.pay{value: PRICE_READ}(articleId, Status402.LicenseType.Read);

        assertEq(author.balance, (PRICE_READ * 7000) / 10_000, "author 70%");
        assertEq(sitePayout.balance, PRICE_READ - (PRICE_READ * 7000) / 10_000, "site 30%");
        assertTrue(s.hasLicense(bot, articleId, Status402.LicenseType.Read));
        assertFalse(s.hasLicense(bot, articleId, Status402.LicenseType.Train));
    }

    function test_trainCostsTenX_andCoversRead() public {
        uint256 priceTrain = s.priceOf(articleId, Status402.LicenseType.Train);
        assertEq(priceTrain, PRICE_READ * 10);

        vm.prank(bot);
        s.pay{value: priceTrain}(articleId, Status402.LicenseType.Train);

        assertTrue(s.hasLicense(bot, articleId, Status402.LicenseType.Read), "train covers read");
        assertTrue(s.hasLicense(bot, articleId, Status402.LicenseType.Train));
    }

    function test_wrongAmount_reverts() public {
        vm.prank(bot);
        vm.expectRevert(abi.encodeWithSelector(Status402.WrongPayment.selector, PRICE_READ, PRICE_READ - 1));
        s.pay{value: PRICE_READ - 1}(articleId, Status402.LicenseType.Read);
    }

    function test_licenseRecordsContentVersion() public {
        vm.prank(bot);
        s.pay{value: PRICE_READ}(articleId, Status402.LicenseType.Read);

        Status402.License memory lic = s.getLicense(bot, articleId);
        assertEq(lic.contentHash, HASH_V1, "license bound to exact version");

        // publisher updates content; old license keeps old hash
        vm.prank(publisher);
        s.updateArticle(articleId, PRICE_READ, keccak256("content-v2"));
        lic = s.getLicense(bot, articleId);
        assertEq(lic.contentHash, HASH_V1, "old license unchanged after update");
    }

    function test_readAfterTrain_doesNotDowngrade() public {
        vm.startPrank(bot);
        s.pay{value: PRICE_READ * 10}(articleId, Status402.LicenseType.Train);
        s.pay{value: PRICE_READ}(articleId, Status402.LicenseType.Read);
        vm.stopPrank();
        assertTrue(s.hasLicense(bot, articleId, Status402.LicenseType.Train), "train kept");
    }

    function test_onlySiteOwner_canRegisterAndUpdate() public {
        vm.prank(bot);
        vm.expectRevert(Status402.NotSiteOwner.selector);
        s.registerArticle(siteId, author, "x", 1, bytes32(0));

        vm.prank(bot);
        vm.expectRevert(Status402.NotSiteOwner.selector);
        s.updateArticle(articleId, 1, bytes32(0));
    }

    function test_catalogOf_returnsFullCatalog() public {
        vm.prank(publisher);
        s.registerArticle(siteId, author, "article-2", PRICE_READ * 2, keccak256("c2"));

        (uint256[] memory ids, Status402.Article[] memory arts) = s.catalogOf(siteId);
        assertEq(ids.length, 2);
        assertEq(arts[1].slug, "article-2");
        assertEq(arts[1].priceRead, PRICE_READ * 2);
    }

    function test_paidEvent() public {
        vm.expectEmit(true, true, true, true);
        emit Status402.Paid(
            bot,
            articleId,
            Status402.LicenseType.Read,
            HASH_V1,
            PRICE_READ,
            author,
            (PRICE_READ * 7000) / 10_000,
            PRICE_READ - (PRICE_READ * 7000) / 10_000,
            uint64(block.timestamp)
        );
        vm.prank(bot);
        s.pay{value: PRICE_READ}(articleId, Status402.LicenseType.Read);
    }
}
