// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import {Test} from "forge-std/Test.sol";
import {IERC721Errors} from "@openzeppelin/contracts/interfaces/draft-IERC6093.sol";
import {PixelMarket} from "../src/PixelMarket.sol";

contract Reenterer {
    PixelMarket market;
    uint256 target;

    constructor(PixelMarket market_) {
        market = market_;
    }

    function mintAndList(uint256 h, uint256 target_) external payable returns (uint256 id) {
        target = target_;
        id = market.mint{value: msg.value}();
        market.list(id, h);
    }

    receive() external payable {
        market.buy{value: msg.value}(target);
    }
}

contract PixelMarketTest is Test {
    event Transfer(address indexed from, address indexed to, uint256 indexed tokenId);
    event Minted(address indexed ke, uint256 indexed id);
    event Listed(uint256 indexed id, uint256 harga);
    event Cancelled(uint256 indexed id);
    event Sold(uint256 indexed id, address dari, address ke, uint256 harga);

    string constant BASE = "ipfs://cid/";
    bytes constant REVERTS = hex"60006000fd";

    PixelMarket market;
    uint256 fee;
    address treasury = makeAddr("treasury");
    address alice = makeAddr("alice");
    address bob = makeAddr("bob");
    address carol = makeAddr("carol");

    function setUp() public {
        vm.prank(treasury);
        market = new PixelMarket(BASE, 100);
        fee = market.MINT_PRICE();
        vm.deal(alice, 100 ether);
        vm.deal(bob, 100 ether);
        vm.deal(carol, 100 ether);
    }

    function mintAs(address who) internal returns (uint256) {
        vm.prank(who);
        return market.mint{value: fee}();
    }

    function mintAndListAs(address who, uint256 h) internal returns (uint256 id) {
        id = mintAs(who);
        vm.prank(who);
        market.list(id, h);
    }

    function uri(uint256 id) internal pure returns (string memory) {
        return string.concat(BASE, vm.toString(id), ".json");
    }

    function test_Constructor() public view {
        assertEq(market.name(), "Pixel Market");
        assertEq(market.symbol(), "PIXEL");
        assertEq(market.maxSupply(), 100);
        assertEq(market.totalSupply(), 0);
        assertEq(market.treasury(), treasury);
        assertEq(market.MINT_PRICE(), 0.0001 ether);
    }

    function test_Mint() public {
        vm.expectEmit(true, true, true, true);
        emit Transfer(address(0), alice, 0);
        vm.expectEmit(true, true, false, true);
        emit Minted(alice, 0);
        assertEq(mintAs(alice), 0);
        assertEq(mintAs(bob), 1);

        assertEq(market.totalSupply(), 2);
        assertEq(market.ownerOf(0), alice);
        assertEq(market.ownerOf(1), bob);
        assertEq(market.balanceOf(alice), 1);
        assertEq(market.harga(0), 0);
    }

    function test_MintFeeGoesToTreasury() public {
        uint256 before = alice.balance;
        mintAs(alice);
        mintAs(bob);
        assertEq(treasury.balance, 2 * fee);
        assertEq(alice.balance, before - fee);
        assertEq(address(market).balance, 0);
    }

    function test_MintRejectsWrongFee() public {
        vm.startPrank(alice);
        vm.expectRevert(PixelMarket.WrongPayment.selector);
        market.mint();
        vm.expectRevert(PixelMarket.WrongPayment.selector);
        market.mint{value: fee - 1}();
        vm.expectRevert(PixelMarket.WrongPayment.selector);
        market.mint{value: fee + 1}();
        vm.stopPrank();
        assertEq(market.totalSupply(), 0);
    }

    function test_MintRevertsWhenTreasuryRejectsEth() public {
        vm.etch(treasury, REVERTS);
        vm.prank(alice);
        vm.expectRevert(PixelMarket.PaymentFailed.selector);
        market.mint{value: fee}();
        assertEq(market.totalSupply(), 0);
    }

    function test_MintsInOrderFromZero() public {
        for (uint256 i; i < 100; i++) {
            assertEq(mintAs(alice), i);
            assertEq(market.tokenURI(i), uri(i));
        }
        assertEq(market.totalSupply(), 100);
        assertEq(treasury.balance, 100 * fee);
    }

    function test_SoldOut() public {
        vm.prank(treasury);
        PixelMarket small = new PixelMarket(BASE, 2);
        small.mint{value: fee}();
        small.mint{value: fee}();
        vm.expectRevert(PixelMarket.SoldOut.selector);
        small.mint{value: fee}();
        assertEq(small.totalSupply(), 2);
    }

    function test_ZeroSupplyIsSoldOut() public {
        PixelMarket empty = new PixelMarket(BASE, 0);
        vm.expectRevert(PixelMarket.SoldOut.selector);
        empty.mint{value: fee}();
    }

    function test_TokenUri() public {
        uint256 id = mintAs(alice);
        assertEq(market.tokenURI(id), "ipfs://cid/0.json");
    }

    function test_TokenUriRevertsForMissingToken() public {
        vm.expectRevert(abi.encodeWithSelector(IERC721Errors.ERC721NonexistentToken.selector, 99));
        market.tokenURI(99);
    }

    function test_List() public {
        uint256 id = mintAs(alice);
        vm.expectEmit(true, false, false, true);
        emit Listed(id, 2 ether);
        vm.prank(alice);
        market.list(id, 2 ether);
        assertEq(market.harga(id), 2 ether);
    }

    function test_ListCanReprice() public {
        uint256 id = mintAndListAs(alice, 1 ether);
        vm.prank(alice);
        market.list(id, 3 ether);
        assertEq(market.harga(id), 3 ether);
    }

    function test_OnlyOwnerCanList() public {
        uint256 id = mintAs(alice);
        vm.prank(bob);
        vm.expectRevert(PixelMarket.NotTokenOwner.selector);
        market.list(id, 1 ether);
    }

    function test_ApprovedOperatorCannotList() public {
        uint256 id = mintAs(alice);
        vm.prank(alice);
        market.setApprovalForAll(bob, true);
        vm.prank(bob);
        vm.expectRevert(PixelMarket.NotTokenOwner.selector);
        market.list(id, 1 ether);
    }

    function test_ListRejectsZeroPrice() public {
        uint256 id = mintAs(alice);
        vm.prank(alice);
        vm.expectRevert(PixelMarket.ZeroPrice.selector);
        market.list(id, 0);
    }

    function test_ListRevertsForMissingToken() public {
        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSelector(IERC721Errors.ERC721NonexistentToken.selector, 5));
        market.list(5, 1 ether);
    }

    function test_Cancel() public {
        uint256 id = mintAndListAs(alice, 1 ether);
        vm.expectEmit(true, false, false, true);
        emit Cancelled(id);
        vm.prank(alice);
        market.cancelListing(id);
        assertEq(market.harga(id), 0);
    }

    function test_OnlyOwnerCanCancel() public {
        uint256 id = mintAndListAs(alice, 1 ether);
        vm.prank(bob);
        vm.expectRevert(PixelMarket.NotTokenOwner.selector);
        market.cancelListing(id);
        assertEq(market.harga(id), 1 ether);
    }

    function test_CancelRequiresListing() public {
        uint256 id = mintAs(alice);
        vm.prank(alice);
        vm.expectRevert(PixelMarket.NotListed.selector);
        market.cancelListing(id);
    }

    function test_Buy() public {
        uint256 id = mintAndListAs(alice, 1 ether);
        uint256 aliceBefore = alice.balance;
        uint256 bobBefore = bob.balance;

        vm.expectEmit(true, true, true, true);
        emit Transfer(alice, bob, id);
        vm.expectEmit(true, false, false, true);
        emit Sold(id, alice, bob, 1 ether);
        vm.prank(bob);
        market.buy{value: 1 ether}(id);

        assertEq(market.ownerOf(id), bob);
        assertEq(market.harga(id), 0);
        assertEq(alice.balance, aliceBefore + 1 ether);
        assertEq(bob.balance, bobBefore - 1 ether);
        assertEq(address(market).balance, 0);
    }

    function test_BuyRejectsWrongPayment() public {
        uint256 id = mintAndListAs(alice, 1 ether);
        vm.startPrank(bob);
        vm.expectRevert(PixelMarket.WrongPayment.selector);
        market.buy{value: 0.5 ether}(id);
        vm.expectRevert(PixelMarket.WrongPayment.selector);
        market.buy{value: 2 ether}(id);
        vm.stopPrank();
    }

    function test_BuyRequiresListing() public {
        uint256 id = mintAs(alice);
        vm.prank(bob);
        vm.expectRevert(PixelMarket.NotListed.selector);
        market.buy{value: 1 ether}(id);
    }

    function test_BuyRevertsForMissingToken() public {
        vm.prank(bob);
        vm.expectRevert(PixelMarket.NotListed.selector);
        market.buy{value: 1 ether}(42);
    }

    function test_CannotBuyOwnToken() public {
        uint256 id = mintAndListAs(alice, 1 ether);
        vm.prank(alice);
        vm.expectRevert(PixelMarket.CannotBuyOwnToken.selector);
        market.buy{value: 1 ether}(id);
    }

    function test_CannotBuyTwice() public {
        uint256 id = mintAndListAs(alice, 1 ether);
        vm.prank(bob);
        market.buy{value: 1 ether}(id);
        vm.prank(carol);
        vm.expectRevert(PixelMarket.NotListed.selector);
        market.buy{value: 1 ether}(id);
    }

    function test_BuyerCanRelist() public {
        uint256 id = mintAndListAs(alice, 1 ether);
        vm.prank(bob);
        market.buy{value: 1 ether}(id);
        vm.prank(bob);
        market.list(id, 2 ether);
        vm.prank(carol);
        market.buy{value: 2 ether}(id);
        assertEq(market.ownerOf(id), carol);
    }

    function test_BuyRevertsWhenSellerRejectsEth() public {
        uint256 id = mintAndListAs(alice, 1 ether);
        vm.etch(alice, REVERTS);
        vm.prank(bob);
        vm.expectRevert(PixelMarket.PaymentFailed.selector);
        market.buy{value: 1 ether}(id);
        assertEq(market.ownerOf(id), alice);
        assertEq(market.harga(id), 1 ether);
    }

    function test_ReentrantSellerCannotBreakState() public {
        uint256 other = mintAndListAs(alice, 1 ether);
        Reenterer seller = new Reenterer(market);
        uint256 id = seller.mintAndList{value: fee}(1 ether, other);
        uint256 aliceBefore = alice.balance;

        vm.prank(bob);
        market.buy{value: 1 ether}(id);

        assertEq(market.ownerOf(id), bob);
        assertEq(market.ownerOf(other), address(seller));
        assertEq(market.harga(id), 0);
        assertEq(market.harga(other), 0);
        assertEq(alice.balance, aliceBefore + 1 ether);
        assertEq(address(market).balance, 0);
    }

    function test_TransferClearsListing() public {
        uint256 id = mintAndListAs(alice, 1 ether);
        vm.prank(alice);
        market.transferFrom(alice, bob, id);
        assertEq(market.harga(id), 0);

        vm.prank(carol);
        vm.expectRevert(PixelMarket.NotListed.selector);
        market.buy{value: 1 ether}(id);
    }

    function test_SafeTransferByOperatorClearsListing() public {
        uint256 id = mintAndListAs(alice, 1 ether);
        vm.prank(alice);
        market.approve(bob, id);
        vm.prank(bob);
        market.safeTransferFrom(alice, bob, id);
        assertEq(market.ownerOf(id), bob);
        assertEq(market.harga(id), 0);
    }

    function testFuzz_BuyPaysSeller(uint96 h) public {
        vm.assume(h > 0);
        vm.deal(bob, h);
        uint256 id = mintAndListAs(alice, h);
        uint256 before = alice.balance;
        vm.prank(bob);
        market.buy{value: h}(id);
        assertEq(alice.balance - before, h);
        assertEq(bob.balance, 0);
    }

    function testFuzz_ListPrice(uint256 h) public {
        uint256 id = mintAs(alice);
        vm.prank(alice);
        if (h == 0) {
            vm.expectRevert(PixelMarket.ZeroPrice.selector);
            market.list(id, h);
        } else {
            market.list(id, h);
            assertEq(market.harga(id), h);
        }
    }
}
