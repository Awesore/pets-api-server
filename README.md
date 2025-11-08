# Pet API Client

A REST API client for interacting with a simple web server that manages pets.

## Features

- ✅ Synchronous request processing via a queue
- ✅ Automatic retries on errors (500, 401) and timeouts
- ✅ Request timeout (1 second)
- ✅ Support for multiple isolated sessions
- ✅ Logging via `debug` (node-debug)

## Installation

```bash
npm install
Run
1. Start the server
In one terminal:

bash
Копіювати код
npm run server
The server will start at http://localhost:3000

2. Run tests
I# Pet API Client

A REST API client for interacting with a simple web server that manages pets.

## Features

- ✅ Synchronous request processing via a queue
- ✅ Automatic retries on errors (500, 401) and timeouts
- ✅ Request timeout (1 second)
- ✅ Support for multiple isolated sessions
- ✅ Logging via `debug` (node-debug)

## Installation

```bash
npm install
Run
1. Start the server
In one terminal:

bash
Копіювати код
npm run server
The server will start at http://localhost:3000

2. Run tests
In another terminal:

bash
Копіювати код
npm test
Or with debug logs:

bash
Копіювати код
npm run test:debug
On Windows (PowerShell):

powershell
Копіювати код
$env:DEBUG="api-client"; node tests/test.js
Usage
Basic usage
javascript
Копіювати код
import { request, requestSession } from './src/client/index.js';

// Set authentication
request.auth = 1;

// Synchronous requests (without await)
request('GET', '/pets');
request('POST', '/pets', { name: 'dog' });
request('GET', '/pets');

// Using await when you need data
const pet = await request('POST', '/pets', { name: 'cat' });
const pets = await request('GET', '/pets');
Sessions with different users
javascript
Копіювати код
// User 1
request.auth = 1;
request('POST', '/pets', { name: 'cat' });

// Temporary session for user 2
await requestSession(() => {
  request.auth = 2;
  request('GET', '/pets');  // empty list for user 2
  request('POST', '/pets', { name: 'parrot' });
});

// Back to user 1
const myPets = await request('GET', '/pets');  // contains only 'cat'
Getting results from a session
javascript
Копіювати код
request.auth = 1;
request('POST', '/pets', { name: 'dog' });

const otherPet = await requestSession(() => {
  request.auth = 2;
  return request('POST', '/pets', { name: 'jaguar' });
});

// otherPet contains the pet created by user 2
API
request(method, path, body?)
Performs an HTTP request to the server.

method: HTTP method ('GET', 'POST', etc.)

path: API endpoint path (e.g. '/pets')

body: Request body (optional, for POST requests)

Returns a Promise, which can be used with or without await.

requestSession(fn)
Creates an isolated session to execute requests with a different authentication context.

fn: Function to execute within the session

Returns a Promise with the result of the function.

request.auth
A global variable for setting the authentication token.

Error handling
The client automatically:

Retries requests on 500 and 401 errors (up to 3 attempts)

Handles timeouts (maximum 1 second per request)

Uses exponential backoff between retries

Project structure
pgsql
Копіювати код
pet-api-client/
├── src/
│   ├── client/
│   │   └── index.js      # API client
│   └── server/
│       └── server.js     # Test server
├── tests/
│   └── test.js           # Tests
└── package.json# Pet API Client

A REST API client for interacting with a simple web server that manages pets.

## Features

- ✅ Synchronous request processing via a queue
- ✅ Automatic retries on errors (500, 401) and timeouts
- ✅ Request timeout (1 second)
- ✅ Support for multiple isolated sessions
- ✅ Logging via `debug` (node-debug)

## Installation

