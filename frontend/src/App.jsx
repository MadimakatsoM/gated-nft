import { useState, useEffect } from "react";
import { ethers } from "ethers";
import ABC_ABI from "./abi/ABC.json";
import "./App.css";

const API = "http://localhost:3001/api";
const CONTRACT_ADDRESS = "0x01Af81B129864Ae4D267C40A06D3d85E7CA35749";
const TOKEN_ID = 0;

function Landing({ onConnect, loading }) {
  return (
    <div className="screen landing">
      <div className="badge">ERC-1155 · Sepolia</div>
      <h1 className="headline"><span className="accent">Members</span><br />Only.</h1>
      <p className="sub">Hold the ABC NFT to unlock exclusive access. No NFT, no entry.</p>
      <button className="btn-primary" onClick={onConnect} disabled={loading}>
        {loading ? <span className="spinner" /> : "Connect Wallet"}
      </button>
    </div>
  );
}

function Checking({ wallet }) {
  return (
    <div className="screen checking">
      <div className="pulse-ring" />
      <p className="checking-label">Verifying ownership</p>
      <code className="wallet-addr">{wallet.slice(0, 6)}…{wallet.slice(-4)}</code>
    </div>
  );
}

function Denied({ wallet, onDisconnect, onRecheck, loading }) {
  return (
    <div className="screen denied">
      <div className="icon-circle denied-icon">✕</div>
      <h2>Access Denied</h2>
      <p>Your wallet doesn't hold ABC token #{TOKEN_ID}.</p>
      <code className="wallet-addr">{wallet.slice(0, 6)}…{wallet.slice(-4)}</code>
      <div className="btn-row">
        <a className="btn-secondary" href={`https://sepolia.etherscan.io/address/${CONTRACT_ADDRESS}`} target="_blank" rel="noreferrer">
          Get NFT ↗
        </a>
        <button className="btn-secondary" onClick={onRecheck} disabled={loading}>
          {loading ? <span className="spinner dark" /> : "Check Access"}
        </button>
      </div>
      <button className="btn-ghost" onClick={onDisconnect}>Disconnect</button>
    </div>
  );
}

function Granted({ wallet, metadata, onDisconnect, onRecheck, loading }) {
  return (
    <div className="screen granted">
      <div className="icon-circle granted-icon">✓</div>
      <h2>Access Granted</h2>
      <code className="wallet-addr">{wallet.slice(0, 6)}…{wallet.slice(-4)}</code>

      <div className="nft-card">
        <div className="nft-card-header">
          <span className="nft-label">Your NFT</span>
          <span className="nft-id">#{TOKEN_ID}</span>
        </div>
        <div className="nft-meta">
          <div className="meta-row"><span>Contract</span><a href={`https://sepolia.etherscan.io/address/${CONTRACT_ADDRESS}`} target="_blank" rel="noreferrer">{CONTRACT_ADDRESS.slice(0,6)}…{CONTRACT_ADDRESS.slice(-4)} ↗</a></div>
          <div className="meta-row"><span>Token ID</span><span>{TOKEN_ID}</span></div>
          <div className="meta-row"><span>Standard</span><span>ERC-1155</span></div>
          <div className="meta-row"><span>Network</span><span>Sepolia</span></div>
          {metadata?.name        && <div className="meta-row"><span>Name</span><span>{metadata.name}</span></div>}
          {metadata?.description && <div className="meta-row"><span>Description</span><span>{metadata.description}</span></div>}
        </div>
      </div>

      <div className="protected-content">
        <h3>🔒 Protected Content</h3>
        <p>This area is exclusively visible to ABC NFT holders. Welcome to the club.</p>
      </div>

      <div className="btn-row">
        <button className="btn-secondary" onClick={onRecheck} disabled={loading}>
          {loading ? <span className="spinner dark" /> : "Check Access"}
        </button>
        <button className="btn-ghost" onClick={onDisconnect}>Disconnect</button>
      </div>
    </div>
  );
}

export default function App() {
  const [wallet,   setWallet]   = useState(null);
  const [jwtToken, setJwtToken] = useState(null);
  const [metadata, setMetadata] = useState(null);
  const [screen,   setScreen]   = useState("landing");
  const [loading,  setLoading]  = useState(false);

  // Disconnect / account switch listener
  useEffect(() => {
    if (!window.ethereum) return;
    const handleAccountsChanged = (accounts) => {
      if (accounts.length === 0) {
        disconnect();
      } else if (wallet && accounts[0].toLowerCase() !== wallet.toLowerCase()) {
        verifyAccess(accounts[0]);
      }
    };
    window.ethereum.on("accountsChanged", handleAccountsChanged);
    return () => window.ethereum.removeListener("accountsChanged", handleAccountsChanged);
  }, [wallet]);

  async function fetchMetadata(provider) {
    try {
      const contract = new ethers.Contract(CONTRACT_ADDRESS, ABC_ABI.abi, provider);
      const uri = await contract.uri(TOKEN_ID);
      if (uri?.startsWith("http")) {
        const res = await fetch(uri);
        if (res.ok) setMetadata(await res.json());
      }
    } catch (_) {}
  }

  async function verifyAccess(address) {
    setScreen("checking");
    setLoading(true);
    try {
      const res = await fetch(`${API}/gate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address, tokenId: TOKEN_ID }),
      });
      const data = await res.json();
      if (res.ok) { setJwtToken(data.token); setScreen("granted"); }
      else         { setJwtToken(null);       setScreen("denied");  }
    } catch {
      setScreen("denied");
    }
    setLoading(false);
  }

  async function connectWallet() {
    if (!window.ethereum) return alert("MetaMask not found.");
    setLoading(true);
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      await provider.send("eth_requestAccounts", []);
      const signer  = await provider.getSigner();
      const address = await signer.getAddress();
      setWallet(address);
      fetchMetadata(provider);
      await verifyAccess(address);
    } catch {
      setScreen("landing");
    }
    setLoading(false);
  }

  function disconnect() {
    setWallet(null); setJwtToken(null); setMetadata(null); setScreen("landing");
  }

  return (
    <div className="root">
      <div className="card">
        {screen === "landing"  && <Landing   onConnect={connectWallet} loading={loading} />}
        {screen === "checking" && <Checking  wallet={wallet} />}
        {screen === "denied"   && <Denied    wallet={wallet} onDisconnect={disconnect} onRecheck={() => verifyAccess(wallet)} loading={loading} />}
        {screen === "granted"  && <Granted   wallet={wallet} metadata={metadata} onDisconnect={disconnect} onRecheck={() => verifyAccess(wallet)} loading={loading} />}
      </div>
      <footer>ABC NFT Gate · Sepolia Testnet</footer>
    </div>
  );
}
