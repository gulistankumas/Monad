// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Script, console} from "forge-std/Script.sol";
import {Status402} from "../src/Status402.sol";

/// Lowers all article READ prices to 0.0001 MON (gas is the real cost on
/// testnet; keep the demo budget alive). Content hashes are preserved.
contract UpdatePrices is Script {
    function run() external {
        uint256 pk = vm.envUint("DEPLOYER_PRIVATE_KEY");
        Status402 s = Status402(vm.envAddress("CONTRACT_ADDRESS"));

        vm.startBroadcast(pk);
        uint256 n = s.articleCount();
        for (uint256 i = 0; i < n; i++) {
            Status402.Article memory a = s.getArticle(i);
            s.updateArticle(i, 0.0001 ether, a.contentHash);
        }
        vm.stopBroadcast();
        console.log("updated", n, "articles to 0.0001 MON");
    }
}
