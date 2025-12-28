import { useState, useMemo, useEffect, useRef, useCallback } from 'react'
import { useConnect, useAccount, useDisconnect, useWriteContract, useWaitForTransactionReceipt, usePublicClient } from 'wagmi'
import { Wallet, Receipt, LogOut, Loader2, ExternalLink, Coins, RefreshCw, Key, ShieldCheck, Download, Twitter, AlertCircle, ArrowLeft, Copy, Check, Link } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { parseUnits, formatUnits } from 'viem'
import { BillSplitterABI } from './contracts/BillSplitterABI'
import { toPng } from 'html-to-image'

// Configuration
const CONFIG = {
  CONTRACT_ADDRESS: '0xccBB1d0d30fe4bDFB8D51Fe8AAFC526B5a967281' as `0x${string}`,
  DEFAULT_TOKENS: [
    { name: 'AlphaUSD', address: '0x20c0000000000000000000000000000000000001', symbol: 'Alpha' }
  ] as const
}

const TempoLogo = ({ className, width = 120, height = 31 }: { className?: string, width?: number | string, height?: number | string }) => (
  <svg className={className} width={width} height={height} viewBox="0 0 676 159" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Tempo">
    <path d="M629.734 106.649C641.23 106.649 651.843 98.3335 651.843 81.885C651.843 65.4364 641.23 57.1208 629.734 57.1208C618.238 57.1208 607.625 65.4364 607.625 81.885C607.625 98.3335 618.238 106.649 629.734 106.649ZM629.734 35.7273C655.73 35.7273 675.367 55.0061 675.367 81.885C675.367 108.764 655.738 128.043 629.734 128.043C603.73 128.043 584.101 108.589 584.101 81.885C584.101 55.181 603.73 35.7273 629.734 35.7273Z" fill="currentColor"></path>
    <path d="M512.058 159H488.534V38.3826H511.351V48.9959C515.246 42.2781 524.969 36.4349 538.055 36.4349C563.526 36.4349 578.202 55.8885 578.202 81.7101C578.202 107.532 561.754 127.518 537.172 127.518C525.144 127.518 516.303 122.74 512.058 116.905V159ZM555.036 81.885C555.036 66.5018 545.488 57.4785 533.46 57.4785C521.431 57.4785 511.708 66.5018 511.708 81.885C511.708 97.2682 521.439 106.466 533.46 106.466C545.48 106.466 555.036 97.4432 555.036 81.885Z" fill="currentColor"></path>
    <path d="M370.731 125.403H347.207V38.3826H369.666V48.9959C374.444 40.5053 385.582 35.9101 395.137 35.9101C406.991 35.9101 416.539 41.0379 420.959 50.4109C427.86 39.7977 437.05 35.9101 448.546 35.9101C464.636 35.9101 480.028 45.6409 480.028 68.9821V125.403H457.211V73.7601C457.211 64.387 452.616 57.3116 441.82 57.3116C431.739 57.3116 425.729 65.0946 425.729 74.4677V125.403H402.38V73.7601C402.38 64.387 397.602 57.3116 386.997 57.3116C376.391 57.3116 370.731 64.9197 370.731 74.4677V125.403Z" fill="currentColor"></path>
    <path d="M277.215 71.9873H316.122C315.773 63.3218 310.112 54.8312 296.669 54.8312C284.466 54.8312 277.748 64.0293 277.215 71.9873ZM318.428 94.6209L338.056 100.456C333.636 115.49 319.843 128.043 298.442 128.043C274.568 128.043 253.516 110.887 253.516 81.5273C253.516 53.7579 274.035 35.7194 296.319 35.7194C323.198 35.7194 339.297 52.8755 339.297 80.8197C339.297 84.1826 338.939 87.7203 338.939 88.0701H276.682C277.215 99.5658 286.938 107.882 298.617 107.882C309.58 107.882 315.598 102.396 318.428 94.6209Z" fill="currentColor"></path>
    <path d="M272.016 23.1663H232.401V125.395H207.82V23.1663H168.197V0H272.016V23.1663Z" fill="currentColor"></path>
    <path fillRule="evenodd" clipRule="evenodd" d="M125.526 125.526H0V0H125.526V125.526ZM42.7683 34.8337C42.0068 34.8337 41.3311 35.3215 41.0909 36.0439L35.6965 52.2291C35.4955 52.8323 35.9443 53.4542 36.5792 53.4542H52.2434C52.8782 53.4542 53.3269 54.0762 53.126 54.6794L41.5302 89.4675C41.3291 90.0707 41.7779 90.6926 42.4128 90.6926H59.2109C59.9724 90.6926 60.6481 90.2048 60.8883 89.4824L72.4957 54.6631C72.7358 53.9407 73.4116 53.4529 74.173 53.4529H89.8706C90.6321 53.4529 91.3084 52.965 91.5487 52.2427L96.9424 36.0588C97.1435 35.4556 96.6947 34.8337 96.0598 34.8337H42.7683Z" fill="currentColor"></path>
  </svg>
)