```bash
npm install
Run
1. Start the server
In one terminal:

bash
Копіювати код
npm run server
The server will start at http://localhost:3000

2. Run tests
In another terminal:

bash
Копіювати код
npm test
Or with debug logs:

bash
Копіювати код
npm run test:debug
On Windows (PowerShell):

powershell
Копіювати код
$env:DEBUG="api-client"; node tests/test.js
Usage
Basic usage
javascript
Копіювати код
import { request, requestSession } from './src/client/index.js';

// Set authentication
request.auth = 1;

// Synchronous requests (without await)
request('GET', '/pets');
request('POST', '/pets', { name: 'dog' });
request('GET', '/pets');

// Using await when you need data
const pet = await request('POST', '/pets', { name: 'cat' });
const pets = await request('GET', '/pets');
Sessions with different users
javascript
Копіювати код
// User 1
request.auth = 1;
request('POST', '/pets', { name: 'cat' });

// Temporary session for user 2
await requestSession(() => {
  request.auth = 2;
  request('GET', '/pets');  // empty list for user 2
  request('POST', '/pets', { name: 'parrot' });
});

// Back to user 1
const myPets = await request('GET', '/pets');  // contains only 'cat'
Getting results from a session
javascript
Копіювати код
request.auth = 1;
request('POST', '/pets', { name: 'dog' });

const otherPet = await requestSession(() => {
  request.auth = 2;
  return request('POST', '/pets', { name: 'jaguar' });
});

// otherPet contains the pet created by user 2
API
request(method, path, body?)
Performs an HTTP request to the server.

method: HTTP method ('GET', 'POST', etc.)

path: API endpoint path (e.g. '/pets')

body: Request body (optional, for POST requests)

Returns a Promise, which can be used with or without await.

requestSession(fn)
Creates an isolated session to execute requests with a different authentication context.

fn: Function to execute within the session

Returns a Promise with the result of the function.

request.auth
A global variable for setting the authentication token.

Error handling
The client automatically:

Retries requests on 500 and 401 errors (up to 3 attempts)

Handles timeouts (maximum 1 second per request)

Uses exponential backoff between retries

Project structure
pgsql
Копіювати код
pet-api-client/
├── src/
│   ├── client/
│   │   └── index.js      # API client
│   └── server/
│       └── server.js     # Test server
├── tests/
│   └── test.js           # Tests
└── package.jsonn another terminal:

bash
Копіювати код
npm test
Or with debug logs:

bash
Копіювати код
npm run test:debug
On Windows (PowerShell):

powershell
Копіювати код
$env:DEBUG="api-client"; node tests/test.js
Usage
Basic usage
javascript
Копіювати код
import { request, requestSession } from './src/client/index.js';

// Set authentication
request.auth = 1;

// Synchronous requests (without await)
request('GET', '/pets');
request('POST', '/pets', { name: 'dog' });
request('GET', '/pets');

// Using await when you need data
const pet = await request('POST', '/pets', { name: 'cat' });
const pets = await request('GET', '/pets');
Sessions with different users
javascript
Копіювати код
// User 1
request.auth = 1;
request('POST', '/pets', { name: 'cat' });

// Temporary session for user 2
await requestSession(() => {
  request.auth = 2;
  request('GET', '/pets');  // empty list for user 2
  request('POST', '/pets', { name: 'parrot' });
});

// Back to user 1
const myPets = await request('GET', '/pets');  // contains only 'cat'
Getting results from a session
javascript
Копіювати код
request.auth = 1;
request('POST', '/pets', { name: 'dog' });

const otherPet = await requestSession(() => {
  request.auth = 2;
  return request('POST', '/pets', { name: 'jaguar' });
});

// otherPet contains the pet created by user 2
API
request(method, path, body?)
Performs an HTTP request to the server.

method: HTTP method ('GET', 'POST', etc.)

path: API endpoint path (e.g. '/pets')

body: Request body (optional, for POST requests)

Returns a Promise, which can be used with or without await.

requestSession(fn)
Creates an isolated session to execute requests with a different authentication context.

fn: Function to execute within the session

Returns a Promise with the result of the function.

request.auth
A global variable for setting the authentication token.

Error handling
The client automatically:

Retries requests on 500 and 401 errors (up to 3 attempts)

Handles timeouts (maximum 1 second per request)

Uses exponential backoff between retries

Project structure
pgsql
Копіювати код
pet-api-client/
├── src/
│   ├── client/
│   │   └── index.js      # API client
│   └── server/
│       └── server.js     # Test server
├── tests/
│   └── test.js           # Tests
└── package.json
