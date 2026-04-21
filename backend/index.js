require("dotenv").config();
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const { ethers } = require("ethers");
const jwt = require("jsonwebtoken");
const contractABI = require("./abi/ABC.json");

const app = express();
app.use(helmet());
app.use(cors());
app.use(express.json());

const CONTRACT_ADDRESS = "0x01Af81B129864Ae4D267C40A06D3d85E7CA35749";
const JWT_SECRET = process.env.JWT_SECRET || "change_this_secret";

const provider = new ethers.JsonRpcProvider(process.env.SEPOLIA_URL);
const ownerWallet = new ethers.Wallet(process.env.PRIVATE_KEY, provider);
const contract = new ethers.Contract(CONTRACT_ADDRESS, contractABI.abi, ownerWallet);

// Check if a wallet holds a specific token (for gating)
app.get("/api/holds/:address/:tokenId", async (req, res) => {
  try {
    const { address, tokenId } = req.params;
    const balance = await contract.balanceOf(address, tokenId);
    const holds = balance > 0n;
    res.json({ holds, balance: balance.toString() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Mint an NFT to an address (owner only)
app.post("/api/mint", async (req, res) => {
  try {
    const { to, amount } = req.body;
    if (!to || !amount) return res.status(400).json({ error: "to and amount are required" });
    const tx = await contract.mint(to, amount);
    await tx.wait();
    res.json({ success: true, txHash: tx.hash });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Generate a JWT if wallet holds a token (gated access)
app.post("/api/gate", async (req, res) => {
  try {
    const { address, tokenId } = req.body;
    if (!address || tokenId === undefined) return res.status(400).json({ error: "address and tokenId are required" });
    const balance = await contract.balanceOf(address, tokenId);
    if (balance === 0n) return res.status(403).json({ error: "Wallet does not hold this token" });
    const token = jwt.sign({ address, tokenId }, JWT_SECRET, { expiresIn: "1h" });
    res.json({ token });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Protected route example
app.get("/api/protected", (req, res) => {
  const auth = req.headers.authorization;
  if (!auth) return res.status(401).json({ error: "No token" });
  try {
    const decoded = jwt.verify(auth.split(" ")[1], JWT_SECRET);
    res.json({ message: "Access granted", wallet: decoded.address });
  } catch {
    res.status(401).json({ error: "Invalid token" });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
