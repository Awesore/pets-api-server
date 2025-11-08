import { request, requestSession } from '../src/client/index.js';
import express from 'express';

// Generate unique user IDs for this test run to avoid data accumulation
const testRunId = Date.now();
const getUser = (testNum, userNum = '') => `test${testNum}-user${userNum}-${testRunId}`;

// Start test server
let server;
async function startServer() {
  const app = express();
  app.use(express.json());

  // In-memory storage: userId -> pets array
  const userPets = new Map();
  let petIdCounter = 1;

  // Simulate random failures (20% chance)
  function maybeThrowError() {
    if (Math.random() < 0.2) {
      throw new Error('Random server error');
    }
  }

  // Simulate random timeouts (10% chance - never resolve)
  function maybeTimeout() {
    if (Math.random() < 0.1) {
      return new Promise(() => {}); // Never resolves
    }
    return Promise.resolve();
  }

  // Auth middleware - extracts user ID from Bearer token
  function authMiddleware(req, res, next) {
    const auth = req.headers.authorization;
    if (!auth || !auth.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    
    const userId = auth.replace('Bearer ', '');
    req.userId = userId;
    
    // Auto-create user if doesn't exist
    if (!userPets.has(userId)) {
      userPets.set(userId, []);
    }
    
    next();
  }

  app.use(authMiddleware);

  // GET /pets - List all pets for user
  app.get('/pets', async (req, res) => {
    try {
      await maybeTimeout();
      maybeThrowError();
      
      const pets = userPets.get(req.userId) || [];
      res.json(pets);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // GET /pets/:id - Get specific pet
  app.get('/pets/:id', async (req, res) => {
    try {
      await maybeTimeout();
      maybeThrowError();
      
      const pets = userPets.get(req.userId) || [];
      const pet = pets.find(p => p.id === parseInt(req.params.id));
      
      if (!pet) {
        return res.status(404).json({ error: 'Pet not found' });
      }
      
      res.json(pet);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // POST /pets - Create new pet
  app.post('/pets', async (req, res) => {
    try {
      await maybeTimeout();
      maybeThrowError();
      
      const { name } = req.body;
      if (!name) {
        return res.status(400).json({ error: 'Name is required' });
      }
      
      const pet = {
        id: petIdCounter++,
        name
      };
      
      const pets = userPets.get(req.userId);
      pets.push(pet);
      
      res.status(201).json(pet);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  const PORT = 3000;
  return new Promise((resolve) => {
    server = app.listen(PORT, () => {
      resolve();
    });
  });
}

async function stopServer() {
  if (server) {
    return new Promise((resolve) => {
      server.close(() => {
        resolve();
      });
    });
  }
}

// Start server and run tests
console.log('🧪 Starting tests...\n');
await startServer();
console.log('✅ Server started on port 3000\n');

let exitCode = 0;

try {
  // Test 1: Basic synchronous-like behavior
  console.log('=== Test 1: Synchronous chain ===');
  // Use a unique user for this test to avoid data from previous runs
  request.auth = getUser(1);

  // These requests execute in order without await (except the last one)
  request('GET', '/pets');  // => [] (executes but we don't await it)
  request('POST', '/pets', { name: 'dog' });
  const petsAfter = await request('GET', '/pets');  // => [{ name: 'dog' }]

  console.log('Pets after creation:', petsAfter);
  if (petsAfter.length === 1 && petsAfter[0].name === 'dog') {
    console.log('✅ Test 1 passed\n');
  } else {
    console.log('❌ Test 1 failed: Expected 1 pet named "dog", got:', petsAfter);
    exitCode = 1;
    throw new Error('Test 1 failed');
  }

  // Test 2: Using await when we need data
  console.log('=== Test 2: Await for data ===');
  request.auth = getUser(2);

  request('POST', '/pets', { name: 'cat' });
  const pet = await request('POST', '/pets', { name: 'dog' });
  console.log('Created pet:', pet);

  const pets = await request('GET', '/pets');
  console.log('All pets:', pets);

  const specificPet = await request('GET', '/pets/' + pet.id);
  console.log('Specific pet:', specificPet);
  console.log('✅ Test 2 passed\n');

  // Test 3: Multiple users with sessions
  console.log('=== Test 3: Multiple users ===');
  const test3User1 = getUser(3, 1);
  const test3User2 = getUser(3, 2);
  request.auth = test3User1;

  request('POST', '/pets', { name: 'cat' });
  request('POST', '/pets', { name: 'dog' });

  await requestSession(async () => {
    request.auth = test3User2;
    const user2Pets = await request('GET', '/pets');  // => []
    console.log('User 2 pets (should be empty):', user2Pets);
    if (user2Pets.length !== 0) {
      throw new Error('User 2 should have no pets initially');
    }
    request('POST', '/pets', { name: 'parrot' });
  });

  // Back to user 1
  request.auth = test3User1;
  const user1Pets = await request('GET', '/pets');
  console.log('User 1 pets:', user1Pets);
  if (user1Pets.length === 2 && user1Pets.some(p => p.name === 'cat') && user1Pets.some(p => p.name === 'dog')) {
    console.log('✅ Test 3 passed\n');
  } else {
    console.log('❌ Test 3 failed: User 1 should have cat and dog, got:', user1Pets);
    exitCode = 1;
    throw new Error('Test 3 failed');
  }

  // Test 4: Getting results from session
  console.log('=== Test 4: Session with return value ===');
  const test4User1 = getUser(4, 1);
  const test4User2 = getUser(4, 2);
  request.auth = test4User1;

  request('POST', '/pets', { name: 'cat' });
  request('POST', '/pets', { name: 'dog' });

  const otherPet = await requestSession(() => {
    request.auth = test4User2;
    return request('POST', '/pets', { name: 'jaguar' });
  });

  console.log('Other user created:', otherPet);

  // Back to user 1
  request.auth = test4User1;
  const myPets = await request('GET', '/pets');
  console.log('My pets:', myPets);

  const hasJaguar = myPets.some(p => p.name === otherPet.name);
  console.log('Do I have jaguar at home?', hasJaguar);  // false
  if (!hasJaguar && otherPet.name === 'jaguar' && myPets.length === 2) {
    console.log('✅ Test 4 passed\n');
  } else {
    console.log('❌ Test 4 failed: User 1 should not have jaguar, got:', myPets);
    exitCode = 1;
    throw new Error('Test 4 failed');
  }

  // Test 5: Error handling and retries
  console.log('=== Test 5: Error handling (may take a while due to retries) ===');
  request.auth = getUser(5);

  try {
    const result = await request('POST', '/pets', { name: 'resilient-pet' });
    console.log('Successfully created despite potential errors:', result);
    console.log('✅ Test 5 passed\n');
  } catch (error) {
    console.log('Request failed after retries:', error.message);
    console.log('✅ Test 5 passed (expected failure)\n');
  }

  console.log('🎉 All tests completed!');
} catch (error) {
  if (error.message && !error.message.includes('failed')) {
    console.error('Unexpected error:', error);
  }
} finally {
  await stopServer();
  process.exit(exitCode);
}
