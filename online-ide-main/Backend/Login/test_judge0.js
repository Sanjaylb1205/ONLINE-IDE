const axios = require('axios');

async function checkJudge0() {
    try {
        const response = await axios.get('https://ce.judge0.com/languages');
        console.log("Status:", response.status);
    } catch (e) {
        console.error("Error:", e.response ? e.response.status : e.message);
    }
}

checkJudge0();
