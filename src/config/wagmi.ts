import { createConfig, http } from 'wagmi'
import { tempoTestnet } from 'viem/chains'
import { KeyManager, webAuthn } from 'tempo.ts/wagmi'
import { injected } from 'wagmi/connectors'
import { withFeePayer } from 'viem/tempo'

/**
 * Wagmi configuration for SplitTempo
 * Supports both Tempo Passkeys (WebAuthn) and Standard Wallets (MetaMask, etc.)
 */

export const config = createConfig({
    chains: [tempoTestnet],
    connectors: [
        // Passkey Connector
        webAuthn({
            keyManager: KeyManager.localStorage(),
        }),
        // Standard Wallet Connector
        injected(),
    ],
    multiInjectedProviderDiscovery: true, // Allow discovery of other injected wallets
    transports: {
        [tempoTestnet.id]: withFeePayer(
            http(),
            http('https://sponsor.testnet.tempo.xyz')
        ),
    },
})
