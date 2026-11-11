// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import {Script, console} from "forge-std/Script.sol";
import {PixelMarket} from "../src/PixelMarket.sol";

contract Deploy is Script {
    function run() external returns (PixelMarket market) {
        vm.startBroadcast(vm.envUint("PRIVATE_KEY"));
        market = new PixelMarket(vm.envString("BASE_URI"), vm.envUint("MAX_SUPPLY"));
        vm.stopBroadcast();

        console.log("PIXEL_MARKET_ADDRESS =", address(market));
        console.log("PIXEL_MARKET_DEPLOY_BLOCK =", block.number);
    }
}
