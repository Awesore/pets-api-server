import express from 'express';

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
    console.log(`✨ Created new user: ${userId}`);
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
    console.log(`📋 User ${req.userId} fetching pets: ${pets.length} pets`);
    res.json(pets);
  } catch (error) {
    console.log(`❌ Error fetching pets for user ${req.userId}`);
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
    
    console.log(`🐾 User ${req.userId} fetching pet #${req.params.id}`);
    res.json(pet);
  } catch (error) {
    console.log(`❌ Error fetching pet #${req.params.id}`);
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
    
    console.log(`➕ User ${req.userId} created pet: ${name} (id: ${pet.id})`);
    res.status(201).json(pet);
  } catch (error) {
    console.log(`❌ Error creating pet for user ${req.userId}`);
    res.status(500).json({ error: error.message });
  }
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════╗
║   🐾 Pet API Server Running 🐾        ║
║   http://localhost:${PORT}               ║
║                                        ║
║   Random failures: 20% chance         ║
║   Random timeouts: 10% chance         ║
╚════════════════════════════════════════╝
  `);
});

