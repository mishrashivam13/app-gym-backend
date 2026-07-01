"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const http_1 = __importDefault(require("http"));
const PORT = 5000;
const BASE_URL = `http://localhost:${PORT}`;
function makeRequest(method, path, body, token) {
    return new Promise((resolve, reject) => {
        const url = `${BASE_URL}${path}`;
        const headers = {
            'Content-Type': 'application/json'
        };
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }
        const payload = body ? JSON.stringify(body) : '';
        const req = http_1.default.request(url, {
            method,
            headers
        }, (res) => {
            let rawData = '';
            res.on('data', (chunk) => { rawData += chunk; });
            res.on('end', () => {
                try {
                    const parsedData = rawData ? JSON.parse(rawData) : {};
                    resolve({ statusCode: res.statusCode, data: parsedData });
                }
                catch (e) {
                    resolve({ statusCode: res.statusCode, raw: rawData });
                }
            });
        });
        req.on('error', (err) => {
            reject(err);
        });
        if (body) {
            req.write(payload);
        }
        req.end();
    });
}
async function runTests() {
    console.log('🚀 STARTING API VERIFICATION TESTS...\n');
    try {
        // Test 1: Health Check
        console.log('Test 1: Health Check...');
        const health = await makeRequest('GET', '/health');
        console.log(`Status: ${health.statusCode}, Body:`, health.data);
        if (health.statusCode !== 200 || health.data.status !== 'healthy') {
            throw new Error('Health check failed');
        }
        console.log('✅ Health check passed!\n');
        // Test 2: Admin Login
        console.log('Test 2: Admin Login...');
        const login = await makeRequest('POST', '/api/auth/login', {
            email: 'admin@gym.com',
            password: 'admin123'
        });
        console.log(`Status: ${login.statusCode}, Token Received: ${!!login.data.token}`);
        if (login.statusCode !== 200 || !login.data.token) {
            throw new Error('Admin login failed');
        }
        const adminToken = login.data.token;
        console.log('✅ Admin login passed!\n');
        // Test 3: Get Members List (Authenticated)
        console.log('Test 3: Get Members List...');
        const members = await makeRequest('GET', '/api/admin/members', null, adminToken);
        console.log(`Status: ${members.statusCode}, Count: ${Array.isArray(members.data) ? members.data.length : 'N/A'}`);
        if (members.statusCode !== 200 || !Array.isArray(members.data)) {
            throw new Error('Fetch members list failed');
        }
        console.log('✅ Get members list passed!\n');
        // Test 4: Get Classes List
        console.log('Test 4: Get Classes Scheduled...');
        const classes = await makeRequest('GET', '/api/classes', null, adminToken);
        console.log(`Status: ${classes.statusCode}, Count: ${Array.isArray(classes.data) ? classes.data.length : 'N/A'}`);
        if (classes.statusCode !== 200 || !Array.isArray(classes.data)) {
            throw new Error('Fetch classes scheduled failed');
        }
        console.log('✅ Get classes scheduled passed!\n');
        // Test 5: Register a New Member via API
        console.log('Test 5: Register New Member...');
        const newMemberEmail = `test_member_${Math.floor(Math.random() * 1000)}@test.com`;
        const registration = await makeRequest('POST', '/api/auth/register', {
            name: 'Test Member API',
            email: newMemberEmail,
            password: 'member123'
        });
        console.log(`Status: ${registration.statusCode}, User ID: ${registration.data.user?.id}`);
        if (registration.statusCode !== 201 || !registration.data.token) {
            throw new Error('Register member failed');
        }
        console.log('✅ Register member passed!\n');
        console.log('========================================');
        console.log('🎉 ALL BACKEND API ENDPOINTS VERIFIED SUCCESSFULLY!');
        console.log('========================================');
    }
    catch (error) {
        console.error('\n❌ VERIFICATION TEST FAILED:');
        console.error(error.message || error);
        process.exit(1);
    }
}
// Add a slight delay before executing to make sure server can boot if run consecutively
setTimeout(runTests, 1000);
