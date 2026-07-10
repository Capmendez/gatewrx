const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("GatewrxGate", function () {
    let owner, user1, user2;
    let gateToken, gateNFT, gate;
    const MIN_BALANCE = ethers.parseEther("100"); // 100 GATE tokens

    beforeEach(async function () {
        [owner, user1, user2] = await ethers.getSigners();

        // Deploy mock token and NFT
        const Token = await ethers.getContractFactory("GatewrxToken");
        gateToken = await Token.deploy();

        const NFT = await ethers.getContractFactory("GatewrxNFT");
        gateNFT = await NFT.deploy();

        // Deploy gate contract with ERC-20 gating mode
        const Gate = await ethers.getContractFactory("GatewrxGate");
        gate = await Gate.deploy(
            await gateToken.getAddress(),
            await gateNFT.getAddress(),
            MIN_BALANCE,
            false // ERC-20 mode
        );
    });

    it("should grant access to a user with sufficient token balance", async function () {
        // Give user1 enough tokens
        await gateToken.mint(user1.address, ethers.parseEther("200"));
        expect(await gate.hasAccess(user1.address)).to.equal(true);

        // Should execute gated action without reverting
        await expect(gate.connect(user1).executeGatedAction()).to.not.be.reverted;
    });

    it("should deny access to a user with insufficient token balance", async function () {
        // user2 has no tokens
        expect(await gate.hasAccess(user2.address)).to.equal(false);

        // Should revert with AccessDenied
        await expect(gate.connect(user2).executeGatedAction())
            .to.be.revertedWithCustomError(gate, "AccessDenied");
    });

    it("should allow only the owner to update the minimum balance threshold", async function () {
        const newMinBalance = ethers.parseEther("500");

        // Owner can update
        await expect(gate.connect(owner).setMinBalance(newMinBalance))
            .to.emit(gate, "AccessThresholdUpdated")
            .withArgs(newMinBalance);

        expect(await gate.minTokenBalance()).to.equal(newMinBalance);

        // Non-owner cannot update
        await expect(gate.connect(user1).setMinBalance(newMinBalance))
            .to.be.revertedWithCustomError(gate, "OwnableUnauthorizedAccount");
    });

    it("should grant access via NFT when in NFT gating mode", async function () {
        // Switch to NFT gating mode
        await gate.connect(owner).setGatingMode(true);

        // Mint NFT to user1
        await gateNFT.mint(user1.address);

        expect(await gate.hasAccess(user1.address)).to.equal(true);
        expect(await gate.hasAccess(user2.address)).to.equal(false);
    });
});
