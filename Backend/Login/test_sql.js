const axios = require('axios');

async function testSQL() {
    try {
        console.log("Testing SQL...");
        const response = await axios.post('http://localhost:5000/api/execute', {
            language: 'sql',
            code: 'CREATE TABLE Users (id INT, name VARCHAR(255));\nINSERT INTO Users (id, name) VALUES (1, "Naveen");\nSELECT * FROM Users;',
            stdin: ''
        });
        console.log(response.data);
    } catch (e) {
        console.error("Error in SQL:", e.response ? e.response.data : e.message);
    }
}

testSQL();
