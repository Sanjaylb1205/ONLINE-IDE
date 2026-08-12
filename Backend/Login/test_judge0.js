const axios = require('axios');
const url = 'https://ce.judge0.com/submissions?base64_encoded=false&wait=true';
axios.post(url, { language_id: 100, source_code: 'print("hello judge0")' })
  .then(res => console.log('JUDGE0 SUCCESS', res.status, res.data))
  .catch(err => console.log('JUDGE0 ERROR', err.message, err.response?.data));
