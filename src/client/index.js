import debug from 'debug';

const log = debug('api-client');

const BASE_URL = 'http://localhost:3000';
const REQUEST_TIMEOUT = 1000;
const MAX_RETRIES = 3;

// Request queue management
class RequestQueue {
  constructor() {
    this.queue = [];
    this.processing = false;
    this.currentContext = null;
  }

  enqueue(fn, contextAuth) {
    return new Promise((resolve, reject) => {
      this.queue.push({ fn, resolve, reject, contextAuth });
      this.processQueue();
    });
  }

  async processQueue() {
    if (this.processing || this.queue.length === 0) return;
    
    this.processing = true;
    
    while (this.queue.length > 0) {
      const { fn, resolve, reject, contextAuth } = this.queue.shift();
      
      // Temporarily set context auth
      const previousAuth = this.currentContext;
      this.currentContext = contextAuth;
      
      try {
        const result = await fn();
        resolve(result);
      } catch (error) {
        reject(error);
      }
      
      // Restore previous context
      this.currentContext = previousAuth;
    }
    
    this.processing = false;
  }

  getCurrentAuth() {
    // Priority: context auth > global auth
    return this.currentContext !== null ? this.currentContext : request.auth;
  }

  async waitForEmpty() {
    // Wait until queue is empty and no requests are processing
    while (this.queue.length > 0 || this.processing) {
      await new Promise(resolve => setTimeout(resolve, 10));
    }
    // Small additional delay to ensure all promises are resolved
    await new Promise(resolve => setTimeout(resolve, 50));
  }
}

const queue = new RequestQueue();

// Utility: Create timeout promise
function timeoutPromise(ms) {
  return new Promise((_, reject) => {
    setTimeout(() => reject(new Error('Request timeout')), ms);
  });
}

// Utility: Retry logic with exponential backoff
async function retryRequest(fn, retries = MAX_RETRIES) {
  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      if (attempt > 0) {
        log(`Retry attempt ${attempt + 1}/${retries}`);
      }
      const result = await Promise.race([
        fn(),
        timeoutPromise(REQUEST_TIMEOUT)
      ]);
      return result;
    } catch (error) {
      const isRetryable = error.message === 'Request timeout' || 
                          error.message.includes('timeout') ||
                          error.status === 500 || 
                          error.status === 401;
      
      if (!isRetryable || attempt === retries - 1) {
        log(`Request failed after ${attempt + 1} attempts: ${error.message}`);
        throw error;
      }
      
      const backoffTime = Math.min(100 * Math.pow(2, attempt), 1000);
      log(`Retrying after ${backoffTime}ms...`);
      await new Promise(resolve => setTimeout(resolve, backoffTime));
    }
  }
}

// Core HTTP request function
async function httpRequest(method, path, body = null) {
  const auth = queue.getCurrentAuth();
  
  if (!auth) {
    throw new Error('No authentication token set. Use request.auth = <token>');
  }

  const url = `${BASE_URL}${path}`;
  log(`${method} ${url} (auth: ${auth})`);

  const options = {
    method,
    headers: {
      'Authorization': `Bearer ${auth}`,
      'Content-Type': 'application/json'
    }
  };

  if (body) {
    options.body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(url, options);
  } catch (error) {
    // Network errors (including timeouts)
    const fetchError = new Error(`Network error: ${error.message}`);
    fetchError.status = 0;
    throw fetchError;
  }
  
  // Check for retryable status codes before throwing
  if (!response.ok) {
    const error = new Error(`HTTP ${response.status}: ${response.statusText}`);
    error.status = response.status;
    // Don't throw yet - let retry logic handle it
    throw error;
  }

  if (response.status === 204) {
    return null;
  }

  return await response.json();
}

// Main request function
function request(method, path, body = null) {
  // Capture current auth at the moment of call
  const authSnapshot = request.auth;
  
  const promise = queue.enqueue(async () => {
    return await retryRequest(() => httpRequest(method, path, body));
  }, authSnapshot);

  // Return a thenable that doesn't block synchronous execution
  const syncPromise = {
    then: (onFulfilled, onRejected) => promise.then(onFulfilled, onRejected),
    catch: (onRejected) => promise.catch(onRejected),
    finally: (onFinally) => promise.finally(onFinally),
    [Symbol.toStringTag]: 'Promise'
  };

  // Make it truly awaitable
  Object.setPrototypeOf(syncPromise, Promise.prototype);

  return syncPromise;
}

// Auth token storage
request.auth = null;

// Session management
let sessionIdCounter = 0;

async function requestSession(fn) {
  const sessionId = `session-${++sessionIdCounter}`;
  
  log(`Starting session ${sessionId}`);
  
  // Store original auth
  const originalAuth = request.auth;
  
  try {
    // Execute the session function
    // The function will change request.auth and make requests
    // Each request will capture its auth value at call time
    // If the function returns a promise (from await request()), we wait for it
    const result = await fn();
    
    // Wait for all queued requests to be processed
    // This ensures that requests made without await inside the session are completed
    await queue.waitForEmpty();
    
    log(`Session ${sessionId} completed`);
    return result;
  } catch (error) {
    log(`Session ${sessionId} failed: ${error.message}`);
    throw error;
  } finally {
    // Restore original auth
    request.auth = originalAuth;
    log(`Session ${sessionId} restored auth to ${originalAuth}`);
  }
}

export { request, requestSession };
