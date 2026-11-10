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

    function mintAndList(uint256 price, uint256 target_) external payable returns (uint256) {
        target = target_;
        return market.mint{value: msg.value}(price);
    }

    receive() external payable {
        market.buy{value: msg.value}(target);
    }
}

contract PixelMarketTest is Test {
    event Transfer(address indexed from, address indexed to, uint256 indexed tokenId);
    event Listed(uint256 indexed tokenId, address indexed seller, uint256 price);
    event ListingCancelled(uint256 indexed tokenId, address indexed seller);
    event Sold(uint256 indexed tokenId, address indexed seller, address indexed buyer, uint256 price);

    string constant BASE = "ipfs://cid/";
    uint256 constant FEE = 0.01 ether;
    bytes constant REVERTS = hex"60006000fd";

    PixelMarket market;
    address treasury = makeAddr("treasury");
    address alice = makeAddr("alice");
    address bob = makeAddr("bob");
    address carol = makeAddr("carol");

    function setUp() public {
        vm.prank(treasury);
        market = new PixelMarket(BASE, 100);
        vm.deal(alice, 100 ether);
        vm.deal(bob, 100 ether);
        vm.deal(carol, 100 ether);
    }

    function mintAs(address who, uint256 price) internal returns (uint256) {
        vm.prank(who);
        return market.mint{value: FEE}(price);
    }

    function uri(uint256 id) internal pure returns (string memory) {
        return string.concat(BASE, vm.toString(id), ".json");
    }

    function test_Constructor() public view {
        assertEq(market.name(), "Pixel Market Collection");
        assertEq(market.symbol(), "PIXEL");
        assertEq(market.maxSupply(), 100);
        assertEq(market.totalSupply(), 0);
        assertEq(market.treasury(), treasury);
        assertEq(market.MINT_PRICE(), FEE);
    }

    function test_Mint() public {
        vm.expectEmit(true, true, true, true);
        emit Transfer(address(0), alice, 0);
        assertEq(mintAs(alice, 0), 0);
        assertEq(mintAs(bob, 0), 1);

        assertEq(market.totalSupply(), 2);
        assertEq(market.ownerOf(0), alice);
        assertEq(market.ownerOf(1), bob);
        assertEq(market.balanceOf(alice), 1);
        assertEq(market.priceOf(0), 0);
    }

    function test_MintFeeGoesToTreasury() public {
        uint256 before = alice.balance;
        mintAs(alice, 0);
        mintAs(bob, 0);
        assertEq(treasury.balance, 2 * FEE);
        assertEq(alice.balance, before - FEE);
        assertEq(address(market).balance, 0);
    }

    function test_MintRejectsWrongFee() public {
        vm.startPrank(alice);
        vm.expectRevert(PixelMarket.WrongPayment.selector);
        market.mint(0);
        vm.expectRevert(PixelMarket.WrongPayment.selector);
        market.mint{value: FEE - 1}(0);
        vm.expectRevert(PixelMarket.WrongPayment.selector);
        market.mint{value: FEE + 1}(0);
        vm.stopPrank();
        assertEq(market.totalSupply(), 0);
    }

    function test_MintAndList() public {
        vm.expectEmit(true, true, false, true);
        emit Listed(0, alice, 1 ether);
        uint256 id = mintAs(alice, 1 ether);
        assertEq(market.priceOf(id), 1 ether);
    }

    function test_MintsInOrderFromZero() public {
        for (uint256 i; i < 100; i++) {
            assertEq(mintAs(alice, 0), i);
            assertEq(market.tokenURI(i), uri(i));
        }
        assertEq(market.totalSupply(), 100);
        assertEq(treasury.balance, 100 * FEE);
    }

    function test_SoldOut() public {
        vm.prank(treasury);
        PixelMarket small = new PixelMarket(BASE, 2);
        small.mint{value: FEE}(0);
        small.mint{value: FEE}(0);
        vm.expectRevert(PixelMarket.SoldOut.selector);
        small.mint{value: FEE}(0);
        assertEq(small.totalSupply(), 2);
    }

    function test_ZeroSupplyIsSoldOut() public {
        PixelMarket empty = new PixelMarket(BASE, 0);
        vm.expectRevert(PixelMarket.SoldOut.selector);
        empty.mint{value: FEE}(0);
    }

    function test_TokenUri() public {
        uint256 id = mintAs(alice, 0);
        assertEq(market.tokenURI(id), "ipfs://cid/0.json");
    }

    function test_TokenUriRevertsForMissingToken() public {
        vm.expectRevert(abi.encodeWithSelector(IERC721Errors.ERC721NonexistentToken.selector, 99));
        market.tokenURI(99);
    }

    function test_List() public {
        uint256 id = mintAs(alice, 0);
        vm.expectEmit(true, true, false, true);
        emit Listed(id, alice, 2 ether);
        vm.prank(alice);
        market.list(id, 2 ether);
        assertEq(market.priceOf(id), 2 ether);
    }

    function test_ListCanReprice() public {
        uint256 id = mintAs(alice, 1 ether);
        vm.prank(alice);
        market.list(id, 3 ether);
        assertEq(market.priceOf(id), 3 ether);
    }

    function test_OnlyOwnerCanList() public {
        uint256 id = mintAs(alice, 0);
        vm.prank(bob);
        vm.expectRevert(PixelMarket.NotTokenOwner.selector);
        market.list(id, 1 ether);
    }

    function test_ApprovedOperatorCannotList() public {
        uint256 id = mintAs(alice, 0);
        vm.prank(alice);
        market.setApprovalForAll(bob, true);
        vm.prank(bob);
        vm.expectRevert(PixelMarket.NotTokenOwner.selector);
        market.list(id, 1 ether);
    }

    function test_ListRejectsZeroPrice() public {
        uint256 id = mintAs(alice, 0);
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
        uint256 id = mintAs(alice, 1 ether);
        vm.expectEmit(true, true, false, true);
        emit ListingCancelled(id, alice);
        vm.prank(alice);
        market.cancelListing(id);
        assertEq(market.priceOf(id), 0);
    }

    function test_OnlyOwnerCanCancel() public {
        uint256 id = mintAs(alice, 1 ether);
        vm.prank(bob);
        vm.expectRevert(PixelMarket.NotTokenOwner.selector);
        market.cancelListing(id);
        assertEq(market.priceOf(id), 1 ether);
    }

    function test_CancelRequiresListing() public {
        uint256 id = mintAs(alice, 0);
        vm.prank(alice);
        vm.expectRevert(PixelMarket.NotListed.selector);
        market.cancelListing(id);
    }

    function test_Buy() public {
        uint256 id = mintAs(alice, 1 ether);
        uint256 aliceBefore = alice.balance;
        uint256 bobBefore = bob.balance;

        vm.expectEmit(true, true, true, true);
        emit Transfer(alice, bob, id);
        vm.expectEmit(true, true, true, true);
        emit Sold(id, alice, bob, 1 ether);
        vm.prank(bob);
        market.buy{value: 1 ether}(id);

        assertEq(market.ownerOf(id), bob);
        assertEq(market.priceOf(id), 0);
        assertEq(alice.balance, aliceBefore + 1 ether);
        assertEq(bob.balance, bobBefore - 1 ether);
        assertEq(address(market).balance, 0);
    }

    function test_BuyRejectsWrongPayment() public {
        uint256 id = mintAs(alice, 1 ether);
        vm.startPrank(bob);
        vm.expectRevert(PixelMarket.WrongPayment.selector);
        market.buy{value: 0.5 ether}(id);
        vm.expectRevert(PixelMarket.WrongPayment.selector);
        market.buy{value: 2 ether}(id);
        vm.stopPrank();
    }

    function test_BuyRequiresListing() public {
        uint256 id = mintAs(alice, 0);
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
        uint256 id = mintAs(alice, 1 ether);
        vm.prank(alice);
        vm.expectRevert(PixelMarket.CannotBuyOwnToken.selector);
        market.buy{value: 1 ether}(id);
    }

    function test_CannotBuyTwice() public {
        uint256 id = mintAs(alice, 1 ether);
        vm.prank(bob);
        market.buy{value: 1 ether}(id);
        vm.prank(carol);
        vm.expectRevert(PixelMarket.NotListed.selector);
        market.buy{value: 1 ether}(id);
    }

    function test_BuyerCanRelist() public {
        uint256 id = mintAs(alice, 1 ether);
        vm.prank(bob);
        market.buy{value: 1 ether}(id);
        vm.prank(bob);
        market.list(id, 2 ether);
        vm.prank(carol);
        market.buy{value: 2 ether}(id);
        assertEq(market.ownerOf(id), carol);
    }

    function test_BuyRevertsWhenSellerRejectsEth() public {
        uint256 id = mintAs(alice, 1 ether);
        vm.etch(alice, REVERTS);
        vm.prank(bob);
        vm.expectRevert(PixelMarket.PaymentFailed.selector);
        market.buy{value: 1 ether}(id);
        assertEq(market.ownerOf(id), alice);
        assertEq(market.priceOf(id), 1 ether);
    }

    function test_BuyBlocksReentrancy() public {
        uint256 other = mintAs(alice, 1 ether);
        Reenterer seller = new Reenterer(market);
        uint256 id = seller.mintAndList{value: FEE}(1 ether, other);

        vm.prank(bob);
        vm.expectRevert(PixelMarket.PaymentFailed.selector);
        market.buy{value: 1 ether}(id);
        assertEq(market.ownerOf(other), alice);
        assertEq(market.ownerOf(id), address(seller));
    }

    function test_TransferClearsListing() public {
        uint256 id = mintAs(alice, 1 ether);
        vm.prank(alice);
        market.transferFrom(alice, bob, id);
        assertEq(market.priceOf(id), 0);

        vm.prank(carol);
        vm.expectRevert(PixelMarket.NotListed.selector);
        market.buy{value: 1 ether}(id);
    }

    function test_SafeTransferByOperatorClearsListing() public {
        uint256 id = mintAs(alice, 1 ether);
        vm.prank(alice);
        market.approve(bob, id);
        vm.prank(bob);
        market.safeTransferFrom(alice, bob, id);
        assertEq(market.ownerOf(id), bob);
        assertEq(market.priceOf(id), 0);
    }

    function testFuzz_BuyPaysSeller(uint96 price) public {
        vm.assume(price > 0);
        vm.deal(bob, price);
        uint256 id = mintAs(alice, price);
        uint256 before = alice.balance;
        vm.prank(bob);
        market.buy{value: price}(id);
        assertEq(alice.balance - before, price);
        assertEq(bob.balance, 0);
    }

    function testFuzz_ListPrice(uint256 price) public {
        uint256 id = mintAs(alice, 0);
        vm.prank(alice);
        if (price == 0) {
            vm.expectRevert(PixelMarket.ZeroPrice.selector);
            market.list(id, price);
        } else {
            market.list(id, price);
            assertEq(market.priceOf(id), price);
        }
    }
}
