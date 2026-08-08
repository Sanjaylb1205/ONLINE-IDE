const axios = require('axios');

async function testExecute() {
    try {
        const response = await axios.post('http://localhost:5000/api/execute', {
            language: 'python',
            code: 'name = input()\nprint("Hello", name)',
            stdin: 'Naveen'
        });
        console.log(response.data);
    } catch (e) {
        console.error(e.response ? e.response.data : e.message);
    }
}

testExecute();
