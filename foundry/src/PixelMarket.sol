// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";

contract PixelMarket is ERC721, ReentrancyGuard {
    event Listed(uint256 indexed tokenId, address indexed seller, uint256 price);
    event ListingCancelled(uint256 indexed tokenId, address indexed seller);
    event Sold(uint256 indexed tokenId, address indexed seller, address indexed buyer, uint256 price);

    error SoldOut();
    error NotTokenOwner();
    error NotListed();
    error ZeroPrice();
    error WrongPayment();
    error CannotBuyOwnToken();
    error PaymentFailed();

    uint256 public constant MINT_PRICE = 0.0001 ether;
    address public immutable treasury;
    uint256 public immutable maxSupply;
    uint256 public totalSupply;
    mapping(uint256 => uint256) public priceOf;

    string private baseUri;

    constructor(string memory baseUri_, uint256 maxSupply_) ERC721("Pixel Market Collection", "PIXEL") {
        baseUri = baseUri_;
        maxSupply = maxSupply_;
        treasury = msg.sender;
    }

    function tokenURI(uint256 tokenId) public view override returns (string memory) {
        _requireOwned(tokenId);
        return string.concat(baseUri, Strings.toString(tokenId), ".json");
    }

    function mint(uint256 listPrice) external payable returns (uint256 tokenId) {
        tokenId = totalSupply;
        if (tokenId >= maxSupply) revert SoldOut();
        if (msg.value != MINT_PRICE) revert WrongPayment();
        totalSupply++;

        _mint(msg.sender, tokenId);
        if (listPrice > 0) _list(tokenId, listPrice);

        (bool ok,) = treasury.call{value: msg.value}("");
        if (!ok) revert PaymentFailed();
    }

    function list(uint256 tokenId, uint256 price) external {
        if (ownerOf(tokenId) != msg.sender) revert NotTokenOwner();
        if (price == 0) revert ZeroPrice();
        _list(tokenId, price);
    }

    function cancelListing(uint256 tokenId) external {
        if (ownerOf(tokenId) != msg.sender) revert NotTokenOwner();
        if (priceOf[tokenId] == 0) revert NotListed();
        delete priceOf[tokenId];
        emit ListingCancelled(tokenId, msg.sender);
    }

    function buy(uint256 tokenId) external payable nonReentrant {
        uint256 price = priceOf[tokenId];
        if (price == 0) revert NotListed();
        if (msg.value != price) revert WrongPayment();
        address seller = ownerOf(tokenId);
        if (seller == msg.sender) revert CannotBuyOwnToken();

        _transfer(seller, msg.sender, tokenId);
        emit Sold(tokenId, seller, msg.sender, price);

        (bool ok,) = seller.call{value: price}("");
        if (!ok) revert PaymentFailed();
    }

    function _list(uint256 tokenId, uint256 price) private {
        priceOf[tokenId] = price;
        emit Listed(tokenId, msg.sender, price);
    }

    function _update(address to, uint256 tokenId, address auth) internal override returns (address) {
        delete priceOf[tokenId];
        return super._update(to, tokenId, auth);
    }
}
