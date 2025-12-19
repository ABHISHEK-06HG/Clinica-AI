const https = require('https');

const data = JSON.stringify({
    inputs: "Hello"
});

const options = {
    hostname: 'api-inference.huggingface.co',
    path: '/models/microsoft/Phi-3-mini-4k-instruct',
    method: 'POST',
    headers: {
        'Authorization': `Bearer ${process.env.HUGGINGFACE_API_KEY}`,
        'Content-Type': 'application/json',
        'Content-Length': data.length
    }
};

console.log(`Sending request to https://${options.hostname}${options.path}`);

const req = https.request(options, (res) => {
    console.log(`STATUS: ${res.statusCode}`);
    console.log(`HEADERS: ${JSON.stringify(res.headers)}`);

    let body = '';
    res.on('data', (chunk) => {
        body += chunk;
    });

    const fs = require('fs');
    res.on('end', () => {
        console.log('-- BODY START --');
        console.log('BODY LENGTH:', body.length);
        fs.writeFileSync('debug-response.json', body);
        console.log('Body written to debug-response.json');
        console.log('-- BODY END --');
    });
});

req.on('error', (e) => {
    console.error(`problem with request: ${e.message}`);
});

req.write(data);
req.end();
