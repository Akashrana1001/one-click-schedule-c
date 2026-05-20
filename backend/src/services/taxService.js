import Transaction from '../models/Transaction.js'
import User from '../models/User.js'

// Simplified 2024 Federal Tax Brackets
const BRACKETS = {
  single: [
    { max: 11600, rate: 0.10 },
    { max: 47150, rate: 0.12 },
    { max: 100525, rate: 0.22 },
    { max: 191950, rate: 0.24 },
    { max: 243725, rate: 0.32 },
    { max: 609350, rate: 0.35 },
    { max: Infinity, rate: 0.37 },
  ],
  married_jointly: [
    { max: 23200, rate: 0.10 },
    { max: 94300, rate: 0.12 },
    { max: 201050, rate: 0.22 },
    { max: 383900, rate: 0.24 },
    { max: 487450, rate: 0.32 },
    { max: 731200, rate: 0.35 },
    { max: Infinity, rate: 0.37 },
  ],
  head_of_household: [
    { max: 16550, rate: 0.10 },
    { max: 63100, rate: 0.12 },
    { max: 100500, rate: 0.22 },
    { max: 191950, rate: 0.24 },
    { max: 243700, rate: 0.32 },
    { max: 609350, rate: 0.35 },
    { max: Infinity, rate: 0.37 },
  ]
}

const STANDARD_DEDUCTION = {
  single: 14600,
  married_jointly: 29200,
  head_of_household: 21900
}

function calculateFederalTax(taxableIncome, status) {
  if (taxableIncome <= 0) return 0
  const brackets = BRACKETS[status] || BRACKETS.single
  let tax = 0
  let previousMax = 0

  for (const bracket of brackets) {
    if (taxableIncome > previousMax) {
      const amountInBracket = Math.min(taxableIncome - previousMax, bracket.max - previousMax)
      tax += amountInBracket * bracket.rate
    }
    previousMax = bracket.max
  }
  return tax
}

// Find next quarterly due date (April 15, June 15, Sept 15, Jan 15)
function getNextQuarterlyDueDate() {
  const now = new Date()
  const year = now.getFullYear()
  const dates = [
    new Date(`${year}-04-15`),
    new Date(`${year}-06-15`),
    new Date(`${year}-09-15`),
    new Date(`${year + 1}-01-15`)
  ]
  return dates.find(d => d > now) || dates[0]
}

export async function getTaxSummary(userId) {
  const user = await User.findById(userId)
  if (!user) throw new Error('User not found')

  // Calculate total business write-offs
  // Note: amount is positive for expenses in Plaid
  const transactions = await Transaction.find({ userId }).lean()
  
  let totalDeductions = 0
  for (const t of transactions) {
    const finalCategory = t.userCategory ?? t.aiCategory
    if (finalCategory === 'business' && t.amount > 0) {
      totalDeductions += t.amount
    }
  }

  const grossIncome = user.estimatedAnnualIncome || 0
  const filingStatus = user.filingStatus || 'single'

  const netProfit = Math.max(0, grossIncome - totalDeductions)

  // SE Tax: 15.3% on 92.35% of net profit
  const seTaxableIncome = netProfit * 0.9235
  const seTax = seTaxableIncome * 0.153

  // QBI Deduction (simplified 20%)
  const qbiDeduction = netProfit * 0.20

  // Standard deduction
  const standardDeduction = STANDARD_DEDUCTION[filingStatus]

  // Adjusted Gross Income (AGI) -> simple estimate
  // Taxable Income
  const taxableIncome = Math.max(0, netProfit - (seTax / 2) - qbiDeduction - standardDeduction)

  const federalTax = calculateFederalTax(taxableIncome, filingStatus)

  const totalAnnualTax = seTax + federalTax
  const quarterlyPayment = totalAnnualTax / 4

  // Estimate tax savings from deductions
  const taxWithoutDeductions = calculateFederalTax(Math.max(0, grossIncome - (grossIncome * 0.9235 * 0.153 / 2) - STANDARD_DEDUCTION[filingStatus]), filingStatus) + (grossIncome * 0.9235 * 0.153)
  const taxSavings = Math.max(0, taxWithoutDeductions - totalAnnualTax)

  return {
    grossIncome: Math.round(grossIncome),
    filingStatus,
    totalDeductions: Math.round(totalDeductions),
    netProfit: Math.round(netProfit),
    seTax: Math.round(seTax),
    federalTax: Math.round(federalTax),
    totalAnnualTax: Math.round(totalAnnualTax),
    quarterlyPayment: Math.round(quarterlyPayment),
    nextQuarterlyDue: getNextQuarterlyDueDate().toISOString(),
    taxSavings: Math.round(taxSavings)
  }
}
