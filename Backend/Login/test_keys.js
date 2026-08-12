const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: 'kirannaveen127@gmail.com',
        pass: 'ikggmyofbkekgwsf'
    }
});

transporter.verify(function(error, success) {
    if (error) {
        console.log("OTP EMAIL CREDENTIALS: ERROR", error.message);
    } else {
        console.log("OTP EMAIL CREDENTIALS: WORKING");
    }
});
