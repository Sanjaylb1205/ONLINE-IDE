const axios = require('axios');
const url = 'https://wandbox.org/api/compile.json';
axios.post(url, { compiler: 'cpython-3.10.6', code: 'print("hello wandbox")' })
  .then(res => console.log('WANDBOX SUCCESS', res.data))
  .catch(err => console.log('WANDBOX ERROR', err.message));
