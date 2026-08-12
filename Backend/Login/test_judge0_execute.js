const axios = require('axios');

async function testJudge0() {
    try {
        const response = await axios.post('https://ce.judge0.com/submissions?base64_encoded=false&wait=true', {
            language_id: 71, // python 3
            source_code: 'name = input()\nprint("Hello", name)',
            stdin: 'Naveen'
        });
        console.log(response.data);
    } catch (e) {
        console.error("Error:", e.response ? e.response.data : e.message);
    }
}

testJudge0();
