const express = require('express');
const path = require('path');

const app = express();
app.use(express.json({limit:'10mb'}));

const ADMIN_PASSWORD = process.env.ADMIN_PASS || 'changeme123';

// ================================================================
// CLOUD STORAGE SETTINGS
// ================================================================
const JSONBIN_URL = process.env.JSONBIN_URL; 
const JSONBIN_KEY = process.env.JSONBIN_KEY;

const defaultData = {
    shops: [
        { name: "Big Vee", logo: "" },
        { name: "FoodMart", logo: "" }
    ],
    items: [
        { category: "Staples" },
        { item: "Rice 1kg", prices: [0, 0] }
    ],
    ads: [],
    commodities: {}
};

let cachedData = null;

async function readData() {
    if (cachedData) return cachedData;
    if (!JSONBIN_URL || !JSONBIN_KEY) return defaultData;

    try {
        const res = await fetch(JSONBIN_URL, {
            headers: { 'X-Master-Key': JSONBIN_KEY }
        });
        const json = await res.json();
        cachedData = json.record; 
        return cachedData || defaultData;
    } catch (e) {
        console.error("Cloud read failed:", e);
        return defaultData;
    }
}

async function writeData(d) {
    cachedData = d; 

    if (!JSONBIN_URL || !JSONBIN_KEY) return;

    try {
        await fetch(JSONBIN_URL, {
            method: 'PUT',
            headers: { 
                'Content-Type': 'application/json',
                'X-Master-Key': JSONBIN_KEY
            },
            body: JSON.stringify(d)
        });
    } catch (e) {
        console.error("Cloud save failed:", e);
    }
}

// ================================================================
// AUTH & ROUTES
// ================================================================
function getCookie(req, name) {
    const m = req.headers.cookie?.match(new RegExp('(^| )' + name + '=([^;]+)'));
    return m ? m[2] : null;
}
function isAuth(req) {
    return (getCookie(req, 'admin_pass') || req.headers['x-admin-pass']) === ADMIN_PASSWORD;
}

app.get('/admin.html', (req, res) => {
    if (!isAuth(req)) return res.send(loginPage());
    res.sendFile(path.join(__dirname, 'admin.html'));
});

app.post('/admin-login', (req, res) => {
    if (req.body.pass === ADMIN_PASSWORD) {
        res.cookie('admin_pass', req.body.pass, { maxAge: 86400000, httpOnly: true });
        return res.json({ ok: true });
    }
    res.status(401).json({ error: 'Wrong password' });
});

app.get('/api/auth-check', (req, res) => {
    const pin = req.headers['x-admin-pass'];
    res.json({ auth: pin === ADMIN_PASSWORD });
});

app.get('/api/data', async (req, res) => {
    const data = await readData();
    res.json(data);
});

app.post('/api/data', async (req, res) => {
    if (!isAuth(req)) return res.status(401).json({ error: 'Unauthorized' });
    await writeData(req.body);
    res.json({ ok: true });
});

app.use(express.static(path.join(__dirname)));

function loginPage() {
    return `<!DOCTYPE html><html><head><title>Admin Login</title></head>
<body style="display:flex;justify-content:center;align-items:center;height:100vh;font-family:sans-serif;background:linear-gradient(135deg,#fff8e1,#ffe0b2);margin:0">
<div style="background:white;padding:40px;border-radius:12px;box-shadow:0 2px 20px rgba(0,0,0,0.1);text-align:center;max-width:350px;width:90%">
<img src="shopMate2.png" style="width:120px;margin-bottom:20px">
<h2>Admin Access</h2>
<p id="err" style="color:red;display:none;margin:10px 0">Wrong password</p>
<input type="password" id="pass" placeholder="Password" style="display:block;width:100%;padding:12px;margin:16px 0;border:1px solid #ddd;border-radius:8px;font-size:16px;box-sizing:border-box">
<button onclick="login()" style="background:#ff9800;color:white;border:none;padding:12px 32px;border-radius:8px;font-size:16px;cursor:pointer;width:100%">Login</button>
</div>
<script>
async function login(){
    const r=await fetch('/admin-login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({pass:document.getElementById('pass').value})});
    if(r.ok)location.href='/admin.html';
    else document.getElementById('err').style.display='block';
}
document.getElementById('pass').addEventListener('keydown',e=>{if(e.key==='Enter')login();});
</script></body></html>`;
}

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('shopMate running on port ' + PORT));
