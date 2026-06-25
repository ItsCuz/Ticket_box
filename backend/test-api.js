const axios = require('axios');

async function test() {
  try {
    const res = await axios.get('http://localhost:3000/api/v1/admin/audit-logs', {
      params: { severity: 'CRITICAL' },
      headers: {
        // We'll see if it throws 401. Since I don't know the token, I'll just check if it hits the controller.
      }
    });
    console.log(res.data);
  } catch (e) {
    console.log(e.response?.status, e.response?.data);
  }
}
test();
