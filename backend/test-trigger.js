const axios = require('axios');
const { generateSync } = require('otplib');

async function testTrigger() {
  try {
    // 1. Login
    console.log('Logging in as Admin...');
    const loginRes = await axios.post('http://localhost:3000/api/v1/auth/login', {
      email: 'admin@ticketbox.com',
      password: 'Admin@123'
    });
    
    let accessToken = loginRes.data.data.access_token;
    
    // 2. Handle MFA if required
    if (loginRes.data.data.status === 'MFA_SETUP_REQUIRED') {
      console.log('MFA Setup required. Generating OTP...');
      const ticket = loginRes.data.data.mfa_ticket;
      const secret = loginRes.data.data.mfa_setup.secret;
      const token = generateSync({ secret });
      
      console.log('Sending MFA Setup request...');
      const mfaRes = await axios.post('http://localhost:3000/api/v1/auth/mfa/setup', {
        mfa_ticket: ticket,
        otp_code: token
      });
      accessToken = mfaRes.data.data.access_token;
    } else if (loginRes.data.data.status === 'MFA_REQUIRED') {
      // In case MFA is already set up
      const ticket = loginRes.data.data.mfa_ticket;
      // We don't have the secret, so we can't generate OTP.
      // But since DB was just seeded, it should be MFA_SETUP_REQUIRED
      throw new Error('MFA already setup, cannot automate without secret.');
    }
    
    console.log('Got Access Token! Triggering 24h Reminder...');
    
    // 3. Trigger 24h Reminder
    const triggerRes = await axios.post('http://localhost:3000/api/v1/admin/reminders/trigger-24h', {}, {
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    });
    
    console.log('Success!', triggerRes.data);
  } catch (err) {
    console.error('Error:', err.response ? err.response.data : err.message);
  }
}

testTrigger();
