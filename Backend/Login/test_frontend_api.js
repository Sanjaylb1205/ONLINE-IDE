const axios = require('axios');

async function testFrontendApi() {
    try {
        const response = await axios.post('http://localhost:5000/api/execute', {
            language: "python",
            code: "print('Hello from Verified Infrastructure!')"
        });
        console.log("Success:", response.data);
    } catch (e) {
        console.error("Error:", e.response ? e.response.data : e.message);
    }
}

testFrontendApi();
