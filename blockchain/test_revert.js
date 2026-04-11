const { ethers } = require("hardhat");

async function main() {
    const addresses = require("../frontend/src/lib/contracts/config").CONTRACT_ADDRESSES;
    const Treasury = await ethers.getContractFactory("Treasury");
    const treasury = Treasury.attach(addresses.Treasury);

    console.log("Treasury attached at:", treasury.target);

    // Let's try to query the nonces to see if we can call the contract
    const nonce = await treasury.nonces(ethers.ZeroAddress);
    console.log("Nonce query works, contract is alive. nonce:", nonce.toString());
}

main().catch(console.error);
