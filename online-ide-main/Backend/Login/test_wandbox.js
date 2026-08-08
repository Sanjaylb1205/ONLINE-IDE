const axios = require('axios');

async function testWandbox() {
    try {
        const response = await axios.post('https://wandbox.org/api/compile.json', {
            compiler: 'cpython-3.10.2',
            code: 'name = input()\nprint("Hello", name)',
            stdin: 'Naveen'
        });
        console.log(response.data);
    } catch (e) {
        console.error(e.response ? e.response.data : e.message);
    }
}

testWandbox();
