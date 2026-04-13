// server.js
const express = require('express');
const fs = require('fs');
const path = require('path');
const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.static(__dirname)); // serve index.html, admin.html, and images

const dataFile = path.join(__dirname, 'data.json');

// GET data.json
app.get('/data', (req, res) => {
    fs.readFile(dataFile, 'utf8', (err, data) => {
        if(err){
            res.status(500).json({error: "Unable to read data file"});
            return;
        }
        res.json(JSON.parse(data));
    });
});

// POST save to data.json
app.post('/data', (req, res) => {
    const newData = req.body;
    fs.writeFile(dataFile, JSON.stringify(newData, null, 2), (err) => {
        if(err){
            res.status(500).json({error: "Unable to save data"});
            return;
        }
        res.json({message:"Data saved successfully"});
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`shopMate server running at http://localhost:${PORT}`);
});