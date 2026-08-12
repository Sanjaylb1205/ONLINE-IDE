const axios = require('axios');
axios.get('https://ce.judge0.com/languages').then(res => console.log(JSON.stringify(res.data)));
