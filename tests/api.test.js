
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const { randomBytes } = require("node:crypto");
const { createRequire } = require("node:module");
const path = require("node:path");

const backendRequire = createRequire(
    path.resolve(__dirname, "../backend/package.json")
);

const mongoose = backendRequire("mongoose");

const PORT = 5004;
const BASE_URL = `http://127.0.0.1:${PORT}`;

const databaseName =
    "quickmart_test_" + randomBytes(8).toString("hex");

const MONGODB_URI =
    `mongodb://127.0.0.1:27017/${databaseName}`;

const JWT_SECRET = randomBytes(48).toString("hex");

let server;
let vendorToken;
let customerToken;
let secondVendorToken;
let productId;

// Helper function for API requests
async function request(
    method, endpoint, body, token
) {
    const headers = {
        "Content-Type": "application/json"
    };

    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(
        `${BASE_URL}${endpoint}`,
        {
            method,
            headers,
            body: body === undefined
                ? undefined
                : JSON.stringify(body),
            signal: AbortSignal.timeout(5000)
        }
    );

    return {
        status: response.status,
        data: await response.json()
    };
}

// Start isolated application server
before(async () => {
    server = spawn(
        process.execPath,
        ["backend/server.js"],
        {
            cwd: path.resolve(__dirname, ".."),
            env: {
                ...process.env,
                PORT: String(PORT),
                MONGODB_URI,
                JWT_SECRET
            },
            stdio: "inherit"
        }
    );

    for (let attempt = 0; attempt < 60; attempt++) {
        if (server.exitCode !== null) {
            throw new Error("Test server exited unexpectedly");
        }

        try {
            const result = await request("GET", "/health");

            if (result.status === 200) {
                return;
            }
        } catch {
            // Wait for server startup
        }

        await new Promise(resolve =>
            setTimeout(resolve, 500)
        );
    }

    throw new Error("Test server failed to start");
});

// Remove temporary test database
after(async () => {
    if (server && server.exitCode === null) {
        const exited = new Promise(resolve =>
            server.once("exit", resolve)
        );

        server.kill();
        await exited;
    }

    const connection = mongoose.createConnection(
        MONGODB_URI,
        { serverSelectionTimeoutMS: 5000 }
    );

    try {
        await connection.asPromise();
        await connection.dropDatabase();
        console.log("Temporary test database removed");
    } finally {
        await connection.close();
    }
});

test("QuickMart API integration tests", async (t) => {

    const vendor = {
        name: "Automated Test Vendor",
        email: "vendor@test.example",
        password: "TestPassword123",
        role: "Vendor"
    };

    await t.test("01 - Health check", async () => {
        const result = await request("GET", "/health");

        assert.equal(result.status, 200);
        assert.equal(result.data.database, "connected");
    });

    await t.test("02 - Register vendor", async () => {
        const result = await request(
            "POST", "/api/users/register", vendor
        );

        assert.equal(result.status, 201);
    });

    await t.test("03 - Reject duplicate registration", async () => {
        const result = await request(
            "POST", "/api/users/register", vendor
        );

        assert.equal(result.status, 409);
    });

    await t.test("04 - Successful vendor login", async () => {
        const result = await request(
            "POST", "/api/users/login", {
                email: vendor.email,
                password: vendor.password,
                role: vendor.role
            }
        );

        assert.equal(result.status, 200);
        assert.ok(result.data.token);

        vendorToken = result.data.token;
    });

    await t.test("05 - Reject incorrect password", async () => {
        const result = await request(
            "POST", "/api/users/login", {
                email: vendor.email,
                password: "WrongPassword"
            }
        );

        assert.equal(result.status, 401);
    });

    await t.test("06 - Reject unauthorized access", async () => {
        const result = await request(
            "GET", "/api/products"
        );

        assert.equal(result.status, 401);
    });

    await t.test("07 - Create product", async () => {
        const result = await request(
            "POST", "/api/products", {
                name: "Test Milk",
                category: "Dairy, Bread & Eggs",
                price: 58,
                quantity: 25
            },
            vendorToken
        );

        assert.equal(result.status, 201);
        assert.ok(result.data._id);

        productId = result.data._id;
    });

    await t.test("08 - Retrieve inventory", async () => {
        const result = await request(
            "GET", "/api/products",
            undefined, vendorToken
        );

        assert.equal(result.status, 200);
        assert.ok(Array.isArray(result.data));

        assert.ok(
            result.data.some(
                product => product._id === productId
            )
        );
    });

    await t.test("09 - Retrieve specific product", async () => {
        const result = await request(
            "GET", `/api/products/${productId}`,
            undefined, vendorToken
        );

        assert.equal(result.status, 200);
        assert.equal(result.data.name, "Test Milk");
    });

    await t.test("10 - Update product", async () => {
        const result = await request(
            "PUT", `/api/products/${productId}`,
            { quantity: 50 },
            vendorToken
        );

        assert.equal(result.status, 200);
        assert.equal(result.data.quantity, 50);
    });

    await t.test("11 - Reject invalid product", async () => {
        const result = await request(
            "POST", "/api/products", {
                name: "Invalid Product",
                category: "Test",
                price: -10,
                quantity: -5
            },
            vendorToken
        );

        assert.equal(result.status, 400);
    });

    await t.test("12 - Restrict customer access", async () => {
        const customer = {
            name: "Test Customer",
            email: "customer@test.example",
            password: "TestPassword123",
            role: "Customer"
        };

        const registration = await request(
            "POST", "/api/users/register", customer
        );

        assert.equal(registration.status, 201);

        const login = await request(
            "POST", "/api/users/login", {
                email: customer.email,
                password: customer.password
            }
        );

        assert.equal(login.status, 200);
        customerToken = login.data.token;

        const result = await request(
            "GET", "/api/products",
            undefined, customerToken
        );

        assert.equal(result.status, 403);
    });

    await t.test("13 - Prevent cross-vendor access", async () => {
        const secondVendor = {
            name: "Second Test Vendor",
            email: "vendor2@test.example",
            password: "TestPassword123",
            role: "Vendor"
        };

        const registration = await request(
            "POST", "/api/users/register", secondVendor
        );

        assert.equal(registration.status, 201);

        const login = await request(
            "POST", "/api/users/login", {
                email: secondVendor.email,
                password: secondVendor.password
            }
        );

        assert.equal(login.status, 200);
        secondVendorToken = login.data.token;

        const result = await request(
            "GET", `/api/products/${productId}`,
            undefined, secondVendorToken
        );

        assert.equal(result.status, 404);
    });

    await t.test("14 - Delete product", async () => {
        const result = await request(
            "DELETE", `/api/products/${productId}`,
            undefined, vendorToken
        );

        assert.equal(result.status, 200);
    });

    await t.test("15 - Verify product deletion", async () => {
        const result = await request(
            "GET", `/api/products/${productId}`,
            undefined, vendorToken
        );

        assert.equal(result.status, 404);
    });
});
