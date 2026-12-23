// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import {Script, console} from "forge-std/Script.sol";
import {PixelMarket} from "../src/PixelMarket.sol";

contract Deploy is Script {
    function run() external {
        vm.startBroadcast(vm.envUint("PRIVATE_KEY"));
        PixelMarket market = new PixelMarket();
        vm.stopBroadcast();

        console.log("PIXEL_MARKET_ADDRESS =", address(market));
        console.log("PIXEL_MARKET_DEPLOY_BLOCK =", block.number);
    }
}
