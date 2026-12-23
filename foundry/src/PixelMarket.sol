// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";

// PixelMarket: koleksi NFT (ERC-721) sekaligus marketplace-nya.
contract PixelMarket is ERC721 {
    uint256 public constant MINT_PRICE = 0.0001 ether; // harga mint
    uint256 public constant MAX_SUPPLY = 100; // jumlah NFT maksimal
    string public constant BASE_URI = "ipfs://bafybeieioggiw73anocoqcq6qprhcqyunje2pmqlaumtjuo6dxx7iqjbrq/";

    address public kas; // wallet yang men-deploy, menerima uang mint
    uint256 public totalSupply; // jumlah NFT yang sudah di-mint
    mapping(uint256 => uint256) public harga; // harga jual dalam wei, 0 = tidak dijual

    // Data satu NFT, dipakai oleh semuaNft()
    struct Nft {
        uint256 id;
        address pemilik;
        uint256 harga;
        string uri;
    }

    event Minted(address indexed ke, uint256 indexed id);
    event Listed(uint256 indexed id, uint256 harga);
    event Cancelled(uint256 indexed id);
    event Sold(uint256 indexed id, address dari, address ke, uint256 harga);

    constructor() ERC721("Pixel Market", "PIXEL") {
        kas = msg.sender;
    }

    // Bayar tepat MINT_PRICE, dapat NFT berikutnya: #0, #1, #2, ...
    function mint() external payable {
        require(totalSupply < MAX_SUPPLY, "Sold out");
        require(msg.value == MINT_PRICE, "Wrong payment");

        uint256 id = totalSupply;
        totalSupply++;
        _mint(msg.sender, id);
        emit Minted(msg.sender, id);

        (bool ok,) = kas.call{value: msg.value}(""); // teruskan uang mint ke kas
        require(ok, "Payment failed");
    }

    // Pemilik memasang harga jual (atau mengganti harganya)
    function list(uint256 id, uint256 hargaBaru) external {
        require(ownerOf(id) == msg.sender, "Not the owner");
        require(hargaBaru > 0, "Price must be above 0");

        harga[id] = hargaBaru;
        emit Listed(id, hargaBaru);
    }

    // Pemilik membatalkan penjualan
    function cancelListing(uint256 id) external {
        require(ownerOf(id) == msg.sender, "Not the owner");
        require(harga[id] > 0, "Not for sale");

        harga[id] = 0;
        emit Cancelled(id);
    }

    // Bayar tepat sebesar harga: NFT pindah ke pembeli, ETH langsung ke penjual
    function buy(uint256 id) external payable {
        uint256 hargaJual = harga[id];
        address penjual = ownerOf(id);
        require(hargaJual > 0, "Not for sale");
        require(msg.value == hargaJual, "Wrong payment");
        require(penjual != msg.sender, "You already own this NFT");

        _transfer(penjual, msg.sender, id); // harga[id] ikut jadi 0 (lihat _update)
        emit Sold(id, penjual, msg.sender, hargaJual);

        (bool ok,) = penjual.call{value: hargaJual}(""); // bayar penjual
        require(ok, "Payment failed");
    }

    // Link metadata NFT di IPFS, misalnya ipfs://<cid>/7.json
    function tokenURI(uint256 id) public view override returns (string memory) {
        _requireOwned(id); // error kalau NFT #id belum di-mint
        return string.concat(BASE_URI, Strings.toString(id), ".json");
    }

    // Semua NFT sekaligus, supaya frontend cukup membaca satu fungsi
    function semuaNft() external view returns (Nft[] memory daftar) {
        daftar = new Nft[](totalSupply);
        for (uint256 id = 0; id < totalSupply; id++) {
            daftar[id] = Nft({id: id, pemilik: ownerOf(id), harga: harga[id], uri: tokenURI(id)});
        }
    }

    // Dipanggil ERC721 setiap kali NFT pindah pemilik (mint, buy, atau transfer biasa).
    // Kita hapus harganya, supaya pemilik baru tidak terikat harga dari pemilik lama.
    function _update(address to, uint256 id, address auth) internal override returns (address) {
        harga[id] = 0;
        return super._update(to, id, auth);
    }
}
