import { Resend } from 'resend'

const resend = process.env.RESEND_API_KEY && !process.env.RESEND_API_KEY.includes('placeholder')
  ? new Resend(process.env.RESEND_API_KEY)
  : null

const FROM_EMAIL = process.env.FROM_EMAIL || 'hello@oneclickschedulec.com'

/**
 * Sends a welcome email to a new user.
 */
export async function sendWelcomeEmail(toEmail, name) {
  if (!resend) {
    console.log(`[Email Mock] Welcome Email sent to ${toEmail}`)
    return
  }

  try {
    await resend.emails.send({
      from: `One-Click Schedule C <${FROM_EMAIL}>`,
      to: toEmail,
      subject: 'Welcome to One-Click Schedule C! 🎉',
      html: `
        <div style="font-family: sans-serif; max-w: 600px; margin: 0 auto;">
          <h2>Welcome aboard, ${name || 'there'}!</h2>
          <p>We're thrilled to have you. One-Click Schedule C is designed to take the headache out of self-employment taxes.</p>
          <p>Next steps:</p>
          <ol>
            <li><strong>Connect your bank:</strong> We'll securely pull your transactions.</li>
            <li><strong>Let AI do the work:</strong> Our AI will categorize your expenses into Schedule C line items.</li>
            <li><strong>See your savings:</strong> Check your dashboard to see how much you're saving on taxes.</li>
          </ol>
          <p>If you have any questions, just reply to this email!</p>
          <br/>
          <p>Best,</p>
          <p>The One-Click Team</p>
        </div>
      `
    })
  } catch (error) {
    console.error('Failed to send welcome email:', error)
  }
}

/**
 * Sends a subscription confirmation email.
 */
export async function sendSubscriptionEmail(toEmail, name) {
  if (!resend) {
    console.log(`[Email Mock] Subscription Email sent to ${toEmail}`)
    return
  }

  try {
    await resend.emails.send({
      from: `One-Click Schedule C <${FROM_EMAIL}>`,
      to: toEmail,
      subject: 'Subscription Confirmed! 🚀',
      html: `
        <div style="font-family: sans-serif; max-w: 600px; margin: 0 auto;">
          <h2>You're officially premium, ${name || 'there'}!</h2>
          <p>Thank you for subscribing to One-Click Schedule C. Your account is now upgraded.</p>
          <p>You can now:</p>
          <ul>
            <li>Export your categorized transactions to CSV anytime.</li>
            <li>Hand your data straight to your CPA or tax software.</li>
            <li>Keep your AI tracking running automatically in the background.</li>
          </ul>
          <p>Thanks for supporting us!</p>
          <br/>
          <p>Best,</p>
          <p>The One-Click Team</p>
        </div>
      `
    })
  } catch (error) {
    console.error('Failed to send subscription email:', error)
  }
}

/**
 * Sends a sync failure alert email to the user.
 */
export async function sendSyncFailureEmail(toEmail, name) {
  if (!resend) {
    console.log(`[Email Mock] Sync Failure Email sent to ${toEmail}`)
    return
  }

  try {
    await resend.emails.send({
      from: `One-Click Schedule C <${FROM_EMAIL}>`,
      to: toEmail,
      subject: 'Action Required: Reconnect your bank 🚨',
      html: `
        <div style="font-family: sans-serif; max-w: 600px; margin: 0 auto;">
          <h2>Hi ${name || 'there'},</h2>
          <p>We recently tried to sync your latest transactions, but your bank connection has expired or requires your attention.</p>
          <p>Please log in and reconnect your bank to ensure you don't miss any write-offs:</p>
          <p><a href="https://oneclickschedulec.com/settings" style="display:inline-block;padding:10px 20px;background:#2DD4BF;color:#000;text-decoration:none;border-radius:6px;font-weight:bold;">Reconnect Bank</a></p>
          <p>If you have any issues, just reply to this email.</p>
          <br/>
          <p>Best,</p>
          <p>The One-Click Team</p>
        </div>
      `
    })
  } catch (error) {
    console.error('Failed to send sync failure email:', error)
  }
}
