// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";

contract PixelMarket is ERC721 {
    event Minted(address indexed ke, uint256 indexed id);
    event Listed(uint256 indexed id, uint256 harga);
    event Cancelled(uint256 indexed id);
    event Sold(uint256 indexed id, address dari, address ke, uint256 harga);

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
    mapping(uint256 => uint256) public harga;

    string private baseUri;

    constructor(string memory baseUri_, uint256 maxSupply_) ERC721("Pixel Market", "PIXEL") {
        baseUri = baseUri_;
        maxSupply = maxSupply_;
        treasury = msg.sender;
    }

    function tokenURI(uint256 id) public view override returns (string memory) {
        _requireOwned(id);
        return string.concat(baseUri, Strings.toString(id), ".json");
    }

    function mint() external payable returns (uint256 id) {
        id = totalSupply;
        if (id >= maxSupply) revert SoldOut();
        if (msg.value != MINT_PRICE) revert WrongPayment();
        totalSupply++;

        _mint(msg.sender, id);
        emit Minted(msg.sender, id);

        (bool ok,) = treasury.call{value: msg.value}("");
        if (!ok) revert PaymentFailed();
    }

    function list(uint256 id, uint256 h) external {
        if (ownerOf(id) != msg.sender) revert NotTokenOwner();
        if (h == 0) revert ZeroPrice();
        harga[id] = h;
        emit Listed(id, h);
    }

    function cancelListing(uint256 id) external {
        if (ownerOf(id) != msg.sender) revert NotTokenOwner();
        if (harga[id] == 0) revert NotListed();
        harga[id] = 0;
        emit Cancelled(id);
    }

    function buy(uint256 id) external payable {
        uint256 h = harga[id];
        if (h == 0) revert NotListed();
        if (msg.value != h) revert WrongPayment();
        address dari = ownerOf(id);
        if (dari == msg.sender) revert CannotBuyOwnToken();

        harga[id] = 0;
        _transfer(dari, msg.sender, id);
        emit Sold(id, dari, msg.sender, h);

        (bool ok,) = dari.call{value: h}("");
        if (!ok) revert PaymentFailed();
    }

    function _update(address to, uint256 id, address auth) internal override returns (address) {
        harga[id] = 0;
        return super._update(to, id, auth);
    }
}
