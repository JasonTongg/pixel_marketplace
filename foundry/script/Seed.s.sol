// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import {Script, console} from "forge-std/Script.sol";
import {PixelMarket} from "../src/PixelMarket.sol";

contract Seed is Script {
    uint256 constant WALLETS = 5;
    uint256 constant MINTS_PER_WALLET = 3;
    uint256 constant EXTRA = 0.007 ether;
    uint256 constant STEP = 0.0001 ether;
    uint256 constant NONE = type(uint256).max;

    PixelMarket market;
    uint256[WALLETS] keys;
    address[WALLETS] users;
    uint256[] minted;
    uint256 txs;

    function run() external {
        market = PixelMarket(vm.envAddress("PIXEL_MARKET"));
        loadWallets();

        for (uint256 round; round < MINTS_PER_WALLET; round++) {
            for (uint256 i; i < WALLETS; i++) {
                mint(i, round == MINTS_PER_WALLET - 1 ? 0 : STEP * (1 + i + round * WALLETS));
            }
        }

        for (uint256 i; i < WALLETS; i++) {
            uint256 id = tokenOf(users[(i + 1) % WALLETS], true);
            uint256 paid = market.harga(id);
            buy(i, id);
            list(i, id, paid + STEP);
        }

        for (uint256 i; i < WALLETS; i++) {
            uint256 id = tokenOf(users[i], false);
            if (id == NONE) continue;
            list(i, id, STEP * (11 + i));
            if (i % 2 == 0) cancel(i, id);
            else list(i, id, STEP * (16 + i));
        }

        for (uint256 i; i < 2; i++) {
            uint256 id = tokenOf(users[i], false);
            if (id != NONE) transfer(i, users[(i + 2) % WALLETS], id);
        }

        for (uint256 i; i < WALLETS; i++) {
            uint256 id = tokenOf(users[(i + 2) % WALLETS], true);
            if (id != NONE) buy(i, id);
        }

        console.log("Transactions sent:", txs);
        console.log("Tokens minted:", minted.length);
        console.log("Total supply now:", market.totalSupply());
    }

    function loadWallets() internal {
        uint256 needed = MINTS_PER_WALLET * market.MINT_PRICE() + EXTRA;
        for (uint256 i; i < WALLETS; i++) {
            keys[i] = readKey(string.concat("SEED_PRIVATE_KEY", vm.toString(i + 1)));
            users[i] = vm.addr(keys[i]);
            console.log("seed wallet", i + 1, users[i], users[i].balance);
            require(users[i].balance >= needed, "seed wallet does not have enough ETH");
        }
    }

    function readKey(string memory name) internal view returns (uint256) {
        string memory raw = vm.envString(name);
        return vm.parseUint(bytes(raw).length == 64 ? string.concat("0x", raw) : raw);
    }

    function mint(uint256 i, uint256 listPrice) internal {
        uint256 fee = market.MINT_PRICE();
        vm.startBroadcast(keys[i]);
        uint256 id = market.mint{value: fee}();
        vm.stopBroadcast();
        minted.push(id);
        txs++;
        if (listPrice > 0) list(i, id, listPrice);
    }

    function buy(uint256 i, uint256 id) internal {
        uint256 price = market.harga(id);
        vm.startBroadcast(keys[i]);
        market.buy{value: price}(id);
        vm.stopBroadcast();
        txs++;
    }

    function list(uint256 i, uint256 id, uint256 price) internal {
        vm.startBroadcast(keys[i]);
        market.list(id, price);
        vm.stopBroadcast();
        txs++;
    }

    function cancel(uint256 i, uint256 id) internal {
        vm.startBroadcast(keys[i]);
        market.cancelListing(id);
        vm.stopBroadcast();
        txs++;
    }

    function transfer(uint256 i, address to, uint256 id) internal {
        vm.startBroadcast(keys[i]);
        market.transferFrom(users[i], to, id);
        vm.stopBroadcast();
        txs++;
    }

    function tokenOf(address owner, bool listed) internal view returns (uint256) {
        for (uint256 j; j < minted.length; j++) {
            uint256 id = minted[j];
            if (market.ownerOf(id) == owner && (market.harga(id) > 0) == listed) return id;
        }
        return NONE;
    }
}
