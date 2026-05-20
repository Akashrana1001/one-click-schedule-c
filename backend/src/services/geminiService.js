import { GoogleGenAI, Type } from '@google/genai'
import Transaction from '../models/Transaction.js'

let ai
if (process.env.GEMINI_API_KEY) {
  ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
}

/**
 * Categorize a batch of transactions using Gemini API.
 * @param {Array} transactions 
 * @returns {Array} Array of categorization results
 */
async function categorizeBatch(transactions) {
  if (!ai || !process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'AIzaSy...') {
    console.warn('⚠ GEMINI_API_KEY not configured — skipping AI categorization')
    return []
  }

  // Create a minimal version of transactions to save tokens
  const minimalTxns = transactions.map(t => ({
    id: t.plaidTransactionId,
    date: t.date.toISOString().split('T')[0],
    amount: t.amount,
    merchant: t.merchantName,
    description: t.description,
  }))

  const prompt = `
You are an expert CPA and bookkeeper. I will provide a JSON array of bank transactions.
Your job is to categorize each transaction for a freelancer's Schedule C tax form.

For each transaction, determine:
1. "category": Is it "business", "personal", or "needs_review"?
2. "scheduleC_line": If business, which Schedule C line? Choose exactly one from this list:
   advertising, car_truck, commissions, insurance, legal_professional, office_expense, rent_lease, repairs_maintenance, supplies, taxes_licenses, travel, meals, utilities, wages, other.
   (If personal or needs_review, return null for scheduleC_line)
3. "confidence": A number from 0 to 1 indicating your confidence.
4. "reason": A very brief 1-sentence reason for your classification.

Transactions to categorize:
${JSON.stringify(minimalTxns, null, 2)}
`

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        temperature: 0,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              category: { type: Type.STRING, enum: ['business', 'personal', 'needs_review'] },
              scheduleC_line: { 
                type: Type.STRING, 
                nullable: true,
                enum: ['advertising', 'car_truck', 'commissions', 'insurance', 'legal_professional', 'office_expense', 'rent_lease', 'repairs_maintenance', 'supplies', 'taxes_licenses', 'travel', 'meals', 'utilities', 'wages', 'other']
              },
              confidence: { type: Type.NUMBER },
              reason: { type: Type.STRING }
            },
            required: ['id', 'category', 'confidence', 'reason']
          }
        }
      }
    })

    return JSON.parse(response.text)
  } catch (error) {
    console.error('Gemini API Error in batch:', error)
    return []
  }
}

/**
 * Process uncategorized transactions for a user.
 */
export async function categorizeTransactions(userId) {
  // Find transactions that haven't been categorized by AI or user
  const uncategorized = await Transaction.find({
    userId,
    aiCategory: null,
    userCategory: null
  }).limit(200) // limit to avoid huge payload

  if (uncategorized.length === 0) return 0

  // Batch into chunks of 50
  const BATCH_SIZE = 50
  let totalCategorized = 0

  for (let i = 0; i < uncategorized.length; i += BATCH_SIZE) {
    const batch = uncategorized.slice(i, i + BATCH_SIZE)
    const results = await categorizeBatch(batch)

    if (results && results.length > 0) {
      // Prepare bulk write operations
      const bulkOps = results.map(res => ({
        updateOne: {
          filter: { plaidTransactionId: res.id, userId },
          update: {
            $set: {
              aiCategory: res.category,
              scheduleC_line: res.scheduleC_line || null,
              aiConfidence: res.confidence,
              aiReason: res.reason
            }
          }
        }
      }))

      if (bulkOps.length > 0) {
        await Transaction.bulkWrite(bulkOps)
        totalCategorized += bulkOps.length
      }
    }
  }

  return totalCategorized
}
