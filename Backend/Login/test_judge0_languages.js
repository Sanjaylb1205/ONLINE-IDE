const axios = require('axios');

async function getJudge0Languages() {
    try {
        const response = await axios.get('https://ce.judge0.com/languages');
        console.log(JSON.stringify(response.data, null, 2));
    } catch (e) {
        console.error("Error:", e.response ? e.response.status : e.message);
    }
}

getJudge0Languages();
