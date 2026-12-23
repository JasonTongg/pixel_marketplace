// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import {Test} from "forge-std/Test.sol";
import {PixelMarket} from "../src/PixelMarket.sol";

contract PixelMarketTest is Test {
    PixelMarket market;
    address kas = makeAddr("kas"); // yang men-deploy
    address alice = makeAddr("alice");
    address bob = makeAddr("bob");

    uint256 constant HARGA = 0.01 ether;

    // Dijalankan sebelum SETIAP test
    function setUp() public {
        vm.prank(kas);
        market = new PixelMarket();
        vm.deal(alice, 1 ether);
        vm.deal(bob, 1 ether);
    }

    // Alice mint NFT #0, lalu memasang harga HARGA
    function mintDanListOlehAlice() internal {
        vm.prank(alice);
        market.mint{value: 0.0001 ether}();
        vm.prank(alice);
        market.list(0, HARGA);
    }

    // ---------- mint ----------

    function test_Mint() public {
        vm.prank(alice);
        market.mint{value: 0.0001 ether}();

        assertEq(market.ownerOf(0), alice);
        assertEq(market.totalSupply(), 1);
        assertEq(kas.balance, 0.0001 ether); // uang mint masuk ke kas
        assertEq(market.tokenURI(0), string.concat(market.BASE_URI(), "0.json"));
    }

    function test_MintWrongPayment() public {
        vm.prank(alice);
        vm.expectRevert("Wrong payment");
        market.mint{value: 0.0002 ether}();
    }

    function test_MintSoldOut() public {
        vm.deal(alice, 1 ether);
        for (uint256 i = 0; i < 100; i++) {
            vm.prank(alice);
            market.mint{value: 0.0001 ether}();
        }

        vm.prank(alice);
        vm.expectRevert("Sold out");
        market.mint{value: 0.0001 ether}();
    }

    // ---------- list & cancel ----------

    function test_List() public {
        mintDanListOlehAlice();
        assertEq(market.harga(0), HARGA);
    }

    function test_ListNotOwner() public {
        mintDanListOlehAlice();

        vm.prank(bob);
        vm.expectRevert("Not the owner");
        market.list(0, 1 ether);
    }

    function test_CancelListing() public {
        mintDanListOlehAlice();

        vm.prank(alice);
        market.cancelListing(0);
        assertEq(market.harga(0), 0);
    }

    // ---------- buy ----------

    function test_Buy() public {
        mintDanListOlehAlice();
        uint256 saldoAliceAwal = alice.balance;

        vm.prank(bob);
        market.buy{value: HARGA}(0);

        assertEq(market.ownerOf(0), bob); // NFT pindah ke Bob
        assertEq(alice.balance, saldoAliceAwal + HARGA); // Alice menerima ETH
        assertEq(market.harga(0), 0); // tidak dijual lagi
    }

    function test_BuyWrongPayment() public {
        mintDanListOlehAlice();

        vm.prank(bob);
        vm.expectRevert("Wrong payment");
        market.buy{value: 0.001 ether}(0);
    }

    function test_BuyNotForSale() public {
        vm.prank(alice);
        market.mint{value: 0.0001 ether}();

        vm.prank(bob);
        vm.expectRevert("Not for sale");
        market.buy{value: HARGA}(0);
    }

    function test_BuyOwnNft() public {
        mintDanListOlehAlice();

        vm.prank(alice);
        vm.expectRevert("You already own this NFT");
        market.buy{value: HARGA}(0);
    }

    // NFT yang dipindahkan lewat transfer biasa otomatis tidak dijual lagi (_update)
    function test_TransferClearsPrice() public {
        mintDanListOlehAlice();

        vm.prank(alice);
        market.transferFrom(alice, bob, 0);
        assertEq(market.harga(0), 0);
    }

    // ---------- semuaNft & event ----------

    function test_SemuaNft() public {
        mintDanListOlehAlice();
        vm.prank(bob);
        market.mint{value: 0.0001 ether}();

        PixelMarket.Nft[] memory daftar = market.semuaNft();
        assertEq(daftar.length, 2);
        assertEq(daftar[0].pemilik, alice);
        assertEq(daftar[0].harga, HARGA);
        assertEq(daftar[1].pemilik, bob);
        assertEq(daftar[1].harga, 0);
    }

    function test_EmitSold() public {
        mintDanListOlehAlice();

        vm.expectEmit();
        emit PixelMarket.Sold(0, alice, bob, HARGA);

        vm.prank(bob);
        market.buy{value: HARGA}(0);
    }
}
