// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Script, console} from "forge-std/Script.sol";
import {Status402} from "../src/Status402.sol";

/// Deploys Status402 and seeds the demo catalog (1 site + 6 articles).
/// Slugs are stable; web content maps to them. Content hashes are
/// placeholders here and updated via updateArticle once articles are final.
contract Deploy is Script {
    function run() external {
        uint256 pk = vm.envUint("DEPLOYER_PRIVATE_KEY");
        address deployer = vm.addr(pk);

        // Demo author wallets (separate addresses so the 70/30 split is
        // visible on the explorer). Keys derived+discarded; testnet only.
        address author1 = vm.addr(uint256(keccak256("status402.author.1")));
        address author2 = vm.addr(uint256(keccak256("status402.author.2")));

        vm.startBroadcast(pk);

        Status402 s = new Status402();

        uint256 siteId = s.registerSite(
            deployer, // site payout -> deployer (balance visibly grows in demo)
            "Status 402 Demo Publisher",
            keccak256("Status402 License Terms v1: READ=summary/display, TRAIN=model training. Payment constitutes acceptance.")
        );

        string[6] memory slugs =
            ["article-1", "article-2", "article-3", "article-4", "article-5", "article-6"];
        for (uint256 i = 0; i < slugs.length; i++) {
            address author = i % 2 == 0 ? author1 : author2;
            s.registerArticle(
                siteId,
                author,
                slugs[i],
                0.001 ether,
                keccak256(abi.encodePacked("placeholder-", slugs[i]))
            );
        }

        vm.stopBroadcast();

        console.log("Status402 deployed at:", address(s));
        console.log("siteId:", siteId);
        console.log("author1:", author1);
        console.log("author2:", author2);
    }
}
