import { Configuration, PlaidApi, PlaidEnvironments, Products, CountryCode } from 'plaid'
import User from '../models/User.js'
import Transaction from '../models/Transaction.js'
import { encrypt, decrypt } from './encryption.js'
import { categorizeTransactions } from './geminiService.js'

// Initialize Plaid client
const config = new Configuration({
  basePath: PlaidEnvironments[process.env.PLAID_ENV || 'sandbox'],
  baseOptions: {
    headers: {
      'PLAID-CLIENT-ID': process.env.PLAID_CLIENT_ID,
      'PLAID-SECRET': process.env.PLAID_SECRET
    }
  }
})

const plaidClient = new PlaidApi(config)

/**
 * Create a Link token for the Plaid Link modal.
 * The frontend uses this to open the bank connection UI.
 */
export async function createLinkToken(userId) {
  const user = await User.findById(userId)
  if (!user) throw new Error('User not found')

  const response = await plaidClient.linkTokenCreate({
    user: { client_user_id: user._id.toString() },
    client_name: 'One-Click Schedule C',
    products: [Products.Transactions],
    country_codes: [CountryCode.Us],
    language: 'en'
  })

  return response.data.link_token
}

/**
 * Exchange a Plaid public_token for a permanent access_token.
 * Encrypts the access token before storing in MongoDB.
 * Then immediately syncs the last 90 days of transactions.
 */
export async function exchangePublicToken(publicToken, userId) {
  const user = await User.findById(userId)
  if (!user) throw new Error('User not found')

  // Exchange public token for access token
  const response = await plaidClient.itemPublicTokenExchange({
    public_token: publicToken
  })

  const { access_token, item_id } = response.data

  // Encrypt access token before storing (never plain text)
  const encryptedToken = encrypt(access_token)

  // Get institution name for display
  let bankName = 'Connected Bank'
  try {
    const itemResponse = await plaidClient.itemGet({ access_token })
    const instId = itemResponse.data.item.institution_id
    if (instId) {
      const instResponse = await plaidClient.institutionsGetById({
        institution_id: instId,
        country_codes: [CountryCode.Us]
      })
      bankName = instResponse.data.institution.name
    }
  } catch (err) {
    console.warn('Could not fetch institution name:', err.message)
  }

  // Store encrypted token on user
  await User.findByIdAndUpdate(userId, {
    plaidAccessToken: encryptedToken,
    plaidItemId: item_id,
    bankName,
    bankConnectedAt: new Date()
  })

  // Immediately sync transactions
  const transactions = await syncTransactions(userId)

  return { bankName, transactionCount: transactions.length }
}

/**
 * Sync the last 90 days of transactions from Plaid.
 * Decrypts the stored access token, fetches transactions, and upserts them.
 */
export async function syncTransactions(userId) {
  const user = await User.findById(userId)
  if (!user) throw new Error('User not found')
  if (!user.plaidAccessToken) throw new Error('No bank connected')

  // Decrypt the access token
  const accessToken = decrypt(user.plaidAccessToken)

  // Date range: last 90 days
  const endDate = new Date().toISOString().split('T')[0]
  const startDate = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]

  // Fetch transactions from Plaid (handle pagination)
  let allTransactions = []
  let hasMore = true
  let offset = 0

  while (hasMore) {
    const response = await plaidClient.transactionsGet({
      access_token: accessToken,
      start_date: startDate,
      end_date: endDate,
      options: { count: 500, offset }
    })

    allTransactions = allTransactions.concat(response.data.transactions)
    hasMore = allTransactions.length < response.data.total_transactions
    offset = allTransactions.length
  }

  // Upsert transactions into MongoDB
  const bulkOps = allTransactions.map(txn => ({
    updateOne: {
      filter: { plaidTransactionId: txn.transaction_id },
      update: {
        $set: {
          userId: user._id,
          plaidTransactionId: txn.transaction_id,
          date: new Date(txn.date),
          merchantName: txn.merchant_name || txn.name || 'Unknown',
          description: txn.name || '',
          amount: txn.amount,     // Plaid: positive = money out, negative = money in
          currency: txn.iso_currency_code || 'USD',
          plaidCategory: txn.category || []
        },
        $setOnInsert: {
          aiCategory: null,
          scheduleC_line: null,
          aiConfidence: null,
          aiReason: null,
          userCategory: null
        }
      },
      upsert: true
    }
  }))

  if (bulkOps.length > 0) {
    await Transaction.bulkWrite(bulkOps)
    
    // Automatically trigger AI categorization for any newly inserted, uncategorized transactions
    try {
      await categorizeTransactions(user._id)
    } catch (err) {
      console.warn('AI categorization failed during sync:', err.message)
    }
  }

  // Update last sync time
  await User.findByIdAndUpdate(userId, { lastSyncAt: new Date() })

  console.log(`✓ Synced ${allTransactions.length} transactions for user ${user.clerkId}`)
  return allTransactions
}
