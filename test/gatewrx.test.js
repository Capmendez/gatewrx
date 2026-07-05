const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("Gatewrx Gating Assets", function () {
  let token;
  let nft;
  let owner;
  let addr1;
  let addr2;

  beforeEach(async function () {
    // Get accounts
    [owner, addr1, addr2] = await ethers.getSigners();

    // Deploy ERC-20
    const GatewrxToken = await ethers.getContractFactory("GatewrxToken");
    token = await GatewrxToken.deploy();

    // Deploy ERC-721
    const GatewrxNFT = await ethers.getContractFactory("GatewrxNFT");
    nft = await GatewrxNFT.deploy();
  });

  describe("GatewrxToken (ERC-20)", function () {
    it("should deploy with the correct name, symbol, and initial supply", async function () {
      expect(await token.name()).to.equal("Gatewrx Token");
      expect(await token.symbol()).to.equal("GATE");
      
      const ownerBalance = await token.balanceOf(owner.address);
      const expectedInitialSupply = ethers.parseUnits("1000000", 18);
      expect(ownerBalance).to.equal(expectedInitialSupply);
    });

    it("should allow any user to mint tokens and check balance", async function () {
      const mintAmount = ethers.parseUnits("500", 18);
      
      // addr1 mints to their own address
      await expect(token.connect(addr1).mint(addr1.address, mintAmount))
        .to.changeTokenBalance(token, addr1, mintAmount);

      expect(await token.balanceOf(addr1.address)).to.equal(mintAmount);
    });
  });

  describe("GatewrxNFT (ERC-721)", function () {
    it("should deploy with the correct name and symbol", async function () {
      expect(await nft.name()).to.equal("Gatewrx NFT");
      expect(await nft.symbol()).to.equal("GWXNFT");
      expect(await nft.getNextTokenId()).to.equal(0);
    });

    it("should allow any user to mint an NFT, verify balance, and track ownership", async function () {
      // addr1 mints an NFT
      await expect(nft.connect(addr1).mint(addr1.address))
        .to.emit(nft, "Transfer")
        .withArgs(ethers.ZeroAddress, addr1.address, 0);

      expect(await nft.balanceOf(addr1.address)).to.equal(1);
      expect(await nft.ownerOf(0)).to.equal(addr1.address);
      expect(await nft.getNextTokenId()).to.equal(1);

      // addr2 mints another NFT
      await expect(nft.connect(addr2).mint(addr2.address))
        .to.emit(nft, "Transfer")
        .withArgs(ethers.ZeroAddress, addr2.address, 1);

      expect(await nft.balanceOf(addr2.address)).to.equal(1);
      expect(await nft.ownerOf(1)).to.equal(addr2.address);
      expect(await nft.getNextTokenId()).to.equal(2);
    });
  });
});