export default function App() {
  const { isConnected, address, isConnecting, isReconnecting } = useAccount()
  const { connect, connectors } = useConnect()
  const { disconnect } = useDisconnect()
  const publicClient = usePublicClient()

  const [view, setView] = useState<'home' | 'create' | 'faucet' | 'receipt' | 'pay'>('home')
  const [selectedBillId, setSelectedBillId] = useState<bigint | null>(null)
  const [copied, setCopied] = useState(false)
  const [paySuccess, setPaySuccess] = useState(false)
  const [visibleCount, setVisibleCount] = useState(3)
  const [showAuthOptions, setShowAuthOptions] = useState(false)

  // Bill State
  const [billDesc, setBillDesc] = useState('')
  const [billTotal, setBillTotal] = useState('')
  const [billPeople, setBillPeople] = useState('2')
  const [selectedToken] = useState<string>(CONFIG.DEFAULT_TOKENS[0].address)

  const [balances, setBalances] = useState<Record<string, string>>({})
  const [userBills, setUserBills] = useState<Array<{
    id: bigint;
    creator: string;
    description: string;
    token: string;
    totalAmount: bigint;
    amountPerPerson: bigint;
    totalPeople: bigint;
    paidCount: bigint;
    active: boolean;
    hash?: string;
  }>>([])
  const [isFetchingBills, setIsFetchingBills] = useState(false)
  const [lastReceiptData, setLastReceiptData] = useState<{
    hash: string;
    billId: number | string;
    blockNumber: string;
    sender: string;
    date: string;
    time: string;
    amount: string;
    perPerson: string;
    people: number;
    token: string;
    desc: string;
  } | null>(null)
  const [pendingBillData, setPendingBillData] = useState<{
    desc: string;
    amount: string;
    perPerson: string;
    people: number;
    tokenSymbol: string;
  } | null>(null)

  // Contract Interactions
  const { writeContract, data: hash, isPending: isTxPending, error: writeError, reset: resetWrite } = useWriteContract()
  const { isLoading: isConfirming, isSuccess, data: txReceipt, error: waitError } = useWaitForTransactionReceipt({ hash })

  const receiptRef = useRef<HTMLDivElement>(null)

  // Faucet Logic
  const [isFauceting, setIsFauceting] = useState(false)
  const [faucetSuccess, setFaucetSuccess] = useState(false)

  const fetchAllBalances = useCallback(async () => {
    if (!address || !publicClient) return
    const newBalances: Record<string, string> = {}
    for (const token of CONFIG.DEFAULT_TOKENS) {
      try {
        const bal = await publicClient.readContract({
          address: token.address as `0x${string}`,
          abi: [{ name: 'balanceOf', type: 'function', inputs: [{ name: 'account', type: 'address' }], outputs: [{ name: '', type: 'uint256' }] }],
          functionName: 'balanceOf',
          args: [address],
        })
        newBalances[token.address] = formatUnits(bal as bigint, 6)
      } catch (e) { console.error(e) }
    }
    setBalances(newBalances)
  }, [address, publicClient])

  const fetchRecentBills = useCallback(async () => {
    if (!address || !publicClient) return
    setIsFetchingBills(true)
    try {
      const count = await publicClient.readContract({
        address: CONFIG.CONTRACT_ADDRESS,
        abi: BillSplitterABI,
        functionName: 'billCount',
      }) as bigint

      const bills: Array<{
        id: bigint;
        creator: string;
        description: string;
        token: string;
        totalAmount: bigint;
        amountPerPerson: bigint;
        totalPeople: bigint;
        paidCount: bigint;
        active: boolean;
        hash?: string;
      }> = []
      const start = Number(count)
      const end = Math.max(1, start - 10) // Get last 10 bills

      for (let i = start; i >= end; i--) {
        try {
          const raw = await publicClient.readContract({
            address: CONFIG.CONTRACT_ADDRESS,
            abi: BillSplitterABI,
            functionName: 'bills',
            args: [BigInt(i)]
          }) as unknown as [bigint, string, string, string, bigint, bigint, bigint, bigint, boolean]

          if (raw) {
            // Normalize: Mapping getters can return arrays or objects depending on the ABI/Viem version
            // We force a robust conversion here
            const billData = (Array.isArray(raw) || typeof raw === 'object') ? {
              id: raw[0] ?? (raw as unknown as { id: bigint }).id,
              creator: raw[1] ?? (raw as unknown as { creator: string }).creator,
              description: raw[2] ?? (raw as unknown as { description: string }).description,
              token: raw[3] ?? (raw as unknown as { token: string }).token,
              totalAmount: raw[4] ?? (raw as unknown as { totalAmount: bigint }).totalAmount,
              amountPerPerson: raw[5] ?? (raw as unknown as { amountPerPerson: bigint }).amountPerPerson,
              totalPeople: raw[6] ?? (raw as unknown as { totalPeople: bigint }).totalPeople,
              paidCount: raw[7] ?? (raw as unknown as { paidCount: bigint }).paidCount,
              active: raw[8] ?? (raw as unknown as { active: boolean }).active
            } : raw;

            if (billData.creator && billData.creator !== '0x0000000000000000000000000000000000000000') {
              try {
                const logs = await publicClient.getLogs({
                  address: CONFIG.CONTRACT_ADDRESS,
                  abi: BillSplitterABI,
                  eventName: 'BillCreated',
                  // @ts-expect-error - args type mismatch in viem
                  args: { billId: billData.id },
                  fromBlock: 0n
                });
                if (logs.length > 0) {
                  (billData as typeof billData & { hash: string }).hash = logs[0].transactionHash;
                }
              } catch (e) {
                console.log("Error fetching logs for bill", billData.id, e);
              }
              bills.push(billData)
            }
          }
        } catch (e) { console.error(e) }
      }
      setUserBills(bills)
    } catch (e) { console.error(e) } finally { setIsFetchingBills(false) }
  }, [address, publicClient])

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const shareId = params.get('billId')
    if (shareId && isConnected) {
      setSelectedBillId(BigInt(shareId))
      setView('pay')
    }
  }, [isConnected])

  useEffect(() => {
    if (isConnected) {
      fetchAllBalances()
      fetchRecentBills()
      setShowAuthOptions(false)
    }
  }, [isConnected, address, fetchAllBalances, fetchRecentBills])

  useEffect(() => {
    if (isSuccess && txReceipt && pendingBillData) {
      setLastReceiptData({
        hash: txReceipt.transactionHash,
        billId: parseInt(txReceipt.logs[0]?.topics[1] || '0', 16) || 'N/A', // Extracting ID from BillCreated event
        blockNumber: txReceipt.blockNumber.toString(),
        sender: address || '',
        date: new Date().toLocaleDateString(),
        time: new Date().toLocaleTimeString(),
        amount: pendingBillData.amount,
        perPerson: pendingBillData.perPerson,
        people: pendingBillData.people,
        token: pendingBillData.tokenSymbol,
        desc: pendingBillData.desc
      })
      fetchRecentBills() // Refresh the list
      setView('receipt')
      setPendingBillData(null)
    } else if (isSuccess && txReceipt && view === 'pay') {
      setPaySuccess(true)
      setVisibleCount(3) // Reset list view
      fetchRecentBills()
      fetchAllBalances()
    }
  }, [isSuccess, txReceipt, pendingBillData, address, view, fetchRecentBills, fetchAllBalances])

  const handleFaucet = async () => {
    if (!address || !publicClient) return
    setIsFauceting(true)
    setFaucetSuccess(false)
    try {
      // @ts-expect-error - tempo_fundAddress is a custom RPC method
      await publicClient.request({ method: 'tempo_fundAddress', params: [address] })
      setFaucetSuccess(true)
      setTimeout(() => fetchAllBalances(), 2000)
    } catch (e) { console.error("Faucet failed", e) } finally { setIsFauceting(false) }
  }

  const perPerson = useMemo(() => {
    const total = parseFloat(billTotal || '0')
    const people = parseInt(billPeople || '1')
    return (total / (people || 1)).toFixed(2)
  }, [billTotal, billPeople])

  const downloadReceipt = async () => {
    if (receiptRef.current === null) return
    try {
      // Small delay to ensure styles are applied
      await new Promise(r => setTimeout(r, 100));
      const dataUrl = await toPng(receiptRef.current, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: '#020617', // Match body background
        width: 448, // 400px + some padding
        height: 600, // Reasonable height for receipt
        style: {
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0'
        }
      })
      const link = document.createElement('a')
      link.download = `SplitTempo-Receipt-${lastReceiptData?.hash.slice(0, 8)}.png`
      link.href = dataUrl
      link.click()
    } catch (err) {
      console.error('Failed to generate image', err)
    }
  }

  const copyPaymentLink = (id?: number | bigint) => {
    const billId = id || lastReceiptData?.billId
    if (!billId) return
    const url = `${window.location.origin}${window.location.pathname}?billId=${billId}`
    navigator.clipboard.writeText(url)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const shareOnTwitter = () => {
    const billId = lastReceiptData?.billId
    const shareUrl = `${window.location.origin}${window.location.pathname}?billId=${billId}`

    const options = [
      `I just split a bill on @SplitTempo! 🧾💨 Fast, secure, and on-chain.\n\nPay your share here: ${shareUrl}`,
      `Splitting bills is easier than ever with @SplitTempo on #TempoTestnet. 💸\n\nFriends, pay up: ${shareUrl}`,
      `Lunch was great, now let's Split! 🍕 Powered by @SplitTempo.\n\nTransaction link: ${shareUrl}`,
      `Experience the future of payments with @tempo. ⚡️ Zero friction, 100% on-chain.\n\nSettle up here: ${shareUrl}`
    ]
    const text = options[Math.floor(Math.random() * options.length)]

    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`
    window.open(url, '_blank')
  }

  const handlePayBill = async (billId: bigint) => {
    if (!address || !publicClient) return
    resetWrite()
    try {
      const bill = await publicClient.readContract({
        address: CONFIG.CONTRACT_ADDRESS,
        abi: BillSplitterABI,
        functionName: 'bills',
        args: [billId]
      }) as unknown as [bigint, string, string, string, bigint, bigint, bigint, bigint, boolean]

      const token = (Array.isArray(bill) ? bill[3] : (bill as unknown as { token: string }).token) as `0x${string}`
      const amount = (Array.isArray(bill) ? bill[5] : (bill as unknown as { amountPerPerson: bigint }).amountPerPerson) as bigint

      console.log("PAYMENT SYNC:", { billId: billId.toString(), token, amount: amount.toString() });

      // 1. Check Allowance
      const allowance = await publicClient.readContract({
        address: token,
        abi: [{ name: 'allowance', type: 'function', inputs: [{ name: 'owner', type: 'address' }, { name: 'spender', type: 'address' }], outputs: [{ name: '', type: 'uint256' }] }],
        functionName: 'allowance',
        args: [address, CONFIG.CONTRACT_ADDRESS]
      }) as bigint

      if (allowance < (amount as bigint)) {
        writeContract({
          address: token,
          abi: [{ name: 'approve', type: 'function', inputs: [{ name: 'spender', type: 'address' }, { name: 'amount', type: 'uint256' }], outputs: [{ name: '', type: 'bool' }] }],
          functionName: 'approve',
          args: [CONFIG.CONTRACT_ADDRESS, amount], // Approve exact amount for security
          gas: 200000n
        })
        return
      }

      // 2. Execute Payment
      writeContract({
        address: CONFIG.CONTRACT_ADDRESS,
        abi: BillSplitterABI,
        functionName: 'payBill',
        args: [billId],
        gas: 300000n
      })
    } catch (e) { console.error(e) }
  }

  const handleCreateBill = () => {
    if (!billDesc.trim() || !billTotal || !billPeople) return

    resetWrite()

    try {
      // 1. Data Sanitization
      const cleanDesc = billDesc.trim();
      const cleanTotal = billTotal.toString().replace(/[^0-9.]/g, '') || '0';
      const cleanPeople = Math.max(1, parseInt(billPeople));

      // Use selectedToken directly, fallback to Alpha if somehow empty
      const tokenAddress = (selectedToken as `0x${string}`) || CONFIG.DEFAULT_TOKENS[0].address;
      const tokenInfo = CONFIG.DEFAULT_TOKENS.find(t => t.address === tokenAddress);

      const amountBigInt = parseUnits(cleanTotal, 6);
      const peopleBigInt = BigInt(cleanPeople);

      // 2. Stage Receipt Data
      setPendingBillData({
        desc: cleanDesc,
        amount: cleanTotal,
        perPerson: (parseFloat(cleanTotal) / cleanPeople).toFixed(2),
        people: cleanPeople,
        tokenSymbol: tokenInfo?.symbol || 'USD'
      });

      console.log("Creating Bill on Tempo:", {
        contract: CONFIG.CONTRACT_ADDRESS,
        token: tokenInfo?.symbol,
        tokenAddress,
        total: cleanTotal,
        amountPerPerson: (parseFloat(cleanTotal) / cleanPeople)
      });

      writeContract({
        address: CONFIG.CONTRACT_ADDRESS,
        abi: BillSplitterABI,
        functionName: 'createBill',
        args: [cleanDesc, tokenAddress, amountBigInt, peopleBigInt],
        gas: 500000n,
      });
    } catch (err: unknown) {
      console.error('Frontend Pre-flight Error:', err);
    }
  }

  if (isConnecting || isReconnecting) {
    return (
      <div className="flex items-center justify-center" style={{ height: '80vh' }}>
        <Loader2 className="animate-spin" size={48} color="#FFFFFF" />
      </div>
    )
  }

  return (
    <div className="w-full" style={{ padding: '40px 0' }}>
      <header className="flex justify-between items-center mb-12 w-full">
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => setView('home')}>
          <TempoLogo width={120} height={31} className="text-white hover:opacity-80 transition-opacity" />
          <div style={{ width: '1px', height: '20px', background: 'rgba(255,255,255,0.1)', margin: '0 8px' }}></div>
          <span className="text-sm font-semibold gradient-text tracking-widest uppercase opacity-80">Split</span>
        </div>

        {isConnected ? (
          <div className="flex items-center gap-3">
            <div className="glass-card" style={{ padding: '8px 16px', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ textAlign: 'right' }}>
                <p style={{ fontFamily: 'monospace', fontSize: '11px', lineHeight: 1, opacity: 0.6, marginBottom: '2px' }}>WALLET</p>
                <p style={{ fontFamily: 'monospace', fontSize: '13px', lineHeight: 1 }}>{address?.slice(0, 6)}...{address?.slice(-4)}</p>
              </div>
              <button
                onClick={() => {
                  if (address) {
                    navigator.clipboard.writeText(address)
                    setCopied(true)
                    setTimeout(() => setCopied(false), 2000)
                  }
                }}
                className="ghost-button"
                style={{ padding: '4px', borderRadius: '8px' }}
                title="Copy full address"
              >
                {copied ? <Check size={14} className="text-white" /> : <Copy size={14} />}
              </button>
            </div>
            <button onClick={() => disconnect()} className="secondary-button" style={{ padding: '12px', borderRadius: '12px' }}>
              <LogOut size={18} />
            </button>
          </div>
        ) : (
          <div className="flex gap-2">
            <button onClick={() => setShowAuthOptions(true)} className="primary-button">Connect</button>
          </div>
        )}
      </header>

      <main style={{ maxWidth: '600px', margin: '0 auto', width: '100%' }}>
        <AnimatePresence mode="wait">
          {!isConnected ? (
            <motion.div
              key="auth" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
              className="glass-card text-center"
            >
              <div style={{ marginBottom: '24px' }}>
                <ShieldCheck size={64} color="#6366f1" />
              </div>
              <h2 className="mb-4" style={{ fontSize: '28px' }}>Secure Bill Splitting</h2>
              <p className="mb-8" style={{ color: '#94a3b8' }}>
                Non-custodial, gas-free, and blazing fast.
                Login with a Passkey or connect your wallet.
              </p>

              {!showAuthOptions ? (
                <div className="flex-col gap-4 flex">
                  <button onClick={() => {
                    const passkey = connectors.find(c => c.id === 'webAuthn')
                    // @ts-expect-error - webAuthn connector capabilities
                    if (passkey) connect({ connector: passkey, capabilities: { type: 'sign-up' } })
                  }} className="primary-button">Create Passkey Account</button>
                  <button onClick={() => setShowAuthOptions(true)} className="secondary-button">Other Login Options</button>
                </div>
              ) : (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex-col gap-4 flex">
                  <button onClick={() => {
                    const passkey = connectors.find(c => c.id === 'webAuthn')
                    if (passkey) connect({ connector: passkey })
                  }} className="secondary-button" style={{ justifyContent: 'flex-start' }}>
                    <Key size={18} /> Login with Passkey
                  </button>
                  <button onClick={() => {
                    const injected = connectors.find(c => c.id === 'injected')
                    if (injected) connect({ connector: injected })
                  }} className="secondary-button" style={{ justifyContent: 'flex-start' }}>
                    <Wallet size={18} /> Connect Browser Wallet
                  </button>
                  <button onClick={() => setShowAuthOptions(false)} className="text-center" style={{ background: 'transparent', border: 'none', color: '#6366f1', fontSize: '12px', cursor: 'pointer' }}>
                    Back
                  </button>
                </motion.div>
              )}
            </motion.div>
          ) : (
            <div className="flex-col gap-6 flex">
              <div className="nav-tabs" style={{ overflowX: 'auto' }}>
                <button onClick={() => setView('home')} className={`nav-tab ${view === 'home' || view === 'receipt' ? 'active' : ''}`}>Dashboard</button>
                <button onClick={() => setView('create')} className={`nav-tab ${view === 'create' ? 'active' : ''}`}>New Bill</button>
                <button onClick={() => setView('faucet')} className={`nav-tab ${view === 'faucet' ? 'active' : ''}`}>Faucet</button>
              </div>

              {view === 'home' && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex-col gap-6 flex">
                  <div className="glass-card flex-col flex gap-4 text-center">
                    <div className="flex justify-between items-center">
                      <label>Primary Asset Status</label>
                      <button onClick={fetchAllBalances} className="secondary-button" style={{ padding: '8px' }}><RefreshCw size={14} /></button>
                    </div>
                    <div className="py-2">
                      <h2 style={{ fontSize: '42px', fontWeight: 800 }}>${parseFloat(balances[CONFIG.DEFAULT_TOKENS[0].address] || '0').toFixed(2)}</h2>
                      <p className="status-badge" style={{ marginTop: '8px' }}>AlphaUSD (ALPHA)</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Receipt size={18} className="text-white opacity-80" /> <h3 className="text-white">Recent Activity</h3>
                    </div>
                    {lastReceiptData && (
                      <button onClick={() => setView('receipt')} className="text-xs text-white opacity-60 hover:opacity-100 hover:underline" style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}>View Last Receipt</button>
                    )}
                  </div>

                  <div className="flex-col gap-3 flex">
                    {isFetchingBills ? (
                      <div className="glass-card text-center py-12"><Loader2 className="animate-spin mx-auto opacity-50" /></div>
                    ) : userBills.length === 0 ? (
                      <div className="glass-card text-center" style={{ borderStyle: 'dashed', padding: '60px 20px' }}>
                        <p style={{ color: '#64748b' }}>No active bills. Start splitting!</p>
                      </div>
                    ) : (
                      <>
                        <div className="flex-col gap-3 flex">
                          {userBills.slice(0, visibleCount).map((bill) => (
                            <div key={bill.id?.toString() || Math.random().toString()} className="glass-card" style={{ padding: '20px', border: '1px solid rgba(255,255,255,0.05)' }}>
                              <div className="flex justify-between items-start mb-3">
                                <div className="flex-col flex gap-1 text-left">
                                  <h4 style={{ fontSize: '16px' }}>{bill.description || 'Unnamed Bill'}</h4>
                                  <p style={{ fontSize: '12px', color: '#94a3b8' }}>
                                    ID #{bill.id?.toString() || '0'} • {bill.paidCount?.toString() || '0'} / {bill.totalPeople?.toString() || '0'} Paid
                                  </p>
                                </div>
                                <div className="flex items-center gap-4">
                                  <div style={{ textAlign: 'right' }}>
                                    <p style={{ fontSize: '18px', fontWeight: 800, color: 'white' }}>${parseFloat(formatUnits(bill.totalAmount || 0n, 6)).toFixed(2)}</p>
                                    <span className="status-badge" style={{ fontSize: '10px', background: 'rgba(255,255,255,0.05)', color: 'white' }}>
                                      {CONFIG.DEFAULT_TOKENS.find(t => t.address.toLowerCase() === (bill.token?.toLowerCase() || ''))?.symbol || 'ALPHA'}
                                    </span>
                                  </div>
                                  {bill.active && (
                                    <button onClick={() => copyPaymentLink(bill.id)} className="secondary-button" style={{ padding: '10px' }}>
                                      <Link size={16} />
                                    </button>
                                  )}
                                </div>
                              </div>
                              {bill.hash && (
                                <div className="flex items-center justify-between" style={{ padding: '12px', background: 'rgba(255,255,255,0.02)', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.05)' }}>
                                  <div className="flex items-center gap-2">
                                    <span style={{ fontSize: '11px', color: '#64748b', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' }}>TX Hash</span>
                                    <span style={{ fontFamily: 'monospace', fontSize: '12px', color: '#94a3b8' }}>{bill.hash.slice(0, 10)}...{bill.hash.slice(-10)}</span>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <button
                                      onClick={() => {
                                        if (bill.hash) {
                                          navigator.clipboard.writeText(bill.hash)
                                          setCopied(true)
                                          setTimeout(() => setCopied(false), 2000)
                                        }
                                      }}
                                      className="ghost-button"
                                      style={{ padding: '4px', borderRadius: '6px' }}
                                      title="Copy transaction hash"
                                    >
                                      {copied ? <Check size={12} className="text-white" /> : <Copy size={12} />}
                                    </button>
                                    <a 
                                      href={`https://explore.tempo.xyz/tx/${bill.hash}`} 
                                      target="_blank" 
                                      className="ghost-button" 
                                      style={{ padding: '4px', borderRadius: '6px', textDecoration: 'none' }}
                                      title="View on explorer"
                                    >
                                      <ExternalLink size={12} />
                                    </a>
                                  </div>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>

                        {userBills.length > visibleCount && (
                          <button
                            onClick={() => setVisibleCount(prev => prev + 3)}
                            className="ghost-button w-full mt-2"
                            style={{ border: '1px solid rgba(255,255,255,0.05)', background: 'rgba(255,255,255,0.01)' }}
                          >
                            Show More Activities
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </motion.div>
              )}

              {view === 'receipt' && lastReceiptData && (
                <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="flex-col flex gap-6">
                  {/* The actual visible receipt card */}
                  <div className="receipt-container" ref={receiptRef}>
                    <div className="receipt-card">
                      <div className="receipt-header">
                        <div className="receipt-logo">
                          <TempoLogo width={100} height={26} className="text-slate-900" />
                          <span className="logo-sub" style={{ marginLeft: '4px', verticalAlign: 'bottom', fontSize: '10px', opacity: 0.6 }}>RECEIPT</span>
                        </div>
                        <div className="receipt-meta">
                          <div className="meta-row"><span>ID</span> <span className="mono">#{lastReceiptData.billId}</span></div>
                          <div className="meta-row"><span>Block</span> <span className="mono">#{lastReceiptData.blockNumber}</span></div>
                          <div className="meta-row"><span>Sender</span> <span className="mono">{lastReceiptData.sender?.slice(0, 10)}...{lastReceiptData.sender?.slice(-8)}</span></div>
                          <div className="meta-row"><span>Hash</span> <span className="mono">{lastReceiptData.hash?.slice(0, 10)}...{lastReceiptData.hash?.slice(-8)}</span></div>
                          <div className="meta-row"><span>Date</span> <span className="mono">{lastReceiptData.date}</span></div>
                          <div className="meta-row"><span>Time</span> <span className="mono">{lastReceiptData.time} GMT</span></div>
                        </div>
                      </div>

                      <div className="receipt-divider"></div>

                      <div className="receipt-body">
                        <div className="line-item">
                          <div className="item-main">
                            <span className="op-badge">Split</span>
                            <span className="amount-total">${lastReceiptData.amount}</span>
                          </div>
                          <div className="item-sub">
                            <span className="amount-crypto">
                              {lastReceiptData.amount} <span className="coin-icon">A</span> {lastReceiptData.token}
                            </span>
                            <span className="desc-text" style={{ wordBreak: 'break-word', marginTop: '4px' }}>
                              for {lastReceiptData.desc}
                            </span>
                          </div>
                        </div>
                        <div className="receipt-divider" style={{ margin: '12px 0', opacity: 0.5 }}></div>
                        <div className="footer-row" style={{ fontSize: '11px', marginBottom: '4px' }}>
                          <span>Shared with</span>
                          <span>{lastReceiptData.people} Friends</span>
                        </div>
                        <div className="footer-row" style={{ fontSize: '11px' }}>
                          <span>Share Price</span>
                          <span className="mono">${lastReceiptData.perPerson}</span>
                        </div>
                      </div>

                      <div className="receipt-divider"></div>

                      <div className="receipt-footer">
                        <div className="footer-row"><span>Fee (Alpha)</span> <span>&lt;$0.01</span></div>
                        <div className="footer-row total"><span>Total</span> <span>&lt;$0.01</span></div>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col gap-4">
                    <div className="flex gap-4 justify-center">
                      <button onClick={downloadReceipt} className="primary-button" style={{ padding: '12px 24px' }}>
                        <Download size={20} /> Download PNG
                      </button>
                      <button onClick={shareOnTwitter} className="secondary-button" style={{ background: '#FFFFFF', color: '#000000', border: 'none', padding: '12px 24px' }}>
                        <Twitter size={20} /> Share on X
                      </button>
                    </div>
                    <button onClick={() => copyPaymentLink()} className="secondary-button w-full" style={{ background: 'rgba(99, 102, 241, 0.1)', borderColor: 'rgba(99, 102, 241, 0.2)' }}>
                      {copied ? <><Check size={18} /> Link Copied!</> : <><Copy size={18} /> Copy Payment Link for Friends</>}
                    </button>
                  </div>
                  <button onClick={() => setView('home')} className="ghost-button w-full">
                    <ArrowLeft size={18} /> Back to Dashboard
                  </button>
                </motion.div>
              )}

              {view === 'pay' && selectedBillId && (
                <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="flex-col flex gap-6">
                  <div className="glass-card text-center py-8">
                    <Receipt size={48} className="mx-auto mb-4 text-white opacity-80" />
                    <h2 className="mb-2">Split the Bill</h2>
                    <p style={{ color: '#A1A1AA' }}>You've been invited to pay your share.</p>
                  </div>

                  <div className="glass-card">
                    <div className="flex justify-between items-start mb-6">
                      <div>
                        <label>Bill Description</label>
                        <h3 id="bill-desc-display" className="text-white">Loading...</h3>
                      </div>
                      <div className="text-right">
                        <label>Your Share</label>
                        <p id="bill-amount-display" style={{ fontSize: '24px', fontWeight: 800, color: 'white' }}>...</p>
                      </div>
                    </div>

                    <div className="receipt-divider" style={{ margin: '20px 0' }}></div>

                    <div className="flex-col gap-2 flex text-sm" style={{ color: '#94a3b8' }}>
                      <div className="flex justify-between"><span>Bill ID</span> <span className="mono">#{selectedBillId.toString()}</span></div>
                      <div className="flex justify-between"><span>Status</span> <span className="status-badge success-badge" id="bill-status-display">Active</span></div>
                    </div>

                    <AnimatePresence mode="wait">
                      {paySuccess ? (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          className="mt-8 p-6 bg-white/5 border border-white/10 rounded-2xl text-center"
                        >
                          <div className="mx-auto w-12 h-12 bg-white rounded-full flex items-center justify-center mb-4">
                            <Check className="text-black" size={24} />
                          </div>
                          <h3 className="text-white mb-1" style={{ margin: 0 }}>Payment Confirmed!</h3>
                          <p className="text-xs opacity-70 mb-4">Your share has been successfully transferred.</p>
                          <a
                            href={`https://explore.tempo.xyz/tx/${hash}`}
                            target="_blank"
                            className="text-xs text-white opacity-80 flex items-center justify-center gap-1 hover:underline"
                            style={{ background: 'transparent', border: 'none', cursor: 'pointer', display: 'flex' }}
                          >
                            View on Explorer <ExternalLink size={12} />
                          </a>
                        </motion.div>
                      ) : (
                        <button
                          id="pay-confirm-button"
                          onClick={() => handlePayBill(selectedBillId)}
                          disabled={isTxPending || isConfirming}
                          className="primary-button w-full mt-8"
                        >
                          {isTxPending || isConfirming ? <><Loader2 className="animate-spin" size={20} /> Processing...</> : 'Confirm Payment'}
                        </button>
                      )}
                    </AnimatePresence>

                    <button onClick={() => {
                      setView('home')
                      setPaySuccess(false)
                    }} className="ghost-button w-full mt-2">
                      {paySuccess ? 'Back to Dashboard' : 'Dismiss'}
                    </button>
                  </div>

                  {/* Script to fetch bill details for display */}
                  {(() => {
                    const fetchDetails = async () => {
                      if (!publicClient) return
                      try {
                        const raw = await publicClient.readContract({
                          address: CONFIG.CONTRACT_ADDRESS,
                          abi: BillSplitterABI,
                          functionName: 'bills',
                          args: [selectedBillId]
                        }) as unknown as [bigint, string, string, string, bigint, bigint, bigint, bigint, boolean]
                        const bill = Array.isArray(raw) ? {
                          description: raw[2], amountPerPerson: raw[5], active: raw[8]
                        } : raw as unknown as { description: string; amountPerPerson: bigint; active: boolean }

                        const descEl = document.getElementById('bill-desc-display')
                        const amtEl = document.getElementById('bill-amount-display')
                        const statEl = document.getElementById('bill-status-display')
                        if (descEl) descEl.innerText = bill.description
                        if (amtEl) amtEl.innerText = `$${parseFloat(formatUnits(bill.amountPerPerson, 6)).toFixed(2)}`
                        if (statEl) statEl.innerText = bill.active ? 'Active' : 'Closed'
                      } catch (e) { console.error(e) }
                    }
                    fetchDetails()
                    return null
                  })()}
                </motion.div>
              )}

              {view === 'faucet' && (
                <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="glass-card text-center">
                  <div style={{ marginBottom: '24px' }}>
                    <Coins size={64} color="#FFFFFF" />
                  </div>
                  <h2 className="mb-4">Get Testnet Funds</h2>
                  <p className="mb-8" style={{ color: '#A1A1AA' }}>
                    Request free funds for our primary stablecoin (AlphaUSD).
                  </p>

                  <button disabled={isFauceting} onClick={handleFaucet} className="primary-button w-full">
                    {isFauceting ? <Loader2 className="animate-spin" size={20} /> : 'Request Multi-Token Faucet'}
                  </button>

                  {faucetSuccess && <div className="success-badge mt-4">Tokens Dispatched Successfully!</div>}

                  <div className="mt-6">
                    <button onClick={() => setView('home')} className="ghost-button w-full">
                      <ArrowLeft size={18} /> Back to Dashboard
                    </button>
                  </div>
                </motion.div>
              )}

              {view === 'create' && (
                <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
                  <div className="glass-card">
                    <h2 className="mb-8 text-center">New Bill Details</h2>

                    <div className="mb-4">
                      <label>What's this for?</label>
                      <input type="text" placeholder="Dinner, Taxi, Rent..." value={billDesc} onChange={e => setBillDesc(e.target.value)} />
                    </div>

                    <div className="mb-8">
                      <label>Currency</label>
                      <div className="glass-card" style={{ padding: '16px', background: 'rgba(255,255,255,0.03)', display: 'flex', justifyContent: 'space-between' }}>
                        <span>AlphaUSD (Stable)</span>
                        <span className="mono">0x...001</span>
                      </div>
                    </div>

                    <div className="flex gap-4 mb-8">
                      <div className="w-full">
                        <label>Total Amount</label>
                        <input type="number" placeholder="0.00" value={billTotal} onChange={e => setBillTotal(e.target.value)} />
                      </div>
                      <div className="w-full">
                        <label>Friends</label>
                        <input type="number" value={billPeople} onChange={e => setBillPeople(e.target.value)} />
                      </div>
                    </div>

                    <div className="glass-card" style={{ background: 'rgba(255, 255, 255, 0.05)', marginBottom: '32px', padding: '24px' }}>
                      <div className="flex justify-between items-center mb-2">
                        <label style={{ margin: 0 }}>Contribution</label>
                        <span className="success-badge status-badge" style={{ background: 'rgba(255,255,255,0.1)', color: 'white', borderColor: 'rgba(255,255,255,0.2)' }}>
                          {CONFIG.DEFAULT_TOKENS.find(t => t.address === selectedToken)?.symbol || 'USD'}
                        </span>
                      </div>
                      <div className="flex justify-between items-end">
                        <p className="gradient-text" style={{ fontSize: '32px' }}>${perPerson}</p>
                        <p style={{ color: '#A1A1AA' }}>Total: ${parseFloat(billTotal || '0').toFixed(2)}</p>
                      </div>
                    </div>

                    <button disabled={!billDesc || !billTotal || isTxPending || isConfirming} onClick={handleCreateBill} className="primary-button w-full mb-4">
                      {isTxPending || isConfirming ? <><Loader2 className="animate-spin" size={20} /> {isConfirming ? 'Finalizing...' : 'Signing...'}</> : 'Create & Share Bill'}
                    </button>

                    <AnimatePresence>
                      {(writeError || waitError) && (
                        <motion.div
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          className="flex items-start gap-3 p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-500 text-sm mt-4"
                        >
                          <AlertCircle size={18} className="shrink-0" />
                          <div className="flex flex-col gap-1 text-left">
                            <p className="font-semibold">Transaction Sync Error</p>
                            <p className="opacity-80" style={{ wordBreak: 'break-word', fontSize: '11px' }}>
                              {hash ? "The transaction was sent (Hash in link below), but the app failed to parse the on-chain response. This often happens on testnets if a transaction reverts." : (writeError || waitError)?.message}
                            </p>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {hash && (
                      <div className="mt-4 text-center">
                        <a href={`https://explore.tempo.xyz/tx/${hash}`} target="_blank" className="text-xs text-white opacity-80 flex items-center justify-center gap-1 hover:underline">
                          Track Live Transaction <ExternalLink size={12} />
                        </a>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </div>
          )}
        </AnimatePresence>
      </main>

      <footer className="mt-auto text-center" style={{ paddingTop: '60px' }}>
        <p className="gradient-text" style={{ fontSize: '11px', letterSpacing: '2px', textTransform: 'uppercase', color: 'white', opacity: 0.6 }}>Built on Tempo Testnet</p>
        <div className="mt-4">
          <a href="https://x.com/0xshawtyy" target="_blank" className="gradient-text hover:opacity-80 transition-opacity" style={{ fontSize: '12px', letterSpacing: '1px', textTransform: 'uppercase', fontWeight: '600', textDecoration: 'none' }}>
            Created by @0xshawtyy
          </a>
        </div>
        <p style={{ fontSize: '12px', color: '#71717A', marginTop: '8px' }}>Multi-Token Support • Zero-Gas UX</p>
      </footer>
    </div>
  )
}
