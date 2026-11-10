// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import {Script, console} from "forge-std/Script.sol";
import {PixelMarket} from "../src/PixelMarket.sol";

contract Deploy is Script {
    function run() external returns (PixelMarket market) {
        vm.startBroadcast(vm.envUint("PRIVATE_KEY"));
        market = new PixelMarket(vm.envString("BASE_URI"), vm.envUint("MAX_SUPPLY"));
        vm.stopBroadcast();

        console.log("NEXT_PUBLIC_PIXEL_MARKET_ADDRESS=%s", address(market));
        console.log("NEXT_PUBLIC_CHAIN_ID=%s", block.chainid);
        console.log("NEXT_PUBLIC_DEPLOY_BLOCK=%s", block.number);
    }
}
